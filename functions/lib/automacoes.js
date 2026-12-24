// Automações de comunicação do personal: o que existe, o padrão de cada uma e os textos.
// A configuração fica em treinadores.automacoes (jsonb); o que falta usa o padrão daqui.
// Os "lembretes para quem sumiu" seguem na coluna lembretes_auto (job próprio, lembretes.js).

// Regras com liga/desliga. `padrao`: ligada ou não até o personal mexer.
// `grupo`: 'auto' = o app manda sozinho em horários (ao aluno) · 'evento' = aviso na hora ao aluno quando algo acontece ·
// 'voce' = push que chega para o próprio personal. Desligar uma regra corta só o PUSH: o aviso continua no feed/sino.
const REGRAS = [
  { grupo: 'auto', id: 'pagamento', nome: 'Lembretes de pagamento', descricao: 'Aviso 3 dias antes do vencimento, no dia, e 1 e 7 dias depois, enquanto a cobrança estiver pendente.', padrao: true },
  { grupo: 'auto', id: 'treino', nome: 'Lembrete do treino', descricao: 'Aviso no dia em que o aluno ainda não treinou e não bateu a meta da semana (no máximo 3 por semana).', padrao: false },
  { grupo: 'auto', id: 'bemestar', nome: 'Check-in da semana', descricao: 'Toda segunda-feira pergunta como foi a semana: sono, energia e humor, em 3 toques.', padrao: true },
  { grupo: 'auto', id: 'resumo', nome: 'Resumo da semana', descricao: 'Toda segunda-feira o aluno recebe quantos treinos fez, e você recebe o balanço dos seus alunos.', padrao: false },
  { grupo: 'auto', id: 'avaliacao', nome: 'Avaliação periódica', descricao: 'Pede ao aluno a avaliação no intervalo que você definir na ficha dele (mensal, quinzenal...).', padrao: true },
  { grupo: 'auto', id: 'dicas', nome: 'Dicas do personal', descricao: 'Nos dias que você escolher, cada aluno recebe uma dica sua, escolhida pelo nível e pelo objetivo dele. Ele lê todas em Conta > Dicas do seu personal.', padrao: false },
  { grupo: 'auto', id: 'testes_lembrete', nome: 'Lembrete dos testes pedidos', descricao: 'Se o aluno online não fez os testes pedidos, ele recebe um lembrete 3 e 7 dias depois (nunca mais que isso).', padrao: true },
  { grupo: 'auto', id: 'agenda_lembrete', nome: 'Lembrete do atendimento', descricao: 'Antes do horário de cada atendimento marcado, o aluno recebe um aviso para não esquecer.', padrao: true },

  { grupo: 'evento', id: 'testes_pedido', nome: 'Testes pedidos ao aluno', descricao: 'Quando o app ou você pede os testes de entrada ao aluno online, ele é avisado e abre o guia de cada teste.', padrao: true },
  { grupo: 'evento', id: 'agenda_marcou', nome: 'Atendimento marcado', descricao: 'Quando você marca um atendimento ou uma reposição com um aluno, ele é avisado na hora.', padrao: true },
  { grupo: 'evento', id: 'treino_novo', nome: 'Treino novo ou ajustado', descricao: 'Quando você monta ou muda o programa, o aluno recebe o aviso.', padrao: true },
  { grupo: 'evento', id: 'aula_ao_vivo', nome: 'Aula ao vivo começou', descricao: 'Quando você abre uma aula, os alunos são chamados para entrar.', padrao: true },
  { grupo: 'evento', id: 'pagamento_confirmado', nome: 'Pagamento confirmado', descricao: 'Quando você dá baixa numa mensalidade, o aluno recebe o "recebemos, obrigado".', padrao: true },
  { grupo: 'evento', id: 'avaliacao_evento', nome: 'Avaliação registrada ou comentada', descricao: 'O aluno é avisado quando você registra uma avaliação ou comenta a dele.', padrao: true },
  { grupo: 'evento', id: 'recado', nome: 'Vídeo para o aluno novo', descricao: 'Quando você publica um vídeo para o aluno, o aluno (ou todos) recebem o aviso.', padrao: true },
  { grupo: 'evento', id: 'correcao_respondida', nome: 'Correção de vídeo respondida', descricao: 'O aluno é avisado quando você responde o vídeo de técnica dele.', padrao: true },

  { grupo: 'voce', id: 't_testes_feitos', nome: 'Aluno fez os testes pedidos', descricao: 'O aluno registrou os testes que você ou o app pediram. Um toque abre a evolução dele.', padrao: true },
  { grupo: 'voce', id: 't_chegou', nome: 'Aluno chegou', descricao: 'Quando o aluno toca em "Cheguei" no app: você sabe que ele está aí e a presença do dia já fica marcada.', padrao: true },
  { grupo: 'voce', id: 't_falta', nome: 'Aluno vai faltar', descricao: 'Quando o aluno avisa pelo app que não vai a um atendimento (só para quem usa a regra de falta e reposição).', padrao: true },
  { grupo: 'voce', id: 't_dor', nome: 'Dor relatada no treino', descricao: 'Aviso imediato quando o aluno marca dor num exercício.', padrao: true },
  { grupo: 'voce', id: 't_pagamento_informado', nome: 'Aluno avisou que pagou', descricao: 'Para você conferir e dar baixa.', padrao: true },
  { grupo: 'voce', id: 't_mensagem', nome: 'Mensagem do aluno', descricao: '"Vou faltar", "estou com dor", dúvidas e recados do aluno.', padrao: true },
  { grupo: 'voce', id: 't_video', nome: 'Vídeo para corrigir', descricao: 'O aluno enviou um vídeo de técnica e espera sua resposta.', padrao: true },
  { grupo: 'voce', id: 't_checkin', nome: 'Check-in mensal respondido', descricao: 'O aluno respondeu o questionário do mês.', padrao: true },
  { grupo: 'voce', id: 't_avaliacao', nome: 'Avaliação feita pelo aluno', descricao: 'O aluno registrou uma avaliação ou fotos sozinho.', padrao: true },
  { grupo: 'voce', id: 't_resumo_dia', nome: 'Resumo da manhã', descricao: 'Todo dia às 7h: os atendimentos marcados e as cobranças que vencem hoje.', padrao: true },
  { grupo: 'voce', id: 't_aluno_cadastrou', nome: 'Aluno se cadastrou com seu código', descricao: 'Um aluno novo se cadastrou sozinho pelo código ou convite e, se a aprovação estiver ligada, espera você aprovar.', padrao: true },
  { grupo: 'voce', id: 't_diagnostico', nome: 'Aluno respondeu o diagnóstico', descricao: 'O aluno contou sobre objetivo, rotina e cuidados. Um toque no aviso abre a periodização já sugerida a partir das respostas.', padrao: true },
  { grupo: 'voce', id: 't_assistente', nome: 'O assistente enviou por você', descricao: 'Um resumo no dia em que o app mandou sozinho uma mensagem de acolhimento, retomada, marco da meta ou dica (só para as ações que você deixou em "Sozinho").', padrao: true },
  { grupo: 'voce', id: 't_interessado', nome: 'Novo contato pela sua página', descricao: 'Alguém preencheu o "Quero treinar" da sua página pública.', padrao: true },
  { grupo: 'voce', id: 't_cardio_extra', nome: 'Aluno fez cardio por conta', descricao: 'O aluno treinou cardio com o bracelete fora da aula (10 minutos ou mais): tempo, zona e se bateu a meta. Só chega se o cardio extra estiver liberado para ele.', padrao: true },
  { grupo: 'voce', id: 't_suporte', nome: 'Resposta do suporte', descricao: 'A administração respondeu ou resolveu um chamado seu. O aviso continua no sino mesmo com o push desligado.', padrao: true },
  { grupo: 'voce', id: 't_semana', nome: 'Semana esperando sua liberação', descricao: 'A próxima semana do plano está segurada (pico, prova, dor ou treino pesado demais) ou o plano de corrida sugere um reajuste. Um toque abre o aluno.', padrao: true },
  { grupo: 'voce', id: 't_treinou', nome: 'Aluno terminou um treino', descricao: 'Um aviso a cada treino concluído pelo aluno. Costuma ser muito aviso: por isso vem desligado.', padrao: false },
];

