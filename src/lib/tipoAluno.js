// Tipo do aluno: a regra estrutural de como o personal atende cada pessoa (decisão do dono, 24/12/2026).
//   presencial   treina com o personal em horário combinado: presença, falta, reposição e mensalidade presencial.
//   consultoria  treina por conta, com plano e acompanhamento do personal: sessões (chamada), adesão, vídeos e evolução. Sem presença,
//                sem falta presencial, sem reposição de aula. Se comprar uma aula avulsa, SÓ aquela aula segue a lógica presencial.
//   avulso       compra aula ou pacote quando precisa, sem mensalidade: só o saldo e a validade importam. Presença só na aula contratada.
// Cada aluno tem UM tipo principal, que nasce no cadastro ou convite e o personal pode mudar (o histórico fica guardado).
// ESPELHO de functions/lib/tipo-aluno.js (o servidor decide; a tela só mostra). functions/test/paridade-front.test.js confere que são iguais.

const TIPOS = ['presencial', 'consultoria', 'avulso'];
const TIPO_PADRAO = 'presencial';
const ROTULOS = { presencial: 'Presencial', consultoria: 'Consultoria', avulso: 'Avulso' };

const tipoValido = (t) => TIPOS.includes(t);
// Aluno antigo ou dado estranho: segue como presencial (era assim que o app tratava).
const tipoDe = (aluno) => (aluno && tipoValido(aluno.tipo) ? aluno.tipo : TIPO_PADRAO);

// ---- Agenda: três compromissos distintos, cada um com a sua regra de falta, reposição e cobrança ----
//   presencial   atendimento marcado de aluno presencial (série semanal ou avulso): falta e reposição pela regra do aluno.
//   sessao       sessão de consultoria (chamada, revisão do plano): faltar é remarcar; não gera crédito de reposição nem conta como falta.
//   aula_avulsa  aula comprada à parte: segue a lógica presencial só para ela, seja qual for o tipo do aluno.
const MODOS = ['presencial', 'sessao', 'aula_avulsa'];

// Como um item da agenda se comporta para este aluno. Itens sem regra de falta (evento, avaliação, aula em turma) devolvem null.
function modoDoCompromisso(tipoAluno, tipoAgenda) {
  const tipo = tipoValido(tipoAluno) ? tipoAluno : TIPO_PADRAO;
  if (tipoAgenda === 'sessao') return 'sessao';
  if (tipoAgenda === 'aula') return 'aula_avulsa';
  if (tipoAgenda === 'atendimento' || tipoAgenda === undefined || tipoAgenda === null) {
    // Um atendimento fixo de quem é de consultoria (dado antigo) conta como sessão; o de presencial e de avulso é presencial.
    return tipo === 'consultoria' ? 'sessao' : 'presencial';
  }
  return null;
}

// Falta com crédito de reposição só existe onde a lógica é presencial.
const modoTemReposicao = (modo) => modo === 'presencial' || modo === 'aula_avulsa';

// Que tipo de compromisso o personal pode marcar para o aluno (o botão + e a agenda mostram só estes).
const COMPROMISSOS_DO_TIPO = {
  presencial: ['atendimento', 'aula', 'avaliacao'],
  consultoria: ['sessao', 'aula', 'avaliacao'],
  avulso: ['aula', 'avaliacao'],
};
const compromissosDoTipo = (tipo) => COMPROMISSOS_DO_TIPO[tipoValido(tipo) ? tipo : TIPO_PADRAO];

// ---- Presença ("Cheguei" e marcação do personal) ----
// Presencial: sempre. Consultoria e avulso: só no dia de uma aula contratada (`aulaContratadaNoDia`).
const presencaLivre = (tipo) => tipoDe({ tipo }) === 'presencial';

