// Atenção em ciclo fechado: depois que o personal chama o aluno, a lista não repete o pedido por alguns dias ("aguardando
// retorno") e, se o aluno voltou a treinar, mostra isso ("voltou depois do seu contato"). Nada é guardado à parte: sai dos
// contatos que o personal já registra ao tocar em "Enviar aviso" (contatos.motivo = o sinal que ele estava atendendo).
//   aguardando  o personal chamou há menos de `atencao.espera` dias (escolha dele; 0 = não separar) por um sinal de engajamento
//   retorno     o aluno chamado nos últimos 14 dias treinou ou fez check-in depois do contato e o sinal pelo qual foi chamado não aparece mais
// Cobrança, reposição, ciclo, saúde, convite e "sem treino" não esperam resposta: têm outra saída (pagar, marcar, renovar...).

const { lerPaginas } = require('./atividade');
const { efetivas } = require('./regras');

const DIA_MS = 24 * 60 * 60 * 1000;
const ENGAJAMENTO = ['sumiu', 'faltas', 'queda', 'sem_checkin', 'sem_contato'];
const JANELA_CHAMADO_DIAS = 14;
const RETORNO_DIAS = 7;

// Último contato do personal por aluno, só dos que atenderam um sinal de engajamento: Map<alunoId, { em, motivo }>.
async function ultimosChamados(supabase, treinadorId, agora) {
  const desde = new Date(agora - JANELA_CHAMADO_DIAS * DIA_MS).toISOString();
  const linhas = await lerPaginas(() => supabase.from('contatos').select('aluno_id, motivo, created_at').eq('treinador_id', treinadorId).gte('created_at', desde));
  const mapa = new Map();
  for (const c of linhas) {
    const em = Date.parse(c.created_at);
    if (!ENGAJAMENTO.includes(c.motivo) || Number.isNaN(em)) continue;
    if (!mapa.has(c.aluno_id) || em > mapa.get(c.aluno_id).em) mapa.set(c.aluno_id, { em, motivo: c.motivo });
  }
  return mapa;
}

// Marca cada alerta de engajamento do aluno chamado: `chamadoDias` e, dentro do prazo de espera, `aguardando`.
function marcarEspera(alertas, { chamados, treinador, alunos, agora }) {
  const espera = new Map(alunos.map((a) => [a.id, efetivas(treinador, a).atencao.espera]));
  for (const al of alertas) {
    const c = chamados.get(al.alunoId);
    if (!c || !ENGAJAMENTO.includes(al.tipo)) continue;
    al.chamadoDias = Math.floor((agora - c.em) / DIA_MS);
    const dias = espera.get(al.alunoId);
    if (dias > 0 && agora - c.em < dias * DIA_MS) al.aguardando = true;
  }
}

// Alunos que voltaram depois do contato: [{ alunoId, nome, chamadoDias, voltouDias }], os que voltaram há menos tempo primeiro.
function retornosDe({ chamados, ultima, alertas, alunos, agora }) {
  const comSinal = new Set(alertas.map((a) => `${a.alunoId}|${a.tipo}`));
  const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
  const saida = [];
  for (const [alunoId, c] of chamados) {
    const volta = ultima[alunoId];
    if (!nomes.has(alunoId) || comSinal.has(`${alunoId}|${c.motivo}`) || !volta || volta <= c.em || agora - volta > RETORNO_DIAS * DIA_MS) continue;
    saida.push({ alunoId, nome: nomes.get(alunoId), chamadoDias: Math.floor((agora - c.em) / DIA_MS), voltouDias: Math.floor((agora - volta) / DIA_MS) });
  }
  return saida.sort((a, b) => a.voltouDias - b.voltouDias || String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
}

module.exports = { ultimosChamados, marcarEspera, retornosDe, ENGAJAMENTO };
