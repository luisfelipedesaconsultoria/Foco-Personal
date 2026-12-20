// Suporte entre o personal e a administração: as regras do chamado (assunto, texto, estado e avisos), sem banco.
// A tela (src/lib/suporte.js) guarda os textos prontos de cada assunto; aqui ficam só as chaves aceitas e o que o servidor decide.

// Assuntos que o personal escolhe com um toque. Têm de ser os mesmos de src/lib/suporte.js (functions/test/suporte.test.js confere).
const CATEGORIAS = ['cobranca', 'acesso', 'aluno', 'erro', 'duvida', 'pix', 'biblioteca', 'sugestao', 'outro'];
const STATUS = ['aberto', 'resolvido'];
const AUTORES = ['treinador', 'admin'];

const TITULO_MAX = 120;
const TEXTO_MAX = 2000;
const PREVIA_MAX = 160;
// Freios: cada mensagem do personal vira um aviso no celular da administração.
const ABERTOS_MAX = 5;
const MENSAGENS_JANELA = { max: 20, minutos: 10 };

const erro = (status, msg) => Object.assign(new Error(msg), { status });

function limparTexto(texto) {
  const t = String(texto == null ? '' : texto).replace(/\r\n/g, '\n').trim().slice(0, TEXTO_MAX);
  if (!t) throw erro(400, 'Escreva a mensagem.');
  return t;
}

// Abertura de um chamado: assunto da lista, título (se vier vazio, a primeira linha do texto) e o primeiro texto.
function validarAbertura(corpo) {
  const c = corpo || {};
  const categoria = CATEGORIAS.includes(c.categoria) ? c.categoria : null;
  if (!categoria) throw erro(400, 'Escolha o assunto do chamado.');
  const texto = limparTexto(c.texto);
  const titulo = (String(c.titulo || '').trim() || texto.split('\n')[0]).slice(0, TITULO_MAX);
  return { categoria, titulo, texto };
}

const previa = (texto) => String(texto).replace(/\s+/g, ' ').trim().slice(0, PREVIA_MAX);

// Quem deve a próxima resposta: o chamado resolvido não deve a ninguém.
function situacaoDe(c) {
  if (c.status === 'resolvido') return 'resolvido';
  return c.ultima_msg_por === 'admin' ? 'espera_treinador' : 'espera_admin';
}

// O que muda no chamado quando alguém responde: reabre se estava resolvido e marca como "novo" para o outro lado.
function aoResponder(autor, texto, agora = new Date()) {
  if (!AUTORES.includes(autor)) throw erro(400, 'Autor inválido.');
  return {
    status: 'aberto',
    ultima_msg_por: autor,
    ultima_previa: previa(texto),
    nao_lido_admin: autor === 'treinador',
    nao_lido_treinador: autor === 'admin',
    atualizado_em: agora.toISOString(),
    resolvido_em: null,
  };
}

function aoMudarStatus(status, agora = new Date()) {
  if (!STATUS.includes(status)) throw erro(400, 'Estado inválido.');
  return { status, atualizado_em: agora.toISOString(), resolvido_em: status === 'resolvido' ? agora.toISOString() : null };
}

// O que a administração precisa ver sem perguntar ao personal: quem é, em que plano está e quantos alunos tem.
function montarContexto(treinador, situacao, rota) {
  const r = typeof rota === 'string' && /^\/[A-Za-z0-9/_\-?=&.]{0,78}$/.test(rota) && !rota.includes('..') ? rota : null;
  return {
    plano: situacao && situacao.estado ? situacao.estado : null,
    diasRestantes: situacao && Number.isFinite(situacao.diasRestantes) ? situacao.diasRestantes : null,
    alunosAtivos: Number.isFinite(treinador && treinador.alunos_ativos) ? treinador.alunos_ativos : null,
    rota: r,
  };
}

// Avisos: o do personal para a administração (chamado novo ou resposta) e o da administração para o personal.
function avisoParaAdmin({ nome, titulo, texto, novo, reaberto }) {
  const quem = nome || 'Um personal';
  if (reaberto) return { titulo: `${quem} reabriu o chamado`, corpo: `${titulo}` };
  return { titulo: novo ? `Chamado novo de ${quem}` : `${quem} respondeu o chamado`, corpo: novo ? `${titulo}` : previa(texto).slice(0, 140) };
}

function avisoParaTreinador({ resolvido, titulo, texto }) {
  return resolvido
    ? { titulo: 'Seu chamado foi resolvido', corpo: `${titulo}` }
    : { titulo: 'O suporte respondeu', corpo: previa(texto).slice(0, 140) };
}

module.exports = { CATEGORIAS, STATUS, AUTORES, TITULO_MAX, TEXTO_MAX, ABERTOS_MAX, MENSAGENS_JANELA, validarAbertura, limparTexto, situacaoDe, aoResponder, aoMudarStatus, montarContexto, avisoParaAdmin, avisoParaTreinador, previa };
