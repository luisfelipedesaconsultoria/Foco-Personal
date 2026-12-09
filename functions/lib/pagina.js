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

// Devolve { pagina, slug } normalizados ou { erro } com a mensagem pronta para mostrar.
function limparPagina(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return { erro: 'Página inválida.' };
  const slug = slugDe(entrada.slug);
  const ativa = entrada.ativa === true;
  if (slug && (!SLUG_RE.test(slug) || RESERVADOS.includes(slug))) return { erro: 'Endereço inválido. Use de 3 a 40 letras, números e hífen, e escolha outro se este for reservado.' };
  if (ativa && !slug) return { erro: 'Escolha o endereço da página antes de ligá-la.' };
  const whatsapp = soDigitos(entrada.whatsapp);
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15)) return { erro: 'WhatsApp inválido. Use DDD e número.' };
  const lista = Array.isArray(entrada.servicos) ? entrada.servicos : [];
  if (lista.length > MAX_SERVICOS) return { erro: `Use no máximo ${MAX_SERVICOS} serviços.` };
  const servicos = [];
  for (let i = 0; i < lista.length; i++) {
    const s = lista[i] || {};
    const nome = texto(s.nome, 50);
    if (!nome) return { erro: 'Todo serviço precisa de um nome.' };
    const preco = precoValido(s.preco);
    if (preco === undefined) return { erro: 'Preço inválido.' };
    servicos.push({ id: /^[\w-]{1,24}$/.test(String(s.id || '')) ? String(s.id) : `s${i + 1}`, nome, descricao: texto(s.descricao, 160), preco });
  }
  const pagina = {
    ativa,
    slug,
    titulo: texto(entrada.titulo, 70),
    apresentacao: texto(entrada.apresentacao, 600),
    cref: texto(entrada.cref, 40),
    whatsapp,
    botaoWhatsapp: entrada.botaoWhatsapp !== false && !!whatsapp,
    formulario: entrada.formulario !== false,
    mostrarPrecos: entrada.mostrarPrecos === true, // o personal decide; vem desligado
    servicos,
  };
  if (ativa && !pagina.botaoWhatsapp && !pagina.formulario) return { erro: 'Deixe ao menos uma forma de contato ligada (formulário ou WhatsApp).' };
  return { pagina, slug: slug || null };
}

// O que o visitante vê: só campos públicos (nunca e-mail, id ou dados de cobrança do personal).
function paginaPublica(treinador, pagina) {
  const p = pagina || {};
  return {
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
    servicos: (p.servicos || []).map((s) => ({ id: s.id, nome: s.nome, descricao: s.descricao || '', preco: p.mostrarPrecos && s.preco != null ? s.preco : null })),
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
  return { dados: { nome, telefone, email: email || null, servico, mensagem: texto(c.mensagem, 400) || null } };
}

module.exports = { MAX_SERVICOS, RESERVADOS, slugDe, limparPagina, paginaPublica, limparInteresse };
