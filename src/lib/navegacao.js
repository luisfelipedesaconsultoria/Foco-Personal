// O mapa de atalhos do app em um lugar só. Regra única (D1): menu inferior = lugares do dia; + = verbos sem casa; Mais = o resto,
// agrupado; cabeçalho = só sino e aparelho; aba interna = recorte da mesma decisão, nunca função nova. O catálogo "Buscar função"
// (FUNCOES_TREINADOR e FUNCOES_ALUNO, no fim) é a lista inteira do que o sistema faz, com o nome que ensina e a casa de cada função:
// é uma busca que aponta para a casa, não um menu a mais, e o teste confere que tudo o que o menu, o + e a Mais oferecem está nele. O que o functions/test/navegacao.test.js confere:
//   · o + só tem ações (verbos que o personal repete) e nenhuma delas tem casa própria no menu inferior nem na Mais.
//   · nenhum destino aparece duas vezes entre o + e a Mais e todo destino é uma rota que existe.
//   · cada grupo cabe em uma linha (menos escolhas, decisão mais rápida: lei de Hick) e o botão principal fica na zona do polegar (lei de Fitts).

// Menu inferior do personal: o mesmo no celular e no computador. O selo de assuntos mora em Atenção.
// `tambem`: telas que pertencem a este item (ficam marcadas enquanto se está nelas).
export const MENU_TREINADOR = [
  { to: "/treinador", chave: "hoje", rotulo: "Hoje", end: true, tambem: ["/treinador/recibo"] },
  { to: "/treinador/atencao", chave: "atencao", rotulo: "Atenção", tambem: ["/treinador/ajustes", "/treinador/preparado", "/treinador/retencao"] },
  { to: "/treinador/agenda", chave: "agenda", rotulo: "Agenda", tambem: ["/treinador/cardio"] },
  { to: "/treinador/alunos", chave: "alunos", rotulo: "Alunos", tambem: ["/treinador/atendimento", "/treinador/treinos", "/treinador/modelos"] },
  {
    to: "/treinador/mais",
    chave: "mais",
    rotulo: "Mais",
    tambem: ["/treinador/suporte", "/treinador/tutorial", "/treinador/mensagens", "/treinador/caixa", "/treinador/videos", "/treinador/comunicar", "/treinador/notificacao", "/treinador/recados", "/treinador/dicas", "/treinador/publicar-relatorio", "/treinador/regras", "/treinador/combinados", "/treinador/automacoes", "/treinador/pagina", "/treinador/convidar", "/treinador/financeiro", "/treinador/vender", "/treinador/avaliacao-avulsa", "/treinador/perfil", "/treinador/plano", "/treinador/contabilidade"],
  },
];

// Ações do personal: sete verbos (um em destaque e três grupos de dois). `aluno: true` pergunta "para quem?" antes de abrir (os recentes primeiro);
// `geral` é a rota para "todos os alunos". `recurso` liga a ação a uma regra do personal: desligada, a ação continua lá, apagada, com a explicação
// e o caminho para ligar (nunca some em silêncio).
export const ACOES_TREINADOR = {
  principal: { id: "atender", rotulo: "Atender agora", detalhe: "Abre o treino do dia, as cargas e a presença do aluno.", aluno: true, destino: (id) => `/treinador/atendimento/${id}` },
  grupos: [
    {
      titulo: "Treino e avaliação",
      acoes: [
        { id: "treino", rotulo: "Montar ou atribuir treino", aluno: true, destino: (id) => `/treinador/alunos/${id}?acao=treino` },
        { id: "avaliar", rotulo: "Avaliar aluno", aluno: true, destino: (id) => `/treinador/alunos/${id}?acao=avaliar` },
      ],
    },
    {
      titulo: "Falar com o aluno",
      acoes: [
        { id: "video-aluno", rotulo: "Vídeo para o aluno", aluno: true, geral: "/treinador/mensagens?aba=enviar&formato=video", destino: (id) => `/treinador/mensagens?aba=enviar&formato=video&aluno=${id}` },
        { id: "avisar", rotulo: "Avisar", aluno: true, geral: "/treinador/mensagens?aba=enviar", destino: (id) => `/treinador/mensagens?aba=enviar&aluno=${id}` },
      ],
    },
    {
      titulo: "Receber",
      acoes: [
        { id: "cobrar", rotulo: "Cobrar", aluno: true, destino: (id) => `/treinador/financeiro?nova=1&aluno=${id}` },
        {
          id: "vender",
          rotulo: "Vender",
          destino: () => "/treinador/vender",
          recurso: { chave: "vendas", desligado: "Vender está desligado. Ligue para vender aula avulsa e pacote de aulas.", ligar: "/treinador/regras", ligarRotulo: "Ligar em Regras" },
        },
      ],
    },
  ],
};

