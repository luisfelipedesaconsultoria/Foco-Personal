// Como o aluno treina com o personal (cadastro do aluno e cadastro feito pelo personal). O servidor confere o mesmo mapa
// em functions/lib/formato-atendimento.js: `id` vai no cadastro do aluno; `tipo` e `modalidade` vão na ficha criada pelo personal.
export const FORMATOS = [
  { id: "presencial", rotulo: "Presencial", apoio: "Treina com o personal, em encontros marcados", tipo: "presencial", modalidade: null },
  { id: "consultoria_musculacao", rotulo: "Consultoria de musculação", apoio: "Treino online, que você faz por conta", tipo: "consultoria", modalidade: "musculacao" },
  { id: "consultoria_corrida", rotulo: "Consultoria de corrida", apoio: "Plano de corrida online, com ritmo e zonas", tipo: "consultoria", modalidade: "corrida" },
  { id: "avulso", rotulo: "Aula avulsa ou pacote", apoio: "Compra a aula ou o pacote quando precisar, sem mensalidade", tipo: "avulso", modalidade: null },
];

export const formatoDe = (id) => FORMATOS.find((f) => f.id === id) || null;

// O formato que a ficha já tem (tipo + modalidade), ou null quando a modalidade é outra (funcional, lutas...).
export const formatoDaFicha = (aluno) => FORMATOS.find((f) => f.tipo === aluno?.tipo && (f.id === "presencial" || f.id === "avulso" || f.modalidade === aluno?.modalidade)) || null;

// O texto que o convite do servidor espera para cada tipo de aluno (api/invite-student).
const TIPO_DO_CONVITE = { presencial: "Presencial", consultoria: "Consultoria online", avulso: "Avulso" };
export const tipoDoConvite = (tipo) => TIPO_DO_CONVITE[tipo] || TIPO_DO_CONVITE.consultoria;
export const tipoDeConvite = (texto) => Object.keys(TIPO_DO_CONVITE).find((k) => TIPO_DO_CONVITE[k] === texto) || "consultoria";
