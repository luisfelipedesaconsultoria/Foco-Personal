// Página pública do personal (/t/nome): o que ele publica e o que o visitante pode mandar.
// Tudo é validado aqui: o app só mostra. A página nasce desligada; o personal liga quando quiser.

const MAX_SERVICOS = 6;
const RESERVADOS = ['admin', 'api', 'aluno', 'treinador', 'login', 'comecar', 'termo', 'privacidade', 'demo', 'sessao', 'assets', 't', 'www', 'app'];
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

const texto = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const soDigitos = (v) => String(v || '').replace(/\D/g, '');

// "Ana Paula Fit!" -> "ana-paula-fit"
const slugDe = (v) =>
  String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

function precoValido(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) && n >= 0 && n <= 99999 ? Math.round(n * 100) / 100 : undefined;
}

// ---- Página de vendas (opcional): 3 modelos, cores, fotos, história, provas e planos. Tudo validado aqui. ----
const MODELOS = ['energia', 'elite', 'acolher'];
const COR_RE = /^#[0-9a-fA-F]{6}$/;
const cor = (v) => (COR_RE.test(String(v || '')) ? String(v).toLowerCase() : null);
const cortar = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

// Imagem da página: só links da pasta do próprio personal no Storage (avatars/<uid>/...), como a foto de perfil.
function linkImagem(url, uid) {
  if (typeof url !== 'string' || !uid || url.length > 700) return null;
  return new RegExp(`^https://firebasestorage\\.googleapis\\.com/v0/b/[a-z0-9._-]+/o/avatars%2F${uid}%2F`).test(url) ? url : null;
}

// Carimbo da autorização: a data que o personal registrou, se for válida e não for do futuro; senão, agora.
function dataValida(em) {
  const t = Date.parse(em);
  return Number.isFinite(t) && t <= Date.now() + 60000 ? new Date(t).toISOString() : new Date().toISOString();
}

function limparVendas(v, uid) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  return {
    ativo: v.ativo === true,
    modelo: MODELOS.includes(v.modelo) ? v.modelo : 'energia',
    cores: { principal: cor(v.cores && v.cores.principal), destaque: cor(v.cores && v.cores.destaque) },
    capa: linkImagem(v.capa, uid),
    galeria: cortar(v.galeria, 4).map((u) => linkImagem(u, uid)).filter(Boolean),
    headline: texto(v.headline, 110),
    subheadline: texto(v.subheadline, 200),
    historia: String(v.historia == null ? '' : v.historia).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1100),
    dores: cortar(v.dores, 5).map((d) => texto(d, 100)).filter(Boolean),
    beneficios: cortar(v.beneficios, 6).map((b) => ({ titulo: texto(b && b.titulo, 40), texto: texto(b && b.texto, 150) })).filter((b) => b.titulo),
    resultados: cortar(v.resultados, 4).map((r) => ({ numero: texto(r && r.numero, 10), rotulo: texto(r && r.rotulo, 40) })).filter((r) => r.numero && r.rotulo),
    depoimentos: cortar(v.depoimentos, 4).map((d) => ({ nome: texto(d && d.nome, 40), texto: texto(d && d.texto, 260), resultado: texto(d && d.resultado, 40) })).filter((d) => d.nome && d.texto),
    // Depoimento só vai ao ar com a autorização de quem falou, registrada com a data (o texto fica guardado mesmo sem ela).
    autorizacaoDepoimentos: v.autorizacaoDepoimentos && v.autorizacaoDepoimentos.ok === true ? { ok: true, em: dataValida(v.autorizacaoDepoimentos.em) } : null,
    garantia: texto(v.garantia, 220),
    urgencia: texto(v.urgencia, 100),
    bonus: texto(v.bonus, 120),
    ctaTexto: texto(v.ctaTexto, 30),
    faq: cortar(v.faq, 6).map((f) => ({ p: texto(f && f.p, 100), r: texto(f && f.r, 300) })).filter((f) => f.p && f.r),
    mostrarPix: v.mostrarPix === true,
  };
}

