// Dados de demonstração — usados só quando não há Firebase configurado ou o
// usuário escolhe "Continuar em modo demonstração" no login. Nenhuma chamada
// de API acontece nesse modo.

export const demoTreinador = { id: "demo-treinador", nome: "Luis Felipe", marca: "GO ON Digital Fit", brandColor: "rgb(var(--c-marca))" };

export const demoAlunos = [
  { id: "demo-1", treinadorId: "demo-treinador", nome: "Rebeca Vaz", tipo: "consultoria", status: "ativo", idade: 29, pesoKg: 68, genero: "feminino", diasSemTreinar: 0, comTreino: true, gamificacao: true, toleranciaAtrasoDias: 0, treinadorNome: "Luis Felipe" },
  { id: "demo-2", treinadorId: "demo-treinador", nome: "João Pedro", tipo: "presencial", status: "ativo", idade: 34, pesoKg: 82, genero: "masculino", diasSemTreinar: 9, comTreino: true },
  { id: "demo-3", treinadorId: "demo-treinador", nome: "Marina Costa", tipo: "consultoria", status: "ativo", idade: 26, pesoKg: 60, genero: "feminino", diasSemTreinar: null, comTreino: false },
];

export const demoAluno = demoAlunos[0];

export const demoPeriodos = [
  { id: "p1", label: "Junho 2026", date: "10 jun 2026", peso: 106.7, cintura: 104, gordura: 38.5, engajamento: 78, pagamentoStatus: "pago", ratings: { adesao: 3, energia: 3, satisfacao: 4 }, quote: "Comecei bem, mas a primeira semana foi difícil de adaptar a rotina.", notasTreinador: "Fase inicial de adaptação." },
  { id: "p2", label: "Julho 2026", date: "10 jul 2026", peso: 103.2, cintura: 100, gordura: 36.8, engajamento: 92, pagamentoStatus: "pago", ratings: { adesao: 4, energia: 3, satisfacao: 5 }, quote: "Consegui manter a rotina mesmo com a semana corrida no trabalho.", notasTreinador: "Resposta positiva ao cardio intervalado." },
  { id: "p3", label: "Agosto 2026", date: "07 ago 2026", peso: 100.4, cintura: 97, gordura: 34.9, engajamento: 88, pagamentoStatus: "pago", ratings: { adesao: 4, energia: 4, satisfacao: 5 }, quote: "Já sinto diferença na roupa. Motivada pro próximo mês.", notasTreinador: "Evolução consistente." },
];

export const demoNotificacoes = [
  { id: "n1", titulo: "Segunda de partida", corpo: "Sua semana começa agora. Mantenha a rotina.", tipo: "aviso", enviadoEm: "2026-09-01T07:00:00Z", lido: false, curtidas: 4 },
  { id: "n2", titulo: "4 semanas seguidas em dia", corpo: "Constância acima da média da consultoria — segue assim.", tipo: "conquista", enviadoEm: "2026-08-30T19:40:00Z", lido: true, curtidas: 9 },
  { id: "n3", titulo: "Validação semanal", corpo: "Como foi sua semana? Toque para responder.", tipo: "checkin", enviadoEm: "2026-08-29T18:00:00Z", lido: false, curtidas: 2 },
];

export const demoPagamentos = [
  { id: "pg1", referencia: "Mensalidade — agosto", status: "pago", data: "2026-08-12" },
  { id: "pg2", referencia: "Mensalidade — julho", status: "pago", data: "2026-07-12" },
  { id: "pg3", referencia: "Mensalidade — junho", status: "pago", data: "2026-06-12" },
];

// Pendências que o treinador vê em Financeiro — sem isso, o demo de
// treinador nunca mostra esse recurso.
export const demoPendencias = [
  { id: "pd1", alunoNome: "João Pedro", referencia: "Mensalidade — agosto", data: "2026-08-12" },
];

export const demoHRSessions = [
  { id: "hr1", createdAt: "2026-08-28T18:30:00Z", modo: "individual", avgBpm: 138, maxBpm: 172, minBpm: 98, calorias: 410, duracaoSeg: 2640 },
  { id: "hr2", createdAt: "2026-08-25T18:10:00Z", modo: "turma", avgBpm: 145, maxBpm: 180, minBpm: 102, calorias: 380, duracaoSeg: 2400 },
];

