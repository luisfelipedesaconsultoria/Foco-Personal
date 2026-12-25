// Página de vendas do personal (/t/nome): 3 modelos prontos, com textos que o personal edita.
// Nada aqui inventa prova social: depoimentos, números e garantia só aparecem se o personal preencher.

export const MODELOS = {
  energia: {
    nome: "Energia",
    resumo: "Escuro, forte e direto. Foto grande, números em destaque e chamada para agir já. Para quem vende emagrecimento, performance e desafio.",
    tema: { fundo: "#0b0b0d", texto: "#f6f6f4", suave: "#a4a4ab", cartao: "#17171b", linha: "#2a2a30", principal: "#f2b705", destaque: "#ff6b3d" },
  },
  elite: {
    nome: "Elite",
    resumo: "Sofisticado, com serifa e detalhes dourados. Passa autoridade e exclusividade. Para atendimento premium e consultoria individual.",
    tema: { fundo: "#101012", texto: "#f1ece2", suave: "#a79f90", cartao: "#19191c", linha: "#2e2a22", principal: "#c9a45c", destaque: "#e7cf9b" },
  },
  acolher: {
    nome: "Acolher",
    resumo: "Claro, humano e acolhedor. Conta a sua história e transmite cuidado. Para iniciantes, saúde, mulheres, 50+ e retorno aos treinos.",
    tema: { fundo: "#fbf6ee", texto: "#2b2420", suave: "#7a6d63", cartao: "#ffffff", linha: "#eadfce", principal: "#e0714f", destaque: "#2f8f6b" },
  },
};

export const MODELO_PADRAO = "energia";

// Textos de partida de cada modelo. O personal troca o que quiser; o que ele deixa vazio usa estes.
export function textosPadrao(modelo, nome = "") {
  const primeiro = String(nome || "").trim().split(/\s+/)[0] || "seu personal";
  const base = {
    energia: {
      headline: "Chega de começar na segunda e parar na quarta.",
      subheadline: `Treino individual, acompanhamento de perto e um plano que cabe na sua rotina. Comece esta semana com ${primeiro}.`,
      dores: ["Você já pagou academia e não foi", "Treina sem saber se está fazendo certo", "Não vê resultado e perde a motivação", "Falta tempo e não tem quem cobre você"],
      historia: `Eu comecei neste trabalho porque vi de perto o quanto a falta de orientação faz as pessoas desistirem. Treino sem método vira tentativa e erro. Com método, vira rotina.\n\nPor isso eu acompanho cada aluno de perto: ajusto a carga, corrijo a execução e comemoro cada avanço junto com você.`,
      cta: "Quero começar agora",
    },
    elite: {
      headline: "Treinamento individual para quem leva o resultado a sério.",
      subheadline: `Um plano feito só para você, ajustado toda semana e conduzido por ${primeiro}. Poucas vagas, atenção total.`,
      dores: ["Planilhas genéricas que não respeitam o seu corpo", "Estagnação mesmo treinando com disciplina", "Falta de alguém que enxergue os detalhes", "Pouco tempo e nenhuma margem para desperdício"],
      historia: `Acredito que resultado consistente nasce de atenção aos detalhes: execução, carga, recuperação e constância.\n\nTrabalho com um número limitado de alunos justamente para poder olhar cada um com cuidado e tomar decisões com base no que você realmente faz nos treinos.`,
      cta: "Solicitar minha vaga",
    },
    acolher: {
      headline: "Seu corpo merece cuidado, não cobrança.",
      subheadline: `Um treino pensado para a sua realidade, no seu ritmo, com ${primeiro} do seu lado em cada passo.`,
      dores: ["Você tem receio de começar e não conseguir acompanhar", "Já se sentiu perdido ou julgado numa academia", "Quer mais saúde e disposição, sem exageros", "Precisa de alguém paciente que explique tudo"],
      historia: `Eu escolhi esta profissão porque acredito que todo mundo consegue treinar quando é bem acolhido. Cada pessoa chega com uma história, uma rotina e um medo diferente.\n\nMeu trabalho é cuidar do começo, ensinar com calma e acompanhar sua evolução, para que treinar vire parte da sua vida, e não um peso.`,
      cta: "Quero começar com carinho",
    },
  }[modelo || MODELO_PADRAO];
  return {
    ...base,
    beneficios: [
      { titulo: "Treino só seu", texto: "Montado para o seu objetivo, nível e rotina. Nada de planilha genérica." },
      { titulo: "Tudo no aplicativo", texto: "Seu treino, as cargas e a sua evolução sempre à mão, no celular." },
      { titulo: "Ajustes toda semana", texto: "O plano acompanha o seu progresso: sobe quando você evolui, alivia quando precisa." },
      { titulo: "Acompanhamento de perto", texto: `${primeiro} vê o que você faz e fala com você. Você nunca treina sozinho.` },
      { titulo: "Evolução que você enxerga", texto: "Medidas, fotos e cargas registradas para você ver o caminho percorrido." },
      { titulo: "Cuidado com a saúde", texto: "Mobilidade, aquecimento e atenção a dores e limitações no seu treino." },
    ],
    passos: [
      { titulo: "Escolha o seu plano", texto: "Veja as opções abaixo e clique no que combina com você." },
      { titulo: "Faça o pré-cadastro", texto: "Leva 1 minuto: seus dados e seu objetivo, sem precisar esperar mensagem." },
      { titulo: `${primeiro} aprova e libera o app`, texto: "Depois do pagamento combinado, você recebe o convite com o seu treino." },
    ],
    faq: [
      { p: "Preciso ter experiência para começar?", r: "Não. O treino é montado para o seu nível atual, e cada exercício tem vídeo mostrando como fazer." },
      { p: "Posso treinar em casa ou na academia?", r: "Os dois. Você informa o que tem à disposição e o treino é montado em cima disso." },
      { p: "Como funciona o pagamento?", r: "Você escolhe o plano, faz o pré-cadastro e recebe as instruções de pagamento. Seu acesso é liberado depois que o personal aprova." },
      { p: "E se eu precisar de ajuda durante a semana?", r: "Você fala direto com o personal, que ajusta o seu treino conforme a sua resposta." },
    ],
  };
}

