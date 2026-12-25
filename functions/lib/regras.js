// Regras e combinados: o app dá a função, o personal decide o que vale para cada aluno.
//  - treinadores.regras: o padrão do personal. Sem escolha dele, vale o PADRAO daqui.
//  - alunos.regras: exceções por aluno. Chave ausente = o aluno segue o padrão do personal.
// A tolerância de atraso do padrão do personal continua na coluna treinadores.tolerancia_atraso_dias (já existia).
//
// Formato guardado:
// Por tipo de aluno (presencial, consultoria, avulso): treinadores.regras.porTipo[tipo] tem o mesmo formato de uma exceção de aluno e vale entre
// o padrão do personal e a exceção do aluno (a ordem é: exceção do aluno > regra do tipo > padrão do personal > padrão do app).
//   { aula: { podioAoAluno }, treino: { trocaExercicio }, bloqueio: { ativo, provisorio, toleranciaDias* }, falta: { ativo, avisoHoras, reporDias, semAviso },
//     agenda: { filaDeEspera }, testes: { classificacao }, cardio: { extra, zonasAluno }, cobranca: { vencendoDias }, atencao: { faltas, queda, checkin, faltasQtd, checkinDias, contato, contatoDias, saude, ciclo, cicloAderencia, checkinDiario, espera }, saude: { travar }, carga: { historicoMinimo, tetoSalto }, cuidado: { aniversario, retorno, parabens, mensal, reteste },
//     revisao: { ativa, aluno, janelaDias }, liberacao: { musculacao, corrida }, corrida: { progressao, distribuicao, ajuste },
//     movimento: { assinatura }, aceite: { ativo }, gamificacao*, automacoes*: { [id]: boolean } }          (* só no aluno; no personal a gamificação é a coluna própria)

const { REGRAS } = require('./automacoes');
const { tipoDe, TIPOS, automacaoSeAplica } = require('./tipo-aluno');

const AVISO_HORAS = [0, 2, 6, 12, 24, 48];
const REPOR_DIAS = [7, 14, 30, 60];
const SEM_AVISO = ['perde', 'repoe'];
const TOLERANCIA_MAX = 30;

// bloqueio.ativo vem ligado porque é o que o app já fazia; bloqueio.provisorio (quem avisa que pagou treina por até 48h até o personal conferir) vem ligado para ninguém pagante ficar trancado; falta e reposição é função nova e vem desligada.
const PADRAO = {
  bloqueio: { ativo: true, provisorio: true },
  falta: { ativo: false, avisoHoras: 12, reporDias: 14, semAviso: 'perde' },
};

// Avisos que o aluno recebe e que o personal pode ligar ou desligar aluno por aluno (os do próprio personal ficam de fora).
const AUTOMACOES_DO_ALUNO = REGRAS.filter((r) => r.grupo !== 'voce').map((r) => r.id);