// WhatsApp e CREF moram num lugar só: Perfil e marca (treinadores.vitrine). A página pública lê de lá; só páginas antigas, que
// guardaram o próprio contato, seguem com ele enquanto o personal não preencher o Perfil.
function contatoDe(treinador, pagina) {
  const v = (treinador && treinador.vitrine && typeof treinador.vitrine === 'object' ? treinador.vitrine : {}) || {};
  const p = pagina || {};
  return { whatsapp: String(v.whatsapp || p.whatsapp || '').replace(/\D/g, ''), cref: String(v.cref || p.cref || '').replace(/\s+/g, ' ').trim().slice(0, 40) };
}

// O preço mora num lugar só: Financeiro > Planos (D5). O serviço da página aponta para um plano recorrente (planoId) e herda o nome e o preço dele;
// se o personal mudar o plano, a página muda junto. Serviço sem planoId (páginas antigas) segue com o que foi escrito.
function doPlano(servico, catalogo) {
  const plano = servico && servico.planoId ? (Array.isArray(catalogo) ? catalogo : []).find((p) => p && p.id === servico.planoId && !p.tipo) : null;
  return plano ? { ...servico, nome: plano.nome, preco: Math.round(plano.valor) / 100 } : servico;
}
const comPlanos = (pagina, catalogo) => (pagina && Array.isArray(pagina.servicos) ? { ...pagina, servicos: pagina.servicos.map((s) => doPlano(s, catalogo)) } : pagina);

// Devolve { pagina, slug } normalizados ou { erro } com a mensagem pronta para mostrar. `catalogo`: os planos do personal.
function limparPagina(entrada, uid, catalogo = [], contato = null) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return { erro: 'Página inválida.' };
  const slug = slugDe(entrada.slug);
  const ativa = entrada.ativa === true;
  if (slug && (!SLUG_RE.test(slug) || RESERVADOS.includes(slug))) return { erro: 'Endereço inválido. Use de 3 a 40 letras, números e hífen, e escolha outro se este for reservado.' };
  if (ativa && !slug) return { erro: 'Escolha o endereço da página antes de ligá-la.' };
  const whatsapp = soDigitos(contato ? contato.whatsapp : entrada.whatsapp);
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15)) return { erro: 'WhatsApp inválido. Use DDD e número.' };
  const lista = Array.isArray(entrada.servicos) ? entrada.servicos : [];
  if (lista.length > MAX_SERVICOS) return { erro: `Use no máximo ${MAX_SERVICOS} serviços.` };
  const servicos = [];
  for (let i = 0; i < lista.length; i++) {
    const s = doPlano(lista[i] || {}, catalogo);
    const nome = texto(s.nome, 50);
    if (!nome) return { erro: 'Todo serviço precisa de um nome.' };
    const preco = precoValido(s.preco);
    if (preco === undefined) return { erro: 'Preço inválido.' };
    const precoDe = precoValido(s.precoDe);
    if (precoDe === undefined) return { erro: 'Preço riscado inválido.' };
    servicos.push({
      id: /^[\w-]{1,24}$/.test(String(s.id || '')) ? String(s.id) : `s${i + 1}`,
      ...(s.planoId && /^[\w-]{1,24}$/.test(String(s.planoId)) && (catalogo || []).some((p) => p && p.id === s.planoId && !p.tipo) ? { planoId: String(s.planoId) } : {}),
      nome,
      descricao: texto(s.descricao, 160),
      preco,
      precoDe,
      periodo: texto(s.periodo, 20),
      itens: cortar(s.itens, 6).map((x) => texto(x, 70)).filter(Boolean),
      destaque: s.destaque === true,
    });
  }
  // Só um plano fica em destaque.
  let achouDestaque = false;
  for (const s of servicos) {
    if (s.destaque && achouDestaque) s.destaque = false;
    if (s.destaque) achouDestaque = true;
  }
  const pagina = {
    ativa,
    slug,
    titulo: texto(entrada.titulo, 70),
    apresentacao: texto(entrada.apresentacao, 600),
    cref: texto(contato ? contato.cref : entrada.cref, 40),
    whatsapp,
    botaoWhatsapp: entrada.botaoWhatsapp !== false && !!whatsapp,
    formulario: entrada.formulario !== false,
    mostrarPrecos: entrada.mostrarPrecos === true, // o personal decide; vem desligado
    servicos,
  };
  const vendas = limparVendas(entrada.vendas, uid);
  if (vendas) {
    pagina.vendas = vendas;
    if (vendas.ativo && !servicos.length) return { erro: 'A página de vendas precisa de pelo menos um plano. Cadastre os planos nos serviços.' };
    if (vendas.ativo) pagina.mostrarPrecos = true; // página de vendas mostra os preços
  }
  if (ativa && !pagina.botaoWhatsapp && !pagina.formulario) return { erro: 'Deixe ao menos uma forma de contato ligada (formulário ou WhatsApp).' };
  return { pagina, slug: slug || null };
}