// O que a página mostra: o que o personal preencheu, com os textos padrão onde ele deixou vazio.
export function vendasEfetiva(vendas, { nome = "" } = {}) {
  const v = vendas || {};
  const modelo = MODELOS[v.modelo] ? v.modelo : MODELO_PADRAO;
  const padrao = textosPadrao(modelo, nome);
  const tema = MODELOS[modelo].tema;
  const ou = (a, b) => (a && String(a).trim() ? a : b);
  const lista = (a, b) => (Array.isArray(a) && a.length ? a : b);
  return {
    modelo,
    cores: { ...tema, principal: (v.cores && v.cores.principal) || tema.principal, destaque: (v.cores && v.cores.destaque) || tema.destaque },
    capa: v.capa || null,
    galeria: v.galeria || [],
    headline: ou(v.headline, padrao.headline),
    subheadline: ou(v.subheadline, padrao.subheadline),
    historia: ou(v.historia, padrao.historia),
    dores: lista(v.dores, padrao.dores),
    beneficios: lista(v.beneficios, padrao.beneficios),
    passos: padrao.passos,
    resultados: v.resultados || [],
    depoimentos: v.autorizacaoDepoimentos?.ok ? v.depoimentos || [] : [],
    garantia: v.garantia || "",
    urgencia: v.urgencia || "",
    bonus: v.bonus || "",
    cta: ou(v.ctaTexto, padrao.cta),
    faq: lista(v.faq, padrao.faq),
    mostrarPix: v.mostrarPix === true,
  };
}

// Cor de texto legível sobre uma cor de fundo (#rrggbb).
export function textoSobre(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#111111";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#111111" : "#ffffff";
}

export const VENDAS_VAZIA = {
  ativo: false,
  modelo: MODELO_PADRAO,
  cores: { principal: null, destaque: null },
  capa: null,
  galeria: [],
  headline: "",
  subheadline: "",
  historia: "",
  dores: [],
  beneficios: [],
  resultados: [],
  depoimentos: [],
  autorizacaoDepoimentos: null,
  garantia: "",
  urgencia: "",
  bonus: "",
  ctaTexto: "",
  faq: [],
  mostrarPix: false,
};
