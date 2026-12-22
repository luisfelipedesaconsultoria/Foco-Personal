// Como o aluno treina com o personal (cadastro do aluno e cadastro feito pelo personal). O servidor confere o mesmo mapa
// em functions/lib/formato-atendimento.js: `id` vai no cadastro do aluno; `tipo` e `modalidade` vão na ficha criada pelo personal.
export const FORMATOS = [
  { id: "presencial", rotulo: "Presencial", apoio: "Treina com o personal, em encontros marcados", tipo: "presencial", modalidade: null },
  { id: "consultoria_musculacao", rotulo: "Consultoria de musculação", apoio: "Treino online, que você faz por conta", tipo: "consultoria", modalidade: "musculacao" },
  { id: "consultoria_corrida", rotulo: "Consultoria de corrida", apoio: "Plano de corrida online, com ritmo e zonas", tipo: "consultoria", modalidade: "corrida" },
];

export const formatoDe = (id) => FORMATOS.find((f) => f.id === id) || null;

// O formato que a ficha já tem (tipo + modalidade), ou null quando a modalidade é outra (funcional, lutas...).
export const formatoDaFicha = (aluno) => FORMATOS.find((f) => f.tipo === aluno?.tipo && (f.id === "presencial" || f.modalidade === aluno?.modalidade)) || null;