// Grupos simples (liga/desliga ou uma escolha entre opções), iguais para o padrão do personal e a exceção do aluno.
//  - atencao: quais sinais colocam o aluno na lista Atenção e a partir de quando.
//  - cuidado: quais sugestões de aviso de cuidado aparecem (aniversário, volta depois de um tempo parado, parabéns, resumo do mês, reaplicar os testes).
//  - aceite: pedir que o aluno confirme os combinados no app.
//  - guarda: por quantos dias os vídeos enviados para correção ficam guardados antes de serem apagados.
const FALTAS_QTD = [2, 3, 4];
const CHECKIN_DIAS = [7, 14, 21, 30];
const CICLO_ADERENCIA = [50, 60, 70, 80];
const ESPERA_DIAS = [0, 2, 3, 5, 7]; // 0 = não separar quem já foi chamado
const INTERESSADO_DIAS = [0, 3, 5, 7, 14]; // 0 = não lembrar do interessado que não respondeu
const VENCENDO_DIAS = [3, 5, 7, 10]; // janela da cobrança "vencendo"
const CARGA_HISTORICO = [1, 2, 3];
const CARGA_TETO = [0, 10, 15, 20]; // 0 = sem teto
const GUARDA_DIAS = [30, 60, 90, 180];
const REVISAO_DIAS = [3, 7, 14]; // quantos dias uma sessão espera na fila de revisão do personal
const MODOS_LIBERACAO = ['sistema', 'personal', 'travas']; // quem libera a próxima semana de um plano (musculação e corrida)
const PROGRESSAO_CORRIDA = [5, 8, 10]; // teto de aumento do volume semanal da corrida, em %
const DISTRIBUICOES = ['polarizado', 'piramidal']; // como a intensidade se reparte nas semanas de corrida
const AJUSTES_CORRIDA = ['automatico', 'aprovar']; // o plano vivo muda sozinho ou espera o aval do personal
const MODOS_AUTO = ['perguntar', 'sozinho', 'desligado'];
const MODOS_TOQUE = ['perguntar', 'desligado'];
const ASSINATURAS_MOVIMENTO = ['firme', 'suave', 'vibrante']; // o jeito do app se mexer (src/lib/movimento.js); "firme" é o de sempre
const GRUPOS = {
  atencao: {
    faltas: { bool: true, padrao: true, erro: 'Sinal de faltas: informe ligado ou desligado.' },
    queda: { bool: true, padrao: true, erro: 'Sinal de queda de frequência: informe ligado ou desligado.' },
    checkin: { bool: true, padrao: true, erro: 'Sinal de check-in: informe ligado ou desligado.' },
    faltasQtd: { opcoes: FALTAS_QTD, padrao: 2, erro: 'Quantidade de faltas inválida.' },
    checkinDias: { opcoes: CHECKIN_DIAS, padrao: 14, erro: 'Prazo do check-in inválido.' },
    // Aluno sem nenhum contato (aviso do app, check-in, mensagem ou conversa registrada) há alguns dias. Vem desligado: é opcional.
    contato: { bool: true, padrao: false, erro: 'Sinal de falta de contato: informe ligado ou desligado.' },
    contatoDias: { opcoes: CHECKIN_DIAS, padrao: 7, erro: 'Prazo sem contato inválido.' },
    // Aluno com alerta no questionário de saúde (PAR-Q) e sem liberação médica registrada. Vem ligado (D6): é só um aviso na Atenção; travar a periodização é outra regra (saude.travar), que continua desligada.
    saude: { bool: true, padrao: true, erro: 'Sinal de saúde pendente: informe ligado ou desligado.' },
    // Ciclo da periodização que terminou: o app calcula a aderência e já sugere se o próximo ciclo progride ou recomeça mais leve.
    ciclo: { bool: true, padrao: true, erro: 'Sinal de ciclo terminado: informe ligado ou desligado.' },
    cicloAderencia: { opcoes: CICLO_ADERENCIA, padrao: 70, erro: 'Aderência mínima para progredir inválida.' },
    // Check-in diário (energia, sono, humor e dor) dos últimos 7 dias com sinal de alerta: sono ou energia baixos, queda em relação à semana anterior ou dor repetida.
    checkinDiario: { bool: true, padrao: true, erro: 'Sinal de check-in diário: informe ligado ou desligado.' },
    // Depois de chamar o aluno por faltas, sumiço, queda, check-in ou falta de contato, ele sai da frente por alguns dias ("aguardando retorno") e volta se não responder.
    espera: { opcoes: ESPERA_DIAS, padrao: 3, erro: 'Dias de espera depois de chamar o aluno inválidos.' },
    // Quem pediu para treinar pela página e foi chamado, mas não virou aluno nem foi descartado: volta para a Atenção depois de alguns dias, para você retomar ou encerrar.
    interessado: { opcoes: INTERESSADO_DIAS, padrao: 5, erro: 'Prazo para retomar o interessado inválido.' },
  },
  cuidado: {
    aniversario: { bool: true, padrao: true, erro: 'Aniversário: informe ligado ou desligado.' },
    retorno: { bool: true, padrao: true, erro: 'Volta depois de um tempo parado: informe ligado ou desligado.' },
    parabens: { bool: true, padrao: true, erro: 'Parabéns pela evolução: informe ligado ou desligado.' },
    mensal: { bool: true, padrao: true, erro: 'Resumo do mês: informe ligado ou desligado.' },
    reteste: { bool: true, padrao: true, erro: 'Hora de reaplicar os testes: informe ligado ou desligado.' },
  },
  aceite: {
    ativo: { bool: true, padrao: false, erro: 'Aceite dos combinados: informe ligado ou desligado.' },
  },
  guarda: {
    videosDias: { opcoes: GUARDA_DIAS, padrao: 90, erro: 'Prazo de guarda dos vídeos inválido.' },
  },
  // Vender aula avulsa e pacote de aulas: função do personal, vem ligada. Desligada, o Vender continua no + e na busca, apagado, com o caminho para ligar.
  vendas: {
    ativo: { bool: true, padrao: true, erro: 'Vender aulas e pacotes: informe ligado ou desligado.' },
  },
  // Treino: o aluno pode trocar sozinho o exercício de hoje por outro do mesmo músculo (só hoje; o programa não muda).
  treino: {
    trocaExercicio: { bool: true, padrao: false, erro: 'Troca de exercício pelo aluno: informe ligado ou desligado.' },
  },
  // Cadastro do aluno pela tela de login (código do personal): se o aluno novo espera a aprovação, e se o código geral aceita cadastros.
  cadastro: {
    aprovacao: { bool: true, padrao: true, erro: 'Aprovação de aluno novo: informe ligado ou desligado.' },
    codigoAtivo: { bool: true, padrao: true, erro: 'Código de cadastro: informe ligado ou desligado.' },
    // Depois do termo de saúde, o aluno novo responde o diagnóstico de treino (objetivo, experiência, tempo, local, cuidados). Desligado, ele não é pedido no cadastro.
    diagnostico: { bool: true, padrao: true, erro: 'Pedir o diagnóstico ao aluno novo: informe ligado ou desligado.' },
  },
  // Evento com vagas: quem chega com a turma cheia entra na lista de espera (e é promovido quando alguém desiste). Desligada, o aluno recebe "turma cheia".
  agenda: {
    filaDeEspera: { bool: true, padrao: true, erro: 'Lista de espera dos eventos: informe ligado ou desligado.' },
  },
  // Aumento de carga sugerido pelo app: quantos treinos com o exercício antes de sugerir subir (1 = como sempre foi) e o teto
  // do salto em % da carga atual (0 = sem teto). Servem aos dois lugares onde a sugestão aparece: o aluno no treino e os Ajustes do personal.
  carga: {
    historicoMinimo: { opcoes: CARGA_HISTORICO, padrao: 1, erro: 'Treinos antes de sugerir aumento de carga inválido.' },
    tetoSalto: { opcoes: CARGA_TETO, padrao: 0, erro: 'Teto do aumento de carga inválido.' },
  },
  // Saúde: com alerta no PAR-Q e sem liberação médica registrada na ficha do aluno, o personal só monta periodização depois de registrar a liberação.
  // Desligado, o app apenas avisa.
  saude: {
    travar: { bool: true, padrao: false, erro: 'Exigir liberação médica para periodizar: informe ligado ou desligado.' },
  },
  // Testes físicos: o aluno vê onde o resultado dele cai nas tabelas oficiais de referência (só nos testes que têm tabela publicada).
  testes: {
    classificacao: { bool: true, padrao: true, erro: 'Classificação dos testes para o aluno: informe ligado ou desligado.' },
    // Testes sugeridos pela anamnese: o app indica ao personal quais testes valem para o aluno (e por quê). Desligado, a sugestão some e nada é pedido.
    sugerir: { bool: true, padrao: true, erro: 'Testes sugeridos pela anamnese: informe ligado ou desligado.' },
    // Aluno de consultoria online: o pedido dos testes que ele faz sozinho em segurança sai sozinho assim que ele responde a anamnese.
    // Desligado, o pedido fica esperando o seu toque em Enviar.
    pedirAuto: { bool: true, padrao: true, erro: 'Pedir os testes sozinho ao aluno online: informe ligado ou desligado.' },
  },
  // Cobrança: quantos dias antes do vencimento uma cobrança passa a aparecer como "vencendo" no Financeiro, e se o Financeiro lista quem ainda falta cobrar.
  cobranca: {
    vencendoDias: { opcoes: VENCENDO_DIAS, padrao: 7, erro: 'Janela da cobrança vencendo inválida.' },
    // "Falta cobrar este mês": o Financeiro lista quem tem mensalidade combinada e ainda não foi cobrado, com cobrança em um toque (e Desfazer).
    sugerirMes: { bool: true, padrao: true, erro: 'Lista de quem falta cobrar: informe ligado ou desligado.' },
  },
  // Cardio extra: o aluno treina cardio por conta própria (menu Cardio, com bracelete). Conta nos dias seguidos e o personal é avisado
  // (aviso escolhido em Avisos e automações). Desligado, o menu some para o aluno e o servidor não grava cardio avulso dele.
  cardio: {
    extra: { bool: true, padrao: true, erro: 'Cardio extra do aluno: informe ligado ou desligado.' },
    // Zonas de corrida (ritmo e FC) e VO2 máx. estimado: o aluno vê as dele no Cardio, nos treinos e nos testes. Desligado, só o personal vê.
    zonasAluno: { bool: true, padrao: true, erro: 'Zonas de corrida para o aluno: informe ligado ou desligado.' },
  },
  // Assistente: o que o sistema deixa pronto para o personal (lib/assistente.js). Cada ação: "perguntar" (aparece em O que o sistema preparou,
  // com o botão), "sozinho" (só nas mensagens e dicas, que são comunicação de baixo risco: o app envia e avisa o personal) ou "desligado".
  // Agenda e renovação de ciclo sempre esperam o toque do personal.
  assistente: {
    acolhimento: { opcoes: MODOS_AUTO, padrao: 'perguntar', erro: 'Acolhimento do aluno novo: escolha perguntar, fazer sozinho ou desligado.' },
    abandono: { opcoes: MODOS_AUTO, padrao: 'perguntar', erro: 'Risco de abandono: escolha perguntar, fazer sozinho ou desligado.' },
    marco: { opcoes: MODOS_AUTO, padrao: 'perguntar', erro: 'Marcos da meta: escolha perguntar, fazer sozinho ou desligado.' },
    dicas: { opcoes: MODOS_AUTO, padrao: 'desligado', erro: 'Dicas pelo diagnóstico: escolha perguntar, fazer sozinho ou desligado.' },
    agenda: { opcoes: MODOS_TOQUE, padrao: 'perguntar', erro: 'Encaixe na agenda: escolha perguntar ou desligado.' },
    renovar: { opcoes: MODOS_TOQUE, padrao: 'perguntar', erro: 'Renovar o ciclo: escolha perguntar ou desligado.' },
  },
  // Movimento do app: a assinatura de como o app responde (entradas, mola das conquistas, vibração). O personal escolhe para todos e abre exceção por aluno.
  movimento: {
    assinatura: { opcoes: ASSINATURAS_MOVIMENTO, padrao: 'firme', erro: 'Assinatura de movimento inválida: escolha firme, suave ou vibrante.' },
  },
  // Treino revisado: o aluno treina e a sessão aparece para o personal, que abre ou marca "revisei" em um toque. `aluno`: o aluno vê "Visto pelo seu personal".
  revisao: {
    ativa: { bool: true, padrao: true, erro: 'Revisão de treinos: informe ligado ou desligado.' },
    aluno: { bool: true, padrao: true, erro: 'Mostrar ao aluno que o treino foi visto: informe ligado ou desligado.' },
    janelaDias: { opcoes: REVISAO_DIAS, padrao: 7, erro: 'Prazo da fila de revisão inválido.' },
  },
  // Liberação das semanas de um plano novo: "sistema" libera sozinho como o plano já fazia; "personal" só abre a próxima semana quando você liberar;
  // "travas" libera sozinho, mas segura (e avisa você) em semana de pico ou de prova, com dor relatada ou com o treino pesado demais duas vezes seguidas.
  liberacao: {
    musculacao: { opcoes: MODOS_LIBERACAO, padrao: 'sistema', erro: 'Liberação das semanas da musculação inválida.' },
    corrida: { opcoes: MODOS_LIBERACAO, padrao: 'travas', erro: 'Liberação das semanas da corrida inválida.' },
  },
  // Plano de corrida: aumento máximo do volume por semana, distribuição da intensidade e se o plano vivo muda sozinho ou espera o seu aval.
  corrida: {
    progressao: { opcoes: PROGRESSAO_CORRIDA, padrao: 8, erro: 'Progressão semanal da corrida inválida.' },
    distribuicao: { opcoes: DISTRIBUICOES, padrao: 'polarizado', erro: 'Distribuição de intensidade da corrida inválida.' },
    ajuste: { opcoes: AJUSTES_CORRIDA, padrao: 'aprovar', erro: 'Ajuste do plano de corrida inválido.' },
  },
  // Fim da aula ao vivo: o aluno vê o pódio da turma (primeiro nome, foto e XP dos três primeiros) além da própria posição.
  aula: {
    podioAoAluno: { bool: true, padrao: false, erro: 'Pódio da aula para o aluno: informe ligado ou desligado.' },
  },
};
const valorValido = (def, v) => (def.bool ? typeof v === 'boolean' : def.opcoes.includes(v));
// Regras que só existem no padrão do personal (não há exceção por aluno).
const SO_DO_PERSONAL = new Set(['vendas']);
const PADRAO_GRUPOS = Object.fromEntries(Object.entries(GRUPOS).map(([g, campos]) => [g, Object.fromEntries(Object.entries(campos).map(([k, d]) => [k, d.padrao]))]));

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const primeiro = (...vals) => vals.find((v) => v !== undefined && v !== null);
const ehBool = (v) => typeof v === 'boolean';
const ehTolerancia = (v) => Number.isInteger(v) && v >= 0 && v <= TOLERANCIA_MAX;