// Ações do aluno: cinco verbos do dia a dia. `fazer` marca o que age na hora (a chegada) ou abre uma folha (falar, gravar a técnica);
// `destino` leva à casa. "Começar treino" abre a aba Treino já pronta para começar.
export const ACOES_ALUNO = {
  acoes: [
    { id: "comecar", rotulo: "Começar treino", destino: "/aluno/treino?comecar=1" },
    { id: "tecnica", rotulo: "Gravar vídeo de técnica", fazer: true },
    { id: "cheguei", rotulo: "Cheguei", fazer: true },
    { id: "checkin", rotulo: "Como você está hoje", destino: "/aluno?checkin=1" },
    { id: "falar", rotulo: "Falar com meu personal", fazer: true },
  ],
};

// A tela Mais do personal na ordem em que o negócio acontece: crescer, entregar e reter, receber, conta.
export const BLOCOS_MAIS = [
  {
    chave: "crescer",
    titulo: "Crescer",
    itens: [
      { to: "/treinador/pagina", icone: "megafone", nome: "Sua página pública", detalhe: "Endereço para o Instagram e pedidos de quem quer treinar" },
      { to: "/treinador/convidar", icone: "convidar", nome: "Convidar alunos", detalhe: "Acesso ao app por senha provisória, link ou código" },
    ],
  },
  {
    chave: "reter",
    titulo: "Entregar e reter",
    itens: [
      { to: "/treinador/mensagens", icone: "enviar", nome: "Mensagens, vídeos e avisos", detalhe: "Conversas, vídeo para o aluno, vídeos para corrigir e o que sai sozinho", comunicar: true },
      { to: "/treinador/regras", icone: "ajustes", nome: "Regras e avisos automáticos", detalhe: "Atraso, faltas e reposição, lembretes e resumos já ligados" },
    ],
  },
  {
    chave: "receber",
    titulo: "Receber",
    itens: [
      { to: "/treinador/financeiro", icone: "carteira", nome: "Financeiro", detalhe: "Cobranças, vendas, planos, Pix e recibos" },
      { to: "/treinador/contabilidade", icone: "contabil", nome: "Contabilidade", detalhe: "Guia fiscal e simulador de imposto do seu negócio" },
    ],
  },
  {
    chave: "conta",
    titulo: "Sua conta",
    itens: [
      { to: "/treinador/perfil", icone: "atleta", nome: "Perfil, marca e plano", detalhe: "Dados, cor da marca, assinatura e conta" },
      { to: "/treinador/suporte", icone: "suporte", nome: "Suporte", detalhe: "Fale com a administração: dúvidas, problemas e ideias", suporte: true },
      { to: "/treinador/tutorial", icone: "info", nome: "Ajuda", detalhe: "Como usar cada tela e como atrair e vender com o sistema" },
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
  for (const a of ACOES_ALUNO.acoes) if (a.destino) lista.push(base(a.destino));
  for (const b of BLOCOS_MAIS) for (const i of b.itens) lista.push(base(i.to));
  return lista;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Catálogo "Buscar função". Uma linha por função: o nome que ensina (o mesmo do menu, da tela, do aviso e do tutorial), uma frase do
// que ela faz, a casa onde ela mora e as palavras que o usuário usaria para procurar. `aluno: true` pergunta "para quem?" e leva à
// casa já no contexto do aluno; `geral` é a casa para todos os alunos. `recurso` liga a função a uma regra do personal.
// `icone` é só a chave do desenho (quem mostra escolhe o ícone).
export const GRUPOS_FUNCOES = ["Vender e cobrar", "Atender e treinar", "Avaliar e evoluir", "Comunicar e reter", "Configurar"];

export const FUNCOES_TREINADOR = [
  // Vender e cobrar
  { id: "vender", grupo: "Vender e cobrar", nome: "Vender aula ou pacote", detalhe: "Aula avulsa e pacote com saldo, com o total já calculado", icone: "carteira", destino: "/treinador/vender", recurso: "vendas", busca: "vender venda pacote aula avulsa saldo desconto comprar combo" },
  { id: "cobrar", grupo: "Vender e cobrar", nome: "Cobrar aluno", detalhe: "Nova cobrança de mensalidade ou serviço, com Pix", icone: "cartao", aluno: true, destino: (id) => `/treinador/financeiro?nova=1&aluno=${id}`, busca: "cobrar cobranca mensalidade receber pagamento pix boleto" },
  { id: "financeiro", grupo: "Vender e cobrar", nome: "Financeiro", detalhe: "Cobranças, vendas, planos, Pix e recibos", icone: "carteira", destino: "/treinador/financeiro", busca: "financeiro dinheiro caixa pix chave planos recibo atrasado inadimplencia receber mensalidade" },
  { id: "avaliacao-avulsa", grupo: "Vender e cobrar", nome: "Avaliação avulsa", detalhe: "Avalie e cobre quem ainda não é aluno, com o laudo em PDF", icone: "avaliar", destino: "/treinador/avaliacao-avulsa", busca: "avaliacao avulsa avaliado visitante pdf laudo vender avaliar" },
  { id: "contabilidade", grupo: "Vender e cobrar", nome: "Contabilidade", detalhe: "Guia fiscal e simulador de imposto do seu negócio", icone: "contabil", destino: "/treinador/contabilidade", busca: "contabilidade imposto mei simples nacional contador fiscal nota imposto de renda" },
  { id: "pagina", grupo: "Vender e cobrar", nome: "Página pública e leads", detalhe: "Seu endereço para o Instagram e quem pediu para treinar com você", icone: "megafone", destino: "/treinador/pagina", busca: "pagina publica leads lead interessados captar divulgar instagram site vitrine link" },
  // Atender e treinar
  { id: "atender", grupo: "Atender e treinar", nome: "Atender agora", detalhe: "Atendimento presencial: treino do dia, carga e presença", icone: "play", aluno: true, destino: (id) => `/treinador/atendimento/${id}`, busca: "atender atendimento presencial sessao hoje chegou" },
  { id: "treino", grupo: "Atender e treinar", nome: "Montar ou atribuir treino", detalhe: "Escolha um modelo, monte do zero ou use o assistente", icone: "treino", aluno: true, destino: (id) => `/treinador/alunos/${id}?acao=treino`, busca: "treino montar atribuir prescrever ficha programa" },
  { id: "periodizacao", grupo: "Atender e treinar", nome: "Montar periodização", detalhe: "Ciclo de semanas com objetivo, filtros e progressão", icone: "treino", aluno: true, destino: (id) => `/treinador/alunos/${id}/gerar-plano`, busca: "periodizacao periodizar ciclo semanas mesociclo plano progressao" },
  { id: "corrida", grupo: "Atender e treinar", nome: "Plano de corrida", detalhe: "Plano de corrida com zonas, ritmos e semanas", icone: "treino", aluno: true, destino: (id) => `/treinador/alunos/${id}/gerar-corrida`, busca: "corrida correr ritmo pace vo2 zonas maratona" },
  { id: "biblioteca-treinos", grupo: "Atender e treinar", nome: "Biblioteca de treinos", detalhe: "Seus modelos e os prontos do sistema, para duplicar e atribuir", icone: "treino", destino: "/treinador/treinos", busca: "biblioteca treinos modelos templates treino pronto duplicar" },
  { id: "biblioteca-exercicios", grupo: "Atender e treinar", nome: "Biblioteca de exercícios", detalhe: "Exercícios com vídeo; crie os seus e escolha o que usar", icone: "treino", destino: "/treinador/treinos?aba=exercicios", busca: "biblioteca exercicios exercicio video catalogo criar novo musculo" },
  { id: "ajustes", grupo: "Atender e treinar", nome: "Ajustes de carga dos treinos", detalhe: "O que os alunos mostraram nos treinos e o app sugere mudar, para aprovar em lote", icone: "treino", destino: "/treinador/ajustes", busca: "ajustes ajuste carga sugestao progressao dor feedback aprovar aumentar peso" },
  { id: "aula-ao-vivo", grupo: "Atender e treinar", nome: "Aula ao vivo", detalhe: "Monitor de frequência cardíaca da turma, com telão e pódio", icone: "ao-vivo", destino: "/treinador/cardio", busca: "aula ao vivo monitor telao turma bracelete frequencia cardiaca bpm zonas podio coletiva" },
  { id: "agenda", grupo: "Atender e treinar", nome: "Agenda", detalhe: "Atendimentos, aulas, vagas e presença", icone: "agenda", destino: "/treinador/agenda", busca: "agenda calendario horarios marcar remarcar vagas aula atendimento presenca" },
  { id: "alunos", grupo: "Atender e treinar", nome: "Alunos", detalhe: "Lista, ficha e situação de cada aluno", icone: "alunos", destino: "/treinador/alunos", busca: "alunos aluno lista ficha cadastro buscar" },
  { id: "tipo-aluno", grupo: "Atender e treinar", nome: "Tipo de aluno", detalhe: "Presencial, consultoria ou avulso: mude um aluno ou vários de uma vez", icone: "alunos", destino: "/treinador/alunos", busca: "tipo aluno presencial consultoria avulso mudar reclassificar vários lote historico" },
  { id: "convidar", grupo: "Atender e treinar", nome: "Convidar alunos", detalhe: "Acesso ao app por senha provisória, link ou código", icone: "convidar", destino: "/treinador/convidar", busca: "convidar aluno convite link codigo senha acesso cadastrar novo aluno" },
  // Avaliar e evoluir
  { id: "avaliar", grupo: "Avaliar e evoluir", nome: "Avaliar aluno", detalhe: "Medidas, dobras, fotos e testes, com comparação entre avaliações", icone: "avaliar", aluno: true, destino: (id) => `/treinador/alunos/${id}?acao=avaliar`, busca: "avaliar avaliacao fisica medidas dobras composicao corporal fotos peso testes" },
  { id: "modelos-avaliacao", grupo: "Avaliar e evoluir", nome: "Modelos de avaliação", detalhe: "Escolha e ajuste os protocolos de avaliação que você usa", icone: "avaliar", destino: "/treinador/modelos", busca: "modelos avaliacao protocolos pollock avaliacao fisica intervalo" },
  { id: "resultados", grupo: "Avaliar e evoluir", nome: "Relatório de resultados", detalhe: "Uma página com a evolução do aluno, pronta para você aprovar e enviar", icone: "relatorio", aluno: true, destino: (id) => `/treinador/alunos/${id}/resultados`, busca: "relatorio resultados evolucao poster pagina aprovar enviar aluno antes depois jornada" },
  { id: "relatorio", grupo: "Avaliar e evoluir", nome: "Relatório do aluno", detalhe: "Resultados do aluno prontos para mostrar, imprimir ou salvar em PDF", icone: "relatorio", aluno: true, destino: (id) => `/treinador/alunos/${id}/relatorio`, busca: "relatorio pdf resultados evolucao imprimir mostrar aluno comparar" },
  { id: "publicar-relatorio", grupo: "Avaliar e evoluir", nome: "Enviar relatório ao aluno", detalhe: "Publique o relatório no app do aluno", icone: "relatorio", destino: "/treinador/mensagens?aba=enviar&formato=relatorio", busca: "relatorio publicar enviar pdf aluno resultados" },
  // Comunicar e reter
  { id: "mensagens", grupo: "Comunicar e reter", nome: "Mensagens, vídeos e avisos", detalhe: "Conversas, vídeo para o aluno, vídeos para corrigir e o que sai sozinho", icone: "enviar", destino: "/treinador/mensagens", busca: "mensagens mensagem conversa chat whatsapp caixa de entrada recado aviso comunicar" },
  { id: "video-aluno", grupo: "Comunicar e reter", nome: "Vídeo para o aluno", detalhe: "Grave ou cole um vídeo para um aluno ou para todos", icone: "video", aluno: true, geral: "/treinador/mensagens?aba=enviar&formato=video", destino: (id) => `/treinador/mensagens?aba=enviar&formato=video&aluno=${id}`, busca: "video gravar gravacao recado youtube mandar enviar aluno filmar" },
  { id: "videos-corrigir", grupo: "Comunicar e reter", nome: "Vídeos para corrigir", detalhe: "Vídeos de técnica que os alunos mandaram: assista e responda", icone: "video", destino: "/treinador/mensagens?tipo=videos", busca: "videos corrigir correcao tecnica execucao video do aluno revisar aprovar" },
  { id: "avisar", grupo: "Comunicar e reter", nome: "Avisar", detalhe: "Aviso no app e no celular, para um aluno ou para todos", icone: "enviar", aluno: true, geral: "/treinador/mensagens?aba=enviar", destino: (id) => `/treinador/mensagens?aba=enviar&aluno=${id}`, busca: "avisar aviso notificacao comunicado mensagem push" },
  { id: "dicas", grupo: "Comunicar e reter", nome: "Dicas para os alunos", detalhe: "Dicas de treino, alimentação e hábito que saem nos dias que você escolher", icone: "enviar", destino: "/treinador/mensagens?aba=enviar&formato=dica", busca: "dicas dica conteudo habito alimentacao semanal" },
  { id: "automacoes", grupo: "Comunicar e reter", nome: "Regras e avisos automáticos", detalhe: "Atraso, faltas, lembretes e resumos que saem sozinhos", icone: "ajustes", destino: "/treinador/regras?aba=avisos", busca: "automacoes automacao automatico avisos lembretes sozinho regras" },
  { id: "atencao", grupo: "Comunicar e reter", nome: "Atenção: retenção e pendências", detalhe: "Quem está sumindo, o que espera resposta e o que precisa de você", icone: "atencao", destino: "/treinador/atencao", busca: "atencao retencao reter sumindo pendencias pendencia faltas evasao chamar" },
  // Configurar
  { id: "regras-por-tipo", grupo: "Configurar", nome: "Regras por tipo de aluno", detalhe: "Presencial, consultoria e avulso com regras e avisos diferentes", icone: "ajustes", destino: "/treinador/regras", busca: "regras por tipo aluno presencial consultoria avulso avisos falta bloqueio" },
  { id: "regras", grupo: "Configurar", nome: "Regras e combinados", detalhe: "Atraso, faltas, reposição, bloqueio e o que vale para cada aluno", icone: "ajustes", destino: "/treinador/regras", busca: "regras combinados bloqueio falta tolerancia atraso reposicao contrato" },
  { id: "perfil", grupo: "Configurar", nome: "Perfil, marca e plano", detalhe: "Dados, cor da marca, assinatura e conta", icone: "atleta", destino: "/treinador/perfil", busca: "perfil marca cor logo logotipo assinatura plano conta dados" },
  { id: "suporte", grupo: "Configurar", nome: "Suporte", detalhe: "Fale com a administração: dúvidas, problemas e ideias", icone: "suporte", destino: "/treinador/suporte", busca: "suporte ajuda problema duvida administracao chamado" },
  { id: "ajuda", grupo: "Configurar", nome: "Ajuda", detalhe: "Como usar cada tela e como atrair e vender com o sistema", icone: "info", destino: "/treinador/tutorial", busca: "ajuda tutorial como usar guia passo a passo" },
];

export const FUNCOES_ALUNO = [
  { id: "comecar", grupo: "Atender e treinar", nome: "Começar treino", detalhe: "O treino de hoje, com carga, descanso e vídeo de cada exercício", icone: "play", destino: "/aluno/treino?comecar=1", busca: "treino comecar treinar iniciar hoje exercicio sessao" },
  { id: "tecnica", grupo: "Atender e treinar", nome: "Gravar vídeo de técnica", detalhe: "Grave uma série e o personal corrige a execução", icone: "video", acao: "tecnica", destino: "/aluno/treino", busca: "video tecnica gravar gravacao execucao correcao filmar enviar exercicio" },
  { id: "meus-videos", grupo: "Atender e treinar", nome: "Meus vídeos", detalhe: "Vídeos que você enviou, com a resposta do personal", icone: "video", destino: "/aluno/videos", busca: "meus videos video enviados tecnica correcao resposta comentario aprovado" },
  { id: "bracelete", grupo: "Atender e treinar", nome: "Bracelete no treino", detalhe: "Conecte o bracelete e acompanhe calorias e esforço", icone: "coracao", destino: "/aluno/treino", busca: "bracelete pulseira frequencia cardiaca bpm bluetooth calorias esforco" },
  { id: "cheguei", grupo: "Atender e treinar", nome: "Cheguei", detalhe: "Marque que você chegou e avise o personal", icone: "check", acao: "cheguei", destino: "/aluno", busca: "cheguei chegada presenca chegar avisar" },
  { id: "agenda", grupo: "Atender e treinar", nome: "Agenda", detalhe: "Seus horários, aulas e vagas", icone: "agenda", destino: "/aluno/agenda", busca: "agenda horarios aulas reservar vaga marcar calendario" },
  { id: "corrida", grupo: "Atender e treinar", nome: "Corrida", detalhe: "Seu plano de corrida e o desempenho", icone: "treino", destino: "/aluno/corrida", busca: "corrida correr ritmo plano km" },
  { id: "avaliacoes", grupo: "Avaliar e evoluir", nome: "Avaliações e medidas", detalhe: "Registre suas medidas e compare com as avaliações do personal", icone: "avaliar", destino: "/aluno/avaliacao?aba=corpo", busca: "avaliacao avaliacoes medidas peso corpo fotos evolucao" },
  { id: "relatorios", grupo: "Avaliar e evoluir", nome: "Relatórios", detalhe: "Sua semana de treino e a comparação entre avaliações", icone: "relatorio", destino: "/aluno/avaliacao?aba=relatorios", busca: "relatorio relatorios pdf semana resultado comparar" },
  { id: "testes", grupo: "Avaliar e evoluir", nome: "Testes físicos", detalhe: "Força, saltos, cardio e mobilidade que o personal pediu", icone: "avaliar", destino: "/aluno/testes", busca: "testes teste fisico forca salto mobilidade cardio" },
  { id: "checkin", grupo: "Avaliar e evoluir", nome: "Como você está hoje", detalhe: "Energia, sono, humor e dor em 20 segundos", icone: "avaliar", destino: "/aluno?checkin=1", busca: "checkin como voce esta hoje energia sono humor dor" },
  { id: "pagamentos", grupo: "Vender e cobrar", nome: "Pagar mensalidade", detalhe: "Pix com QR code, copia e cola e seus recibos", icone: "carteira", destino: "/aluno/pagamentos", busca: "pagar pagamento mensalidade pix qr recibo cobranca paguei" },
  { id: "falar", grupo: "Comunicar e reter", nome: "Falar com meu personal", detalhe: "Conversa e avisos prontos (vou faltar, estou com dor)", icone: "enviar", acao: "falar", destino: "/aluno/mensagens", busca: "falar conversa mensagem personal chat recado faltar duvida" },
  { id: "avisos", grupo: "Comunicar e reter", nome: "Avisos do personal", detalhe: "Recados, vídeos e dicas que seu personal publicou", icone: "sino", destino: "/aluno/avisos", busca: "avisos aviso recados dicas novidades" },
  { id: "perfil", grupo: "Configurar", nome: "Perfil e conta", detalhe: "Seus dados, tema, tamanho do texto e notificações", icone: "atleta", destino: "/aluno/perfil", busca: "perfil conta dados tema texto notificacoes senha sair" },
  { id: "ajuda", grupo: "Configurar", nome: "Ajuda", detalhe: "Como usar cada tela do app", icone: "info", destino: "/aluno/tutorial", busca: "ajuda tutorial como usar guia" },
];

const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Busca por palavra do usuário: cada palavra digitada precisa começar uma palavra do nome, dos sinônimos ou da frase (sem acento, sem
// diferenciar maiúscula). Nome vale mais que sinônimo, e sinônimo mais que a frase. Sem texto, devolve tudo na ordem do catálogo.
export function buscarFuncoes(lista, texto) {
  const palavras = semAcento(texto).split(/[^a-z0-9]+/).filter(Boolean);
  if (!palavras.length) return lista.slice();
  const marcado = lista.map((f, ordem) => {
    const nome = semAcento(f.nome).split(/[^a-z0-9]+/);
    const sin = semAcento(f.busca).split(/[^a-z0-9]+/);
    const frase = semAcento(f.detalhe).split(/[^a-z0-9]+/);
    let pontos = 0;
    for (const p of palavras) {
      const casa = (alvo) => alvo.some((w) => w.startsWith(p));
      const exata = nome.includes(p) ? 2 : 0; // a palavra inteira no nome pesa mais que o começo dela
      const ganho = casa(nome) ? 6 + exata : casa(sin) ? 3 : casa(frase) ? 1 : 0;
      if (!ganho) return null;
      pontos += ganho;
    }
    return { f, pontos, ordem };
  }).filter(Boolean);
  return marcado.sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem).map((m) => m.f);
}

// Rotas do catálogo (sem parâmetro), para o teste conferir que existem e que o menu, o + e a Mais estão todos nele.
export function destinosDoCatalogo(lista) {
  const base = (r) => String(r).split("?")[0];
  return lista.flatMap((f) => {
    const d = typeof f.destino === "function" ? f.destino("x") : f.destino;
    return [base(d), ...(f.geral ? [base(f.geral)] : [])];
  });
}
