// Suporte (personal <-> administração): os assuntos de um toque, os textos prontos e os rótulos de estado.
// O servidor só aceita as chaves de CATEGORIAS (functions/lib/suporte.js; functions/test/suporte.test.js confere que são as mesmas).
// Este arquivo não importa nada de tela: dá para testar sem navegador.

// Cada assunto abre o chamado já com o começo da mensagem escrito: o personal só completa. `icone` é o nome de um ícone do app.
export const CATEGORIAS = [
  { id: "cobranca", icone: "carteira", rotulo: "Assinatura e cobrança", titulo: "Dúvida sobre assinatura ou cobrança", modelo: "Tenho uma dúvida sobre a minha assinatura do Foco Personal.\n\nO que aconteceu: " },
  { id: "acesso", icone: "escudo", rotulo: "Não consigo entrar", titulo: "Não consigo entrar no app", modelo: "Não estou conseguindo entrar no app.\n\nE-mail da conta: \nO que aparece na tela: " },
  { id: "aluno", icone: "pessoas", rotulo: "Problema com um aluno", titulo: "Problema com um aluno", modelo: "Um aluno meu está com problema no app.\n\nNome do aluno: \nO que acontece: " },
  { id: "erro", icone: "alerta", rotulo: "Algo não funciona", titulo: "Algo não funciona", modelo: "Encontrei algo que não funciona.\n\nEm que tela: \nO que eu esperava: \nO que aconteceu: " },
  { id: "duvida", icone: "info", rotulo: "Como faço…?", titulo: "Preciso de ajuda para usar", modelo: "Preciso de ajuda para: " },
  { id: "pix", icone: "cartao", rotulo: "Pix e pagamentos", titulo: "Pix ou pagamento dos alunos", modelo: "Tenho uma dúvida sobre o Pix ou o pagamento dos meus alunos.\n\nO que aconteceu: " },
  { id: "biblioteca", icone: "halter", rotulo: "Exercício ou vídeo", titulo: "Exercício ou vídeo da biblioteca", modelo: "Sobre a biblioteca de exercícios.\n\nExercício: \nO que precisa mudar: " },
  { id: "sugestao", icone: "raio", rotulo: "Tenho uma ideia", titulo: "Sugestão para o app", modelo: "Tenho uma sugestão para o app.\n\nO que eu gostaria de poder fazer: \nPor que ajudaria: " },
  { id: "outro", icone: "info", rotulo: "Outro assunto", titulo: "Outro assunto", modelo: "" },
];

export const categoriaDe = (id) => CATEGORIAS.find((c) => c.id === id) || CATEGORIAS[CATEGORIAS.length - 1];

// Frases prontas de cada lado: tocar preenche o campo (dá para editar antes de enviar).
export const RESPOSTAS_PRONTAS = {
  admin: [
    ["Recebi, já estou vendo", "Recebi o seu chamado e já estou vendo. Te respondo em breve."],
    ["Pode mandar um print?", "Pode me mandar um print da tela onde isso acontece? Ajuda a achar a causa."],
    ["Qual aparelho usa?", "Qual aparelho e qual navegador você está usando (celular ou computador, Chrome, Safari…)?"],
    ["Já corrigimos", "Já corrigimos isso. Pode conferir e me dizer se está tudo certo agora?"],
    ["Registrei o pagamento", "Registrei o seu pagamento. A assinatura já aparece em dia no seu painel."],
    ["Boa ideia, anotei", "Boa ideia! Anotei a sua sugestão para o time avaliar."],
  ],
  treinador: [
    ["Ainda acontece", "Testei de novo e ainda acontece."],
    ["Segue mais detalhes", "Seguem mais detalhes: "],
    ["Pode ligar por WhatsApp?", "Prefiro resolver por WhatsApp, pode me chamar?"],
  ],
};

// Estado do chamado como cada lado lê: quem deve a próxima resposta.
const SITUACAO = {
  treinador: { espera_admin: ["Aguardando o suporte", "espera"], espera_treinador: ["Respondido", "novo"], resolvido: ["Resolvido", "ok"] },
  admin: { espera_admin: ["Esperando você", "novo"], espera_treinador: ["Aguardando o personal", "espera"], resolvido: ["Resolvido", "ok"] },
};
export function situacaoRotulo(papel, situacao) {
  const [rotulo, tom] = (SITUACAO[papel] || SITUACAO.treinador)[situacao] || ["Aberto", "espera"];
  return { rotulo, tom };
}

// "o plano e os alunos" do cartão de contexto que a administração vê.
const PLANOS = { trial: "Teste grátis", ativo: "Assinatura em dia", em_atraso: "Pagamento em atraso", vencido: "Assinatura vencida", trial_vencido: "Teste terminado" };
export function contextoLinhas(contexto) {
  const c = contexto || {};
  const linhas = [];
  if (c.plano) linhas.push(["Plano", PLANOS[c.plano] || c.plano]);
  if (Number.isFinite(c.alunosAtivos)) linhas.push(["Alunos ativos", String(c.alunosAtivos)]);
  if (c.rota) linhas.push(["Estava em", c.rota]);
  return linhas;
}
