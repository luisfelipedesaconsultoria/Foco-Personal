// Ambiente de teste: banco e Firebase de mentira (sem rede, sem chaves), compartilhado pelos testes.
const Module = require('node:module');
const path = require('node:path');

process.env.CATALOGO_AUTO = 'nao';

// ---------- contrato com o banco real ----------
// O banco de mentira não reclama de coluna que não existe, e foi assim que um erro só apareceria em produção.
// Estas conferências comparam cada tabela e coluna usada pelo código com o esquema de produção (schema-real.json).
const ESQUEMA = JSON.parse(JSON.stringify(require('./schema-real.json')));
function conferirTabela(nome) {
  if (!Array.isArray(ESQUEMA[nome])) throw new Error(`Contrato: a tabela "${nome}" não existe no banco de produção (schema-real.json).`);
}
function conferirColuna(nome, coluna, onde) {
  conferirTabela(nome);
  if (!ESQUEMA[nome].includes(coluna)) throw new Error(`Contrato: a coluna "${coluna}" não existe em "${nome}" (${onde}). Falta uma migração ou o nome está errado.`);
}
// Colunas de um select do PostgREST: ignora "*", embeds "tabela(...)" e converte "apelido:coluna".
function colunasDoSelect(texto) {
  const partes = [];
  let nivel = 0;
  let atual = '';
  for (const ch of String(texto || '*')) {
    if (ch === '(') nivel += 1;
    if (ch === ')') nivel -= 1;
    if (ch === ',' && nivel === 0) { partes.push(atual); atual = ''; } else atual += ch;
  }
  partes.push(atual);
  return partes.map((p) => p.trim()).filter((p) => p && p !== '*' && !p.includes('(') && !p.includes('!')).map((p) => p.split('::')[0].split(':').pop().trim());
}

