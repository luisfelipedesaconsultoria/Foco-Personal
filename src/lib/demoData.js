// Dados de demonstração — usados só quando não há Firebase configurado ou o
// usuário escolhe "Continuar em modo demonstração" no login. Nenhuma chamada
// de API acontece nesse modo.

export const demoTreinador = { id: "demo-treinador", logoUrl: null, planosPagamento: [{ id: "mensal", nome: "Mensal", valor: 14990, meses: 1, descricao: "" }, { id: "trimestral", nome: "Trimestral", valor: 39900, meses: 3, descricao: "" }, { id: "aula-avulsa", nome: "Aula avulsa", valor: 15000, meses: 1, descricao: "", tipo: "aula" }, { id: "pacote-aulas", nome: "Pacote de aulas", valor: 12000, meses: 1, descricao: "", tipo: "pacote", validadeDias: 90 }], nome: "Marcos Teixeira", marca: "Studio Vértice", brandColor: "rgb(var(--cor-marca))", vitrine: null, toleranciaAtrasoDias: 0, gamificacao: true, regras: { bloqueio: { ativo: true, toleranciaDias: 0 }, falta: { ativo: true, avisoHoras: 24, reporDias: 14, semAviso: "perde" } } };

export const demoAlunos = [
  { id: "demo-1", treinadorId: "demo-treinador", nome: "Rebeca Vaz", tipo: "consultoria", status: "ativo", nivel: "iniciante", objetivo: "emagrecimento", idade: 29, fcMaxAuto: 188, fcMaxEfetiva: 188, rotina: [{ dia: 2, hora: null }, { dia: 4, hora: null }, { dia: 6, hora: null }], pesoKg: 68, metaPesoKg: 90, genero: "feminino", diasSemTreinar: 0, comTreino: true, gamificacao: true, toleranciaAtrasoDias: 0, treinadorNome: "Marcos Teixeira" },
  { id: "demo-2", treinadorId: "demo-treinador", nome: "João Pedro", tipo: "presencial", status: "ativo", nivel: "avancado", objetivo: "hipertrofia", idade: 34, dataNascimento: "1992-04-18", fcMaxAuto: 184, fcMaxEfetiva: 184, rotina: [{ dia: 1, hora: "18:00" }, { dia: 3, hora: "18:00" }, { dia: 5, hora: "07:00" }], mensagensNaoLidas: 2, pesoKg: 82, genero: "masculino", diasSemTreinar: 9, comTreino: true },
  { id: "demo-3", treinadorId: "demo-treinador", nome: "Marina Costa", tipo: "consultoria", status: "ativo", idade: 26, pesoKg: 60, genero: "feminino", diasSemTreinar: null, comTreino: false },
  { id: "demo-4", treinadorId: "demo-treinador", nome: "Paulo Rocha", tipo: "presencial", status: "ativo", nivel: "intermediario", objetivo: "forca", idade: 41, pesoKg: 82, genero: "masculino", diasSemTreinar: 3, comTreino: true },
  { id: "demo-5", treinadorId: "demo-treinador", nome: "Sofia Lima", tipo: "avulso", status: "ativo", idade: 33, pesoKg: 64, genero: "feminino", diasSemTreinar: 4, comTreino: false, saldoAulas: 1, aulaHoje: true, email: "sofia@exemplo.com", telefone: "11955550000" },
];

demoAlunos[0].tags = ["vip", "manhã"];
demoAlunos[0].notaPrivada = "Já teve lesão no joelho direito — evitar agachamento profundo sem supervisão.";
demoAlunos[1].tags = ["tarde"];
demoAlunos[0].mensalidadeValor = 15000;
demoAlunos[0].diaVencimento = 10;
demoAlunos[0].cobrancaAuto = true;
demoAlunos[1].mensalidadeValor = 18000;
demoAlunos[1].diaVencimento = 12;
demoAlunos[0].resumo = { pagamento: { estado: "em_dia" }, avaliacao: { feita: true, ultimaEm: "2026-11-20", dias: 20, intervaloDias: 30, vencida: false } };
demoAlunos[1].resumo = { pagamento: { estado: "atrasado", atrasoDias: 5, pendentes: 1, avisou: false }, avaliacao: { feita: false, ultimaEm: null, dias: null, intervaloDias: 30, vencida: true } };
demoAlunos[2].resumo = { pagamento: { estado: "sem_mensalidade" }, avaliacao: { feita: false, ultimaEm: null, dias: null, intervaloDias: null, vencida: false } };
demoAlunos[3].resumo = { pagamento: { estado: "sem_mensalidade" }, avaliacao: { feita: false, ultimaEm: null, dias: null, intervaloDias: null, vencida: false } };
// Rebeca é de consultoria e tem uma aula avulsa contratada hoje: só nessa aula ela entra na lógica presencial (presença, falta, reposição).
demoAlunos[0].aulaHoje = true;
// Sofia (avulso) não tem mensalidade: o resumo dela não cobra nem acusa "sem mensalidade".
demoAlunos[4].resumo = { pagamento: { estado: "nao_se_aplica" }, avaliacao: { feita: false, ultimaEm: null, dias: null, intervaloDias: null, vencida: false } };
export const demoVitrine = {
  frase: "Treino com método e constância",
  cref: "CREF 012345-G/SP",
  whatsapp: "11912345678",
  destaques: [
    { id: "d1", tipo: "recado", ativo: true },
    { id: "d2", tipo: "aviso", ativo: true, titulo: "Semana de teste de carga", texto: "Na quinta vamos testar 8 repetições máximas. Traga a ficha." },
    { id: "d3", tipo: "link", ativo: true, titulo: "Agenda das aulas", texto: "Marque seu horário da semana.", url: "https://exemplo.com/agenda", rotulo: "Marcar" },
  ],
};
export const demoAluno = { ...demoAlunos[0], treinadorNome: "Marcos Teixeira", treinadorFotoUrl: null, marca: "Studio Vértice", vitrine: demoVitrine };

// Regras e combinados (modo demonstração): o personal usa bloqueio por atraso e faltas com reposição.
const demoEfetivas = {
  bloqueio: { ativo: true, toleranciaDias: 0 },
  falta: { ativo: true, avisoHoras: 24, reporDias: 14, semAviso: "perde" },
  atencao: { faltas: true, queda: true, checkin: true, faltasQtd: 2, checkinDias: 14, contato: false, contatoDias: 7 },
  cuidado: { aniversario: true, retorno: true, parabens: true },
  aceite: { ativo: true },
  guarda: { videosDias: 90 },
  cardio: { extra: true },
  gamificacao: true,
  automacoes: {},
  personalizado: { bloqueio: false, falta: false, gamificacao: false, automacoes: [], atencao: false, cuidado: false, aceite: false, guarda: false },
};
const demoCombinados = [
  { id: "bloqueio", titulo: "Mensalidade", texto: "Se a mensalidade passar do vencimento, o treino fica pausado até o pagamento ser confirmado." },
  { id: "falta", titulo: "Faltas e reposição", texto: "Se não puder ir, avise pelo app 1 dia antes: a aula vira reposição, e você marca com seu personal em até 14 dias. Avisando em cima da hora ou faltando sem avisar, a aula é considerada dada." },
];
// Só a Rebeca (a conta de aluno da demonstração) tem o aceite pendente, para dar para ver o fluxo; os demais já confirmaram.
for (const [i, a] of demoAlunos.entries()) a.regras = { proprias: {}, efetivas: demoEfetivas, combinados: demoCombinados, aceite: i === 0 ? { exigido: true, aceito: false, pendente: true, desatualizado: false, em: null } : { exigido: true, aceito: true, pendente: false, desatualizado: false, em: new Date(Date.now() - (20 + i) * 86400000).toISOString() } };
demoAlunos[0].dataNascimento = "1996-08-14";
demoAluno.regras = { bloqueio: demoEfetivas.bloqueio, falta: demoEfetivas.falta, treino: { trocaExercicio: true }, cardio: { extra: true }, movimento: { assinatura: "firme" } };
demoAluno.combinados = demoCombinados;
// Aceite dos combinados no modo demonstração: o personal pediu e o aluno ainda não confirmou.
export const demoAceiteInicial = () => ({ exigido: true, hash: "demo", aceito: false, pendente: true, desatualizado: false, em: null, itens: demoCombinados });

export const demoPeriodos = [
  { id: "p1", createdAt: "2026-06-10T12:00:00Z", label: "Junho 2026", date: "10 jun 2026", peso: 106.7, cintura: 104, gordura: 38.5, engajamento: 78, pagamentoStatus: "pago", ratings: { adesao: 3, energia: 3, satisfacao: 4 }, quote: "Comecei bem, mas a primeira semana foi difícil de adaptar a rotina.", notasTreinador: "Fase inicial de adaptação." },
  { id: "p2", createdAt: "2026-07-10T12:00:00Z", label: "Julho 2026", date: "10 jul 2026", peso: 103.2, cintura: 100, gordura: 36.8, engajamento: 92, pagamentoStatus: "pago", ratings: { adesao: 4, energia: 3, satisfacao: 5 }, quote: "Consegui manter a rotina mesmo com a semana corrida no trabalho.", notasTreinador: "Resposta positiva ao cardio intervalado." },
  { id: "p3", createdAt: "2026-08-07T12:00:00Z", label: "Agosto 2026", date: "07 ago 2026", peso: 100.4, cintura: 97, gordura: 34.9, engajamento: 88, pagamentoStatus: "pago", ratings: { adesao: 4, energia: 4, satisfacao: 5 }, quote: "Já sinto diferença na roupa. Motivada pro próximo mês.", notasTreinador: "Evolução consistente." },
];

const haHoras = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
export const demoNotificacoes = [
  { id: "n0", titulo: "Seu personal pediu as fotos de acompanhamento", corpo: "Frente, lado e costas. Leva 2 minutos.", tipo: "avaliacao_pedida", enviadoEm: haHoras(1), lido: false, curtidas: 0 },
  { id: "n5", titulo: "Seu relatório de resultados está pronto", corpo: "Sua carga no Agachamento livre subiu 50%: de 60 kg para 90 kg. Toque para ver o relatório.", tipo: "relatorio", destino: "/aluno/resultados", enviadoEm: haHoras(20), lido: false, curtidas: 0 },
  { id: "n4", titulo: "Mensalidade vence amanhã", corpo: "R$ 150,00 · Mensalidade. Pague com Pix pelo app.", tipo: "cobranca", enviadoEm: haHoras(3), lido: false, curtidas: 0 },
  { id: "n1", titulo: "Segunda de partida", corpo: "Sua semana começa agora. Mantenha a rotina.", tipo: "aviso", enviadoEm: haHoras(30), lido: false, curtidas: 4 },
  { id: "n2", titulo: "4 semanas seguidas em dia", corpo: "Constância acima da média da consultoria — segue assim.", tipo: "conquista", enviadoEm: haHoras(60), lido: true, curtidas: 9 },
  { id: "n3", titulo: "Validação semanal", corpo: "Como foi sua semana? Toque para responder.", tipo: "checkin", enviadoEm: haHoras(90), lido: false, curtidas: 2 },
];

const diaRel = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
export const demoPagamentos = [
  { id: "pg0", referencia: "Mensalidade — dezembro", status: "pendente", data: diaRel(3), valor: 18000 },
  { id: "pg1", referencia: "Mensalidade — agosto", status: "pago", data: "2026-08-12" },
  { id: "pg2", referencia: "Mensalidade — julho", status: "pago", data: "2026-07-12" },
  { id: "pg3", referencia: "Mensalidade — junho", status: "pago", data: "2026-06-12" },
];

// Pendências que o treinador vê em Financeiro — sem isso, o demo de
// treinador nunca mostra esse recurso.
export const demoAlertas = [
  { alunoId: "demo-2", nome: "João Pedro", telefone: "11999990000", tipo: "sumiu", dias: 9, contatoDias: 9 },
  { alunoId: "demo-2", nome: "João Pedro", telefone: "11999990000", tipo: "faltas", dias: 21, qtd: 2, contatoDias: 9 },
  { alunoId: "demo-1", nome: "Rebeca Vaz", telefone: "11977770000", tipo: "ciclo", dias: 0, aderencia: 58, feitas: 14, previstas: 24, semanas: 6, decisao: "reconstruir", contatoDias: 4 },
  { alunoId: "demo-2", nome: "João Pedro", telefone: "11999990000", tipo: "sem_checkin", dias: 18, contatoDias: 9 },
  { alunoId: "demo-2", nome: "João Pedro", telefone: "11999990000", tipo: "checkin_diario", dias: 7, leituras: [{ id: "sono_baixo", metrica: "sono", nivel: "atencao", valor: 2, dias: 4 }], contatoDias: 9 },
  { alunoId: "demo-3", nome: "Marina Costa", telefone: "11988880000", tipo: "sem_treino", dias: null, diagnostico: false, contatoDias: null },
  { alunoId: "demo-4", nome: "Paulo Rocha", telefone: "11966660000", tipo: "queda", dias: 14, antes: 6, agora: 2, contatoDias: 6 },
  { alunoId: "demo-1", nome: "Rebeca Vaz", telefone: "11977770000", tipo: "reposicao", dias: 11, creditos: 1, contatoDias: 2 },
  { alunoId: "demo-5", nome: "Sofia Lima", telefone: "11955550000", tipo: "saldo", dias: 12, saldo: 1, situacao: "acabando", contatoDias: null },
];

// Ciclo fechado na demonstração: quem o personal chama (Enviar aviso) passa a "aguardando retorno" e a lista mostra a diferença na hora.
const demoChamados = new Set();
const ENGAJAMENTO_DEMO = ["sumiu", "faltas", "queda", "sem_checkin", "sem_contato"];
export const demoRegistrarContato = (alunoId, motivo) => ENGAJAMENTO_DEMO.includes(motivo) && demoChamados.add(alunoId);
export const demoRetornos = [{ alunoId: "demo-1", nome: "Rebeca Vaz", chamadoDias: 3, voltouDias: 1 }];
export function demoAlertasAgora() {
  return demoAlertas.map((a) => (demoChamados.has(a.alunoId) && ENGAJAMENTO_DEMO.includes(a.tipo) ? { ...a, aguardando: true, chamadoDias: 0 } : a));
}

// Sugestões de aviso de cuidado (modo demonstração).
export const demoCuidados = [
  { alunoId: "demo-1", nome: "Rebeca Vaz", telefone: "11977770000", pushAtivo: true, tipo: "aniversario", titulo: "Aniversário hoje", detalhe: "Faz aniversário hoje", chave: "2026", mensagem: "Parabéns, Rebeca! 🎉 Feliz aniversário! Que seja um ano de muita saúde, energia e evolução. Conte comigo!" },
  { alunoId: "demo-2", nome: "João Pedro", telefone: "11999990000", pushAtivo: false, tipo: "retorno", titulo: "Voltou a treinar", detalhe: "Treinou de novo depois de 12 dias parado", chave: "2026-12-07", mensagem: "Que bom te ver de volta, João! Fiquei feliz com o seu treino. Vamos retomar com calma e no seu ritmo, combinado?" },
  { alunoId: "demo-1", nome: "Rebeca Vaz", telefone: "11977770000", pushAtivo: true, tipo: "mensal", titulo: "Resumo do mês", detalhe: "9 treinos em novembro", chave: "2026-11", mensagem: "Rebeca, seu resumo de novembro: 9 treinos feitos. Vamos juntos para um mês ainda melhor?" },
  { alunoId: "demo-2", nome: "João Pedro", telefone: "11999990000", pushAtivo: false, tipo: "reteste", titulo: "Hora de reaplicar os testes", detalhe: "Último teste há 9 semanas", chave: "2026-10-14", mensagem: "João, já faz 9 semanas desde os seus últimos testes. Vamos repetir para ver o quanto você evoluiu? Me diga qual dia fica bom." },
];

// O que o assistente deixou pronto (modo demonstração): uma ação de cada tipo, com o texto que o servidor montaria.
export const demoAssistente = [
  { alunoId: "demo-4", nome: "Paulo Rocha", telefone: "11966660000", pushAtivo: true, tipo: "abandono", titulo: "Risco de abandono", modo: "perguntar", chave: "ritmo|2026-12-11", detalhe: "2 treinos nas últimas 2 semanas, de 6 combinados · entrou há 31 dias", mensagem: "Oi, Paulo! Percebi que o seu começo ficou mais devagar do que combinamos (2 de 6 treinos nas últimas 2 semanas). Quer que eu deixe o treino mais curto ou mude os dias para ficar fácil de encaixar?" },
  { alunoId: "demo-1", nome: "Rebeca Vaz", telefone: "11977770000", pushAtivo: true, tipo: "renovar", titulo: "Renovar o ciclo", modo: "perguntar", chave: "ciclo|6|0", detalhe: "Ciclo de 6 semanas terminou · aderência de 58% · sugiro recomeçar mais leve", link: { rotulo: "Renovar o ciclo", caminho: "/treinador/alunos/demo-1/gerar-plano?renovar=1" } },
  { alunoId: "demo-1", nome: "Rebeca Vaz", telefone: "11977770000", pushAtivo: true, tipo: "marco", titulo: "Marco da meta", modo: "perguntar", chave: "meio|2027-02-20", detalhe: "Metade do caminho (52%) · meta em 20/02", mensagem: "Oi, Rebeca! Você já passou da metade do caminho até “fechar o vestido”! Faltam cerca de 9 semanas. Vamos manter o ritmo?", link: null },
  { alunoId: "demo-3", nome: "Marina Costa", telefone: "11988880000", pushAtivo: false, tipo: "acolhimento", titulo: "Acolher aluno novo", modo: "perguntar", chave: "boas-vindas", detalhe: "Entrou há 2 dias · quer treinar 3× por semana", plano: ["Primeira semana mais leve: aprender os movimentos, sem buscar carga.", "Pedir o check-in depois do 3º treino.", "Conferir os exercícios com o cuidado que ela informou.", "Combinar os 3 dias da semana que ela disse que consegue."], mensagem: "Oi, Marina! Boas-vindas! Nas primeiras semanas vamos com calma, no seu ritmo. Depois do seu 3º treino eu te peço um check-in rápido. Se sentir dor ou tiver dúvida, me avisa pelo app." },
  { alunoId: "demo-2", nome: "João Pedro", telefone: "11999990000", pushAtivo: false, tipo: "agenda", titulo: "Encaixar na agenda", modo: "perguntar", chave: "1@07:00,3@07:00,5@18:00", detalhe: "Quer treinar 3× por semana e ainda não tem horário fixo", proposta: [{ dia: 1, hora: "07:00" }, { dia: 3, hora: "07:00" }, { dia: 5, hora: "18:00" }], resumoProposta: "segunda 7h · quarta 7h · sexta 18h", mensagem: "Oi, João! Combinei os seus horários de treino: segunda 7h · quarta 7h · sexta 18h. Eles já estão na sua agenda. Se algum não servir, me fala que a gente troca." },
  { alunoId: "demo-1", nome: "Rebeca Vaz", telefone: "11977770000", pushAtivo: true, tipo: "dicas", titulo: "Dica pelo diagnóstico", modo: "perguntar", chave: "sono", detalhe: "Rebeca dorme menos de 6 h por noite: dica “O sono faz parte do treino”", mensagem: "É dormindo que o corpo repara o músculo e recarrega a energia do dia seguinte. Tente dormir 7 a 8 horas e manter horários parecidos." },
];

