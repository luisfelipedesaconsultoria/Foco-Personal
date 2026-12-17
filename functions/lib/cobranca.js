// Cobrança como decisão: cada cobrança pendente vem pronta para o personal decidir, sem ele montar a conta na cabeça.
//   grupo   atrasada (venceu) · vencendo (vence dentro da janela que ele escolheu, `cobranca.vencendoDias`) · adiante
//   acesso  quando o app pausa o treino do aluno por esta cobrança (regra de bloqueio + tolerância do aluno): já pausou, ou pausa em tal dia
//   cobradoHa  há quantos dias o personal cobrou o aluno pelo WhatsApp/ligação (o contato "pagamento" que ele registra ao cobrar)
// Prorrogar o vencimento é a decisão que sobra: empurra a data (e, com ela, o dia em que o app pausaria o aluno).

const { lerPaginas } = require('./atividade');
const { efetivas } = require('./regras');
const { somarDias, diasEntre } = require('./agenda');

const DIA_MS = 24 * 60 * 60 * 1000;
const JANELA_COBRADO_DIAS = 60;
const PRORROGAR_MAX_DIAS = 60;
const dia = (v) => String(v || '').slice(0, 10);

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

module.exports = { ultimasCobrancas, situacaoDaCobranca, PRORROGAR_MAX_DIAS };
