// Cobrança como decisão: cada cobrança pendente vem pronta para o personal decidir, sem ele montar a conta na cabeça.
//   grupo   atrasada (venceu) · vencendo (vence dentro da janela que ele escolheu, `cobranca.vencendoDias`) · adiante
//   acesso  quando o app pausa o treino do aluno por esta cobrança (regra de bloqueio + tolerância do aluno): já pausou, ou pausa em tal dia
//   cobradoHa  há quantos dias o personal cobrou o aluno pelo WhatsApp/ligação (o contato "pagamento" que ele registra ao cobrar)
// Prorrogar o vencimento é a decisão que sobra: empurra a data (e, com ela, o dia em que o app pausaria o aluno).
//   sugerirCobrancas  "falta cobrar este mês": quem tem mensalidade combinada e ainda não tem cobrança; um toque cria (a cobrança nasce com o que já foi combinado)
//   podeDesfazer      a cobrança criada por engano some, mas só nos primeiros minutos e enquanto ninguém mexeu nela (dinheiro não some em silêncio)

const { lerPaginas } = require('./atividade');
const { efetivas } = require('./regras');
const { somarDias, diasEntre } = require('./agenda');

const DIA_MS = 24 * 60 * 60 * 1000;
const JANELA_COBRADO_DIAS = 60;
const PRORROGAR_MAX_DIAS = 60;
const DESFAZER_MINUTOS = 10;
const MAX_SUGESTOES = 40;
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const dia = (v) => String(v || '').slice(0, 10);

// Próximo vencimento (AAAA-MM-DD) para o dia do mês escolhido: neste mês, ou no próximo se já passou.
function proximoVencimento(hoje, dia) {
  const [a, m] = hoje.split('-').map(Number);
  const nesteMes = `${a}-${String(m).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  if (nesteMes >= hoje) return nesteMes;
  const prox = m === 12 ? [a + 1, 1] : [a, m + 1];
  return `${prox[0]}-${String(prox[1]).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}
const referenciaDe = (venc) => `${MESES[Number(venc.slice(5, 7)) - 1]}/${venc.slice(0, 4)}`;

// Último contato de cobrança do personal por aluno: Map<alunoId, ms>.
async function ultimasCobrancas(supabase, treinadorId, agora) {
  const desde = new Date(agora - JANELA_COBRADO_DIAS * DIA_MS).toISOString();
  const linhas = await lerPaginas(() => supabase.from('contatos').select('aluno_id, created_at').eq('treinador_id', treinadorId).eq('motivo', 'pagamento').gte('created_at', desde));
  const mapa = new Map();
  for (const c of linhas) {
    const em = Date.parse(c.created_at);
    if (!Number.isNaN(em) && (!mapa.has(c.aluno_id) || em > mapa.get(c.aluno_id))) mapa.set(c.aluno_id, em);
  }
  return mapa;
}

// A decisão de uma cobrança pendente. `aluno`: { regras } do dono da cobrança.
function situacaoDaCobranca(p, { hoje, treinador, aluno, cobradas, agora }) {
  const ef = efetivas(treinador, aluno);
  const vence = dia(p.data);
  const atrasoDias = Math.max(0, diasEntre(vence, hoje));
  const venceEmDias = Math.max(0, diasEntre(hoje, vence));
  const grupo = vence < hoje ? 'atrasada' : vence <= somarDias(hoje, ef.cobranca.vencendoDias) ? 'vencendo' : 'adiante';
  let acesso = { ativo: false };
  if (ef.bloqueio.ativo) {
    const pausaEm = somarDias(vence, ef.bloqueio.toleranciaDias + 1);
    acesso = { ativo: true, pausado: pausaEm <= hoje, pausaEm };
  }
  const cobrada = cobradas.get(p.aluno_id);
  return { grupo, atrasoDias, venceEmDias, acesso, cobradoHa: cobrada ? Math.floor((agora - cobrada) / DIA_MS) : null };
}

// Quem ainda não foi cobrado: aluno ativo com mensalidade combinada, sem plano de vários meses nem cobrança automática (essa o app cria sozinho),
// sem cobrança pendente e sem cobrança paga neste mês. `pagosNoMes`: ids de quem já pagou neste mês; `pendentes`: ids de quem tem cobrança em aberto.
// O vencimento sai do dia combinado com o aluno (ou daqui a 5 dias) e a referência do mês dele. Vale a exceção do aluno na regra `cobranca.sugerirMes`.
function sugerirCobrancas({ alunos, pagosNoMes, pendentes, hoje, treinador }) {
  const lista = [];
  for (const a of alunos || []) {
    if (a.status !== 'ativo' || !(a.mensalidade_valor > 0) || a.cobranca_auto || (a.intervalo_meses || 1) > 1) continue;
    if (pagosNoMes.has(a.id) || pendentes.has(a.id)) continue;
    if (!efetivas(treinador || {}, a).cobranca.sugerirMes) continue;
    const data = a.dia_vencimento ? proximoVencimento(hoje, a.dia_vencimento) : somarDias(hoje, 5);
    lista.push({ alunoId: a.id, alunoNome: a.nome, valor: a.mensalidade_valor, data, referencia: referenciaDe(data) });
  }
  lista.sort((x, y) => String(x.alunoNome).localeCompare(String(y.alunoNome), 'pt-BR'));
  return { itens: lista.slice(0, MAX_SUGESTOES), total: lista.length };
}

// Pode apagar esta cobrança? Só a que o personal criou à mão, ainda pendente, sem aviso do aluno e nos primeiros minutos.
function podeDesfazer(p, agora) {
  if (p.status !== 'pendente') return { ok: false, erro: 'Esta cobrança já foi paga. Para voltar atrás, use Reabrir.' };
  if (p.origem === 'auto') return { ok: false, erro: 'Cobrança automática não pode ser desfeita.' };
  if (p.aviso_pagamento_em) return { ok: false, erro: 'O aluno já avisou que pagou. Dê baixa ou reabra a cobrança.' };
  const criada = Date.parse(p.created_at);
  if (Number.isNaN(criada) || agora - criada > DESFAZER_MINUTOS * 60 * 1000) return { ok: false, erro: `O prazo para desfazer (${DESFAZER_MINUTOS} minutos) já passou.` };
  return { ok: true };
}

module.exports = { ultimasCobrancas, situacaoDaCobranca, sugerirCobrancas, podeDesfazer, proximoVencimento, referenciaDe, PRORROGAR_MAX_DIAS, DESFAZER_MINUTOS };