// Uma aula que a Rebeca desmarcou com antecedência: ainda dá direito a reposição.
// O primeiro sábado de hoje em diante: o evento de exemplo da demonstração (corrida em grupo).
const demoEventoDia = (() => {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
})();
const demoFaltaDia = (() => {
  const d = new Date();
  d.setDate(d.getDate() - 2);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
})();
const demoFaltaPrazo = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
})();
export const demoFaltas = {
  hoje: new Date().toISOString().slice(0, 10),
  abertas: 1,
  faltas: [{ id: "demo-f1", alunoId: "demo-1", alunoNome: "Rebeca Vaz", agendaId: "ag3", titulo: "Aula avulsa", ocorrencia: new Date(`${demoFaltaDia}T10:00:00`).toISOString(), tipo: "avisada", origem: "aluno", motivo: "Viagem a trabalho", reposicaoAte: demoFaltaPrazo, reposicaoAgendaId: null, estado: "aberta", sugestoes: [new Date(Date.now() + 2 * 86400000).toISOString(), new Date(Date.now() + 3 * 86400000).toISOString()] }],
};

// Cobranças em aberto, com as datas contadas a partir de hoje e a decisão que o servidor calcula (grupo, quando o treino pausa, cobrado há N dias).
export const demoPendencias = [
  { id: "pd1", alunoId: "demo-2", alunoNome: "João Pedro", referencia: "Mensalidade — dezembro", data: diaRel(-5), valor: 15000, grupo: "atrasada", atrasoDias: 5, venceEmDias: 0, acesso: { ativo: true, pausado: true, pausaEm: diaRel(-4) }, cobradoHa: 2 },
  { id: "pd2", alunoId: "demo-3", alunoNome: "Marina Costa", referencia: "Mensalidade — dezembro", data: diaRel(-1), valor: 18000, grupo: "atrasada", atrasoDias: 1, venceEmDias: 0, acesso: { ativo: true, pausado: false, pausaEm: diaRel(0) }, cobradoHa: null },
  { id: "pd3", alunoId: "demo-1", alunoNome: "Rebeca Vaz", referencia: "Mensalidade — dezembro", data: diaRel(3), valor: 18000, avisoPagamentoEm: new Date().toISOString(), grupo: "vencendo", atrasoDias: 0, venceEmDias: 3, acesso: { ativo: true, pausado: false, pausaEm: diaRel(4) }, cobradoHa: null },
  { id: "pd4", alunoId: "demo-1", alunoNome: "Rebeca Vaz", referencia: "Mensalidade — janeiro", data: diaRel(22), valor: 16000, grupo: "adiante", atrasoDias: 0, venceEmDias: 22, acesso: { ativo: true, pausado: false, pausaEm: diaRel(23) }, cobradoHa: null },
];

// Quem ainda não foi cobrado neste mês: o Financeiro mostra um botão de cobrança em um toque (o servidor monta a lista).
export const demoSemCobranca = { itens: [{ alunoId: "demo-4", alunoNome: "Paulo Rocha", valor: 16000, data: diaRel(5), referencia: "Dezembro/2026" }], total: 1 };

export const demoHRSessions = {
  semana: { minutosAtivos: 96, meta: 150, sessoes: 2, esforco: 148 },
  perfil: { xpTotal: 297, aulas: 1, podios: 1, vitorias: 0 },
  sessoes: [
    { id: "hr1", createdAt: "2026-08-28T18:30:00Z", modo: "individual", avgBpm: 138, maxBpm: 172, minBpm: 98, calorias: 410, duracaoSeg: 2640, fcMax: 188, zonasSeg: [300, 780, 960, 480, 120], esforco: 122, xp: 122, aulaId: null, aulaTitulo: null, posicao: null, participantes: null, serie: [96, 104, 112, 121, 130, 138, 142, 146, 150, 148, 152, 157, 160, 158, 163, 168, 172, 166, 160, 154, 148, 140, 132, 124, 116, 108] },
    { id: "hr2", createdAt: "2026-08-25T18:10:00Z", modo: "turma", avgBpm: 145, maxBpm: 180, minBpm: 102, calorias: 380, duracaoSeg: 2400, fcMax: 188, zonasSeg: [240, 600, 840, 540, 180], esforco: 140, xp: 175, aulaId: "demo-aula-1", aulaTitulo: "Funcional das 18h", posicao: 2, participantes: 8, serie: [102, 112, 124, 134, 142, 148, 152, 158, 162, 166, 170, 174, 180, 172, 164, 156, 148, 140, 130, 120] },
  ],
};

// --- Unificação com o GO-ON: admin da plataforma + prescrição de treino ---

export const demoTreinadoresAdmin = [
  { id: "t1", nome: "Marcos Teixeira", marca: "Studio Vértice", email: "marcos@studiovertice.exemplo", plano: "ativo", estado: "ativo", trialTerminaEm: null, planoAte: "2027-01-02T12:00:00Z", mensalidade: 2990, totalAlunos: 42, alunosAtivos: 38, createdAt: "2026-02-10T00:00:00Z" },
  { id: "t2", nome: "Camila Rocha", marca: "Camila Treina", email: "camila@camila.com", plano: "trial", estado: "trial", trialTerminaEm: "2026-12-10T00:00:00Z", planoAte: null, mensalidade: 2990, totalAlunos: 6, alunosAtivos: 5, createdAt: "2026-11-20T00:00:00Z" },
  { id: "t3", nome: "Dani Costa", marca: "Studio Dani", email: "dani@studiodani.com", plano: "ativo", estado: "em_atraso", trialTerminaEm: null, planoAte: new Date(Date.now() - 3 * 86400000).toISOString(), mensalidade: 2990, totalAlunos: 14, alunosAtivos: 11, createdAt: "2026-08-05T00:00:00Z" },
];

// Assinatura do treinador (tela "Meu plano"): plano fixo de R$ 29,90 por mês.
export const demoAssinatura = {
  plano: { id: "foco", nome: "Foco Personal", recursos: ["Alunos ilimitados, programas A/B/C e biblioteca com vídeos", "Cobrança por Pix com lembretes automáticos e recibos", "Avaliação física personalizada, com fotos e laudo", "Avisos no celular do aluno, recado em vídeo e correção de execução", "Sala de cardio ao vivo com zonas de frequência"] },
  estado: "ativo",
  diasRestantes: 4, // faltando poucos dias: a tela mostra como pagar (Pix com o valor) e o pedido de renovação
  somenteLeitura: false,
  valor: 2990,
  trialTerminaEm: null,
  planoAte: new Date(Date.now() + 4 * 86400000).toISOString(),
  solicitada: false,
  recusada: false,
  avisadaEm: null,
  pix: { chave: "pagamentos@focopersonal.exemplo" },
  pagamentos: [
    { id: "ap2", valor: 2990, referencia: "dez/2026", periodoAte: "2027-01-02T12:00:00Z", pagoEm: "2026-12-02T12:00:00Z" },
    { id: "ap1", valor: 2990, referencia: "nov/2026", periodoAte: "2026-12-02T12:00:00Z", pagoEm: "2026-11-02T12:00:00Z" },
  ],
};

export const demoAdminStats = {
  totalTreinadores: demoTreinadoresAdmin.length,
  emTrial: demoTreinadoresAdmin.filter((t) => t.plano === "trial").length,
  ativos: demoTreinadoresAdmin.filter((t) => t.plano === "ativo").length,
  totalAlunos: demoTreinadoresAdmin.reduce((acc, t) => acc + t.totalAlunos, 0),
  emAtraso: 1,
  atencao: [
    { tipo: "atraso", peso: 2, id: "t3", nome: "Studio Dani", texto: "Mensalidade da plataforma em atraso (período de carência)" },
    { tipo: "trial_acaba", peso: 3, id: "dt1", nome: "Treino com a Ana", texto: "Teste acaba em 2 dia(s), já tem 6 aluno(s)" },
    { tipo: "parado", peso: 4, id: "dt2", nome: "Bruno Fit", texto: "Cadastrado há 8 dias e ainda sem alunos ativos: ajude a começar" },
  ],
  pagantes: 2,
  conversaoPct: 67,
  novos7: 1,
  trialsExpirando: 1,
  semAlunos: 1,
  mrr: demoTreinadoresAdmin.filter((t) => t.estado === "ativo" || t.estado === "em_atraso").reduce((acc, t) => acc + t.mensalidade, 0),
};

// Administração (demonstração): configurações do plano, financeiro, pagamentos e registro de ações.
const emDias = (d) => new Date(Date.now() + d * 86400000).toISOString();
const MESES_DEMO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export const demoAdminConfig = {
  pixChave: "pagamentos@focopersonal.exemplo",
  plano: { preco: 2990, trialDias: 7, carenciaDias: 5 },
  padrao: { preco: 2990, trialDias: 7, carenciaDias: 5 },
};

const demoPagamentosAdmin = [
  { id: "ap3", treinadorId: "t1", treinador: "Studio Vértice", valor: 2990, referencia: "dez/2026", periodoAte: emDias(12), origem: "manual", pagoEm: emDias(-18), estornado: false, estornoMotivo: null, estornadoEm: null },
  { id: "ap2", treinadorId: "t1", treinador: "Studio Vértice", valor: 2990, referencia: "nov/2026", periodoAte: emDias(-18), origem: "manual", pagoEm: emDias(-48), estornado: false, estornoMotivo: null, estornadoEm: null },
  { id: "ap1", treinadorId: "t3", treinador: "Studio Dani", valor: 35880, referencia: "out/2026 +12 meses", periodoAte: emDias(-3), origem: "manual", pagoEm: emDias(-70), estornado: true, estornoMotivo: "Digitei +12 por engano", estornadoEm: emDias(-69) },
];

export const demoAdminFinanceiro = () => {
  const agora = new Date();
  const serie = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
    serie.push({ mes: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, rotulo: `${MESES_DEMO[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`, total: [0, 0, 2990, 5980, 2990, 2990][5 - i] });
  }
  return {
    resumo: {
      mrr: 5980,
      recebidoMes: 2990,
      recebidoMesAnterior: 2990,
      serie,
      vencem30: [{ id: "t1", nome: "Studio Vértice", valor: 2990, planoAte: emDias(12), dias: 12 }],
      vencem30Total: 2990,
      atrasados: [{ id: "t3", nome: "Studio Dani", valor: 2990, planoAte: emDias(-3), estado: "em_atraso", diasAtraso: 3 }],
      emAbertoTotal: 2990,
      semVencimento: 0,
      pagantes: 2,
    },
    pagamentos: demoPagamentosAdmin,
  };
};

export const demoAdminPagamentos = (treinadorId) => demoPagamentosAdmin.filter((p) => p.treinadorId === treinadorId);

// Erros do app e falhas de tarefas automáticas (captura própria, sem dado pessoal).
export const demoAdminErros = [
  { id: "e2", origem: "job", area: "lembretesDiarios", mensagem: "Tempo esgotado ao ler os alunos", rota: null, papel: null, versao: "3ab12cd", ocorrencias: 1, primeiraVez: emDias(-1), ultimaVez: emDias(-1) },
  { id: "e1", origem: "cliente", area: "treinador", mensagem: "Cannot read properties of undefined (reading 'nome')", rota: "/treinador/alunos/:id", papel: "treinador", versao: "3ab12cd", ocorrencias: 4, primeiraVez: emDias(-3), ultimaVez: emDias(-2) },
];

export const demoAdminRegistro = [
  { id: "r4", acao: "pagamento", rotulo: "Pagamento registrado", alvoId: "t1", alvoNome: "Studio Vértice", resumo: "Pagamento de R$ 29,90 (dez/2026) de Studio Vértice; plano vale até 02/01/2027", por: "admin@focopersonal.exemplo", em: emDias(-18) },
  { id: "r3", acao: "config_plano", rotulo: "Regras do plano alteradas", alvoId: null, alvoNome: null, resumo: "Regras do plano: carência 3 → 5 dias", por: "admin@focopersonal.exemplo", em: emDias(-30) },
  { id: "r2", acao: "estorno", rotulo: "Pagamento estornado", alvoId: "t3", alvoNome: "Studio Dani", resumo: "Estorno de R$ 358,80 (out/2026 +12 meses) de Studio Dani; plano passa a vencer em 24/10/2026. Motivo: Digitei +12 por engano", por: "admin@focopersonal.exemplo", em: emDias(-69) },
  { id: "r1", acao: "convite", rotulo: "Treinador cadastrado", alvoId: "t3", alvoNome: "Studio Dani", resumo: "Treinador Studio Dani cadastrado (teste de 14 dias)", por: "admin@focopersonal.exemplo", em: emDias(-90) },
];

export const demoExercicios = [
  { id: "ex1", nome: "Supino reto com barra", categoria: "Força", grupoMuscular: "Peito", videoUrl: "https://www.youtube.com/watch?v=pCPyqW60Wuk", explicacao: "Escápulas juntas e firmes no banco. Desça a barra até o meio do peito e empurre sem tirar o quadril.", compartilhado: true, editavel: false },
  { id: "ex2", nome: "Supino inclinado com halteres", categoria: "Força", grupoMuscular: "Peito", explicacao: "Banco a 30°. Foque na parte de cima do peito e não deixe os ombros subirem.", compartilhado: true, editavel: false },
  { id: "ex3", nome: "Puxada frontal", categoria: "Força", grupoMuscular: "Costas", explicacao: "Peito aberto. Puxe a barra até a altura do queixo levando os cotovelos para baixo.", compartilhado: true, editavel: false },
  { id: "ex4", nome: "Agachamento livre", categoria: "Força", grupoMuscular: "Quadríceps", explicacao: "Joelhos acompanham a ponta dos pés e o tronco fica firme.", compartilhado: false, editavel: true },
  { id: "ex5", nome: "Hip thrust com barra", categoria: "Força", grupoMuscular: "Glúteos", videoUrl: "https://www.youtube.com/watch?v=3mnHo-F-U4Q", explicacao: "Costas apoiadas no banco e barra sobre o quadril. Empurre o quadril até alinhar com o tronco.", compartilhado: true, editavel: false },
];

const demoDiasPrograma = [
  { id: "d0", nome: "A · Peito e tríceps", exercicios: [
    { nome: "Supino reto com barra", metodo: "restpause", videoUrl: "https://www.youtube.com/watch?v=pCPyqW60Wuk", dica: "Escápulas juntas e firmes no banco. Desça a barra até o meio do peito.", series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }, { reps: 8, carga: 65 }] },
    { nome: "Supino inclinado com halteres", metodo: "dropset", obs: "Desça em 3 segundos.", videoUrl: "https://www.youtube.com/shorts/F4Q1g2z8MWM", dica: "Banco a 30°. Foque na parte de cima do peito e não deixe os ombros subirem.", series: [{ reps: 12, carga: 22 }, { reps: 12, carga: 22 }, { reps: 10, carga: 24 }] },
    { nome: "Tríceps corda na polia", descanso: 60, metodo: "superset", series: [{ reps: 15, carga: 20 }, { reps: 15, carga: 20 }] },
    { nome: "Prancha abdominal (segundos)", metodo: "isometria", descanso: 45, series: [{ reps: 30, carga: null }, { reps: 30, carga: null }, { reps: 30, carga: null }] },
  ] },
  { id: "d1", nome: "B · Costas e bíceps", exercicios: [
    { nome: "Puxada frontal", metodo: "biset", videoUrl: "https://www.youtube.com/watch?v=pCPyqW60Wuk", series: [{ reps: 10, carga: 50 }, { reps: 10, carga: 50 }, { reps: 8, carga: 55 }] },
    { nome: "Remada baixa na polia", metodo: "biset", videoUrl: "https://www.youtube.com/watch?v=F4Q1g2z8MWM", series: [{ reps: 12, carga: 45 }, { reps: 12, carga: 45 }, { reps: 10, carga: 47.5 }] },
    { nome: "Rosca direta com barra", series: [{ reps: 10, carga: 25 }, { reps: 10, carga: 25 }] },
  ] },
  { id: "d2", nome: "C · Pernas e ombros", exercicios: [
    { nome: "Agachamento livre", metodo: "circuito", series: [{ reps: 12, carga: 40 }, { reps: 12, carga: 40 }] },
    { nome: "Leg press 45°", metodo: "circuito", series: [{ reps: 12, carga: 120 }, { reps: 12, carga: 120 }] },
    { nome: "Elevação lateral", metodo: "circuito", series: [{ reps: 12, carga: 8 }, { reps: 12, carga: 8 }] },
    { nome: "Prancha abdominal (segundos)", metodo: "circuito", series: [{ reps: 30, carga: null }, { reps: 30, carga: null }] },
  ] },
];