// O que o visitante vê: só campos públicos (nunca e-mail, id ou dados de cobrança do personal).
function paginaPublica(treinador, pagina) {
  const contato = contatoDe(treinador, pagina);
  const p = { ...(comPlanos(pagina, treinador.planos_pagamento) || {}), ...contato, botaoWhatsapp: !!(pagina && pagina.botaoWhatsapp !== false && contato.whatsapp) };
  const v = p.vendas && p.vendas.ativo ? p.vendas : null;
  return {
    logoUrl: treinador.logo_url || null,
    // Sem autorização registrada, os depoimentos não saem na página pública.
    vendas: v ? { ...v, depoimentos: v.autorizacaoDepoimentos && v.autorizacaoDepoimentos.ok ? v.depoimentos : [], autorizacaoDepoimentos: undefined } : null,
    slug: p.slug,
    nome: treinador.nome || null,
    marca: treinador.marca || null,
    marcaCor: treinador.marca_cor || null,
    fotoUrl: treinador.foto_url || null,
    titulo: p.titulo || treinador.nome || '',
    apresentacao: p.apresentacao || '',
    cref: p.cref || '',
    whatsapp: p.botaoWhatsapp ? p.whatsapp : '',
    formulario: p.formulario !== false,
    servicos: (p.servicos || []).map((s) => ({ id: s.id, nome: s.nome, descricao: s.descricao || '', preco: p.mostrarPrecos && s.preco != null ? s.preco : null, precoDe: p.mostrarPrecos && s.precoDe != null ? s.precoDe : null, periodo: s.periodo || '', itens: s.itens || [], destaque: s.destaque === true })),
  };
}

// Formulário "Quero treinar". Devolve { dados } ou { erro }.
function limparInteresse(corpo, servicos = []) {
  const c = corpo && typeof corpo === 'object' ? corpo : {};
  const nome = texto(c.nome, 80);
  if (nome.length < 2) return { erro: 'Informe seu nome.' };
  const telefone = soDigitos(c.telefone);
  if (telefone.length < 10 || telefone.length > 13) return { erro: 'Informe seu WhatsApp com DDD.' };
  const email = texto(c.email, 160).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: 'E-mail inválido.' };
  let servico = null;
  if (c.servico) {
    const s = servicos.find((x) => x.id === c.servico);
    if (!s) return { erro: 'Serviço inválido.' };
    servico = s.nome;
  }
  if (c.consentimento !== true) return { erro: 'Confirme que o personal pode falar com você por este contato.' };
  // Pré-cadastro pela página de vendas: o visitante escolheu um plano e já deixou os dados. Fica marcado no pedido
  // para o personal ver "quem escolheu qual plano" e aprovar.
  if (c.preCadastro === true) {
    if (!servico) return { erro: 'Escolha um plano.' };
    const s = servicos.find((x) => x.id === c.servico) || {};
    const preco = s.preco != null ? ` (R$ ${Number(s.preco).toFixed(2).replace('.', ',')}${s.periodo ? ` ${s.periodo}` : ''})` : '';
    const objetivo = texto(c.mensagem, 300);
    return { preCadastro: true, plano: servico, dados: { nome, telefone, email: email || null, servico, mensagem: `[Pré-cadastro] Plano ${servico}${preco}${objetivo ? ` · Objetivo: ${objetivo}` : ''}`.slice(0, 400) } };
  }
  return { dados: { nome, telefone, email: email || null, servico, mensagem: texto(c.mensagem, 400) || null } };
}

module.exports = { MAX_SERVICOS, RESERVADOS, MODELOS, slugDe, limparPagina, comPlanos, contatoDe, paginaPublica, limparInteresse, linkImagem };