// Sobrepõe a regra do tipo ao padrão do personal, grupo a grupo (o que o tipo não diz, segue o padrão do personal).
function sobreporTipo(t, camada) {
  const c = obj(camada);
  const saida = { ...t };
  for (const [k, v] of Object.entries(c)) {
    if (k === 'automacoes' || k === 'gamificacao') continue;
    saida[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...obj(t[k]), ...v } : v;
  }
  return saida;
}

// Regras que valem de fato para um aluno: o que ele tem de exceção, senão a regra do tipo dele, senão o padrão do personal, senão o padrão do app.
function efetivas(treinador, aluno) {
  const geral = obj(treinador && treinador.regras);
  const camadaDoTipo = obj(obj(geral.porTipo)[tipoDe(aluno)]);
  const t = sobreporTipo(geral, camadaDoTipo);
  const a = obj(aluno && aluno.regras);
  const tb = obj(t.bloqueio);
  const ab = obj(a.bloqueio);
  const tf = obj(t.falta);
  const af = obj(a.falta);
  const tolPersonal = ehTolerancia(tb.toleranciaDias) && ehTolerancia(camadaDoTipo.bloqueio && camadaDoTipo.bloqueio.toleranciaDias) ? tb.toleranciaDias : treinador && ehTolerancia(Number(treinador.tolerancia_atraso_dias)) ? Number(treinador.tolerancia_atraso_dias) : 0;
  const escolher = (chave, valido, padrao) => {
    const v = primeiro(valido(af[chave]) ? af[chave] : null, valido(tf[chave]) ? tf[chave] : null);
    return v === null || v === undefined ? padrao : v;
  };
  const automacoes = {};
  for (const [id, v] of Object.entries(obj(a.automacoes))) if (AUTOMACOES_DO_ALUNO.includes(id) && ehBool(v)) automacoes[id] = v;

  const ef = {
    bloqueio: {
      ativo: primeiro(ehBool(ab.ativo) ? ab.ativo : null, ehBool(tb.ativo) ? tb.ativo : null, PADRAO.bloqueio.ativo),
      toleranciaDias: ehTolerancia(ab.toleranciaDias) ? ab.toleranciaDias : tolPersonal,
      provisorio: primeiro(ehBool(ab.provisorio) ? ab.provisorio : null, ehBool(tb.provisorio) ? tb.provisorio : null, PADRAO.bloqueio.provisorio),
    },
    falta: {
      ativo: primeiro(ehBool(af.ativo) ? af.ativo : null, ehBool(tf.ativo) ? tf.ativo : null, PADRAO.falta.ativo),
      avisoHoras: escolher('avisoHoras', (v) => AVISO_HORAS.includes(v), PADRAO.falta.avisoHoras),
      reporDias: escolher('reporDias', (v) => REPOR_DIAS.includes(v), PADRAO.falta.reporDias),
      semAviso: escolher('semAviso', (v) => SEM_AVISO.includes(v), PADRAO.falta.semAviso),
    },
    gamificacao: primeiro(ehBool(a.gamificacao) ? a.gamificacao : null, ehBool(camadaDoTipo.gamificacao) ? camadaDoTipo.gamificacao : null, treinador ? treinador.gamificacao !== false : true),
    automacoes, // só as exceções deste aluno; o resto segue o que o personal escolheu em Automações
  };
  for (const [g, campos] of Object.entries(GRUPOS)) {
    const tg = obj(t[g]);
    const ag = SO_DO_PERSONAL.has(g) ? {} : obj(a[g]); // o que é do negócio do personal não tem exceção por aluno
    ef[g] = {};
    for (const [k, def] of Object.entries(campos)) {
      ef[g][k] = valorValido(def, ag[k]) ? ag[k] : valorValido(def, tg[k]) ? tg[k] : def.padrao;
    }
  }
  ef.personalizado = {
    bloqueio: ehBool(ab.ativo) || ehBool(ab.provisorio) || ehTolerancia(ab.toleranciaDias),
    falta: Object.keys(af).some((k) => af[k] !== undefined && af[k] !== null),
    gamificacao: ehBool(a.gamificacao),
    automacoes: Object.keys(automacoes),
  };
  for (const [g, campos] of Object.entries(GRUPOS)) if (!SO_DO_PERSONAL.has(g)) ef.personalizado[g] = Object.keys(campos).some((k) => valorValido(campos[k], obj(a[g])[k]));
  return ef;
}