// Quanto tempo antes do atendimento o lembrete sai (minutos). O personal escolhe uma destas opções.
const ANTECEDENCIAS = [30, 60, 120];
const ANTECEDENCIA_PADRAO = 60;

// Dias da semana (0 = domingo ... 6 = sábado) em que as dicas do personal saem. Padrão: segunda, quarta e sexta.
const DIAS_DICAS_PADRAO = [1, 3, 5];
function diasDasDicas(salva) {
  const v = salva && typeof salva === 'object' && salva.dicas && Array.isArray(salva.dicas.dias) ? salva.dicas.dias : null;
  const limpo = v ? [...new Set(v.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b) : [];
  return limpo.length ? limpo : DIAS_DICAS_PADRAO;
}

// Textos padrão. Marcadores: {nome} (primeiro nome), {valor}, {data}, {dias}, {treinos}, {meta}, {treino}.
const TEXTOS = {
  pagamento_antes: { titulo: 'Mensalidade vence em breve', corpo: '{nome}, sua mensalidade de {valor} vence em {data}. Pague pelo Pix direto no app.' },
  pagamento_hoje: { titulo: 'Mensalidade vence hoje', corpo: '{nome}, sua mensalidade de {valor} vence hoje. Pague pelo Pix no app e avise que pagou.' },
  pagamento_atraso: { titulo: 'Mensalidade em atraso', corpo: '{nome}, sua mensalidade de {valor} venceu em {data}. Regularize pelo Pix no app para manter seu acesso.' },
  treino: { titulo: 'Hora do treino', corpo: '{nome}, hoje tem {treino}. Vamos manter a sequência?' },
  bemestar: { titulo: 'Como foi sua semana?', corpo: '{nome}, responda o check-in em 3 toques: sono, energia e humor.' },
  resumo: { titulo: 'Sua semana', corpo: '{nome}, semana passada você treinou {treinos} de {meta} dias. Vamos pra mais uma!' },
  avaliacao: { titulo: 'Hora de registrar sua avaliação', corpo: '{nome}, seu personal pediu uma nova avaliação para acompanhar sua evolução.' },
};

// Uma regra está ligada? Sem escolha do personal vale o padrão do catálogo. Regra desconhecida: ligada.
function regraAtiva(salva, id) {
  const r = REGRAS.find((x) => x.id === id);
  const s = salva && typeof salva === 'object' ? salva : {};
  if (typeof s[id]?.ativo === 'boolean') return s[id].ativo;
  return r ? r.padrao : true;
}

function antecedenciaMin(salva) {
  const v = salva && typeof salva === 'object' ? Number(salva.agenda_lembrete?.min) : NaN;
  return ANTECEDENCIAS.includes(v) ? v : ANTECEDENCIA_PADRAO;
}

function configuracao(salva) {
  const s = salva && typeof salva === 'object' ? salva : {};
  const ativo = {};
  for (const r of REGRAS) ativo[r.id] = typeof s[r.id]?.ativo === 'boolean' ? s[r.id].ativo : r.padrao;
  const textos = {};
  for (const [k, padrao] of Object.entries(TEXTOS)) {
    const t = s.textos && s.textos[k];
    textos[k] = { titulo: typeof t?.titulo === 'string' && t.titulo.trim() ? t.titulo : padrao.titulo, corpo: typeof t?.corpo === 'string' && t.corpo.trim() ? t.corpo : padrao.corpo };
  }
  return { ativo, textos, antecedenciaMin: antecedenciaMin(s), dicasDias: diasDasDicas(s) };
}

// Valida o que o personal mandou e devolve o jsonb a gravar (ou { erro }).
function validar(atual, body) {
  const novo = { ...(atual && typeof atual === 'object' ? atual : {}) };
  if (body.ativo !== undefined) {
    if (!body.ativo || typeof body.ativo !== 'object') return { erro: 'Formato inválido.' };
    for (const [id, v] of Object.entries(body.ativo)) {
      if (!REGRAS.some((r) => r.id === id) || typeof v !== 'boolean') return { erro: 'Automação inválida.' };
      novo[id] = { ...(novo[id] || {}), ativo: v };
    }
  }
  if (body.antecedenciaMin !== undefined) {
    if (!ANTECEDENCIAS.includes(Number(body.antecedenciaMin))) return { erro: 'Escolha 30 minutos, 1 hora ou 2 horas antes.' };
    novo.agenda_lembrete = { ...(novo.agenda_lembrete || {}), min: Number(body.antecedenciaMin) };
  }
  if (body.dicasDias !== undefined) {
    const dias = body.dicasDias;
    if (!Array.isArray(dias) || !dias.length || dias.length > 7 || dias.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return { erro: 'Escolha pelo menos um dia da semana para as dicas.' };
    novo.dicas = { ...(novo.dicas || {}), dias: [...new Set(dias)].sort((a, b) => a - b) };
  }
  if (body.textos !== undefined) {
    if (!body.textos || typeof body.textos !== 'object') return { erro: 'Formato inválido.' };
    novo.textos = { ...(novo.textos || {}) };
    for (const [k, t] of Object.entries(body.textos)) {
      if (!TEXTOS[k]) return { erro: 'Texto inválido.' };
      if (t === null) {
        delete novo.textos[k];
        continue;
      }
      const titulo = String(t?.titulo || '').trim();
      const corpo = String(t?.corpo || '').trim();
      if (!titulo || !corpo || titulo.length > 80 || corpo.length > 300) return { erro: 'O título (até 80) e a mensagem (até 300 caracteres) são obrigatórios.' };
      novo.textos[k] = { titulo, corpo };
    }
  }
  return { valor: novo };
}

const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const formatarValor = (centavos) => (centavos == null ? 'a combinar' : (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const formatarData = (iso) => String(iso).slice(0, 10).split('-').reverse().join('/');

// Preenche os marcadores do texto.
function montar(texto, dados) {
  const v = {
    nome: primeiroNome(dados.nome),
    valor: formatarValor(dados.valor),
    data: dados.data ? formatarData(dados.data) : '',
    dias: dados.dias ?? '',
    treinos: dados.treinos ?? '',
    meta: dados.meta ?? '',
    treino: dados.treino || 'treino',
  };
  const trocar = (s) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  return { titulo: trocar(texto.titulo), corpo: trocar(texto.corpo) };
}

module.exports = { REGRAS, TEXTOS, ANTECEDENCIAS, DIAS_DICAS_PADRAO, regraAtiva, antecedenciaMin, configuracao, validar, montar, primeiroNome, formatarValor };