// ---- Lista Atenção (retenção): quais sinais fazem sentido para cada tipo ----
//   faltas       só presencial (consultoria e avulso não têm aula fixa para faltar).
//   sumiu/queda  quem treina por conta (presencial e consultoria); avulso compra quando precisa: não "some".
//   sem_treino   idem (avulso não tem programa obrigatório).
//   saldo        saldo de aulas acabando ou pacote vencendo: avulso (e quem de outro tipo tem pacote).
const SINAIS = {
  presencial: ['convite_parado', 'sem_treino', 'sumiu', 'faltas', 'queda', 'reposicao', 'sem_checkin', 'sem_contato', 'ciclo', 'saude', 'checkin_diario', 'saldo'],
  consultoria: ['convite_parado', 'sem_treino', 'sumiu', 'queda', 'reposicao', 'sem_checkin', 'sem_contato', 'ciclo', 'saude', 'checkin_diario', 'saldo'],
  avulso: ['convite_parado', 'reposicao', 'sem_contato', 'saude', 'saldo'],
};
const sinalDoTipo = (tipo, sinal) => SINAIS[tipoValido(tipo) ? tipo : TIPO_PADRAO].includes(sinal);

// ---- Avisos automáticos que não se aplicam ao tipo ----
// O personal não pode ligar o que não faz sentido (ex.: lembrete de treino para quem compra aula avulsa).
const AUTOMACOES_QUE_NAO_SE_APLICAM = {
  presencial: [],
  consultoria: [],
  avulso: ['treino', 'bemestar', 'resumo', 'avaliacao', 'dicas', 'testes_lembrete', 'pagamento'],
};
const automacaoSeAplica = (tipo, id) => !AUTOMACOES_QUE_NAO_SE_APLICAM[tipoValido(tipo) ? tipo : TIPO_PADRAO].includes(id);

// ---- Mensalidade: dois produtos distintos, e o avulso não tem mensalidade ----
// Um plano recorrente do catálogo vale para `presencial`, `consultoria` ou `todos`. Aula avulsa e pacote são do tipo avulso, mas qualquer aluno pode comprá-los.
const PLANO_PARA = ['todos', 'presencial', 'consultoria'];
const planoParaValido = (v) => PLANO_PARA.includes(v);
function planoServeAoTipo(plano, tipoAluno) {
  if (!plano) return false;
  if (plano.tipo === 'aula' || plano.tipo === 'pacote') return true; // produto avulso: qualquer um compra
  const tipo = tipoValido(tipoAluno) ? tipoAluno : TIPO_PADRAO;
  if (tipo === 'avulso') return false; // sem mensalidade
  const para = planoParaValido(plano.para) ? plano.para : 'todos';
  return para === 'todos' || para === tipo;
}
const temMensalidade = (tipo) => tipoDe({ tipo }) !== 'avulso';

// ---- O que a ficha, o Hoje e o botão + oferecem para cada tipo ----
// Ação que não se aplica não aparece (ou aparece apagada com a razão). Os ids são os de navegacao.js.
const ACOES_DO_TIPO = {
  presenca: ['presencial'], // marcar presença e "atender agora"
  falta: ['presencial'], // registrar falta e reposição
  rotina: ['presencial'], // dias e horários fixos
  mensalidade: ['presencial', 'consultoria'],
  saldo: ['avulso'], // saldo e pacote em destaque
  sessao: ['consultoria'], // marcar sessão
};
const acaoDoTipo = (acao, tipo) => (ACOES_DO_TIPO[acao] || []).includes(tipoValido(tipo) ? tipo : TIPO_PADRAO);

const RAZOES = {
  presenca: 'Presença vale para aluno presencial ou no dia de uma aula avulsa contratada.',
  falta: 'Falta e reposição valem para aluno presencial ou para uma aula avulsa contratada.',
  rotina: 'Horários fixos valem para aluno presencial.',
  mensalidade: 'Aluno avulso paga por aula ou pacote, sem mensalidade.',
};

export {
  TIPOS,
  TIPO_PADRAO,
  ROTULOS,
  tipoValido,
  tipoDe,
  MODOS,
  modoDoCompromisso,
  modoTemReposicao,
  COMPROMISSOS_DO_TIPO,
  compromissosDoTipo,
  presencaLivre,
  SINAIS,
  sinalDoTipo,
  AUTOMACOES_QUE_NAO_SE_APLICAM,
  automacaoSeAplica,
  PLANO_PARA,
  planoParaValido,
  planoServeAoTipo,
  temMensalidade,
  ACOES_DO_TIPO,
  acaoDoTipo,
  RAZOES,
};