// Uma automação para este aluno: o que não se aplica ao tipo dele fica desligado; senão a exceção dele, senão a regra do tipo
// (`regrasDoPersonal.porTipo`, quando quem chama passa), senão o que o personal escolheu (`padraoDoPersonal`).
function automacaoDoAluno(aluno, id, padraoDoPersonal, regrasDoPersonal) {
  if (aluno && aluno.tipo && !automacaoSeAplica(aluno.tipo, id)) return false;
  const v = obj(obj(aluno && aluno.regras).automacoes)[id];
  if (ehBool(v)) return v;
  const doTipo = obj(obj(obj(obj(regrasDoPersonal).porTipo)[tipoDe(aluno)]).automacoes)[id];
  return ehBool(doTipo) ? doTipo : padraoDoPersonal;
}

// Valida e junta o que o personal mandou no padrão dele. Devolve { valor } ou { erro }.
function validarDoPersonal(atual, body) {
  const novo = { ...obj(atual) };
  const b = obj(body);
  if (b.bloqueio !== undefined) {
    const x = obj(b.bloqueio);
    if (x.ativo !== undefined && !ehBool(x.ativo)) return { erro: 'Bloqueio: informe ligado ou desligado.' };
    if (x.provisorio !== undefined && !ehBool(x.provisorio)) return { erro: 'Liberação provisória: informe ligada ou desligada.' };
    novo.bloqueio = { ...obj(novo.bloqueio), ...(x.ativo !== undefined ? { ativo: x.ativo } : {}), ...(x.provisorio !== undefined ? { provisorio: x.provisorio } : {}) };
  }
  if (b.falta !== undefined) {
    const r = lerFalta(b.falta, false);
    if (r.erro) return r;
    novo.falta = { ...obj(novo.falta), ...r.valor };
  }
  for (const g of Object.keys(GRUPOS)) {
    if (b[g] === undefined) continue;
    const r = lerGrupo(g, b[g], false);
    if (r.erro) return r;
    novo[g] = { ...obj(novo[g]), ...r.valor };
  }
  // Regras por tipo: cada tipo recebe um objeto no formato de exceção de aluno (null devolve a regra ao padrão do personal).
  if (b.porTipo !== undefined) {
    const x = obj(b.porTipo);
    const porTipo = { ...obj(novo.porTipo) };
    for (const [tipo, corpo] of Object.entries(x)) {
      if (!TIPOS.includes(tipo)) return { erro: 'Tipo de aluno inválido.' };
      const r = corpo === null ? { valor: {} } : validarDoAluno(porTipo[tipo], corpo);
      if (r.erro) return r;
      if (Object.keys(r.valor).length) porTipo[tipo] = r.valor;
      else delete porTipo[tipo];
    }
    if (Object.keys(porTipo).length) novo.porTipo = porTipo;
    else delete novo.porTipo;
  }
  return { valor: novo };
}

