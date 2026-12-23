// O mapa de atalhos do app em um lugar só: o que o botão + oferece ao personal e ao aluno, e como a tela Mais do personal
// se organiza. Regras que este mapa segue (e functions/test/navegacao.test.js confere):
//   · o + só tem ações (verbos que o personal repete). O que já tem casa no menu inferior (Hoje, Agenda, Alunos, Mais) não se repete nele, nem o que a tela Hoje já mostra (presença, atenção, agenda).
//   · nenhum destino aparece duas vezes entre o + e a Mais (Convidar alunos mora no +; a Mais não o repete) e todo destino é uma rota que existe.
//   · cada grupo cabe em uma linha de 3 botões (menos escolhas, decisão mais rápida: lei de Hick) e o botão principal fica na zona do polegar (lei de Fitts).

// Ações do personal. `aluno: true` pergunta "para quem?" antes de abrir (os recentes primeiro).
export const ACOES_TREINADOR = {
  principal: { id: "atender", rotulo: "Atender aluno agora", aluno: true, destino: (id) => `/treinador/atendimento/${id}` },
  grupos: [
    {
      titulo: "Treino e avaliação",
      acoes: [
        { id: "treino", rotulo: "Atribuir treino", aluno: true, destino: (id) => `/treinador/alunos/${id}?acao=treino` },
        { id: "periodizar", rotulo: "Periodizar", aluno: true, destino: (id) => `/treinador/alunos/${id}/gerar-plano` },
        { id: "avaliar", rotulo: "Avaliar", aluno: true, destino: (id) => `/treinador/alunos/${id}?acao=avaliar` },
      ],
    },
    {
      titulo: "Falar e receber",
      acoes: [
        { id: "avisar", rotulo: "Avisar", aluno: true, geral: "/treinador/notificacao", destino: (id) => `/treinador/notificacao?aluno=${id}` },
        { id: "recado", rotulo: "Recado em vídeo", destino: () => "/treinador/recados?novo=1" },
        { id: "cobrar", rotulo: "Cobrar", aluno: true, destino: (id) => `/treinador/financeiro?nova=1&aluno=${id}` },
      ],
    },
    {
      titulo: "Crescer",
      acoes: [
        { id: "novo", rotulo: "Novo aluno", destino: () => "/treinador/alunos/novo" },
        { id: "convidar", rotulo: "Convidar", destino: () => "/treinador/convidar" },
        { id: "aula", rotulo: "Aula ao vivo", destino: () => "/treinador/cardio" },
      ],
    },
    // Vendas avulsas: o personal liga ou desliga (Financeiro > Planos). Desligado, o grupo some do + (ver AcoesRapidas).
    {
      titulo: "Vender",
      vendas: true,
      acoes: [
        { id: "vender", rotulo: "Vender aulas", destino: () => "/treinador/vender" },
        { id: "avulsa", rotulo: "Avaliação avulsa", destino: () => "/treinador/avaliacao-avulsa" },
      ],
    },
  ],
};

// Ações do aluno: o treino é o principal; o resto é o que ele faz no dia a dia (chegar, contar como está, falar, mostrar evolução, pagar).
// `fazer` marca o que age na hora (sem abrir tela): "cheguei" e "falar" (abre a folha de recados).
export const ACOES_ALUNO = {
  principal: { id: "treino", rotulo: "Começar treino", destino: "/sessao" },
  acoes: [
    { id: "cheguei", rotulo: "Cheguei", fazer: true },
    { id: "checkin", rotulo: "Check-in", destino: "/aluno/checkin" },
    { id: "falar", rotulo: "Falar com meu personal", fazer: true },
    { id: "evolucao", rotulo: "Fotos e evolução", destino: "/aluno/avaliacao" },
    { id: "pagar", rotulo: "Já paguei", destino: "/aluno/pagamentos" },
    { id: "cardio", rotulo: "Cardio e aula", destino: "/aluno/cardio", semIOS: true },
  ],
};

// A tela Mais do personal na ordem em que o negócio acontece: atrair, entregar e reter, receber, conta.
export const BLOCOS_MAIS = [
  {
    chave: "atrair",
    titulo: "Atrair alunos",
    itens: [
      { to: "/treinador/pagina", icone: "megafone", nome: "Sua página pública", detalhe: "Endereço para o Instagram e pedidos de quem quer treinar" },
    ],
  },
  {
    chave: "reter",
    titulo: "Entregar e reter",
    itens: [
      { to: "/treinador/comunicar", icone: "enviar", nome: "Comunicar", detalhe: "Caixa de entrada, avisos, recados em vídeo, correções e relatório", comunicar: true },
      { to: "/treinador/retencao", icone: "alvo", nome: "Retenção", detalhe: "Quem está treinando e quem está esfriando" },
      { to: "/treinador/combinados", icone: "check", nome: "Regras e combinados", detalhe: "Atraso, faltas e reposição: o que vale para cada aluno" },
      { to: "/treinador/automacoes", icone: "ajustes", nome: "Avisos e automações", detalhe: "Lembretes, check-ins e resumos já ligados com o padrão" },
    ],
  },
  {
    chave: "receber",
    titulo: "Receber",
    itens: [{ to: "/treinador/financeiro", icone: "carteira", nome: "Financeiro", detalhe: "Cobranças, Pix e recibos" }],
  },
  {
    chave: "conta",
    titulo: "Sua conta",
    itens: [
      { to: "/treinador/perfil", icone: "atleta", nome: "Perfil e plano", detalhe: "Dados, marca e assinatura" },
      { to: "/treinador/suporte", icone: "ajuda", nome: "Suporte", detalhe: "Fale com a administração: dúvidas, problemas e ideias", suporte: true },
      { to: "/treinador/tutorial", icone: "info", nome: "Tutorial", detalhe: "Para que serve cada menu e submenu do sistema" },
      { to: "/treinador/tutorial?aba=marketing", icone: "tendencia", nome: "Marketing e vendas", detalhe: "Como atrair, vender e faturar com o sistema" },
    ],
  },
];

// Todas as rotas que o + e a Mais oferecem (sem o parâmetro), para o teste conferir que existem.
export function destinosDoMapa() {
  const lista = [];
  const base = (r) => String(r).split("?")[0].replace(/\/(demo|:)[^/]*$/, "");
  const ex = (a) => (a.aluno ? a.destino("x") : a.destino());
  lista.push(base(ex(ACOES_TREINADOR.principal)));
  for (const g of ACOES_TREINADOR.grupos) for (const a of g.acoes) lista.push(base(ex(a)));
  lista.push(base(ACOES_ALUNO.principal.destino));
  for (const a of ACOES_ALUNO.acoes) if (a.destino) lista.push(base(a.destino));
  for (const b of BLOCOS_MAIS) for (const i of b.itens) lista.push(base(i.to));
  return lista;
}