// --- Unificação com o GO-ON: admin da plataforma + prescrição de treino ---

export const demoAdmin = { email: "admin@demo.com" };

export const demoTreinadoresAdmin = [
  { id: "t1", nome: "Luis Felipe", marca: "GO ON Digital Fit", email: "luis@goon.com", plano: "ativo", trialTerminaEm: null, mensalidade: 19900, totalAlunos: 42, alunosAtivos: 38, createdAt: "2026-02-10T00:00:00Z" },
  { id: "t2", nome: "Camila Rocha", marca: "Camila Treina", email: "camila@camila.com", plano: "trial", trialTerminaEm: "2026-12-10T00:00:00Z", mensalidade: 14900, totalAlunos: 6, alunosAtivos: 5, createdAt: "2026-11-20T00:00:00Z" },
];

export const demoAdminStats = {
  totalTreinadores: demoTreinadoresAdmin.length,
  emTrial: demoTreinadoresAdmin.filter((t) => t.plano === "trial").length,
  ativos: demoTreinadoresAdmin.filter((t) => t.plano === "ativo").length,
  totalAlunos: demoTreinadoresAdmin.reduce((acc, t) => acc + t.totalAlunos, 0),
  mrr: demoTreinadoresAdmin.filter((t) => t.plano === "ativo").reduce((acc, t) => acc + t.mensalidade, 0),
};

export const demoExercicios = [
  { id: "ex1", nome: "Supino reto com barra", categoria: "Força", grupoMuscular: "Peito", videoUrl: "https://www.youtube.com/watch?v=pCPyqW60Wuk", explicacao: "Escápulas juntas e firmes no banco. Desça a barra até o meio do peito e empurre sem tirar o quadril.", compartilhado: true, editavel: false },
  { id: "ex2", nome: "Supino inclinado com halteres", categoria: "Força", grupoMuscular: "Peito", explicacao: "Banco a 30°. Foque na parte de cima do peito e não deixe os ombros subirem.", compartilhado: true, editavel: false },
  { id: "ex3", nome: "Puxada frontal", categoria: "Força", grupoMuscular: "Costas", explicacao: "Peito aberto. Puxe a barra até a altura do queixo levando os cotovelos para baixo.", compartilhado: true, editavel: false },
  { id: "ex4", nome: "Agachamento livre", categoria: "Força", grupoMuscular: "Quadríceps", explicacao: "Joelhos acompanham a ponta dos pés e o tronco fica firme.", compartilhado: false, editavel: true },
  { id: "ex5", nome: "Hip thrust com barra", categoria: "Força", grupoMuscular: "Glúteos", videoUrl: "https://www.youtube.com/watch?v=3mnHo-F-U4Q", explicacao: "Costas apoiadas no banco e barra sobre o quadril. Empurre o quadril até alinhar com o tronco.", compartilhado: true, editavel: false },
];

const demoDiasPrograma = [
  { id: "d0", nome: "A · Peito e tríceps", exercicios: [
    { nome: "Supino reto com barra", videoUrl: "https://www.youtube.com/watch?v=pCPyqW60Wuk", dica: "Escápulas juntas e firmes no banco. Desça a barra até o meio do peito.", series: [{ reps: 10, carga: 60 }, { reps: 10, carga: 60 }, { reps: 8, carga: 65 }] },
    { nome: "Supino inclinado com halteres", obs: "Desça em 3 segundos.", videoUrl: "https://www.youtube.com/watch?v=F4Q1g2z8MWM", dica: "Banco a 30°. Foque na parte de cima do peito e não deixe os ombros subirem.", series: [{ reps: 12, carga: 22 }, { reps: 12, carga: 22 }, { reps: 10, carga: 24 }] },
    { nome: "Tríceps corda na polia", descanso: 60, series: [{ reps: 15, carga: 20 }, { reps: 15, carga: 20 }] },
  ] },
  { id: "d1", nome: "B · Costas e bíceps", exercicios: [
    { nome: "Puxada frontal", series: [{ reps: 10, carga: 50 }, { reps: 10, carga: 50 }, { reps: 8, carga: 55 }] },
    { nome: "Remada baixa na polia", series: [{ reps: 12, carga: 45 }, { reps: 12, carga: 45 }] },
    { nome: "Rosca direta com barra", series: [{ reps: 10, carga: 25 }, { reps: 10, carga: 25 }] },
  ] },
  { id: "d2", nome: "C · Pernas e ombros", exercicios: [
    { nome: "Agachamento livre", series: [{ reps: 12, carga: 40 }, { reps: 12, carga: 40 }, { reps: 10, carga: 45 }] },
    { nome: "Leg press 45°", series: [{ reps: 12, carga: 120 }, { reps: 12, carga: 120 }] },
    { nome: "Elevação lateral", series: [{ reps: 12, carga: 8 }, { reps: 12, carga: 8 }] },
  ] },
];