// ---------- banco de mentira (só o que a API de recados usa) ----------
function criarBanco(tabelas) {
  let seq = 0;
  const selects = []; // colunas pedidas em cada consulta (para conferir embeds)
  const consulta = (nome) => {
    conferirTabela(nome);
    const filtros = [];
    let operacao = 'select';
    let payload = null;
    const ordens = [];
    let limite = null;
    let deslocamento = 0;
    let opcoes = {};
    const chaves = (p) => (Array.isArray(p) ? p : [p]).forEach((linha) => Object.keys(linha || {}).forEach((c) => conferirColuna(nome, c, 'gravação')));
    const b = {
      select(_cols, o) { selects.push({ tabela: nome, colunas: _cols }); colunasDoSelect(_cols).forEach((c) => conferirColuna(nome, c, 'select')); if (operacao === 'select') opcoes = o || {}; return b; },
      insert(p) { chaves(p); operacao = 'insert'; payload = p; return b; },
      update(p) { chaves(p); operacao = 'update'; payload = p; return b; },
      upsert(p, o) { chaves(p); operacao = 'upsert'; payload = p; opcoes = { ...opcoes, conflito: o && o.onConflict ? String(o.onConflict).split(',').map((c) => c.trim()) : null }; return b; },
      delete() { operacao = 'delete'; return b; },
      eq(c, v) {
        if (!c.includes('.')) conferirColuna(nome, c, 'filtro eq');
        // "alunos.treinador_id": filtro pelo vínculo (aluno_id) com outra tabela, como o PostgREST faz.
        if (c.includes('.')) {
          const [tab, campo] = c.split('.');
          filtros.push((r) => ((tabelas[tab] || []).find((x) => x.id === r.aluno_id) || {})[campo] === v);
        } else filtros.push((r) => r[c] === v);
        return b;
      },
      is(c, v) { conferirColuna(nome, c, 'filtro is'); filtros.push((r) => (r[c] ?? null) === v); return b; },
      neq(c, v) { conferirColuna(nome, c, 'filtro neq'); filtros.push((r) => r[c] !== v); return b; },
      gte(c, v) { conferirColuna(nome, c, 'filtro gte'); filtros.push((r) => String(r[c]) >= String(v)); return b; },
      lt(c, v) { conferirColuna(nome, c, 'filtro lt'); filtros.push((r) => String(r[c]) < String(v)); return b; },
      in(c, vs) { conferirColuna(nome, c, 'filtro in'); filtros.push((r) => (Array.isArray(vs) ? vs : []).includes(r[c])); return b; },
      like(c, padrao) {
        conferirColuna(nome, c, 'filtro like');
        const re = new RegExp(`^${String(padrao).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')}$`);
        filtros.push((r) => re.test(String(r[c] ?? '')));
        return b;
      },
      not(c, op, v) {
        conferirColuna(nome, c, 'filtro not');
        const lista = op === 'in' ? String(v).replace(/^\(|\)$/g, '').split(',') : [String(v)];
        filtros.push((r) => !lista.includes(String(r[c])));
        return b;
      },
      or(expr) {
        const partes = expr.split(',').map((p) => p.split('.'));
        partes.forEach(([c]) => conferirColuna(nome, c, 'filtro or'));
        filtros.push((r) => partes.some(([c, op, v]) => (op === 'is' ? r[c] === null || r[c] === undefined : String(r[c]) === v)));
        return b;
      },
      order(c, o) { conferirColuna(nome, c, 'order'); ordens.push([c, o && o.ascending === false ? -1 : 1]); return b; },
      range(de, ate) { deslocamento = de; limite = ate - de + 1; return b; }, // como o PostgREST: o range vale mais que o limit
      limit(n) { limite = n; return b; },
      maybeSingle() { b._um = 'talvez'; return b; },
      single() { b._um = 'unico'; return b; },
      then(ok, err) {
        let linhas = tabelas[nome] || (tabelas[nome] = []);
        let resultado;
        if (operacao === 'insert' || operacao === 'upsert') {
          const novas = (Array.isArray(payload) ? payload : [payload]).map((p) => ({ id: `id${++seq}`, created_at: new Date().toISOString(), ...p }));
          if (operacao === 'upsert') {
            for (const n of novas) {
              // Conflito pela chave própria da tabela (ex.: plataforma_config.chave) ou, nas demais, recado + aluno.
              // Com onConflict explícito, vale exatamente essas colunas (como no Postgres).
              const dup = linhas.find((r) => (opcoes.conflito ? opcoes.conflito.every((c) => r[c] === n[c]) : n.chave !== undefined ? r.chave === n.chave : r.recado_id === n.recado_id && r.aluno_id === n.aluno_id));
              if (!dup) linhas.push(n);
              else if (n.chave !== undefined || opcoes.conflito) Object.assign(dup, { ...n, id: dup.id });
            }
          } else linhas.push(...novas);
          resultado = { data: b._um ? novas[0] : novas, error: null };
        } else {
          let sel = linhas.filter((r) => filtros.every((f) => f(r)));
          if (operacao === 'update') { sel.forEach((r) => Object.assign(r, payload)); resultado = { data: b._um ? sel[0] || null : sel, error: null }; }
          else if (operacao === 'delete') { tabelas[nome] = linhas.filter((r) => !sel.includes(r)); resultado = { data: sel, error: null }; }
          else {
            if (ordens.length) {
              sel = [...sel].sort((x, y) => {
                for (const [c, dir] of ordens) { if (x[c] !== y[c]) return (x[c] > y[c] ? 1 : -1) * dir; }
                return 0;
              });
            }
            if (limite) sel = sel.slice(deslocamento, deslocamento + limite);
            const comAluno = (r) => ({ ...r, alunos: (tabelas.alunos || []).find((x) => x.id === r.aluno_id) || null });
            resultado = { data: b._um ? (sel[0] ? comAluno(sel[0]) : null) : sel.map(comAluno), error: null, count: sel.length };
            if (opcoes.head) resultado.data = null;
          }
        }
        return Promise.resolve(resultado).then(ok, err);
      },
    };
    return b;
  };
  return { from: consulta, tabelas, selects };
}