export const demoTreinosTemplates = [
  { id: "tt1", nome: "ABC · Hipertrofia", modalidade: "musculacao", nivel: "intermediario", objetivo: "hipertrofia", usos: 12, compartilhado: true, editavel: false, semanas: 10, descricao: "Peito e tríceps, costas e bíceps, pernas e ombros.", dias: demoDiasPrograma, exercicios: demoDiasPrograma[0].exercicios },
  { id: "tt2", nome: "Full body (iniciante)", modalidade: "musculacao", nivel: "iniciante", objetivo: "saude", usos: 8, compartilhado: true, editavel: false, semanas: null, descricao: null, dias: [demoDiasPrograma[2]], exercicios: demoDiasPrograma[2].exercicios },
  { id: "tt3", nome: "Base aeróbica Z2", modalidade: "corrida", nivel: "iniciante", objetivo: "corrida", usos: 4, compartilhado: false, editavel: true, semanas: 6, descricao: null, dias: [{ nome: "Rodagem leve", exercicios: [{ nome: "Esteira: corrida leve (minutos)", series: [{ reps: 30, carga: null }] }] }], exercicios: [] },
  { id: "tt4", nome: "Corrida 5 km: do sofá aos 30 minutos", modalidade: "corrida", nivel: "iniciante", objetivo: "corrida", usos: 0, compartilhado: true, editavel: false, semanas: 8, descricao: null, dias: [{ nome: "Corre e caminha", exercicios: [{ nome: "Corrida e caminhada: 1 min corre, 2 min caminha (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 20, carga: null })) }, { nome: "Corrida de recuperação (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 10, carga: null })) }] }], exercicios: [] },
  { id: "tt5", nome: "Corrida: intervalos e limiar", modalidade: "corrida", nivel: "intermediario", objetivo: "corrida", usos: 0, compartilhado: true, editavel: false, semanas: 8, descricao: null, dias: [{ nome: "Qualidade", exercicios: [{ nome: "Corrida: fartlek (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 30, carga: null })) }, { nome: "Tiros de 400 m (metros)", series: Array.from({ length: 6 }, () => ({ reps: 400, carga: null })) }] }], exercicios: [] },
  { id: "tt6", nome: "Meia maratona: ritmo e longão", modalidade: "corrida", nivel: "avancado", objetivo: "corrida", usos: 0, compartilhado: true, editavel: false, semanas: 12, descricao: null, dias: [{ nome: "Longão", exercicios: [{ nome: "Longão com final forte (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 90, carga: null })) }, { nome: "Corrida em ritmo de meia maratona (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 40, carga: null })) }] }], exercicios: [] },
  { id: "tt7", nome: "Funcional: circuito de corpo todo", modalidade: "funcional", nivel: "iniciante", objetivo: "condicionamento", usos: 0, compartilhado: true, editavel: false, semanas: 6, descricao: null, dias: [{ nome: "Circuito", exercicios: [{ nome: "Agachamento livre", series: Array.from({ length: 3 }, () => ({ reps: 12, carga: null })) }, { nome: "Flexão de braço", series: Array.from({ length: 3 }, () => ({ reps: 10, carga: null })) }] }], exercicios: [] },
  { id: "tt8", nome: "Calistenia: primeiras barras", modalidade: "calistenia", nivel: "iniciante", objetivo: "forca", usos: 0, compartilhado: true, editavel: false, semanas: 8, descricao: null, dias: [{ nome: "Barra e paralelas", exercicios: [{ nome: "Barra fixa negativa", series: Array.from({ length: 4 }, () => ({ reps: 5, carga: null })) }, { nome: "Flexão de braço", series: Array.from({ length: 4 }, () => ({ reps: 10, carga: null })) }] }], exercicios: [] },
  { id: "tt9", nome: "Ciclismo: base e cadência", modalidade: "ciclismo", nivel: "intermediario", objetivo: "condicionamento", usos: 0, compartilhado: true, editavel: false, semanas: 8, descricao: null, dias: [{ nome: "Pedal de base", exercicios: [{ nome: "Pedal de base em zona 2 (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 60, carga: null })) }, { nome: "Pedal em alta cadência (minutos)", series: Array.from({ length: 3 }, () => ({ reps: 5, carga: null })) }] }], exercicios: [] },
  { id: "tt10", nome: "Natação: técnica e resistência", modalidade: "natacao", nivel: "iniciante", objetivo: "saude", usos: 0, compartilhado: true, editavel: false, semanas: 6, descricao: null, dias: [{ nome: "Piscina", exercicios: [{ nome: "Nado crawl (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 20, carga: null })) }, { nome: "Nado costas (minutos)", series: Array.from({ length: 1 }, () => ({ reps: 10, carga: null })) }] }], exercicios: [] },
  { id: "tt11", nome: "Lutas: condicionamento em rounds", modalidade: "lutas", nivel: "avancado", objetivo: "condicionamento", usos: 0, compartilhado: true, editavel: false, semanas: 8, descricao: null, dias: [{ nome: "Rounds", exercicios: [{ nome: "Rounds de sombra: shadow boxing (minutos)", series: Array.from({ length: 4 }, () => ({ reps: 3, carga: null })) }, { nome: "Pular corda em rounds (minutos)", series: Array.from({ length: 3 }, () => ({ reps: 3, carga: null })) }] }], exercicios: [] },
  { id: "tt12", nome: "Futebol: velocidade e agilidade", modalidade: "futebol", nivel: "intermediario", objetivo: "futebol", usos: 0, compartilhado: true, editavel: false, semanas: 8, descricao: null, dias: [{ nome: "Campo", exercicios: [{ nome: "Sprints repetidos de 30 m (metros)", series: Array.from({ length: 6 }, () => ({ reps: 30, carga: null })) }, { nome: "Corrida em zigue-zague com cones (metros)", series: Array.from({ length: 4 }, () => ({ reps: 20, carga: null })) }] }], exercicios: [] },
  { id: "tt13", nome: "Jovens: coordenação e força básica (2x)", modalidade: "jovens", nivel: "iniciante", objetivo: "jovens", usos: 0, compartilhado: true, editavel: false, semanas: 6, descricao: null, dias: [{ nome: "Força básica", exercicios: [{ nome: "Agachamento livre", series: Array.from({ length: 2 }, () => ({ reps: 10, carga: null })) }, { nome: "Flexão inclinada (mãos elevadas)", series: Array.from({ length: 2 }, () => ({ reps: 8, carga: null })) }, { nome: "Remada invertida na mesa", series: Array.from({ length: 2 }, () => ({ reps: 8, carga: null })) }] }], exercicios: [] },
  { id: "tt14", nome: "Idosos: força com máquinas (3x)", modalidade: "idosos", nivel: "intermediario", objetivo: "idosos", usos: 0, compartilhado: true, editavel: false, semanas: 12, descricao: null, dias: [{ nome: "Pernas", exercicios: [{ nome: "Leg press 45°", series: Array.from({ length: 3 }, () => ({ reps: 10, carga: null })) }, { nome: "Cadeira extensora", series: Array.from({ length: 3 }, () => ({ reps: 10, carga: null })) }, { nome: "Equilíbrio unipodal (segundos)", series: Array.from({ length: 2 }, () => ({ reps: 30, carga: null })) }] }], exercicios: [] },
  { id: "tt15", nome: "Atleta: força e potência (3x)", modalidade: "performance", nivel: "intermediario", objetivo: "performance", usos: 0, compartilhado: true, editavel: false, semanas: 8, descricao: null, dias: [{ nome: "Pernas", exercicios: [{ nome: "Agachamento com barra", series: Array.from({ length: 4 }, () => ({ reps: 5, carga: null })) }, { nome: "Salto vertical com contramovimento", series: Array.from({ length: 4 }, () => ({ reps: 5, carga: null })) }, { nome: "Nórdica (Nordic hamstring)", series: Array.from({ length: 3 }, () => ({ reps: 5, carga: null })) }] }], exercicios: [] },
  { id: "tt16", nome: "Concurso (TAF): polícias federais, barra, flexão e corrida (4x)", modalidade: "taf", nivel: "intermediario", objetivo: "taf", usos: 0, compartilhado: true, editavel: false, semanas: 12, descricao: null, dias: [{ nome: "Barra e flexão", exercicios: [{ nome: "Barra fixa", series: Array.from({ length: 5 }, () => ({ reps: 5, carga: null })) }, { nome: "Flexão de braço", series: Array.from({ length: 4 }, () => ({ reps: 12, carga: null })) }, { nome: "Remada invertida", series: Array.from({ length: 3 }, () => ({ reps: 10, carga: null })) }] }], exercicios: [] },
];

// Treino do aluno em demonstração: programa com 3 dias; o aluno pode trocar de dia.
let demoDia = 0;
const demoUltimoFeito = 0; // o aluno de demonstração fez o A ontem: o sugerido é o B
const haDiasDemo = (n) => new Date(Date.now() - n * 86400000).toISOString();
let demoCurto = false;
function treinoDoDiaDemo(i) {
  const dia = demoDiasPrograma[i];
  const exs = dia.exercicios.map((e, j) => ({
    ...e,
    id: dia.id + "-" + j,
    concluido: i === 0 && j === 0,
    atual: i === 0 ? j === 1 : j === 0,
    faixa: /\((minutos|segundos|metros)\)/.test(e.nome) ? undefined : j < 2 ? [8, 12] : [10, 15],
    rir: /\((minutos|segundos|metros)\)/.test(e.nome) ? undefined : 2,
    series: e.series.map((s) => ({ ...s, feita: i === 0 && j === 0 })),
  }));
  return { title: dia.nome, diaIndex: i, curto: demoCurto || undefined, semanaPeriodizacao: 3, exercicios: demoCurto ? exs.slice(0, 2).map((e) => ({ ...e, series: e.series.slice(0, 2) })) : exs };
}

// Versão curta (modo demonstração): vale até trocar de dia.
export function demoVersaoCurta(ligar = true) {
  demoCurto = ligar;
  return { success: true, treino: demoTreinoAtual() };
}

export function demoTreinoAtual() {
  return {
    id: "ta1",
    blocoNome: "ABC · Hipertrofia",
    semanaNumero: 3,
    semanasTotais: 8,
    planoSemana: [],
    treinoHoje: treinoDoDiaDemo(demoDia),
    programa: {
      descricao: "Treine A, B e C em dias alternados.",
      diaAtual: demoDia,
      sugerido: (demoUltimoFeito + 1) % demoDiasPrograma.length,
      avancarPara: null,
      sincronizar: false,
      periodizacao: {
        modelo: "ondulatoria_diaria",
        nome: "Ondulatória diária (pesado, médio e leve)",
        ajuste: "automatico",
        total: 8,
        semanaAtual: 3,
        // As semanas dependem de uma tabela definida mais adiante neste arquivo: lidas só quando alguém pede.
        get semanas() {
          return demoSemanasDoModelo("ondulatoria_diaria", 8).semanas;
        },
        explicacao: "Cada treino da semana tem uma intensidade diferente: um pesado, um médio e um leve.",
        porque: "Você já treina com regularidade e consegue 3 treinos por semana. Variar a intensidade em cada treino ajuda a evoluir sem estagnar.",
        orientacao: "Nos treinos pesados, descanse 2 a 3 minutos entre as séries. Se sentir o ombro, avise antes de continuar.",
        fase: { titulo: "Mais perto do limite", texto: "Fase de pico: são as semanas mais exigentes do ciclo. Capriche na técnica, no sono e na alimentação." },
        ciclo: [["Aprender os movimentos","base","Adaptação","10 a 15 repetições · 3 na reserva","feita"],["Mais volume","progressao","Progressão","8 a 12 repetições · 2 na reserva","feita"],["Mais perto do limite","pico","Pico","8 a 10 repetições · 1 na reserva","atual"],["Mais carga","progressao","Progressão","6 a 8 repetições · 2 na reserva","proxima"],["Mais perto do limite","pico","Pico","6 a 8 repetições · 1 na reserva","proxima"],["Mais carga","progressao","Progressão","5 a 6 repetições · 2 na reserva","proxima"],["Pico do ciclo","pico","Pico","4 a 6 repetições · 1 na reserva","proxima"],["Semana leve","leve","Semana leve","8 a 12 repetições · 4 na reserva","proxima"]].map(([nome,tipo,rotuloTipo,meta,estado],i,arr)=>({ n: i + 1, nome, tipo, rotuloTipo, meta, estado, ultima: i === arr.length - 1 })),
        resumo: { semana: 3, total: 8, nome: "Mais perto do limite", tipo: "pico", rotuloTipo: "Pico", meta: "8 a 10 repetições · deixe 1 repetição na reserva", nota: "Cada treino da semana tem uma intensidade: pesado, médio e leve.", fim: false, atrasado: false, sessoesNaSemana: 1, metaSessoes: 2 },
      },
      dias: demoDiasPrograma.map((d, i) => ({ ...d, qtd: d.exercicios.length, exercicios: d.exercicios, feitoEm: i === 0 ? haDiasDemo(1) : i === 1 ? haDiasDemo(3) : null })),
    },
  };
}

// indice = número do dia; null = avança para o próximo.
export function demoTrocarDia(indice) {
  demoCurto = false;
  demoDia = indice == null ? (demoDia + 1) % demoDiasPrograma.length : indice;
  return { success: true, treino: demoTreinoAtual() };
}

// "Última vez" de cada exercício, para o modo demonstração mostrar a carga anterior na tela de treino.
const haDias = (n) => new Date(Date.now() - n * 86400000).toISOString();
export const demoHistoricoTreino = {
  ultimas: {
    "Supino reto com barra": { quando: haDias(3), series: [{ serie: 0, reps: 10, carga: 57.5 }, { serie: 1, reps: 10, carga: 57.5 }, { serie: 2, reps: 8, carga: 62.5 }], melhor: { carga: 62.5, reps: 8 } },
    "Puxada frontal": { quando: haDias(4), series: [{ serie: 0, reps: 10, carga: 47.5 }, { serie: 1, reps: 10, carga: 50 }, { serie: 2, reps: 8, carga: 52.5 }], melhor: { carga: 52.5, reps: 8 } },
    "Remada baixa na polia": { quando: haDias(4), series: [{ serie: 0, reps: 12, carga: 42.5 }, { serie: 1, reps: 12, carga: 45 }, { serie: 2, reps: 10, carga: 45 }], melhor: { carga: 45, reps: 10 } },
    "Agachamento livre": { quando: haDias(2), series: [{ serie: 0, reps: 12, carga: 40 }, { serie: 1, reps: 12, carga: 40 }], melhor: { carga: 40, reps: 12 } },
    "Supino inclinado com halteres": { quando: haDias(3), series: [{ serie: 0, reps: 12, carga: 22 }, { serie: 1, reps: 12, carga: 22 }, { serie: 2, reps: 12, carga: 22 }], melhor: { carga: 22, reps: 12 } },
    "Leg press 45°": { quando: haDias(2), series: [{ serie: 0, reps: 12, carga: 110 }, { serie: 1, reps: 12, carga: 120 }], melhor: { carga: 120, reps: 12 } },
  },
  sugestoes: {
    "Supino inclinado com halteres": { cargaAtual: 22, cargaSugerida: 24, acao: "subir", motivo: "Você fechou todas as séries no topo da faixa: dá para subir." },
    "Agachamento livre": { cargaAtual: 40, cargaSugerida: 42.5, acao: "subir", motivo: "Você fechou todas as séries no topo da faixa: dá para subir." },
    "Leg press 45°": { cargaAtual: 120, cargaSugerida: 110, acao: "reduzir", motivo: "Ficou no limite ou pesado duas vezes seguidas: carga um pouco menor." },
  },
};

// Recado em vídeo (aluno e treinador usam o mesmo formato; o treinador também vê os "vistos").
export const demoRecados = {
  totalAlunos: 3,
  recados: [
    { id: "rc1", titulo: "Bem-vindo! Como vamos trabalhar", mensagem: "Assista antes do primeiro treino: explico como o app funciona e o que espero de você nas próximas semanas.", youtubeUrl: null, temArquivo: true, pessoal: false, alunoId: null, alunoNome: null, criadoEm: "2026-12-01T12:00:00Z", visto: false, vistos: 2 },
    { id: "rc2", titulo: "Ajuste na sua execução do agachamento", mensagem: "Olha esse detalhe do joelho.", youtubeUrl: null, temArquivo: true, pessoal: true, alunoId: "demo-1", alunoNome: "Rebeca Vaz", criadoEm: "2026-11-28T12:00:00Z", visto: true, vistos: 1 },
  ],
};

export const demoRevisoesVideo = [
  { id: "rv1", alunoId: "demo-2", alunoNome: "João Pedro", exercicioNome: "Agachamento livre", status: "pendente", temVideo: true, enviadoEm: "2026-11-28T14:00:00Z" },
  { id: "rv2", alunoId: "demo-2", alunoNome: "João Pedro", exercicioNome: "Supino reto", status: "repetir", temVideo: true, comentario: "Desça a barra até o peito, sem rebater. Grave de novo com o celular de lado.", enviadoEm: "2026-11-24T09:30:00Z", resolvidoEm: "2026-11-24T18:00:00Z" },
  { id: "rv3", alunoId: "demo-2", alunoNome: "João Pedro", exercicioNome: "Levantamento terra", status: "aprovado", temVideo: true, comentario: "Coluna neutra e bom ritmo. Pode subir a carga.", enviadoEm: "2026-11-18T12:00:00Z", resolvidoEm: "2026-11-18T20:00:00Z" },
];

// --- Avaliações físicas e progressão (modo demonstração) ---

const diaDemo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const demoAvaliacoes = [
  { id: "av3", alunoId: "demo-1", tipo: "basica", data: diaDemo(4), medidas: { peso: 66.8, altura: 165, cintura: 71, quadril: 97 }, resultado: { imc: 24.5, classificacaoImc: "Peso adequado", relacaoCinturaAltura: 0.43, riscoCintura: "Dentro do esperado", relacaoCinturaQuadril: 0.73 }, observacoes: "Medi de manhã, em jejum.", origem: "aluno", comentarioTreinador: "Cintura caindo e peso estável: é ganho de massa magra. Seguimos assim!", comentadoEm: diaDemo(3), criadoEm: diaDemo(4) },
  { id: "av2", alunoId: "demo-1", tipo: "desempenho", data: diaDemo(18), medidas: { flexoes: 22, agachamentos: 48, prancha: 85, corrida_12min: 2150 }, resultado: { vo2max: 36.8 }, observacoes: null, origem: "treinador", comentarioTreinador: null, comentadoEm: null, criadoEm: diaDemo(18) },
  { id: "av1", alunoId: "demo-1", tipo: "basica", data: diaDemo(34), medidas: { peso: 68, altura: 165, cintura: 74, quadril: 98 }, resultado: { imc: 25, classificacaoImc: "Sobrepeso", relacaoCinturaAltura: 0.45, riscoCintura: "Dentro do esperado", relacaoCinturaQuadril: 0.76 }, observacoes: null, origem: "treinador", comentarioTreinador: null, comentadoEm: null, criadoEm: diaDemo(34) },
];

const sessoesDemo = (base, passo, vezes, reps = 8) =>
  Array.from({ length: vezes }, (_, i) => {
    const carga = base + passo * i;
    return { dia: diaDemo((vezes - 1 - i) * 6 + 1), carga, reps, e1rm: Math.round(carga * (1 + reps / 30) * 10) / 10, volumeKg: carga * reps * 3 };
  });
const exercicioDemo = (nome, base, passo, vezes, tendencia, reps) => {
  const sessoes = sessoesDemo(base, passo, vezes, reps);
  const p = sessoes[0];
  const u = sessoes[sessoes.length - 1];
  return { nome, vezes, ultimoDia: u.dia, diasDesdeUltimo: 1, recorde: { dia: u.dia, carga: u.carga, reps: u.reps, e1rm: u.e1rm }, primeira: { dia: p.dia, carga: p.carga, reps: p.reps }, ultima: { dia: u.dia, carga: u.carga, reps: u.reps }, variacaoPct: Math.round(((u.e1rm - p.e1rm) / p.e1rm) * 1000) / 10, tendencia, sessoes };
};

export const demoProgressao = {
  totais: { treinos: 27, exercicios: 5, volume30Kg: 18400, volumeAnterior30Kg: 15900, melhorando: 3, parados: 2 },
  exercicios: [
    exercicioDemo("Supino reto com barra", 50, 2.5, 8, "subindo", 8),
    exercicioDemo("Agachamento livre", 60, 5, 7, "subindo", 10),
    exercicioDemo("Puxada frontal", 45, 2.5, 6, "subindo", 10),
    exercicioDemo("Remada baixa na polia", 45, 0, 5, "estavel", 12),
    exercicioDemo("Elevação lateral", 8, 0, 4, "estavel", 12),
  ],
  recordesRecentes: [
    { nome: "Supino reto com barra", dia: diaDemo(1), carga: 67.5, reps: 8 },
    { nome: "Agachamento livre", dia: diaDemo(1), carga: 90, reps: 10 },
  ],
  semanas: [820, 1200, 1500, 900, 1700, 2100, 1900, 0, 2300, 2600, 2400, 3100].map((v, i) => ({ inicio: diaDemo((11 - i) * 7), dias: v ? Math.min(4, Math.ceil(v / 800)) : 0, series: Math.round(v / 90), volumeKg: v })),
};

const iso = (dias, hora = 18) => {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  d.setHours(hora, 0, 0, 0);
  return d.toISOString();
};
const sessaoDemo = (id, dias, titulo, status, series, previstas, volumeKg, duracaoMin, esforco, xp, comentario = null) => ({ id, titulo, diaIndex: 0, iniciadaEm: iso(dias), encerradaEm: iso(dias, 19), status, seriesFeitas: series, seriesPrevistas: previstas, exerciciosFeitos: status === "concluida" ? 4 : 3, exerciciosPrevistos: 4, volumeKg, duracaoSeg: duracaoMin * 60, esforco, comentario, xp });

// Estatísticas das sessões de musculação (aluno e treinador).
export const demoTreinoSessoes = {
  resumo: { sessoes: 14, sessoes30: 9, sessoesAnteriores30: 7, series30: 112, volume30Kg: 18400, volumeAnterior30Kg: 15900, duracaoMediaSeg: 3300, esforcoMedio: 7.2, concluidasPct: 78, xp: 1460, sequenciaDias: 2 },
  semanas: [0, 0, 1, 2, 2, 3, 2, 3, 3, 2, 3, 3].map((n, i) => ({ inicio: diaDemo((11 - i) * 7), sessoes: n, series: n * 13, volumeKg: n * 2100, duracaoSeg: n * 3300 })),
  sessoes: [
    { ...sessaoDemo("s1", 1, "A · Peito e tríceps", "concluida", 14, 14, 2380, 52, 8, 102), cardio: { calorias: 286, avgBpm: 124, maxBpm: 158, minBpm: 92, duracaoSeg: 3100, zonasSeg: [240, 1500, 1000, 360, 0], xp: 80, meta: { tipo: "calorias", alvo: 250, atingida: true } } },
    sessaoDemo("s2", 3, "C · Pernas e ombros", "parcial", 9, 14, 2900, 41, 9, 47, "Joelho incomodou, parei o leg press."),
    sessaoDemo("s3", 5, "B · Costas e bíceps", "concluida", 13, 13, 2100, 49, 7, 99),
    sessaoDemo("s4", 8, "A · Peito e tríceps", "concluida", 14, 14, 2250, 55, 7, 102),
    sessaoDemo("s5", 10, "C · Pernas e ombros", "concluida", 14, 14, 3050, 58, 8, 102),
  ],
  exercicios: [
    { nome: "Supino reto com barra", vezes: 6, parciais: 0, dor: 0, dificuldade: 3.4 },
    { nome: "Leg press 45°", vezes: 5, parciais: 2, dor: 2, dificuldade: 4.2 },
    { nome: "Puxada frontal", vezes: 5, parciais: 0, dor: 0, dificuldade: 2.8 },
  ],
  maisPesados: [{ nome: "Leg press 45°", vezes: 5, parciais: 2, dor: 2, dificuldade: 4.2 }],
  maisParciais: [{ nome: "Leg press 45°", vezes: 5, parciais: 2, dor: 2, dificuldade: 4.2 }],
  alertasDor: [{ exercicio: "Leg press 45°", local: "joelho direito", quando: iso(3), comentario: "Doeu na descida." }],
};

export const demoSessaoDetalhe = (id) => ({
  sessao: demoTreinoSessoes.sessoes.find((s) => s.id === id) || demoTreinoSessoes.sessoes[0],
  exercicios: [
    { id: "d0-0", nome: "Supino reto com barra", metodo: "dropset", parcial: false, motivo: null, dificuldade: 3, dor: false, dorLocal: null, comentario: null, seriesFeitas: 3, seriesPrevistas: 3, volumeKg: 1850, series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }, { reps: 8, carga: 65 }], videos: 1 },
    { id: "d0-1", nome: "Leg press 45°", metodo: null, parcial: true, motivo: "dor", dificuldade: 5, dor: true, dorLocal: "joelho direito", comentario: "Doeu na descida.", seriesFeitas: 1, seriesPrevistas: 3, volumeKg: 1440, series: [{ reps: 12, carga: 120 }], videos: 0 },
  ],
});

export const demoMensagens = [
  { id: "m1", remetente: "aluno", texto: "Oi! Posso treinar amanhã de manhã em vez de à tarde?", enviadoEm: new Date(Date.now() - 20 * 3600 * 1000).toISOString(), lida: true },
  { id: "m2", remetente: "treinador", texto: "Pode sim! Te espero às 7h.", enviadoEm: new Date(Date.now() - 19 * 3600 * 1000).toISOString(), lida: false },
  { id: "m3", remetente: "aluno", texto: "Combinado, obrigado!", enviadoEm: new Date(Date.now() - 18 * 3600 * 1000).toISOString(), lida: false },
];

// Suporte (demonstração): três chamados. O personal da demonstração é "demo-t"; a administração vê os três.
const horasAtras = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
export const DEMO_TREINADOR_ID = "demo-t";
export const demoSuporte = [
  {
    id: "s1", categoria: "cobranca", titulo: "Dúvida sobre assinatura ou cobrança", status: "aberto", ultimaMsgPor: "admin", naoLidoAdmin: false, naoLidoTreinador: true,
    contexto: { plano: "ativo", alunosAtivos: 12, rota: "/treinador/plano" }, treinador: { id: DEMO_TREINADOR_ID, nome: "Rafael Souza", marca: "Foco Rafa", email: "rafa@exemplo.com" }, criadoEm: horasAtras(30), atualizadoEm: horasAtras(2),
    mensagens: [
      { id: "s1m1", remetente: "treinador", texto: "Tenho uma dúvida sobre a minha assinatura do Foco Personal.\n\nO que aconteceu: paguei o Pix ontem e ainda aparece pendente.", enviadoEm: horasAtras(30) },
      { id: "s1m2", remetente: "admin", texto: "Registrei o seu pagamento. A assinatura já aparece em dia no seu painel.", enviadoEm: horasAtras(2) },
    ],
  },
  {
    id: "s2", categoria: "sugestao", titulo: "Sugestão para o app", status: "resolvido", ultimaMsgPor: "admin", naoLidoAdmin: false, naoLidoTreinador: false,
    contexto: { plano: "ativo", alunosAtivos: 12, rota: "/treinador/alunos" }, treinador: { id: DEMO_TREINADOR_ID, nome: "Rafael Souza", marca: "Foco Rafa", email: "rafa@exemplo.com" }, criadoEm: horasAtras(220), atualizadoEm: horasAtras(200),
    mensagens: [
      { id: "s2m1", remetente: "treinador", texto: "Tenho uma sugestão para o app.\n\nO que eu gostaria de poder fazer: filtrar os alunos por horário de treino.", enviadoEm: horasAtras(220) },
      { id: "s2m2", remetente: "admin", texto: "Boa ideia! Anotei a sua sugestão para o time avaliar.", enviadoEm: horasAtras(200) },
    ],
  },
  {
    id: "s3", categoria: "erro", titulo: "O vídeo do exercício não abre", status: "aberto", ultimaMsgPor: "treinador", naoLidoAdmin: true, naoLidoTreinador: false,
    contexto: { plano: "trial", alunosAtivos: 3, rota: "/treinador/videos" }, treinador: { id: "demo-t2", nome: "Camila Prado", marca: "Camila Fit", email: "camila@exemplo.com" }, criadoEm: horasAtras(1), atualizadoEm: horasAtras(1),
    mensagens: [{ id: "s3m1", remetente: "treinador", texto: "Encontrei algo que não funciona.\n\nEm que tela: biblioteca.\nO que aconteceu: o vídeo do agachamento fica carregando.", enviadoEm: horasAtras(1) }],
  },
];

export const demoCaixa = {
  itens: [
    { id: "cx1", alunoId: "demo-1", titulo: "Avaliação nova", corpo: "Rebeca Vaz registrou: Avaliação básica. Veja e comente.", tipo: "avaliacao_recebida", enviadoEm: new Date(Date.now() - 3 * 3600 * 1000).toISOString(), lido: false },
    { id: "cx2", alunoId: "demo-2", titulo: "Aluno avisou que pagou", corpo: "João Pedro informou o pagamento de Mensalidade — agosto. Confira no Pix e dê baixa em Financeiro.", tipo: "pagamento_recebido", enviadoEm: new Date(Date.now() - 20 * 3600 * 1000).toISOString(), lido: false },
  ],
  naoLidos: 2,
};

// Equipamento, autoria e mais alguns exercícios para os filtros da biblioteca funcionarem no modo demonstração.
const EQUIP_DEMO = { ex1: "Barra", ex2: "Halteres", ex3: "Polia / cabo", ex4: "Barra", ex5: "Barra" };
demoExercicios.forEach((e, i) => {
  e.equipamento = EQUIP_DEMO[e.id] || "Peso do corpo";
  e.meu = e.compartilhado === false;
  e.minhaVersao = false;
  e.criadoEm = new Date(Date.now() - i * 86400000).toISOString();
});
[
  ["ex6", "Leg press 45°", "Força", "Quadríceps", "Máquina", true],
  ["ex7", "Flexão de braço", "Força", "Peito", "Peso do corpo", true],
  ["ex8", "Rosca martelo", "Força", "Bíceps", "Halteres", true],
  ["ex9", "Prancha abdominal (segundos)", "Força", "Abdômen", "Peso do corpo", false],
  ["ex10", "Alongamento de posterior de coxa", "Mobilidade", "Posterior de coxa", "Peso do corpo", true],
].forEach(([id, nome, categoria, grupoMuscular, equipamento, compartilhado], i) =>
  demoExercicios.push({ id, nome, categoria, grupoMuscular, equipamento, compartilhado, editavel: !compartilhado, meu: !compartilhado, minhaVersao: false, explicacao: "", criadoEm: new Date(Date.now() - (i + 6) * 86400000).toISOString() })
);

export const demoAutomacoes = {
  alunosComPush: { comAviso: 5, total: 8 },
  regras: [
    { grupo: "voce", id: "t_chegou", nome: "Aluno chegou", descricao: 'Quando o aluno toca em "Cheguei" no app: você sabe que ele está aí e a presença do dia já fica marcada.', ativo: true, padrao: true },
    { grupo: "voce", id: "t_falta", nome: "Aluno vai faltar", descricao: "Quando o aluno avisa pelo app que não vai a um atendimento (só para quem usa a regra de falta e reposição).", ativo: true, padrao: true },
    { grupo: "voce", id: "t_dor", nome: "Dor relatada no treino", descricao: "Aviso imediato quando o aluno marca dor num exercício.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_semana", nome: "Semana esperando sua liberação", descricao: "A próxima semana do plano está segurada (pico, prova, dor ou treino pesado demais) ou o plano de corrida sugere um reajuste. Um toque abre o aluno.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_pagamento_informado", nome: "Aluno avisou que pagou", descricao: "Para você conferir e dar baixa.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_suporte", nome: "Resposta do suporte", descricao: "A administração respondeu ou resolveu um chamado seu. O aviso continua no sino mesmo com o push desligado.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_mensagem", nome: "Mensagem do aluno", descricao: '"Vou faltar", "estou com dor", dúvidas e recados do aluno.', ativo: true, padrao: true },
    { grupo: "voce", id: "t_video", nome: "Vídeo para corrigir", descricao: "O aluno enviou um vídeo de técnica e espera sua resposta.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_assistente", nome: "O assistente enviou por você", descricao: "Um resumo no dia em que o app mandou sozinho uma mensagem de acolhimento, retomada, marco da meta ou dica (só para as ações que você deixou em \"Sozinho\").", ativo: true, padrao: true },
    { grupo: "voce", id: "t_testes_feitos", nome: "Aluno fez os testes pedidos", descricao: "O aluno registrou os testes que você ou o app pediram. Um toque abre a evolução dele.", padrao: true },
    { grupo: "voce", id: "t_diagnostico", nome: "Aluno respondeu o diagnóstico", descricao: "O aluno contou sobre objetivo, rotina e cuidados. Um toque no aviso abre a periodização já sugerida a partir das respostas.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_checkin", nome: "Check-in mensal respondido", descricao: "O aluno respondeu o questionário do mês.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_avaliacao", nome: "Avaliação feita pelo aluno", descricao: "O aluno registrou uma avaliação ou fotos sozinho.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_resumo_dia", nome: "Resumo da manhã", descricao: "Todo dia às 7h: os atendimentos marcados e as cobranças que vencem hoje.", ativo: true, padrao: true },
    { grupo: "voce", id: "t_cardio_extra", nome: "Aluno fez cardio por conta", descricao: "O aluno treinou cardio com o bracelete fora da aula (10 minutos ou mais): tempo, zona e se bateu a meta. Só chega se o cardio extra estiver liberado para ele.", ativo: true },
    { grupo: "voce", id: "t_treinou", nome: "Aluno terminou um treino", descricao: "Um aviso a cada treino concluído pelo aluno. Costuma ser muito aviso: por isso vem desligado.", ativo: false, padrao: false },
    { grupo: "evento", id: "agenda_marcou", nome: "Atendimento marcado", descricao: "Quando você marca um atendimento com um aluno, ele é avisado na hora.", ativo: true, padrao: true },
    { grupo: "evento", id: "treino_novo", nome: "Treino novo ou ajustado", descricao: "Quando você monta ou muda o programa, o aluno recebe o aviso.", ativo: true, padrao: true },
    { grupo: "evento", id: "aula_ao_vivo", nome: "Aula ao vivo começou", descricao: "Quando você abre uma aula, os alunos são chamados para entrar.", ativo: true, padrao: true },
    { grupo: "evento", id: "pagamento_confirmado", nome: "Pagamento confirmado", descricao: 'Quando você dá baixa numa mensalidade, o aluno recebe o "recebemos, obrigado".', ativo: true, padrao: true },
    { grupo: "evento", id: "avaliacao_evento", nome: "Avaliação registrada ou comentada", descricao: "O aluno é avisado quando você registra uma avaliação ou comenta a dele.", ativo: true, padrao: true },
    { grupo: "evento", id: "testes_pedido", nome: "Testes pedidos ao aluno", descricao: "Quando o app ou você pede os testes de entrada ao aluno online, ele é avisado e abre o guia de cada teste.", padrao: true },
    { grupo: "evento", id: "recado", nome: "Vídeo para o aluno novo", descricao: "Quando você publica um vídeo para o aluno, o aluno (ou todos) recebem o aviso.", ativo: true, padrao: true },
    { grupo: "evento", id: "correcao_respondida", nome: "Correção de vídeo respondida", descricao: "O aluno é avisado quando você responde o vídeo de técnica dele.", ativo: true, padrao: true },
    { grupo: "auto", id: "dicas", nome: "Dicas do personal", descricao: "Nos dias que você escolher, cada aluno recebe uma dica sua, escolhida pelo nível e pelo objetivo dele. Ele lê todas em Conta > Dicas do seu personal.", ativo: true, padrao: false },
    { grupo: "auto", id: "testes_lembrete", nome: "Lembrete dos testes pedidos", descricao: "Se o aluno online não fez os testes pedidos, ele recebe um lembrete 3 e 7 dias depois (nunca mais que isso).", padrao: true },
    { grupo: "auto", id: "agenda_lembrete", nome: "Lembrete do atendimento", descricao: "Antes do horário de cada atendimento marcado, o aluno recebe um aviso para não esquecer.", ativo: true, padrao: true },
    { grupo: "auto", id: "pagamento", nome: "Lembretes de pagamento", descricao: "Aviso 3 dias antes do vencimento, no dia, e 1 e 7 dias depois, enquanto a cobrança estiver pendente.", ativo: true, padrao: true },
    { grupo: "auto", id: "treino", nome: "Lembrete do treino", descricao: "Aviso no dia em que o aluno ainda não treinou e não bateu a meta da semana (no máximo 3 por semana).", ativo: false, padrao: false },
    { grupo: "auto", id: "bemestar", nome: "Check-in da semana", descricao: "Toda segunda-feira pergunta como foi a semana: sono, energia e humor, em 3 toques.", ativo: true, padrao: true },
    { grupo: "auto", id: "resumo", nome: "Resumo da semana", descricao: "Toda segunda-feira o aluno recebe quantos treinos fez, e você recebe o balanço dos seus alunos.", ativo: false, padrao: false },
    { grupo: "auto", id: "avaliacao", nome: "Avaliação periódica", descricao: "Pede ao aluno a avaliação no intervalo que você definir na ficha dele (mensal, quinzenal...).", ativo: true, padrao: true },
  ],
  antecedenciaMin: 60,
  dicasDias: [1, 3, 5],
  antecedencias: [30, 60, 120],
  sumiu: { ativo: false },
  textos: {
    pagamento_antes: { titulo: "Mensalidade vence em breve", corpo: "{nome}, sua mensalidade de {valor} vence em {data}. Pague pelo Pix direto no app." },
    pagamento_hoje: { titulo: "Mensalidade vence hoje", corpo: "{nome}, sua mensalidade de {valor} vence hoje. Pague pelo Pix no app e avise que pagou." },
    pagamento_atraso: { titulo: "Mensalidade em atraso", corpo: "{nome}, sua mensalidade de {valor} venceu em {data}. Regularize pelo Pix no app para manter seu acesso." },
    treino: { titulo: "Hora do treino", corpo: "{nome}, hoje tem {treino}. Vamos manter a sequência?" },
    bemestar: { titulo: "Como foi sua semana?", corpo: "{nome}, responda o check-in em 3 toques: sono, energia e humor." },
    resumo: { titulo: "Sua semana", corpo: "{nome}, semana passada você treinou {treinos} de {meta} dias. Vamos pra mais uma!" },
    avaliacao: { titulo: "Hora de registrar sua avaliação", corpo: "{nome}, seu personal pediu uma nova avaliação para acompanhar sua evolução." },
  },
  padroes: {},
};
demoAutomacoes.padroes = demoAutomacoes.textos;

// Modelos de avaliação personalizados (modo demonstração).
export const demoModelosAvaliacao = [
  { id: "mod-fotos", nome: "Fotos de acompanhamento", campos: [{ key: "foto_frente", label: "Frente", tipo: "foto" }, { key: "foto_lado", label: "Lado", tipo: "foto" }, { key: "foto_costas", label: "Costas", tipo: "foto" }] },
  { id: "mod-bemestar", nome: "Bem-estar semanal", campos: [{ key: "peso", label: "Peso", tipo: "numero", unit: "kg", min: 20, max: 400 }, { key: "sono", label: "Sono", tipo: "escala" }, { key: "energia", label: "Energia", tipo: "escala" }, { key: "dor", label: "Sentiu dor?", tipo: "sim_nao" }, { key: "obs", label: "Algo a contar?", tipo: "texto" }] },
];
// Fotos de mentira (silhuetas) para a linha do tempo de fotos funcionar no modo demonstração.
const fotoDemo = (rotulo, cor) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cor}"/><stop offset="1" stop-color="#1b2a22"/></linearGradient></defs><rect width="300" height="400" fill="url(#g)"/><circle cx="150" cy="120" r="42" fill="#ffffff55"/><rect x="95" y="170" width="110" height="170" rx="46" fill="#ffffff55"/><text x="150" y="380" font-size="22" fill="#fff" text-anchor="middle" font-family="sans-serif">${rotulo}</text></svg>`)}`;
const fotosDemo = (cor) => [["foto_frente", "Frente"], ["foto_lado", "Lado"], ["foto_costas", "Costas"]].map(([campo, rotulo]) => ({ campo, rotulo, url: fotoDemo(rotulo, cor) }));
demoAvaliacoes.unshift(
  { id: "av5", alunoId: "demo-1", tipo: "mod-fotos", data: diaDemo(2), medidas: {}, resultado: {}, observacoes: null, origem: "aluno", comentarioTreinador: "Boa evolução na cintura. Vamos manter!", comentadoEm: diaDemo(1), criadoEm: diaDemo(2), nomeModelo: "Fotos de acompanhamento", esquema: null, fotos: fotosDemo("#2f6b4f") },
  { id: "av4", alunoId: "demo-1", tipo: "mod-fotos", data: diaDemo(32), medidas: {}, resultado: {}, observacoes: null, origem: "treinador", comentarioTreinador: null, comentadoEm: null, criadoEm: diaDemo(32), nomeModelo: "Fotos de acompanhamento", esquema: null, fotos: fotosDemo("#3d5a6b") }
);
const NOME_MODELO_DEMO = { basica: "Avaliação básica", desempenho: "Testes de desempenho" };
demoAvaliacoes.forEach((a) => {
  a.nomeModelo = a.nomeModelo || NOME_MODELO_DEMO[a.tipo] || "Avaliação";
  a.fotos = a.fotos || [];
});

// --- Aula ao vivo (demonstração) ---

export const demoAulaAtiva = { id: "demo-aula", titulo: "Funcional das 18h", roomCode: "DEMO42", iniciadaEm: new Date().toISOString(), comecouEm: new Date().toISOString(), meta: { tipo: "calorias", alvo: 250 } };

// Alunos de exemplo com batimentos que variam (só no modo demonstração). `t` avança a cada 1,5 s.
const DEMO_TURMA = [
  { id: "d1", nome: "Ana Souza", bpm: 128, fcMax: 188, mix: [0.1, 0.35, 0.4, 0.15, 0] },
  { id: "d2", nome: "Bruno Lima", bpm: 171, fcMax: 186, mix: [0, 0.1, 0.25, 0.4, 0.25] },
  { id: "d3", nome: "Carla Dias", bpm: 149, fcMax: 190, mix: [0.05, 0.2, 0.45, 0.3, 0] },
  { id: "d4", nome: "Diego Alves", bpm: 0, fcMax: 184, mix: [1, 0, 0, 0, 0] },
  { id: "d5", nome: "Elisa Prado", bpm: 142, fcMax: 188, mix: [0.1, 0.3, 0.4, 0.2, 0] },
  { id: "d6", nome: "Fábio Costa", bpm: 160, fcMax: 185, mix: [0, 0.15, 0.35, 0.35, 0.15] },
  { id: "d7", nome: "Gabi Nunes", bpm: 118, fcMax: 190, mix: [0.2, 0.5, 0.3, 0, 0] },
  { id: "d8", nome: "Hugo Reis", bpm: 176, fcMax: 184, mix: [0, 0.05, 0.2, 0.4, 0.35] },
  { id: "d9", nome: "Iara Melo", bpm: 135, fcMax: 189, mix: [0.1, 0.4, 0.4, 0.1, 0] },
  { id: "d10", nome: "João Vaz", bpm: 152, fcMax: 186, mix: [0.05, 0.25, 0.4, 0.25, 0.05] },
  { id: "d11", nome: "Kátia Lins", bpm: 124, fcMax: 191, mix: [0.2, 0.45, 0.35, 0, 0] },
  { id: "d12", nome: "Leo Matos", bpm: 166, fcMax: 187, mix: [0, 0.1, 0.3, 0.4, 0.2] },
];
// Na demonstração a turma tem 4 alunos; "?turma=N" (de 1 a 12) muda isso para testar telas com poucos ou muitos alunos.
const tamanhoDaTurmaDemo = () => {
  try {
    const n = Number(new URLSearchParams(window.location.search).get("turma")) || Number(sessionStorage.getItem("foco:demo-turma")) || 4;
    return Math.max(1, Math.min(DEMO_TURMA.length, n));
  } catch {
    return 4;
  }
};
export function demoParticipantes(t, agora) {
  const seg = 420 + t * 3;
  return DEMO_TURMA.slice(0, tamanhoDaTurmaDemo()).map((p, i) => ({
    id: p.id,
    origem: "local",
    status: "connected",
    nome: p.nome,
    iniciais: p.nome.slice(0, 2).toUpperCase(),
    alunoId: p.id,
    bpm: p.bpm ? p.bpm + Math.round(Math.sin(t + i) * 4) : 0,
    fcMax: p.fcMax,
    calorias: 40 + t * (i + 2) * 6 + (p.bpm ? 90 : 0), // sobe rápido na demonstração, para dar para ver quem bate a meta
    elapsedSec: seg,
    zonasSeg: p.bpm ? p.mix.map((m) => Math.round(m * seg)) : [0, 0, 0, 0, 0],
    ts: p.bpm ? agora : agora - 60000,
  }));
}

// Resultado da aula de demonstração, montado dos participantes que estavam no painel.
export function demoResultadoAula(aula, participantes) {
  const ranking = participantes.map((p) => ({
    alunoId: p.alunoId || p.id,
    nome: p.nome,
    fotoUrl: null,
    xp: p.xp,
    esforco: p.pontos,
    calorias: p.calorias || 0,
    duracaoSeg: p.elapsedSec || 0,
    mediaBpm: p.bpm || null,
    maxBpm: p.bpm ? p.bpm + 8 : null,
    zonasSeg: p.zonasSeg,
    posicao: p.posicao,
    meta: aula.meta ? avaliarMeta(aula.meta, { calorias: p.calorias || 0, zonasSeg: p.zonasSeg }) : null,
  }));
  return {
    aula: {
      id: aula.id,
      titulo: aula.titulo,
      iniciadaEm: new Date(aula.iniciadaEm).toISOString(),
      encerradaEm: new Date().toISOString(),
      ativa: false,
      duracaoSeg: aula.comecouEm ? Math.round((Date.now() - aula.comecouEm) / 1000) : 0,
      participantes: ranking.length,
      calorias: ranking.reduce((t, a) => t + a.calorias, 0),
      esforco: ranking.reduce((t, a) => t + a.esforco, 0),
      xp: ranking.reduce((t, a) => t + a.xp, 0),
      meta: aula.meta || null,
    },
    ranking,
  };
}

const diaAtras = (n) => new Date(Date.now() - n * 86400000).toISOString();
export const demoAulas = {
  ativa: null,
  semana: { aulas: 2, presencas: 15, calorias: 4120 },
  aulas: [
    { id: "demo-aula-1", titulo: "Funcional das 18h", iniciadaEm: diaAtras(1), encerradaEm: diaAtras(1), ativa: false, duracaoSeg: 2700, participantes: 8, calorias: 2480, esforco: 940, xp: 1290, top: [{ alunoId: "demo-2", nome: "João Pedro", xp: 241, posicao: 1 }, { alunoId: "demo-1", nome: "Rebeca Vaz", xp: 175, posicao: 2 }, { alunoId: "demo-3", nome: "Marina Costa", xp: 160, posicao: 3 }] },
    { id: "demo-aula-2", titulo: "HIIT de sexta", iniciadaEm: diaAtras(4), encerradaEm: diaAtras(4), ativa: false, duracaoSeg: 2400, participantes: 7, calorias: 1640, esforco: 710, xp: 980, top: [{ alunoId: "demo-1", nome: "Rebeca Vaz", xp: 210, posicao: 1 }, { alunoId: "demo-3", nome: "Marina Costa", xp: 172, posicao: 2 }, { alunoId: "demo-2", nome: "João Pedro", xp: 150, posicao: 3 }] },
  ],
};
export const demoAulasAluno = {
  ativa: demoAulaAtiva,
  perfil: { aulas: 2, podios: 2, vitorias: 1 },
  aulas: [
    { id: "demo-aula-1", titulo: "Funcional das 18h", iniciadaEm: diaAtras(1), encerradaEm: diaAtras(1), xp: 175, posicao: 2, participantes: 8, calorias: 380, duracaoSeg: 2400 },
    { id: "demo-aula-2", titulo: "HIIT de sexta", iniciadaEm: diaAtras(4), encerradaEm: diaAtras(4), xp: 210, posicao: 1, participantes: 7, calorias: 410, duracaoSeg: 2300 },
  ],
};

// ---- Calendário e presença (modo demonstração) ----
const demoPad = (n) => String(n).padStart(2, "0");
const demoIso = (d) => `${d.getFullYear()}-${demoPad(d.getMonth() + 1)}-${demoPad(d.getDate())}`;
export const demoManuais = {}; // dia -> { alunoId: true } presença marcada à mão pelo personal
export const demoAgendaCriada = []; // atendimentos criados na demonstração

// Vagas e lista de espera dos eventos (demonstração): por evento e dia, em ordem de chegada. A Corrida em grupo já nasce com 3 vagas ocupadas e 1 na espera.
const demoInscricoes = { "ev1": [["demo-2", "João Pedro", "confirmada"], ["demo-3", "Marina Costa", "confirmada"], ["demo-x1", "Paulo Reis", "confirmada"], ["demo-x2", "Lia Souza", "espera"]] };
const listaVaga = (agendaId, ocorrencia) => {
  const dia = agendaId + "@" + demoIso(new Date(ocorrencia));
  if (!demoInscricoes[dia]) demoInscricoes[dia] = (demoInscricoes[agendaId] || []).map((x) => [...x]);
  return demoInscricoes[dia];
};
const refazerVagas = (lista, vagas) => { lista.forEach((x, i) => { x[2] = i < vagas ? "confirmada" : "espera"; }); };
const demoVagasEv1 = { valor: 3 };
const demoVagasDoEvento = (agendaId) => (demoAgendaCriada.find((c) => c.id === agendaId)?.vagas) || (agendaId === "ev1" ? demoVagasEv1.valor : null);
export function demoVagasAplicar(acao, corpo) {
  const lista = listaVaga(corpo.agendaId, corpo.ocorrencia);
  const vagas = demoVagasDoEvento(corpo.agendaId) || 1;
  if (acao === "inscrever") {
    if (lista.some((x) => x[0] === "demo-1")) throw new Error("Você já está nesta lista.");
    lista.push(["demo-1", "Rebeca Vaz", "espera"]);
    refazerVagas(lista, vagas);
    return { success: true, situacao: lista.find((x) => x[0] === "demo-1")[2] };
  }
  const alvo = acao === "remover" ? corpo.alunoId : "demo-1";
  const i = lista.findIndex((x) => x[0] === alvo);
  if (i >= 0) lista.splice(i, 1);
  refazerVagas(lista, vagas);
  return { success: true };
}
export function demoVagasEditar(agendaId, vagas) {
  if (agendaId === "ev1") demoVagasEv1.valor = vagas;
  else { const c = demoAgendaCriada.find((x) => x.id === agendaId); if (c) c.vagas = vagas; }
  Object.keys(demoInscricoes).filter((k) => k === agendaId || k.startsWith(agendaId + "@")).forEach((k) => refazerVagas(demoInscricoes[k], vagas || 999));
}
export function demoInscritos(agendaId, ocorrencia) {
  return { inscritos: listaVaga(agendaId, ocorrencia).map(([alunoId, nome, situacao]) => ({ alunoId, nome, situacao })) };
}
// Anexa vagas, confirmados e espera aos eventos que têm limite (o aluno também recebe a própria situação).
function demoAnexarVagas(eventos, papel) {
  for (const e of eventos) {
    const vagas = e.agendaId ? demoVagasDoEvento(e.agendaId) : null;
    if (!vagas) continue;
    const lista = listaVaga(e.agendaId, e.quando);
    e.vagas = vagas;
    e.confirmados = lista.filter((x) => x[2] === "confirmada").length;
    e.naEspera = lista.filter((x) => x[2] === "espera").length;
    if (papel === "aluno") {
      const meu = lista.find((x) => x[0] === "demo-1");
      e.minha = meu ? { situacao: meu[2], posicao: meu[2] === "espera" ? lista.filter((x) => x[2] === "espera").findIndex((x) => x[0] === "demo-1") + 1 : null } : null;
    }
  }
  return eventos;
}

export function demoAgenda(de, ate, alunoId = null, papel = "treinador") {
  const hoje = demoIso(new Date());
  const eventos = [];
  // Os treinos de corrida da semana liberada, como o servidor manda (functions/lib/agenda-corrida.js).
  if (papel === "aluno") {
    for (const s of demoCorrida("aluno").semanaAtual?.sessoes || []) {
      if (s.data >= de && s.data <= ate) eventos.push({ id: `corrida:plano:${s.data}`, tipo: "corrida", quando: new Date(`${s.data}T12:00:00`).toISOString(), dia: s.data, alunoId: "demo-1", nome: null, fotoUrl: null, titulo: `Corrida: ${s.nome}`, detalhe: `${String(s.distanciaKm).replace(".", ",")} km${s.feita ? " · feita" : ""}`, destino: "/aluno/corrida", ...(s.feita ? { feita: true } : { planejada: true }) });
    }
  }
  const quem = (id) => demoAlunos.find((a) => a.id === id);
  const juntar = (tipo, id, dia, hora, alunoDe, titulo, detalhe, extra = {}) => {
    const a = alunoDe ? quem(alunoDe) : null;
    const base = papel === "aluno";
    const destinos = {
      treino: base ? "/aluno/treino" : `/treinador/alunos/${alunoDe}?aba=treino`,
      cardio: base ? "/aluno/cardio" : `/treinador/alunos/${alunoDe}?aba=cardio`,
      avaliacao: base ? "/aluno/avaliacao?aba=avaliacoes" : `/treinador/alunos/${alunoDe}?aba=avaliacoes`,
      pagamento: base ? "/aluno/pagamentos" : "/treinador/financeiro",
      agendado: base ? "/aluno/agenda" : `/treinador/atendimento/${alunoDe}`,
      presenca: base ? "/aluno/agenda" : `/treinador/alunos/${alunoDe}`,
      evento: base ? "/aluno/agenda" : "/treinador/agenda",
    };
    eventos.push({ id: `${tipo}:${id}`, tipo, quando: new Date(`${dia}T${hora}:00`).toISOString(), dia, alunoId: alunoDe, nome: a?.nome || null, fotoUrl: null, titulo, detalhe, destino: destinos[tipo], ...extra });
  };
  for (let d = new Date(`${de}T12:00:00`); demoIso(d) <= ate; d.setDate(d.getDate() + 1)) {
    const dia = demoIso(d);
    const n = d.getDate();
    const sem = d.getDay();
    if (dia <= hoje && n % 2 === 1) juntar("treino", dia, dia, "07:30", "demo-1", "A · Peito e tríceps", "12/12 séries · 52 min");
    if (dia <= hoje && n % 3 === 0) juntar("cardio", dia, dia, "18:10", "demo-2", "Cardio", "38 min · média 142 bpm");
    if (dia <= hoje && n % 4 === 0) juntar("treino", `${dia}b`, dia, "19:00", "demo-2", "B · Costas e bíceps", "10/12 séries · 47 min · com o personal");
    if (n === 10) juntar("pagamento", dia, dia, "09:00", "demo-1", dia < hoje ? "Mensalidade paga" : "Mensalidade", dia < hoje ? "pago · R$ 150,00" : "a vencer · R$ 150,00");
    if (n === 5) juntar("avaliacao", dia, dia, "12:00", "demo-1", "Avaliação", "Completa");
    if (sem === 1 || sem === 3) juntar("agendado", `ag1-${dia}`, dia, "08:00", "demo-1", "Sessão de consultoria", "toda semana", { agendaId: "ag1", duracaoMin: 60, repete: "semanal", status: "agendado", categoria: "sessao" });
    if (dia === demoFaltaDia) juntar("agendado", `ag3-${dia}`, dia, "10:00", "demo-1", "Aula avulsa", `aluno desmarcou · repor até ${demoFaltaPrazo.slice(8, 10)}/${demoFaltaPrazo.slice(5, 7)}`, { agendaId: "ag3", duracaoMin: 60, repete: "nenhuma", status: "agendado", categoria: "aula", falta: { id: "demo-f1", marca: "desmarcou", estado: "aberta", reposicaoAte: demoFaltaPrazo } });
    if (dia === hoje) juntar("agendado", `ag5-${dia}`, dia, "18:00", "demo-5", "Aula avulsa", "1 aula do pacote", { agendaId: "ag5", duracaoMin: 60, repete: "nenhuma", status: "agendado", categoria: "aula" });
    if (sem === 5) juntar("agendado", `ag2-${dia}`, dia, "18:00", "demo-2", "Atendimento", "toda semana", { agendaId: "ag2", duracaoMin: 60, repete: "semanal", status: "agendado" });
    if (dia === demoEventoDia) juntar("evento", `ev1-${dia}`, dia, "07:00", null, "Corrida em grupo", "Parque Ibirapuera", { agendaId: "ev1", duracaoMin: 90, repete: "nenhuma", status: "agendado", categoria: "evento", local: "Parque Ibirapuera", obs: "Traga água e tênis de corrida. Chegue 10 minutos antes.", paraTodos: true });
    for (const [id, alunoMarcado] of Object.entries(demoManuais[dia] || {})) if (alunoMarcado) juntar("presenca", `${dia}${id}`, dia, "12:00", id, "Presença marcada", null);
  }
  for (const c of demoAgendaCriada) {
    const dia = c.inicio.slice(0, 10);
    const categoria = c.categoria || "atendimento";
    if (dia >= de && dia <= ate) juntar(categoria === "evento" ? "evento" : "agendado", c.id, dia, c.inicio.slice(11, 16), c.alunoId, c.titulo, [c.repete === "semanal" ? "toda semana" : null, c.local].filter(Boolean).join(" · ") || null, { agendaId: c.id, duracaoMin: c.duracaoMin, repete: c.repete, status: "agendado", categoria, local: c.local || null, obs: c.obs || null, paraTodos: !!c.paraTodos });
  }
  const filtrado = eventos.filter((e) => (papel === "aluno" ? e.alunoId === "demo-1" || e.paraTodos : !alunoId || e.alunoId === alunoId || e.paraTodos));
  return { de, ate, hoje, eventos: demoAnexarVagas(filtrado.sort((x, y) => (x.quando < y.quando ? -1 : 1)), papel) };
}

export function demoPresenca(dia) {
  const hoje = demoIso(new Date());
  const presentes = [];
  if (dia <= hoje && (dia === hoje || Number(dia.slice(8, 10)) % 2 === 1)) presentes.push({ alunoId: "demo-1", origem: "treino", origens: ["treino"], manual: false, quando: new Date(`${dia}T07:30:00`).toISOString() });
  // Hoje o Paulo Rocha apertou "Cheguei" há poucos minutos: o Início do personal mostra "Na academia agora".
  if (dia === hoje) presentes.push({ alunoId: "demo-4", origem: "chegada", origens: ["chegada"], manual: true, quando: new Date(Date.now() - 8 * 60000).toISOString() });
  else if (dia <= hoje && Number(dia.slice(8, 10)) % 4 === 0) presentes.push({ alunoId: "demo-2", origem: "atendimento", origens: ["atendimento"], manual: false, quando: new Date(`${dia}T19:00:00`).toISOString() });
  for (const [id, marcado] of Object.entries(demoManuais[dia] || {})) {
    if (!marcado) continue;
    const ja = presentes.find((p) => p.alunoId === id);
    if (ja) ja.manual = true;
    else presentes.push({ alunoId: id, origem: "manual", origens: ["manual"], manual: true, quando: new Date().toISOString() });
  }
  return { dia, hoje, presentes };
}

// ---------- Periodização e ajustes da semana (modo demonstração) ----------
import { DEMO_MODELOS, DEMO_SEMANAS, DEMO_FAMILIAS } from "./demoPeriodizacao";
import { avaliarMeta } from "./metas";
import { demoCorrida } from "./demoCorrida";

export { DEMO_MODELOS, DEMO_SEMANAS, DEMO_FAMILIAS };

export const DEMO_MODALIDADES = [
  { chave: "musculacao", nome: "Musculação", dica: "Treino de força e hipertrofia com pesos e máquinas." },
  { chave: "funcional", nome: "Funcional", dica: "Movimentos do dia a dia, corpo todo, com poucos equipamentos." },
  { chave: "calistenia", nome: "Calistenia", dica: "Peso do corpo: barra, paralelas, flexões e progressões." },
  { chave: "corrida", nome: "Corrida", dica: "Base aeróbica, intervalos e força para correr melhor." },
  { chave: "ciclismo", nome: "Ciclismo", dica: "Bike na rua ou ergométrica, com força para as pernas." },
  { chave: "natacao", nome: "Natação", dica: "Força e mobilidade de apoio para o nado, fora da água." },
  { chave: "lutas", nome: "Lutas", dica: "Condicionamento e força para boxe, muay thai, jiu-jitsu e similares." },
  { chave: "futebol", nome: "Futebol", dica: "Velocidade, agilidade, potência e prevenção de lesão." },
  { chave: "ambos", nome: "Musculação e corrida", dica: "Divide a semana entre força e corrida." },
  { chave: "jovens", nome: "Crianças e jovens", dica: "Coordenação, força básica e hábito de treinar, com técnica primeiro (até 17 anos)." },
  { chave: "idosos", nome: "Idosos (60+)", dica: "Força, equilíbrio e potência para manter a autonomia e prevenir quedas." },
  { chave: "performance", nome: "Atletas (performance)", dica: "Força, potência e velocidade para quem compete e treina por fases." },
  { chave: "taf", nome: "Concursos públicos (TAF)", dica: "Prepara as provas físicas dos editais: corrida, flexão, barra, abdominal e natação." },
];

export const DEMO_CATALOGO = { modelos: DEMO_MODELOS, familias: DEMO_FAMILIAS, modalidades: DEMO_MODALIDADES };

// Mobilidade, alongamento e cardio sugeridos (as mesmas regras do servidor, em versão enxuta).
export function demoComplementos({ objetivo, nivel, idade, restricoes, pausa, modalidade } = {}) {
  const lista = [...new Set((restricoes || "").split(",").map((s) => s.trim()).filter(Boolean))];
  const rotulos = lista.map((r) => (r === "pescoco" ? "pescoço" : r === "punho" ? "punho ou cotovelo" : r));
  const esportiva = ["corrida", "futebol", "ciclismo", "natacao", "lutas", "ambos", "performance", "taf"].includes(modalidade);
  const idadeN = Number(idade) || 0;
  const motivos = {
    mobilidade: lista.length ? `Cuidado com ${rotulos.join(" e ")}: mobilidade antes da carga prepara a região.` : pausa ? "Voltando de uma pausa: mobilizar as articulações antes reduz o risco de desconforto." : nivel === "iniciante" ? "Iniciante: a mobilidade ensina o movimento e prepara o corpo antes da carga." : "Prepara as articulações antes da carga e melhora a amplitude dos movimentos.",
  };
  let alongamento = null;
  if (lista.length || pausa || idadeN >= 50 || objetivo === "saude" || esportiva) {
    alongamento = "depois";
    motivos.alongamento = lista.length ? `Alongar ${rotulos.join(" e ")} ao final ajuda a recuperar e a manter a amplitude.` : "Ao final do treino ajuda a recuperar e a manter a flexibilidade.";
  }
  let cardio = null;
  let cardioMin = 10;
  if (objetivo === "emagrecimento") { cardio = "depois"; cardioMin = nivel === "iniciante" ? 15 : 20; motivos.cardio = "Emagrecimento: cardio depois da musculação gasta mais energia sem tirar força do treino."; }
  else if (objetivo === "condicionamento") { cardio = "depois"; cardioMin = 15; motivos.cardio = "Condicionamento: um bloco de cardio ao final constrói o fôlego sem atrapalhar a carga."; }
  else if (objetivo === "saude" || idadeN >= 60) { cardio = "depois"; motivos.cardio = "Saúde: cardio leve e constante protege o coração e ajuda na recuperação."; }
  else if (modalidade === "futebol") { cardio = "antes"; cardioMin = 8; motivos.cardio = "Futebol: um cardio leve antes eleva a temperatura do corpo e prepara para o jogo."; }
  return { mobilidade: true, alongamento, cardio, cardioMin, regioes: lista, motivos, dores: [] };
}

const limitarDemo = (n, a, b) => Math.min(b, Math.max(a, n));
const FOCOS_DEMO = { forca: { reps: [3, 6], repsAcc: [6, 8] }, hipertrofia: { reps: [8, 12], repsAcc: [10, 15] }, resistencia: { reps: [15, 20], repsAcc: [15, 20] } };

// Versão enxuta das variáveis do servidor (volume, esforço, foco de repetições e semana leve) sobre as semanas prontas.
export function demoAplicarVariaveis(semanas, v = {}) {
  const dv = v.volume === "mais" ? 1 : v.volume === "menos" ? -1 : 0;
  const de = v.esforco === "conservador" ? 1 : v.esforco === "intenso" ? -1 : 0;
  const foco = FOCOS_DEMO[v.reps] || null;
  const leve = v.leve === "nenhuma" ? 0 : Number(v.leve) || null;
  const avisos = [];
  let out = (semanas || []).map((s) => ({ ...s, dias: s.dias ? s.dias.map((d) => ({ ...d })) : s.dias }));
  if (leve !== null) {
    const sem = [];
    out.forEach((s, i) => sem.push(s.tipo === "leve" && i > 0 ? { ...sem[i - 1], nota: null } : s));
    out = sem.map((s, i) => (leve > 0 && i > 0 && (i + 1) % leve === 0 ? { ...s, nome: "Semana leve", tipo: "leve", series: -1, reps: [8, 12], repsAcc: [10, 15], rir: 4, dias: undefined, nota: "Semana leve: menos séries e longe da falha, para o corpo assimilar." } : s));
  }
  if (foco && out.some((s) => s.dias && s.dias.length)) avisos.push("O foco de repetições não se aplica a este tipo: ele já define a intensidade de cada treino da semana.");
  out = out.map((s, i) => {
    if (s.tipo === "leve") return { ...s, n: i + 1 };
    const novo = { ...s, n: i + 1, series: limitarDemo((s.series || 0) + dv, -3, 4), rir: s.rir != null ? limitarDemo(s.rir + de, 0, 5) : s.rir };
    if (s.dias) novo.dias = s.dias.map((d) => ({ ...d, series: d.series != null ? limitarDemo(d.series + dv, -3, 4) : d.series, rir: d.rir != null ? limitarDemo(d.rir + de, 0, 5) : d.rir }));
    if (foco && !(s.dias && s.dias.length)) Object.assign(novo, { reps: [...foco.reps], repsAcc: [...foco.repsAcc] });
    return novo;
  });
  return { semanas: out, avisos };
}

// A recomendação do servidor, simplificada: hipertrofia/intermediário/3 dias cai na ondulatória diária; o tipo escolhido manda.
// Na demonstração os modelos são ordenados só por objetivo, nível e modalidade (o servidor considera bem mais coisas).
function demoRankearTreinos({ objetivo, nivel, modalidade } = {}) {
  return demoTreinosTemplates
    .map((t) => {
      const porque = [];
      let pontos = 0;
      if (t.objetivo === objetivo) { pontos += 4; porque.push("objetivo igual"); }
      if (t.nivel === nivel) { pontos += 3; porque.push("mesmo nível"); }
      if (modalidade && t.modalidade === modalidade) { pontos += 6; porque.push("mesma modalidade"); } else if (modalidade) pontos -= 8;
      return { id: t.id, nome: t.nome, pontos, porque };
    })
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 6);
}

export function demoRecomendar({ semanas, tipo, volume, esforco, reps, leve, objetivo, nivel, modalidade } = {}) {
  const escolhido = tipo && DEMO_MODELOS.find((m) => m.chave === tipo);
  const modelo = escolhido || DEMO_MODELOS.find((m) => m.chave === "ondulatoria_diaria");
  const n = Number(semanas) || modelo.semanasPadrao;
  const base = DEMO_SEMANAS[modelo.chave][n] || DEMO_SEMANAS[modelo.chave][modelo.semanasPadrao];
  const ciclo = demoAplicarVariaveis(base, { volume, esforco, reps, leve });
  const motivos = escolhido ? [`Você escolheu ${modelo.nome}.`] : ["Com 3 dias por semana, alternar pesado, médio e leve distribui bem o estímulo."];
  return {
    modelo,
    motivos,
    alternativas: DEMO_MODELOS.filter((m) => m.chave !== modelo.chave && ["volume_progressivo", "progressao_simples", "linear_classica", "ondulatoria_semanal"].includes(m.chave)),
    semanas: ciclo.semanas,
    avisos: ciclo.avisos,
    porque: [modelo.paraAluno || modelo.resumo, ...motivos.filter((m) => !/^Você escolheu/.test(m))].join(" ").slice(0, 600),
    treinos: demoRankearTreinos({ objetivo, nivel, modalidade }).map((r) => { const t = demoTreinosTemplates.find((x) => x.id === r.id); return { ...r, dias: t.dias.length, nivel: t.nivel, objetivo: t.objetivo }; }),
  };
}

export function demoSemanasDoModelo(chave, semanas, variaveis) {
  const por = DEMO_SEMANAS[chave] || {};
  const m = DEMO_MODELOS.find((x) => x.chave === chave);
  const base = por[Number(semanas)] || por[m?.semanasPadrao] || [];
  return demoAplicarVariaveis(base, variaveis);
}

const demoAjustesBase = () => [
  { chave: "Supino reto com barra|1", alunoId: "demo-1", alunoNome: "Rebeca Vaz", tipo: "carga", acao: "subir", exercicio: "Supino reto com barra", de: 60, para: 63, motivo: "Você fechou todas as séries no topo da faixa: dá para subir.", quando: "1", status: "pendente" },
  { chave: "Agachamento livre|2", alunoId: "demo-1", alunoNome: "Rebeca Vaz", tipo: "carga", acao: "subir", exercicio: "Agachamento livre", de: 40, para: 42.5, motivo: "Você fechou todas as séries no topo da faixa e achou fácil: dá para subir.", quando: "2", status: "pendente" },
  { chave: "Elevação lateral|3", alunoId: "demo-2", alunoNome: "João Pedro", tipo: "dor", acao: "trocar", exercicio: "Elevação lateral", de: 10, para: 9, motivo: "Dor (ombro) no último treino: reduza a carga e considere trocar o exercício.", quando: "3", status: "pendente" },
  { chave: "ciclo|retorno|12", alunoId: "demo-2", alunoNome: "João Pedro", tipo: "ciclo", acao: "retorno", motivo: "Voltando de uma pausa (12 dias sem treinar): o app já deixou o treino mais leve.", status: "aviso" },
];
let demoAjustesLista = demoAjustesBase();

export function demoAjustes(alunoId) {
  const itens = alunoId ? demoAjustesLista.filter((i) => i.alunoId === alunoId) : demoAjustesLista;
  return { itens, pendentes: itens.filter((i) => i.status === "pendente").length, avisos: itens.filter((i) => i.status === "aviso").length, total: itens.length };
}

export function demoAjustesAplicar(acao, body = {}) {
  if (acao === "aprovar") demoAjustesLista = demoAjustesLista.map((i) => (i.alunoId === body.alunoId && i.exercicio === body.exercicio ? { ...i, status: "aprovado" } : i));
  else if (acao === "aprovar-tudo") demoAjustesLista = demoAjustesLista.map((i) => (i.acao === "subir" && i.status === "pendente" ? { ...i, status: "aprovado" } : i));
  else if (acao === "dispensar") demoAjustesLista = demoAjustesLista.filter((i) => !(i.alunoId === body.alunoId && i.chave === body.chave));
  else if (acao === "trocar") demoAjustesLista = demoAjustesLista.filter((i) => !(i.alunoId === body.alunoId && i.exercicio === body.de));
  return { success: true, aprovados: 2, trocados: 1 };
}

export const demoAlternativas = [
  { nome: "Elevação lateral na polia", grupo: "Ombros", categoria: "isolado", equipamento: "polia", videoUrl: null },
  { nome: "Elevação lateral na máquina", grupo: "Ombros", categoria: "isolado", equipamento: "máquina", videoUrl: null },
  { nome: "Desenvolvimento na máquina", grupo: "Ombros", categoria: "composto", equipamento: "máquina", videoUrl: null },
];

// Prova de progresso (modo demonstração): da primeira avaliação até agora e da penúltima até agora.
export const demoProgresso = {
  possui: true,
  registros: 3,
  inicio: {
    de: diaDemo(34),
    ate: diaDemo(4),
    dias: 30,
    medidas: [
      { chave: "cintura", rotulo: "Cintura", unidade: "cm", antes: 74, depois: 71, delta: -3, situacao: "melhorou" },
      { chave: "peso", rotulo: "Peso", unidade: "kg", antes: 68, depois: 66.8, delta: -1.2, situacao: "mudou" },
    ],
    cargas: [
      { nome: "Supino reto com barra", antes: { carga: 50, reps: 8, dia: diaDemo(34) }, depois: { carga: 67.5, reps: 8, dia: diaDemo(1) }, variacaoPct: 35 },
      { nome: "Agachamento livre", antes: { carga: 60, reps: 10, dia: diaDemo(33) }, depois: { carga: 90, reps: 10, dia: diaDemo(1) }, variacaoPct: 50 },
      { nome: "Puxada frontal", antes: { carga: 45, reps: 10, dia: diaDemo(33) }, depois: { carga: 55, reps: 10, dia: diaDemo(2) }, variacaoPct: 22.2 },
    ],
    treinos: 14,
    fotos: null,
    destaque: "Sua carga no Agachamento livre subiu 50%: de 60 kg para 90 kg.",
    melhorou: true,
  },
  ultima: null,
};

// ---------- Testes físicos (modo demonstração) ----------
// Alguns testes antigos, para os gráficos já nascerem com história; os que o personal registra na demonstração entram em cima.
const diasAtras = (n) => new Date(Date.now() - n * 86400000).toISOString();
const ponto = (sessaoId, dias, series, execucao = null, comentario = null) => ({ sessaoId, data: diasAtras(dias), series, execucao, comentario });
const demoTestesBase = [
  { nome: "Agachamento livre", pontos: [ponto("dt1", 120, [{ reps: 8, carga: 60 }], 3), ponto("dt2", 60, [{ reps: 8, carga: 70 }], 4), ponto("dt3", 14, [{ reps: 8, carga: 77.5 }], 4, "Profundidade boa")] },
  { nome: "Salto vertical com contramovimento", pontos: [ponto("dt1", 120, [{ reps: 31, carga: 0, valor: 31 }, { reps: 32, carga: 0, valor: 32.5 }]), ponto("dt2", 60, [{ reps: 34, carga: 0, valor: 34 }]), ponto("dt3", 14, [{ reps: 36, carga: 0, valor: 36.5 }, { reps: 35, carga: 0, valor: 35 }])] },
  { nome: "Shuttle run 5-10-5", pontos: [ponto("dt1", 120, [{ reps: 6, carga: 0, valor: 6.42 }]), ponto("dt2", 60, [{ reps: 6, carga: 0, valor: 6.18 }]), ponto("dt3", 14, [{ reps: 6, carga: 0, valor: 5.95 }])] },
  { nome: "Teste de Cooper: corrida de 12 minutos (metros)", pontos: [ponto("dt1", 120, [{ reps: 1, carga: 0, valor: 2050 }]), ponto("dt3", 14, [{ reps: 1, carga: 0, valor: 2240 }])] },
  { nome: "Flexão de braço", pontos: [ponto("dt1", 120, [{ reps: 15, carga: 0 }]), ponto("dt3", 14, [{ reps: 21, carga: 0 }])] },
  { nome: "Prancha abdominal (segundos)", pontos: [ponto("dt1", 120, [{ reps: 45, carga: 0, valor: 45 }]), ponto("dt3", 14, [{ reps: 78, carga: 0, valor: 78 }], 5)] },
];
const demoTestesNovos = []; // { nome, ponto }
export function demoTestes() {
  const mapa = new Map(demoTestesBase.map((t) => [t.nome, { nome: t.nome, pontos: [...t.pontos] }]));
  for (const n of demoTestesNovos) {
    if (!mapa.has(n.nome)) mapa.set(n.nome, { nome: n.nome, pontos: [] });
    mapa.get(n.nome).pontos.push(n.ponto);
  }
  const sessoes = new Map();
  for (const t of mapa.values()) for (const p of t.pontos) {
    const s = sessoes.get(p.sessaoId) || { id: p.sessaoId, data: p.data, exercicios: [] };
    s.exercicios.push(t.nome);
    sessoes.set(p.sessaoId, s);
  }
  return { testes: [...mapa.values()], sessoes: [...sessoes.values()].sort((a, b) => String(b.data).localeCompare(String(a.data))) };
}
// Ficha de saúde na demonstração (fica na memória, como no servidor). Rebeca tem PAR-Q com alerta e cuidado no joelho;
// a dor no ombro, relatada nos treinos, aparece como sugestão para incluir na ficha.
const saudeDemo = {
  "demo-1": { regioes: ["joelho"], liberacao: null, dispensadas: [], parq: "alerta" },
  "demo-2": { regioes: [], liberacao: null, dispensadas: [], parq: "sem_alerta" },
  "demo-3": { regioes: [], liberacao: null, dispensadas: [], parq: "sem_resposta" },
};
const ROTULOS_REGIAO = { joelho: "joelho", lombar: "lombar", ombro: "ombro", quadril: "quadril", pescoco: "pescoço", punho: "punho ou cotovelo", tornozelo: "tornozelo" };
// Como foi o ciclo na demonstração (mesmos números do alerta da Rebeca; o servidor faz a conta de verdade).
export function demoCiclo(alunoId, minimo = 70) {
  if (alunoId !== "demo-1") return { temPeriodizacao: false };
  const base = { semanasTotais: 6, semanasCorridas: 6, semanasDepois: 0, feitas: 14, previstas: 24, aderencia: 58, minimo };
  const decisao = base.aderencia >= minimo ? "progredir" : "reconstruir";
  const comeco = `Aderência de ${base.aderencia}% (${base.feitas} de ${base.previstas} sessões)`;
  return { temPeriodizacao: true, nome: "Ondulatória diária (pesado, médio e leve)", ...base, decisao, retorno: false, encerrado: true, texto: decisao === "progredir" ? `${comeco}, acima do mínimo de ${minimo}%. O próximo ciclo pode progredir.` : `${comeco}, abaixo do mínimo de ${minimo}%. Sugiro recomeçar mais leve para reconstruir a constância antes de subir a carga.` };
}
export function demoSaude(alunoId) {
  const f = saudeDemo[alunoId] || { regioes: [], liberacao: null, dispensadas: [], parq: "sem_resposta" };
  const sugerir = alunoId === "demo-1" && !f.regioes.includes("ombro") && !f.dispensadas.includes("ombro");
  return {
    regioes: [...f.regioes],
    liberacao: f.liberacao,
    parq: f.parq,
    exigeLiberacao: f.parq === "alerta" && !f.liberacao,
    travado: false,
    sugestoes: sugerir ? [{ regiao: "ombro", rotulo: ROTULOS_REGIAO.ombro, vezes: 3 }] : [],
  };
}
export function demoSaudeSalvar(alunoId, corpo) {
  const f = (saudeDemo[alunoId] = saudeDemo[alunoId] || { regioes: [], liberacao: null, dispensadas: [], parq: "sem_resposta" });
  if (corpo.regioes) {
    f.regioes = [...new Set(corpo.regioes)];
    f.dispensadas = f.dispensadas.filter((r) => !f.regioes.includes(r));
  }
  if (corpo.liberacao) f.liberacao = corpo.liberacao.registrada ? f.liberacao || { em: new Date().toISOString().slice(0, 10) } : null;
  if (corpo.dispensar && !f.dispensadas.includes(corpo.dispensar)) f.dispensadas.push(corpo.dispensar);
}
// Referências na demonstração: o aluno de exemplo é um homem de 34 anos, então valem as faixas dele (iguais às do servidor).
const DEMO_FAIXAS = {
  "Teste de Cooper: corrida de 12 minutos (metros)": { fonte: "Teste de Cooper de 12 minutos", citacao: "Cooper KH. A means of assessing maximal oxygen uptake. JAMA 1968;203:201-204 (faixas por idade e sexo, como publicadas para o teste).", unidade: "m", grupo: "homens de 30 a 39 anos", faixas: [["Fraco", "menos de 1.500 m", 0], ["Abaixo da média", "1.500 a 1.899 m", 1500], ["Média", "1.900 a 2.299 m", 1900], ["Acima da média", "2.300 a 2.700 m", 2300], ["Excelente", "mais de 2.700 m", 2701]] },
  "Flexão de braço": { fonte: "CSEP-PATH / ACSM", citacao: "Canadian Society for Exercise Physiology (CSEP-PATH), a partir de Payne et al. Can J Appl Physiol 2000;25:430-442, reproduzida nas diretrizes do ACSM. Flexão padrão para homens.", unidade: "reps", grupo: "homens de 30 a 39 anos", faixas: [["Precisa melhorar", "menos de 12 reps", 0], ["Razoável", "12 a 16 reps", 12], ["Bom", "17 a 21 reps", 17], ["Muito bom", "22 a 29 reps", 22], ["Excelente", "30 reps ou mais", 30]] },
};
// Índices de concursos na demonstração (o aluno de exemplo é homem): [edital, mínimo, nota máxima (ou null), unidade, nota máxima exige passar do número].
const DEMO_EDITAIS = {
  "Barra fixa": [["PF 2021", 2, 5, "reps"], ["PRF 2021", 3, 9, "reps"], ["EsPCEx 2026/27", 3, null, "reps"]],
  "Teste de Cooper: corrida de 12 minutos (metros)": [["PF 2021", 2000, 2600, "m", true], ["PRF 2021", 2301, 2901, "m"], ["EsPCEx 2026/27", 2450, null, "m"]],
  "Flexão de braço": [["EsPCEx 2026/27", 21, null, "reps"]],
  "Abdominal completo (sit-up)": [["PRF 2021", 35, 59, "reps"]],
};
const demoEditais = (nome, valor) =>
  (DEMO_EDITAIS[nome] || []).map(([edital, min, max, un, excl]) => ({
    id: edital,
    nome: edital,
    completo: "Texto do edital (exemplo da demonstração): o servidor traz o edital e o ano de cada concurso.",
    aplicavel: true,
    atingiu: Number(valor) >= min,
    minimo: `${min.toLocaleString("pt-BR")} ${un} ou mais`,
    maximo: max != null ? `${excl ? "mais de " : ""}${max.toLocaleString("pt-BR")} ${un}${excl ? "" : " ou mais"}` : null,
    notaMaxima: max != null && (excl ? Number(valor) > max : Number(valor) >= max),
  }));
export function demoReferenciasTestes(itens) {
  return {
    oculto: false,
    liberadoAoAluno: true,
    itens: itens.map((i) => {
      const t = DEMO_FAIXAS[i.nome];
      const editais = demoEditais(i.nome, i.valor);
      if (!t) return { nome: i.nome, referencia: false, editais };
      const nivel = t.faixas.reduce((n, f, k) => (Number(i.valor) >= f[2] ? k : n), 0);
      return { nome: i.nome, referencia: true, aplicavel: true, fonte: t.fonte, citacao: t.citacao, tipo: "faixa", nivel, rotulo: t.faixas[nivel][0], faixaTexto: t.faixas[nivel][1], grupo: t.grupo, faixas: t.faixas.map((f, k) => ({ rotulo: f[0], texto: f[1], atual: k === nivel })), editais };
    }),
  };
}
export function demoRegistrarTestes(corpo) {
  const id = `dt-${Date.now()}`;
  for (const e of (corpo.exercicios || []).filter((x) => (x.series || []).length)) demoTestesNovos.push({ nome: e.nome, ponto: { sessaoId: id, data: new Date().toISOString(), series: (e.series || []).map((s) => ({ reps: s.reps, carga: s.carga ?? 0, ...(s.valor != null ? { valor: s.valor } : {}) })), execucao: e.execucao || null, comentario: e.comentario || null, ...(e.videoPath ? { temVideo: true } : {}) } });
  return id;
}

// Os testes físicos usam exercícios da biblioteca: na demonstração, todos os testes prontos já estão nela (alguns com vídeo).
import { TESTES as TESTES_PRONTOS } from "./testes";
const CATEGORIA_DO_GRUPO = { forca: "Força", resistencia: "Força", potencia: "Potência", agilidade: "Agilidade", cardio: "Cardio", mobilidade: "Mobilidade" };
const VIDEO_DEMO_TESTE = { "Salto vertical com contramovimento": "https://www.youtube.com/shorts/F4Q1g2z8MWM", "Shuttle run 5-10-5": "https://www.youtube.com/watch?v=pCPyqW60Wuk" };
TESTES_PRONTOS.forEach((t, i) => {
  if (demoExercicios.some((e) => e.nome === t.nome)) return;
  demoExercicios.push({ id: `dx-t${i}`, nome: t.nome, categoria: CATEGORIA_DO_GRUPO[t.grupo] || "Força", grupoMuscular: "Corpo todo", equipamento: "Peso do corpo", videoUrl: VIDEO_DEMO_TESTE[t.nome] || undefined, explicacao: t.como, compartilhado: true, editavel: false, meu: false, minhaVersao: false, criadoEm: new Date(Date.now() - (i + 12) * 86400000).toISOString() });
});

// Check-in diário de exemplo (modo demonstração): duas semanas para o gráfico "Rotina", com dor repetida e humor que melhorou.
// [dias atrás, energia, sono, humor, dor?]. O cálculo de verdade é do servidor (functions/lib/checkin-diario.js); aqui são números fixos.
const demoCheckinsLinhas = [
  [9, 3, 4, 3], [8, 4, 4, 3], [7, 3, 4, 3], [5, 3, 3, 3], [4, 3, 4, 3, "joelho"], [3, 4, 3, 4], [2, 3, 4, 4], [1, 4, 3, 4, "joelho"], [0, 5, 4, 5],
].map(([atras, energia, sono, humor, dorLocal]) => ({ data: demoIso(new Date(Date.now() - atras * 86400000)), energia, sono, humor, dor: !!dorLocal, dorLocal: dorLocal || null, habitos: null, origem: atras === 1 ? "treinador" : "aluno" }));
const demoMedia = (linhas, campo) => {
  const v = linhas.map((l) => l[campo]).filter(Boolean);
  return v.length ? Math.round((v.reduce((t, x) => t + x, 0) / v.length) * 10) / 10 : null;
};
const demoMedias = (linhas) => ({ energia: demoMedia(linhas, "energia"), sono: demoMedia(linhas, "sono"), humor: demoMedia(linhas, "humor") });
export function demoCheckinDiario() {
  const hoje = demoIso(new Date());
  const dow = (new Date().getDay() + 6) % 7;
  const segunda = demoIso(new Date(Date.now() - dow * 86400000));
  const de7 = demoIso(new Date(Date.now() - 6 * 86400000));
  const de14 = demoIso(new Date(Date.now() - 13 * 86400000));
  const sete = demoCheckinsLinhas.filter((l) => l.data >= de7);
  const dor = sete.filter((l) => l.dor);
  return {
    dias: demoCheckinsLinhas,
    hoje: demoCheckinsLinhas.some((l) => l.data === hoje),
    semana: demoMedias(demoCheckinsLinhas.filter((l) => l.data >= segunda)),
    medias: demoMedias(sete),
    anteriores: demoMedias(demoCheckinsLinhas.filter((l) => l.data >= de14 && l.data < de7)),
    leituras: [
      ...(dor.length >= 2 ? [{ id: "dor_repetida", metrica: "dor", nivel: "atencao", dias: dor.length, locais: ["joelho"] }] : []),
      { id: "humor_melhora", metrica: "humor", nivel: "bom", valor: demoMedia(sete, "humor"), anterior: 3, dias: sete.length },
    ],
  };
}
// Check-in rápido na demonstração: troca (ou cria) o de hoje, como o servidor faz.
export function demoSalvarCheckinDiario(c) {
  const hoje = demoIso(new Date());
  const i = demoCheckinsLinhas.findIndex((l) => l.data === hoje);
  const atual = i >= 0 ? demoCheckinsLinhas[i] : {};
  const dor = c.dor === true;
  const novo = { data: hoje, energia: c.energia || atual.energia || null, sono: c.sono || atual.sono || null, humor: c.humor || atual.humor || null, dor, dorLocal: dor ? c.dorLocal || null : null, habitos: null, origem: "aluno" };
  if (i >= 0) demoCheckinsLinhas[i] = novo;
  else demoCheckinsLinhas.push(novo);
  return { success: true, ...demoCheckinDiario() };
}

// ---- Dicas do personal (demonstração): o personal cria, edita e apaga; o aluno lê as que combinam com o nível e o objetivo dele. ----
const demoDicasLista = [
  { id: "dica-1", titulo: "Técnica antes de carga", corpo: "Nas primeiras semanas o objetivo é aprender o movimento: carga leve, descida controlada e só aumente quando as últimas repetições saírem limpas. Ficou em dúvida? Grave um vídeo e envie pelo app.", categoria: "treino", niveis: ["iniciante"], objetivos: [], ativa: true },
  { id: "dica-2", titulo: "Fuja das dietas radicais", corpo: "Cortes drásticos derrubam energia, treino e constância. Pequenas trocas que você mantém (mais proteína e fibras, menos ultraprocessados) funcionam melhor. Combine com seu nutricionista.", categoria: "alimentacao", niveis: [], objetivos: ["emagrecimento"], ativa: true },
  { id: "dica-3", titulo: "Semana leve também é treino", corpo: "A cada 4 a 8 semanas, uma semana com menos volume ou carga deixa o corpo absorver o trabalho. O app já planeja essas semanas na sua periodização.", categoria: "recuperacao", niveis: ["avancado"], objetivos: [], ativa: true },
  { id: "dica-4", titulo: "O sono faz parte do treino", corpo: "É dormindo que o corpo repara o músculo e recarrega a energia do dia seguinte. Tente dormir e acordar em horários parecidos e deixe o celular longe da cama 30 minutos antes.", categoria: "recuperacao", niveis: [], objetivos: [], ativa: true },
  { id: "dica-5", titulo: "Progressão é o motor do ganho", corpo: "Quando todas as repetições saem com boa técnica, suba um pouco a carga no próximo treino. O app mostra a sugestão de aumento no seu treino.", categoria: "treino", niveis: ["intermediario", "avancado"], objetivos: ["hipertrofia"], ativa: true },
];
const demoModelosDicas = [
  { chave: "agua", categoria: "recuperacao", niveis: [], objetivos: [], titulo: "Água ao longo do dia", corpo: "Não espere sentir sede para beber água: comece o dia com um copo e leve uma garrafa para o treino." },
  { chave: "checkin", categoria: "motivacao", niveis: [], objetivos: [], titulo: "Seu check-in me ajuda a ajustar o treino", corpo: "Leva 15 segundos: energia, sono, humor e dor. Com ele eu sei quando aliviar ou apertar o seu treino." },
  { chave: "ini-constancia", categoria: "motivacao", niveis: ["iniciante"], objetivos: [], titulo: "Constância vale mais que intensidade", corpo: "Três treinos simples por semana, todas as semanas, vencem um mês heroico seguido de pausa." },
  { chave: "emag-balanca", categoria: "motivacao", niveis: [], objetivos: ["emagrecimento"], titulo: "A balança não conta tudo", corpo: "O peso oscila com água, sal e sono. Olhe também as medidas, as fotos e as cargas na aba Evolução do app." },
  { chave: "rot-horario", categoria: "rotina", niveis: [], objetivos: [], titulo: "Escolha um horário fixo", corpo: "Treinar no mesmo horário cria hábito. Escolha o momento do dia em que você tem mais chance de cumprir e proteja esse compromisso como uma reunião." },
  { chave: "cmp-dois-min", categoria: "comportamento", niveis: [], objetivos: [], titulo: "A regra dos dois minutos", corpo: "Sem vontade? Comprometa-se com só dois minutos: calce o tênis e comece o aquecimento. Quase sempre você continua." },
  { chave: "car-conversa", categoria: "cardio", niveis: [], objetivos: [], titulo: "O teste da conversa", corpo: "No cardio leve, você deve conseguir falar frases curtas sem ficar sem ar. Se não consegue, diminua um pouco o ritmo." },
  { chave: "forca-video", categoria: "treino", niveis: [], objetivos: ["forca"], titulo: "Grave a sua série mais pesada", corpo: "Um vídeo curto mostra detalhes que você não sente na hora. Envie pelo app: eu corrijo e você sobe a carga com segurança." },
];
const demoChegaAoAluno = (d, a) => (!d.niveis.length || d.niveis.includes(a.nivel)) && (!d.objetivos.length || d.objetivos.includes(a.objetivo));

export function demoDicasPersonal() {
  const ativos = demoAlunos.filter((a) => a.status === "ativo");
  const dicas = demoDicasLista.map((d) => ({ ...d, alcance: ativos.filter((a) => demoChegaAoAluno(d, a)).length }));
  return {
    dicas,
    modelos: demoModelosDicas.map((m) => ({ ...m, adicionada: dicas.some((d) => d.titulo === m.titulo) })),
    ligado: true,
    dias: [1, 3, 5],
    alunosAtivos: ativos.length,
    semNivel: ativos.filter((a) => !a.nivel).length,
    semObjetivo: ativos.filter((a) => !a.objetivo).length,
  };
}

// Criar, editar, apagar ou adicionar sugestões na demonstração, como o servidor faz.
export function demoDicasAcao(c) {
  if (c.acao === "criar") demoDicasLista.unshift({ id: `dica-${Date.now()}`, titulo: c.titulo, corpo: c.corpo, categoria: c.categoria || "treino", niveis: c.niveis || [], objetivos: c.objetivos || [], ativa: true });
  else if (c.acao === "editar") {
    const i = demoDicasLista.findIndex((d) => d.id === c.id);
    if (i >= 0) demoDicasLista[i] = { ...demoDicasLista[i], ...c, acao: undefined };
  } else if (c.acao === "apagar") {
    const i = demoDicasLista.findIndex((d) => d.id === c.id);
    if (i >= 0) demoDicasLista.splice(i, 1);
  } else if (c.acao === "modelos") {
    for (const m of demoModelosDicas.filter((x) => (c.modelos || []).includes(x.chave) && !demoDicasLista.some((d) => d.titulo === x.titulo))) {
      demoDicasLista.unshift({ id: `dica-${m.chave}`, titulo: m.titulo, corpo: m.corpo, categoria: m.categoria, niveis: m.niveis, objetivos: m.objetivos, ativa: true });
    }
  }
  return { success: true, ...demoDicasPersonal() };
}

// O aluno da demonstração (Rebeca: iniciante, quer emagrecer) lê só o que combina com ela; duas já chegaram como aviso.
export function demoDicasAluno() {
  const hoje = new Date();
  const dia = (n) => demoIso(new Date(hoje.getTime() - n * 86400000));
  const avisos = { "dica-2": dia(2), "dica-1": dia(4) };
  return {
    dicas: demoDicasLista
      .filter((d) => d.ativa && demoChegaAoAluno(d, demoAluno))
      .map((d) => ({ id: d.id, titulo: d.titulo, corpo: d.corpo, categoria: d.categoria, enviadaEm: avisos[d.id] || null }))
      .sort((a, b) => (b.enviadaEm || "").localeCompare(a.enviadaEm || "")),
  };
}

// ---- Diagnóstico do aluno (demonstração) ----
// O aluno de exemplo (Rebeca) ainda não respondeu; ao salvar, o estado muda e o personal vê a leitura pronta. Os alunos 1 e 4 já têm leitura
// (a 4, parcial, com lacunas); a Marina (sem treino) mostra o aluno que ainda não respondeu. O servidor faz a conta de verdade (lib/diagnostico.js).
let demoDiagnosticoEstado = { respondido: false, respostas: {}, respondidoEm: null };
const di = (id, origem, valor, uso = "sugestao", lacuna = null) => ({ id, origem, valor, uso, ...(lacuna ? { lacuna } : {}) });
const demoLacunas = {
  objetivo: { aviso: "O aluno não informou o objetivo.", alternativa: "Usei saúde e longevidade (esforço confortável e constância). Troque se combinarem outro objetivo." },
  nivel: { aviso: "O aluno não contou a experiência com treino.", alternativa: "Comecei como iniciante (o mais seguro). Dá para subir o nível depois das primeiras semanas, pela carga que ele atingir." },
  dias: { aviso: "O aluno não disse quantos dias por semana consegue treinar.", alternativa: "Usei 3 treinos por semana, que funciona para quase todo mundo. Ajuste se a rotina dele permitir mais." },
  minutos: { aviso: "O aluno não disse quanto tempo tem por treino.", alternativa: "Considerei 60 minutos. Se ele tiver menos, escolha um treino mais curto." },
  cuidados: { aviso: "O aluno não respondeu se sente dor ou tem lesão.", alternativa: "Considerei sem restrições. Pergunte antes de atribuir: dor em ombro, joelho ou lombar muda os exercícios." },
  condicoes: { aviso: "O aluno não respondeu sobre pressão, diabetes, coração e outras condições.", alternativa: "Considerei que não há. Confirme com ele (e veja o PAR-Q) antes de intensificar." },
};
const demoLeituras = {
  "demo-1": {
    respondido: true, respondidoEm: "2026-12-16T13:10:00Z",
    perfil: { objetivo: "emagrecimento", nivel: "iniciante", pausa: false, dias: 3, minutos: 45, local: "academia", modalidade: "musculacao", restricoes: ["joelho"], conservador: false, esforco: "padrao", leve: "", foco: "gluteo", semanas: 12, idade: 29, genero: "feminino" },
    itens: [di("objetivo", "ficha", "emagrecimento"), di("nivel", "ficha", "iniciante"), di("situacao", "aluno", "treinando"), di("dias", "aluno", 3), di("minutos", "aluno", 45), di("local", "aluno", "academia"), di("modalidade", "aluno", "musculacao"), di("cuidados", "aluno", ["joelho"]), di("condicoes", "aluno", ["nenhum"]), di("recuperacao", "aluno", { sono: "6a7", estresse: "medio" }), di("foco", "aluno", "gluteo"), di("meta", "aluno", { texto: "Casamento", data: "2027-03-12" }), di("evitar", "aluno", "burpee", "conferir")],
    triagem: { nivel: "vermelho", motivos: ["O PAR-Q tem alerta (alguma resposta \"sim\")", "Cuidado em 2 regiões do corpo"], precisaLiberacao: true, liberado: false },
    recado: "Montei 3 treinos por semana, cerca de 45 minutos cada, pensando em emagrecer. Levei em conta o cuidado com joelho. Nosso foco é chegar bem em \"Casamento\" em 12 semanas.",
    avisos: [{ tipo: "info", texto: "Há uma meta com data (Casamento): montei o ciclo com 12 semanas para chegar a ela." }, { tipo: "atencao", texto: 'O aluno pediu para evitar: "burpee". Confira os exercícios do treino antes de atribuir.' }],
  },
  "demo-4": {
    respondido: true, respondidoEm: "2026-12-15T09:40:00Z",
    perfil: { objetivo: "forca", nivel: "intermediario", pausa: false, dias: 4, minutos: 60, local: "maquinas", modalidade: "musculacao", restricoes: [], conservador: false, esforco: "padrao", leve: "", idade: 41, genero: "masculino" },
    itens: [di("objetivo", "ficha", "forca"), di("nivel", "ficha", "intermediario"), di("situacao", "assumido", "treinando", "sugestao", { aviso: "O aluno não disse se está treinando ou parado.", alternativa: 'Considerei que ele está treinando. Se voltou de uma pausa, ligue "Voltando de uma pausa" na sugestão.' }), di("dias", "aluno", 4), di("minutos", "assumido", 60, "sugestao", demoLacunas.minutos), di("local", "aluno", "maquinas"), di("modalidade", "ficha", "musculacao"), di("cuidados", "assumido", [], "sugestao", demoLacunas.cuidados), di("condicoes", "assumido", [], "sugestao", demoLacunas.condicoes), di("recuperacao", "assumido", null, "sugestao", { aviso: "O aluno não contou sobre sono e estresse.", alternativa: 'Mantive o esforço padrão do tipo de periodização. Ajuste em "Variáveis" se ele dorme pouco.' })],
    triagem: { nivel: "vermelho", motivos: ["O PAR-Q tem alerta (alguma resposta \"sim\")"], precisaLiberacao: true, liberado: false },
    recado: "",
    avisos: [{ tipo: "info", texto: "O aluno deixou algumas perguntas em branco: veja abaixo o que o sistema assumiu em cada uma." }],
  },
};
export function demoDiagnosticoDoAluno(alunoId) {
  if (demoLeituras[alunoId]) return { ...demoLeituras[alunoId], respostas: {} };
  const a = demoAlunos.find((x) => x.id === alunoId) || {};
  const doFicha = (id, valor) => di(id, "ficha", valor);
  return {
    respondido: false, respondidoEm: null, respostas: {},
    perfil: { objetivo: a.objetivo || "saude", nivel: a.nivel || "iniciante", pausa: false, dias: 3, minutos: 60, local: "academia", modalidade: "musculacao", restricoes: [], conservador: false, esforco: "padrao", leve: "", idade: a.idade || null, genero: a.genero || null },
    itens: [
      a.objetivo ? doFicha("objetivo", a.objetivo) : di("objetivo", "assumido", "saude", "sugestao", demoLacunas.objetivo),
      a.nivel ? doFicha("nivel", a.nivel) : di("nivel", "assumido", "iniciante", "sugestao", demoLacunas.nivel),
      di("dias", "assumido", 3, "sugestao", demoLacunas.dias), di("minutos", "assumido", 60, "sugestao", demoLacunas.minutos),
      di("cuidados", "assumido", [], "sugestao", demoLacunas.cuidados), di("condicoes", "assumido", [], "sugestao", demoLacunas.condicoes),
    ],
    triagem: { nivel: "verde", motivos: [], precisaLiberacao: false, liberado: false },
    recado: "",
    avisos: [{ tipo: "atencao", texto: "O aluno ainda não respondeu o diagnóstico: a sugestão usa as alternativas abaixo. Peça agora e refaça em um toque quando ele responder." }, { tipo: "atencao", texto: "O aluno ainda não respondeu o questionário de saúde (PAR-Q)." }],
  };
}
export const demoDiagnosticoAluno = () => ({ ...demoDiagnosticoEstado, pedir: true, contexto: { idade: 29, online: true } });
export function demoDiagnosticoSalvar(respostas) {
  demoDiagnosticoEstado = { respondido: true, respostas: { ...respostas }, respondidoEm: new Date().toISOString() };
  return { success: true };
}

// Testes sugeridos pela anamnese (demonstração): o servidor calcula de verdade pelo perfil; aqui um exemplo para o aluno online e outro para o presencial.
const T = (nome, prioridade, motivo, modo, minutos, extra = {}) => ({ nome, prioridade, motivo, modo, minutos, ...extra });
const SUGESTAO_ONLINE = {
  publico: "geral", bateria: null, respondido: true, menor: false, avisos: [],
  sugestoes: [
    T("Caminhada de 6 minutos (metros)", "essencial", "Condicionamento de base para escolher a intensidade do cardio.", "auto", 8),
    T("Sentar e levantar da cadeira (30 s)", "essencial", "Força das pernas e ponto de partida para comparar nos próximos meses.", "auto", 2),
    T("Flexão de joelhos", "recomendado", "Força de empurrar com o peso do corpo.", "auto", 3, { adaptado: "Flexão de braço" }),
    T("Prancha abdominal com joelhos apoiados (segundos)", "opcional", "Resistência do core, útil para escolher exercícios de tronco.", "auto", 2, { adaptado: "Prancha abdominal (segundos)" }),
  ],
  pacote: ["Caminhada de 6 minutos (metros)", "Sentar e levantar da cadeira (30 s)", "Flexão de joelhos"], minutosDoPacote: 13,
};
const SUGESTAO_PRESENCIAL = {
  publico: "geral", bateria: null, respondido: true, menor: false, avisos: [],
  sugestoes: [
    T("Sentar e levantar da cadeira (30 s)", "recomendado", "Força das pernas e ponto de partida para comparar nos próximos meses.", "auto", 2),
    T("Flexão de braço", "recomendado", "Força de empurrar com o peso do corpo.", "auto", 3),
    T("Agachamento livre", "recomendado", "Estima a força máxima (1RM) sem levantar o máximo de verdade: base para as cargas.", "presencial", 10),
    T("Supino reto com barra", "recomendado", "Estima a força máxima (1RM) sem levantar o máximo de verdade: base para as cargas.", "presencial", 10),
    T("Prancha abdominal (segundos)", "opcional", "Resistência do core, útil para escolher exercícios de tronco.", "auto", 2),
  ],
  pacote: [], minutosDoPacote: 0,
};
// Zonas de corrida da demonstração (conta feita pelo servidor; aqui só valores prontos). A Rebeca tem um Cooper de 2.800 m; os outros ainda não têm teste.
const ZONAS_BASE = { "demo-1": {"zonas":[{"zona":1,"nome":"Recuperação","apelido":"Recuperação ativa","para":"Muito leve, dá para conversar sem esforço. Dia seguinte ao treino forte e aquecimento.","fc":{"min":94,"max":113,"pctMin":50,"pctMax":60},"ritmo":{"maisRapido":367,"maisLento":null,"pctMin":null,"pctMax":70,"kmhMin":null,"kmhMax":9.8}},{"zona":2,"nome":"Leve","apelido":"Base aeróbica","para":"Confortável, ainda dá para conversar. A maior parte dos treinos fica aqui.","fc":{"min":113,"max":132,"pctMin":60,"pctMax":70},"ritmo":{"maisRapido":321,"maisLento":367,"pctMin":70,"pctMax":80,"kmhMin":9.8,"kmhMax":11.2}},{"zona":3,"nome":"Moderada","apelido":"Ritmo de maratona","para":"Firme e controlado, só frases curtas. Corridas progressivas e ritmo de prova longa.","fc":{"min":132,"max":150,"pctMin":70,"pctMax":80},"ritmo":{"maisRapido":292,"maisLento":321,"pctMin":80,"pctMax":88,"kmhMin":11.2,"kmhMax":12.3}},{"zona":4,"nome":"Intensa","apelido":"Limiar","para":"Forte e sustentado, só palavras soltas. Ritmo de 10 km e treinos de limiar.","fc":{"min":150,"max":169,"pctMin":80,"pctMax":90},"ritmo":{"maisRapido":271,"maisLento":292,"pctMin":88,"pctMax":95,"kmhMin":12.3,"kmhMax":13.3}},{"zona":5,"nome":"Máxima","apelido":"VO2 máx.","para":"Muito forte, só por poucos minutos. Tiros e intervalados longos.","fc":{"min":169,"max":188,"pctMin":90,"pctMax":100},"ritmo":{"maisRapido":245,"maisLento":271,"pctMin":95,"pctMax":105,"kmhMin":13.3,"kmhMax":14.7}}],"vam":{"kmh":14,"origem":"teste","detalhe":"Cooper 12 min","data":"2026-12-10"},"vo2":{"valor":51.3,"origem":"teste","detalhe":"Cooper 12 min","data":"2026-12-10"},"outras":[],"fc":{"max":188,"origem":"idade","repouso":null}} };
const ZONAS_SEM_TESTE = {"zonas":[{"zona":1,"nome":"Recuperação","apelido":"Recuperação ativa","para":"Muito leve, dá para conversar sem esforço. Dia seguinte ao treino forte e aquecimento.","fc":{"min":92,"max":110,"pctMin":50,"pctMax":60},"ritmo":null},{"zona":2,"nome":"Leve","apelido":"Base aeróbica","para":"Confortável, ainda dá para conversar. A maior parte dos treinos fica aqui.","fc":{"min":110,"max":129,"pctMin":60,"pctMax":70},"ritmo":null},{"zona":3,"nome":"Moderada","apelido":"Ritmo de maratona","para":"Firme e controlado, só frases curtas. Corridas progressivas e ritmo de prova longa.","fc":{"min":129,"max":147,"pctMin":70,"pctMax":80},"ritmo":null},{"zona":4,"nome":"Intensa","apelido":"Limiar","para":"Forte e sustentado, só palavras soltas. Ritmo de 10 km e treinos de limiar.","fc":{"min":147,"max":166,"pctMin":80,"pctMax":90},"ritmo":null},{"zona":5,"nome":"Máxima","apelido":"VO2 máx.","para":"Muito forte, só por poucos minutos. Tiros e intervalados longos.","fc":{"min":166,"max":184,"pctMin":90,"pctMax":100},"ritmo":null}],"vam":null,"vo2":null,"outras":[],"fc":{"max":184,"origem":"idade","repouso":null}};
const demoReferencia = {};
const FRACOES_DEMO = [[null, 0.7], [0.7, 0.8], [0.8, 0.88], [0.88, 0.95], [0.95, 1.05]];
export function demoZonasCorrida(alunoId, { paraAluno = false } = {}) {
  const ref = demoReferencia[alunoId] || { vamKmh: null, vo2Max: null, fcRepouso: null };
  const base = ZONAS_BASE[alunoId] || ZONAS_SEM_TESTE;
  let r = { ...base, zonas: base.zonas.map((z) => ({ ...z })) };
  // Só demonstração: refaz o ritmo com a VAM digitada (no app de verdade essa conta é do servidor).
  if (ref.vamKmh) {
    const pace = (f) => Math.round(3600 / (ref.vamKmh * f));
    r = { ...r, vam: { kmh: ref.vamKmh, origem: "manual", detalhe: "Informada pelo personal", data: null }, zonas: r.zonas.map((z, i) => { const [a, b] = FRACOES_DEMO[i]; return { ...z, ritmo: { maisRapido: pace(b), maisLento: a === null ? null : pace(a), pctMin: a === null ? null : Math.round(a * 100), pctMax: Math.round(b * 100) } }; }) };
  }
  if (ref.vo2Max) r = { ...r, vo2: { valor: ref.vo2Max, origem: "manual", detalhe: "Informado pelo personal (medido)", data: null } };
  else if (!r.vo2 && ref.vamKmh) r = { ...r, vo2: { valor: Math.round(ref.vamKmh * 35) / 10, origem: "vam", detalhe: "Pela VAM informada (3,5 x VAM)", data: null } };
  return paraAluno ? { visivel: true, ...r } : { visivel: true, ...r, manual: ref, testes: [] };
}
export function demoSalvarReferenciaCorrida(alunoId, corpo) {
  const n = (v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(",", ".")));
  demoReferencia[alunoId] = { vamKmh: n(corpo.vamKmh), vo2Max: n(corpo.vo2Max), fcRepouso: n(corpo.fcRepouso) };
  return { success: true, ...demoZonasCorrida(alunoId) };
}

const demoPedidos = {}; // o pedido aberto de cada aluno online da demonstração (a Rebeca, que é quem usa o app do aluno, já tem um)
const MEDIDA_DEMO = { "Caminhada de 6 minutos (metros)": ["valor", "m"], "Sentar e levantar da cadeira (30 s)": ["reps", "reps"], "Flexão de joelhos": ["reps", "reps"], "Flexão de braço": ["reps", "reps"], "Prancha abdominal (segundos)": ["valor", "s"], "Prancha abdominal com joelhos apoiados (segundos)": ["valor", "s"] };
function criarPedidoDemo(alunoId, nomes, origem) {
  const por = Object.fromEntries(SUGESTAO_ONLINE.sugestoes.map((s) => [s.nome, s]));
  demoPedidos[alunoId] = {
    id: "ped-demo", status: "pendente", origem, criadoEm: new Date().toISOString(), enviadoEm: new Date().toISOString(),
    testes: nomes.map((nome) => ({ nome, motivo: por[nome] ? por[nome].motivo : "Pedido pelo seu personal.", prioridade: por[nome] ? por[nome].prioridade : "recomendado", estado: "pendente", medida: (MEDIDA_DEMO[nome] || ["reps", "reps"])[0], unidade: (MEDIDA_DEMO[nome] || ["reps", "reps"])[1] })),
  };
}
criarPedidoDemo("demo-1", SUGESTAO_ONLINE.pacote, "automatico");
export const demoTestesPedidoAluno = () => ({ pedido: demoPedidos["demo-1"] && demoPedidos["demo-1"].status === "pendente" ? demoPedidos["demo-1"] : null });
export function demoRegistrarPedido(resultados, pulados) {
  const p = demoPedidos["demo-1"];
  if (!p) return { concluido: true, feitos: 0, pulados: 0 };
  const feitos = new Set((resultados || []).map((r) => r.nome));
  const testes = p.testes.map((t) => (feitos.has(t.nome) ? { ...t, estado: "feito" } : (pulados || []).includes(t.nome) ? { ...t, estado: "pulado" } : t));
  const fim = testes.every((t) => t.estado !== "pendente");
  demoPedidos["demo-1"] = { ...p, testes, status: fim ? "concluido" : p.status };
  return { concluido: fim, feitos: feitos.size, pulados: (pulados || []).length };
}
export function demoTestesSugeridos(alunoId) {
  const a = demoAlunos.find((x) => x.id === alunoId) || {};
  const online = a.tipo === "consultoria";
  const pedido = demoPedidos[alunoId] || null;
  return { ativo: true, tipo: a.tipo || "presencial", regras: { classificacao: true, sugerir: true, pedirAuto: true }, sugestao: online ? SUGESTAO_ONLINE : SUGESTAO_PRESENCIAL, pedido: pedido && pedido.status !== "concluido" ? pedido : null };
}
export function demoPedirTestes(alunoId, testes) {
  criarPedidoDemo(alunoId, testes && testes.length ? testes : SUGESTAO_ONLINE.pacote, "personal");
  return { success: true, pedido: demoPedidos[alunoId] };
}
export function demoDispensarPedido(alunoId) {
  delete demoPedidos[alunoId];
  return { success: true };
}

// Adaptar aos cuidados (demonstração): o servidor confere cada exercício de verdade; aqui as mesmas ideias em pequeno.
// Cuidado com o joelho troca os exercícios pesados para ele; o que o aluno quis evitar (Rebeca: burpee) fica sem alternativa.
const DEMO_RISCO_JOELHO = /agachamento|afundo|leg press|salto|burpee/i;
export function demoAdaptar(dias, regioes) {
  const joelho = (regioes || ["joelho"]).includes("joelho");
  const trocas = [];
  (dias || []).forEach((d, dia) => (d.exercicios || []).forEach((e, indice) => {
    if (/burpee/i.test(e.nome)) trocas.push({ dia, indice, de: e.nome, origem: "evitar", motivo: "você pediu para evitar \"burpee\"", por: null });
    else if (joelho && DEMO_RISCO_JOELHO.test(e.nome)) trocas.push({ dia, indice, de: e.nome, origem: "cuidado", motivo: "alta carga no joelho (cuidado registrado)", por: { nome: /leg press/i.test(e.nome) ? "Mesa flexora" : "Cadeira flexora", grupo: "Pernas", categoria: "Força", equipamento: "Máquina", videoUrl: null } });
  }));
  return { trocas, regioes: regioes || ["joelho"], analisados: (dias || []).reduce((n, d) => n + (d.exercicios || []).length, 0) };
}
