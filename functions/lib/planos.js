// Planos oferecidos no cadastro do treinador (/comecar) e duração do teste grátis.
//
// Por enquanto todos os recursos ficam liberados no teste e o plano escolhido só registra o interesse:
// o administrador ativa o plano e combina o valor quando o teste termina (assinatura.js).
// `preco` em centavos por mês. Enquanto for null a tela não mostra valor e avisa que ele é informado
// antes do fim do teste: preencha aqui quando os preços estiverem definidos.

const TRIAL_DIAS = 7;

const PLANOS = [
  {
    id: 'essencial',
    nome: 'Essencial',
    descricao: 'Para organizar seus alunos, treinos e cobranças.',
    recursos: ['Alunos ilimitados', 'Programas A/B/C e biblioteca com vídeos', 'Cobrança por Pix e lembretes', 'Avisos no celular do aluno'],
    preco: null,
  },
  {
    id: 'completo',
    nome: 'Completo',
    descricao: 'Tudo do Essencial, mais vídeo e acompanhamento ao vivo.',
    recursos: ['Tudo do plano Essencial', 'Recado em vídeo e correção de execução', 'Sala de cardio ao vivo', 'Painel de retenção dos alunos'],
    preco: null,
    destaque: true,
  },
];

const idsValidos = () => PLANOS.map((p) => p.id);

module.exports = { TRIAL_DIAS, PLANOS, idsValidos };