// Lê os campos enviados de um grupo simples. Com `permitirNulo`, null devolve a regra ao padrão.
function lerGrupo(grupo, bruto, permitirNulo) {
  const x = obj(bruto);
  const saida = {};
  for (const [k, def] of Object.entries(GRUPOS[grupo])) {
    if (x[k] === undefined) continue;
    if (x[k] === null && permitirNulo) saida[k] = null;
    else if (valorValido(def, x[k])) saida[k] = x[k];
    else return { erro: def.erro };
  }
  return { valor: saida };
}

function lerFalta(f, permitirNulo) {
  const x = obj(f);
  const saida = {};
  const campo = (chave, valido, msg) => {
    if (x[chave] === undefined) return null;
    if (x[chave] === null && permitirNulo) {
      saida[chave] = null;
      return null;
    }
    if (!valido(x[chave])) return msg;
    saida[chave] = x[chave];
    return null;
  };
  const erro =
    campo('ativo', ehBool, 'Falta e reposição: informe ligado ou desligado.') ||
    campo('avisoHoras', (v) => AVISO_HORAS.includes(v), 'Antecedência do aviso inválida.') ||
    campo('reporDias', (v) => REPOR_DIAS.includes(v), 'Prazo da reposição inválido.') ||
    campo('semAviso', (v) => SEM_AVISO.includes(v), 'Escolha o que acontece quando o aluno avisa tarde.');
  return erro ? { erro } : { valor: saida };
}