// ---------- ambiente: troca os módulos externos por versões de mentira ----------
const arquivos = { falhaAoApagar: new Set(), semAssinatura: false, bucket: new Map(), apagados: [], pushes: [], prefixosApagados: [], usuariosApagados: [] };
const estado = { usuario: null, banco: null, contas: {}, falharConta: false };
const raiz = path.join(__dirname, '..');
const original = Module._load;
Module._load = function (pedido, pai, ...resto) {
  const abs = pedido.startsWith('.') && pai ? path.resolve(path.dirname(pai.filename), pedido) : pedido;
  if (abs === path.join(raiz, 'lib', 'firebase-admin')) {
    return {
      auth: () => ({
        getUser: async (uid) => {
          if (estado.falharConta) throw new Error('indisponível');
          return estado.contas[uid];
        },
        setCustomUserClaims: async (uid, claims) => { estado.contas[uid].customClaims = claims; },
        updateUser: async (uid, campos) => {
          const c = estado.contas[uid];
          if (!c) { const e = new Error('nao existe'); e.code = 'auth/user-not-found'; throw e; }
          if (campos.password !== undefined && campos.password.length < 6) { const e = new Error('fraca'); e.code = 'auth/invalid-password'; throw e; }
          if (campos.password !== undefined) { c.senha = campos.password; c.providerData = [{ providerId: 'password' }]; c.tokensValidAfterTime = new Date(estado.agora || Date.now()).toUTCString(); }
          if (campos.displayName !== undefined) c.displayName = campos.displayName;
          return c;
        },
        // Como o Firebase de verdade: o link nasce no endereço dele, com a chave, o código e o modo.
        generateSignInWithEmailLink: async (email, { url }) => `https://foco-personal-app.firebaseapp.com/__/auth/links?apiKey=CHAVE&mode=signIn&oobCode=COD-${encodeURIComponent(email)}&continueUrl=${encodeURIComponent(url)}&lang=en`,
        deleteUser: async (uid) => { arquivos.usuariosApagados.push(uid); delete estado.contas[uid]; },
        createUser: async ({ email, password, displayName }) => {
          if (Object.values(estado.contas).some((c) => c.email === email)) { const e = new Error('existe'); e.code = 'auth/email-already-exists'; throw e; }
          if (password !== undefined && password.length < 6) { const e = new Error('fraca'); e.code = 'auth/invalid-password'; throw e; }
          const uid = `novo-${Object.keys(estado.contas).length + 1}`;
          estado.contas[uid] = { uid, email, displayName, senha: password, customClaims: {}, emailVerified: false, providerData: password ? [{ providerId: 'password' }] : [] };
          return estado.contas[uid];
        },
        getUserByEmail: async (email) => {
          const c = Object.values(estado.contas).find((x) => x.email === email);
          if (!c) { const e = new Error('nao existe'); e.code = 'auth/user-not-found'; throw e; }
          return c;
        },
      }),
      storage: () => ({
        bucket: () => ({
          name: 'bucket-teste',
          deleteFiles: async ({ prefix }) => { arquivos.prefixosApagados.push(prefix); },
          file: (p) => ({
            exists: async () => [arquivos.bucket.has(p)],
            getMetadata: async () => [arquivos.bucket.get(p) || {}],
            getSignedUrl: async () => {
              if (arquivos.semAssinatura) throw new Error('sem permissão para assinar');
              return [`https://assinado.exemplo/${p}`];
            },
            setMetadata: async (m) => { arquivos.bucket.set(p, { ...(arquivos.bucket.get(p) || {}), ...m, metadata: { ...((arquivos.bucket.get(p) || {}).metadata || {}), ...(m.metadata || {}) } }); },
            delete: async () => { if (arquivos.falhaAoApagar.has(p)) throw new Error('storage fora do ar'); arquivos.apagados.push(p); arquivos.bucket.delete(p); },
          }),
        }),
      }),
      messaging: () => ({
        send: async (m) => { arquivos.pushes.push(m); },
        sendEach: async (ms) => { arquivos.pushes.push(...ms); return { successCount: ms.length, responses: ms.map(() => ({ success: true })) }; },
      }),
    };
  }
  if (abs === path.join(raiz, 'lib', 'supabase-admin')) return { getSupabaseAdmin: () => estado.banco };
  if (abs === path.join(raiz, 'lib', 'auth-server')) {
    const real = original.call(this, pedido, pai, ...resto);
    return { ...real, verifyRequestAuth: async () => estado.usuario };
  }
  return original.call(this, pedido, pai, ...resto);
};

async function chamar(handler, metodo, query, body, cabecalhos) {
  const res = { codigo: 200, corpo: null, status(c) { this.codigo = c; return this; }, json(x) { this.corpo = x; return this; } };
  await handler({ method: metodo, query: query || {}, body: body || {}, headers: cabecalhos || {}, path: '/api/teste' }, res);
  return res;
}

// Para quem só quer o banco de mentira e usa o Firebase de verdade (ex.: emulador): desliga as trocas de módulo.
const restaurarModulos = () => { Module._load = original; };

// Imita o corte do servidor real: nenhuma consulta devolve mais que `max` linhas (o Supabase corta em 1000, sem avisar).
// Quem lê tudo precisa paginar (lib/atividade.js: lerPaginas/emLotes).
function cortarEm(banco, max = 1000) {
  const original = banco.from;
  banco.from = (nome) => {
    const b = original(nome);
    const then = b.then;
    b.then = (ok, err) => then.call(b, (r) => ok({ ...r, data: Array.isArray(r.data) ? r.data.slice(0, max) : r.data }), err);
    return b;
  };
  return banco;
}

module.exports = { criarBanco, cortarEm, arquivos, estado, chamar, restaurarModulos };
