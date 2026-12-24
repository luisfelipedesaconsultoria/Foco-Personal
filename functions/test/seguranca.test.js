// Segurança estrutural: confere o código e as migrações, para que uma rota ou tabela nova não nasça aberta sem ninguém perceber.
// Cada teste responde a uma das 14 tentativas de ataque revisadas (ver SEGURANCA.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const repo = path.join(raiz, '..');

function arquivos(pasta, ext) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(pasta, d.name);
    if (d.isDirectory()) return d.name === 'node_modules' ? [] : arquivos(p, ext);
    return p.endsWith(ext) ? [p] : [];
  });
}
const ler = (p) => fs.readFileSync(p, 'utf8');
const rel = (p) => path.relative(repo, p).replace(/\\/g, '/');

// Rotas que atendem sem login. Cada uma tem a sua própria defesa (limite por IP, campo-isca, código aleatório).
const PUBLICAS = new Set(['api/cadastro-aluno.js', 'api/cadastro-treinador.js', 'api/erro-cliente.js']);

test('toda rota da API confere o login (verifyRequestAuth), menos as públicas explícitas', () => {
  const sem = arquivos(path.join(raiz, 'api'), '.js')
    .map((p) => path.relative(raiz, p).replace(/\\/g, '/'))
    .filter((r) => !PUBLICAS.has(r) && !ler(path.join(raiz, r)).includes('verifyRequestAuth'));
  assert.deepEqual(sem, [], 'rota sem conferência de login');
});

test('rotas do admin exigem o papel admin (digitar /admin ou chamar a API não basta)', () => {
  const sem = arquivos(path.join(raiz, 'api', 'admin'), '.js').filter((p) => !/requireRole\(auth, 'admin'\)/.test(ler(p)));
  assert.deepEqual(sem.map(rel), []);
});

test('o papel vem do banco, nunca do corpo da requisição (admin no cadastro, premium sem pagar)', () => {
  const proibidos = [/role\s*:\s*(req\.)?body\./, /plano\s*:\s*(req\.)?body\./, /trial_termina_em\s*:\s*(req\.)?body\./, /treinador_id\s*:\s*(req\.)?body\./, /\.insert\(\s*(req\.)?body\s*\)/, /\.update\(\s*(req\.)?body\s*\)/, /\.\.\.\s*req\.body\b/];
  const achados = [];
  for (const p of arquivos(path.join(raiz, 'api'), '.js')) {
    const texto = ler(p);
    for (const re of proibidos) if (re.test(texto)) achados.push(`${rel(p)} ${re}`);
  }
  assert.deepEqual(achados, []);
});

test('o servidor não devolve segredo nem guarda chave no código', () => {
  const padroes = [/service_role['"]?\s*[:=]\s*['"]ey/, /eyJhbGciOi[A-Za-z0-9_-]{30,}/, /-----BEGIN (RSA |EC )?PRIVATE KEY/, /sb_secret_[A-Za-z0-9]{10,}/, /ghp_[A-Za-z0-9]{30,}/];
  const achados = [];
  const pastas = [path.join(raiz, 'api'), path.join(raiz, 'lib'), path.join(repo, 'src')];
  for (const pasta of pastas) {
    for (const p of [...arquivos(pasta, '.js'), ...arquivos(pasta, '.jsx')]) {
      const texto = ler(p);
      for (const re of padroes) if (re.test(texto)) achados.push(`${rel(p)} ${re}`);
    }
  }
  assert.deepEqual(achados, []);
});

test('o navegador nunca fala com o banco: nada de Supabase no front', () => {
  const achados = arquivos(path.join(repo, 'src'), '.js').concat(arquivos(path.join(repo, 'src'), '.jsx')).filter((p) => /@supabase\/|supabase\.co|createClient\(/i.test(ler(p)));
  assert.deepEqual(achados.map(rel), []);
  const exemplo = ler(path.join(repo, '.env.example'));
  assert.doesNotMatch(exemplo, /VITE_SUPABASE/, 'variável do Supabase no .env.example sugere chave no navegador');
});

test('só o que é http(s) vira link (nada de javascript:) e só uma imagem controlada vira foto', () => {
  const { linkSeguro } = require('../lib/programa');
  assert.equal(linkSeguro('javascript:alert(1)'), null);
  assert.equal(linkSeguro('data:text/html,<script>alert(1)</script>'), null);
  assert.ok(linkSeguro('https://youtu.be/abc'));
  const { limparPagina } = require('../lib/pagina');
  const p = limparPagina({ ativa: true, fotos: ['javascript:alert(1)', 'https://evil.example/x.png'] });
  assert.doesNotMatch(JSON.stringify(p), /javascript:|evil\.example/);
});

test('só o servidor usa dangerouslySetInnerHTML, e apenas para os ícones internos', () => {
  const achados = arquivos(path.join(repo, 'src'), '.jsx').filter((p) => ler(p).includes('dangerouslySetInnerHTML')).map(rel);
  assert.deepEqual(achados, ['src/icons/index.jsx']);
});

test('toda tabela criada em migração nasce fechada: RLS ligado e sem acesso para anon/authenticated', () => {
  const pasta = path.join(repo, 'supabase', 'migrations');
  const migracoes = fs.readdirSync(pasta).filter((f) => f.endsWith('.sql')).sort().map((f) => [f, ler(path.join(pasta, f))]);
  const todo = migracoes.map(([, s]) => s).join('\n');
  const abertas = [];
  for (const [f, sql] of migracoes) {
    if (parseInt(f, 10) < 30) continue; // até a 0029 vale o fechamento geral (0029_fechar_acesso_publico)
    for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z_0-9]+)"?/gi)) {
      const t = m[1];
      const rls = new RegExp(`alter\\s+table\\s+(?:if\\s+exists\\s+)?(?:public\\.)?${t}\\s+enable\\s+row\\s+level`, 'i').test(todo);
      const revoke = new RegExp(`revoke\\s+all\\s+on\\s+(?:table\\s+)?(?:public\\.)?${t}\\s+from\\s+anon`, 'i').test(todo);
      if (!rls || !revoke) abertas.push(`${f}: ${t} (rls=${rls}, revoke=${revoke})`);
    }
  }
  assert.deepEqual(abertas, []);
  assert.doesNotMatch(todo, /grant\s+[^;]*\bto\s+[^;]*\b(anon|authenticated)\b/i, 'nenhuma migração pode dar acesso ao anon/authenticated');
  assert.doesNotMatch(todo, /create\s+policy/i, 'sem policies: o acesso é só do servidor (service_role)');
});