// Exceções de um aluno. `null` em uma chave devolve aquela regra ao padrão do personal; `restaurar: true` limpa tudo.
function validarDoAluno(atual, body) {
  const b = obj(body);
  if (b.restaurar === true) return { valor: {} };
  const novo = { ...obj(atual) };
  const limpar = (grupo, chaves) => {
    const g = { ...obj(novo[grupo]) };
    for (const k of chaves) if (g[k] === null || g[k] === undefined) delete g[k];
    if (Object.keys(g).length) novo[grupo] = g;
    else delete novo[grupo];
  };

  if (b.bloqueio !== undefined) {
    const x = obj(b.bloqueio);
    const g = { ...obj(novo.bloqueio) };
    if (x.ativo !== undefined) {
      if (x.ativo !== null && !ehBool(x.ativo)) return { erro: 'Bloqueio: informe ligado, desligado ou o padrão.' };
      g.ativo = x.ativo;
    }
    if (x.provisorio !== undefined) {
      if (x.provisorio !== null && !ehBool(x.provisorio)) return { erro: 'Liberação provisória: informe ligada, desligada ou o padrão.' };
      g.provisorio = x.provisorio;
    }
    if (x.toleranciaDias !== undefined) {
      if (x.toleranciaDias !== null && !ehTolerancia(x.toleranciaDias)) return { erro: `A tolerância deve ficar entre 0 e ${TOLERANCIA_MAX} dias.` };
      g.toleranciaDias = x.toleranciaDias;
    }
    novo.bloqueio = g;
    limpar('bloqueio', ['ativo', 'provisorio', 'toleranciaDias']);
  }
  if (b.falta !== undefined) {
    const r = lerFalta(b.falta, true);
    if (r.erro) return r;
    novo.falta = { ...obj(novo.falta), ...r.valor };
    limpar('falta', ['ativo', 'avisoHoras', 'reporDias', 'semAviso']);
  }
  for (const g of Object.keys(GRUPOS)) {
    if (b[g] === undefined || SO_DO_PERSONAL.has(g)) continue;
    const r = lerGrupo(g, b[g], true);
    if (r.erro) return r;
    novo[g] = { ...obj(novo[g]), ...r.valor };
    limpar(g, Object.keys(GRUPOS[g]));
  }
  if (b.gamificacao !== undefined) {
    if (b.gamificacao === null) delete novo.gamificacao;
    else if (ehBool(b.gamificacao)) novo.gamificacao = b.gamificacao;
    else return { erro: 'Níveis e conquistas: informe ligado, desligado ou o padrão.' };
  }
  if (b.automacoes !== undefined) {
    const x = obj(b.automacoes);
    const g = { ...obj(novo.automacoes) };
    for (const [id, v] of Object.entries(x)) {
      if (!AUTOMACOES_DO_ALUNO.includes(id)) return { erro: 'Aviso automático inválido.' };
      if (v === null) delete g[id];
      else if (ehBool(v)) g[id] = v;
      else return { erro: 'Aviso automático: informe ligado, desligado ou o padrão.' };
    }
    if (Object.keys(g).length) novo.automacoes = g;
    else delete novo.automacoes;
  }
  return { valor: novo };
}