export const demoTreinosTemplates = [
  { id: "tt1", nome: "ABC · Hipertrofia", modalidade: "musculacao", nivel: "intermediario", usos: 12, compartilhado: true, editavel: false, semanas: 10, descricao: "Peito e tríceps, costas e bíceps, pernas e ombros.", dias: demoDiasPrograma, exercicios: demoDiasPrograma[0].exercicios },
  { id: "tt2", nome: "Full body (iniciante)", modalidade: "musculacao", nivel: "iniciante", usos: 8, compartilhado: true, editavel: false, semanas: null, descricao: null, dias: [demoDiasPrograma[2]], exercicios: demoDiasPrograma[2].exercicios },
  { id: "tt3", nome: "Base aeróbica Z2", modalidade: "corrida", nivel: "iniciante", usos: 4, compartilhado: false, editavel: true, semanas: 6, descricao: null, dias: [{ nome: "Rodagem leve", exercicios: [{ nome: "Esteira: corrida leve (minutos)", series: [{ reps: 30, carga: null }] }] }], exercicios: [] },
];

// Treino do aluno em demonstração: programa com 3 dias; o aluno pode trocar de dia.
let demoDia = 0;
function treinoDoDiaDemo(i) {
  const dia = demoDiasPrograma[i];
  return {
    title: dia.nome,
    diaIndex: i,
    exercicios: dia.exercicios.map((e, j) => ({
      ...e,
      id: dia.id + "-" + j,
      concluido: i === 0 && j === 0,
      atual: i === 0 ? j === 1 : j === 0,
      series: e.series.map((s) => ({ ...s, feita: i === 0 && j === 0 })),
    })),
  };
}

export function demoTreinoAtual() {
  return {
    id: "ta1",
    blocoNome: "ABC · Hipertrofia",
    semanaNumero: 4,
    semanasTotais: 10,
    planoSemana: [],
    treinoHoje: treinoDoDiaDemo(demoDia),
    programa: {
      descricao: "Treine A, B e C em dias alternados.",
      diaAtual: demoDia,
      dias: demoDiasPrograma.map((d) => ({ ...d, qtd: d.exercicios.length, exercicios: d.exercicios })),
    },
  };
}

// indice = número do dia; null = avança para o próximo.
export function demoTrocarDia(indice) {
  demoDia = indice == null ? (demoDia + 1) % demoDiasPrograma.length : indice;
  return { success: true, treino: demoTreinoAtual() };
}

export const demoTreinoAtribuido = demoTreinoAtual();

// Recado em vídeo (aluno e treinador usam o mesmo formato; o treinador também vê os "vistos").
export const demoRecados = {
  totalAlunos: 3,
  recados: [
    { id: "rc1", titulo: "Bem-vindo! Como vamos trabalhar", mensagem: "Assista antes do primeiro treino: explico como o app funciona e o que espero de você nas próximas semanas.", youtubeUrl: "https://www.youtube.com/watch?v=pCPyqW60Wuk", temArquivo: false, pessoal: false, alunoId: null, alunoNome: null, criadoEm: "2026-12-01T12:00:00Z", visto: false, vistos: 2 },
    { id: "rc2", titulo: "Ajuste na sua execução do agachamento", mensagem: "Olha esse detalhe do joelho.", youtubeUrl: "https://www.youtube.com/watch?v=GgJ_ylhf_ao", temArquivo: false, pessoal: true, alunoId: "demo-1", alunoNome: "Rebeca Vaz", criadoEm: "2026-11-28T12:00:00Z", visto: true, vistos: 1 },
  ],
};

export const demoRevisoesVideo = [
  { id: "rv1", alunoId: "demo-2", alunoNome: "João Pedro", exercicioNome: "Agachamento livre", status: "pendente", analiseIA: "Análise em processamento...", enviadoEm: "2026-11-28T14:00:00Z" },
];