const horasTexto = (h) => (h <= 0 ? 'antes do horário marcado' : h % 24 === 0 ? `${h / 24} ${h === 24 ? 'dia' : 'dias'} antes` : `${h} horas antes`);

// O que o aluno enxerga: só as regras que estão valendo para ele, em português simples. O que não se aplica ao tipo dele não aparece:
// avulso não tem mensalidade; consultoria não tem falta e reposição (a não ser que o personal use a regra só numa aula avulsa, que o aluno vê na própria aula).
function combinados(ef, tipo) {
  const lista = [];
  const t = tipo ? tipoDe({ tipo }) : 'presencial';
  if (ef.bloqueio.ativo && t !== 'avulso') {
    const t = ef.bloqueio.toleranciaDias;
    lista.push({
      id: 'bloqueio',
      titulo: 'Mensalidade',
      texto: (t > 0
        ? `Se a mensalidade passar do vencimento, você tem ${t} ${t === 1 ? 'dia' : 'dias'} de tolerância. Depois disso o treino fica pausado até o pagamento ser confirmado.`
        : 'Se a mensalidade passar do vencimento, o treino fica pausado até o pagamento ser confirmado.') + (ef.bloqueio.provisorio ? ' Se você avisar que pagou, o treino fica liberado por 2 dias até seu personal conferir.' : ''),
    });
  }
  if (ef.falta.ativo && t !== 'consultoria') {
    const f = ef.falta;
    lista.push({
      id: 'falta',
      titulo: 'Faltas e reposição',
      texto: `Se não puder ir, avise pelo app ${horasTexto(f.avisoHoras)}: a aula vira reposição, e você marca com seu personal em até ${f.reporDias} dias. ${
        f.semAviso === 'repoe' ? 'Avisando em cima da hora, seu personal ainda combina uma reposição com você.' : 'Avisando em cima da hora ou faltando sem avisar, a aula é considerada dada.'
      }`,
    });
  }
  return lista;
}

// Impressão digital do texto dos combinados: se o personal mudar uma regra, o aceite anterior deixa de valer.
function hashCombinados(lista) {
  return require('crypto').createHash('sha1').update(JSON.stringify((lista || []).map((c) => [c.id, c.texto]))).digest('hex').slice(0, 16);
}

// Aceite dos combinados: o personal pede (aceite.ativo) e o aluno confirma. Mudou uma regra, o aceite antigo deixa de valer.
function situacaoAceite(ef, aluno) {
  const lista = combinados(ef, aluno && aluno.tipo);
  const hash = hashCombinados(lista);
  const exigido = !!(ef.aceite && ef.aceite.ativo) && lista.length > 0;
  const ac = obj(aluno && aluno.combinados_aceite);
  const aceito = !!ac.em && ac.hash === hash;
  return { exigido, hash, aceito, pendente: exigido && !aceito, em: ac.em || null, desatualizado: !!ac.em && !aceito };
}

module.exports = { situacaoAceite, hashCombinados, GRUPOS, PADRAO_GRUPOS, FALTAS_QTD, CHECKIN_DIAS, GUARDA_DIAS, PADRAO, AVISO_HORAS, REPOR_DIAS, SEM_AVISO, TOLERANCIA_MAX, AUTOMACOES_DO_ALUNO, efetivas, automacaoDoAluno, validarDoPersonal, validarDoAluno, combinados };
