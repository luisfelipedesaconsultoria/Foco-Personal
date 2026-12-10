// Substitutos de um exercício: o que realmente pode entrar no lugar dele, e não só "o mesmo grupo muscular".
// Um bom substituto faz o mesmo movimento (supino por supino, remada por remada), usa a mesma unidade (repetições,
// segundos, minutos ou metros: as séries do treino ficam como estão) e, de preferência, em outro equipamento, que é o
// motivo mais comum da troca (aparelho ocupado). Depois vêm os que trabalham o mesmo músculo com outro movimento.
import { unidadeDoExercicio, nomeLimpo } from "./metodos.js";

export const sem = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Padrão de movimento pelo nome. O primeiro que casar vale, então os mais específicos vêm antes.
const PADROES = [
  ["agachamento_unilateral", /bulgaro|afundo|passada|avanco|step-?up|subida no banco|cossack|pistol|lunge/],
  ["agachamento", /agachamento|leg press|hack|pendulo|v-squat|sissy|goblet/],
  ["extensora", /extensora|leg extension/],
  ["flexora", /flexora|nordica|nordic/],
  ["dobradica", /levantamento terra|\bterra\b|stiff|good morning|romeno|swing/],
  ["gluteo", /hip thrust|elevacao pelvica|ponte de gluteos|coice|kickback|extensao de quadril|abdutora|abducao|caminhada lateral|concha|clamshell/],
  ["panturrilha", /panturrilha|gemeos|burrinho/],
  ["tornozelo", /tibial|tornozelo/],
  ["desenvolvimento", /desenvolvimento|militar|arnold|landmine press|push press|parada de mao|handstand|pike/],
  ["supino", /supino|\bflexao\b|chest press|push-?up/],
  ["crucifixo", /crucifixo(?! inverso)|voador|peck deck|crossover|cross over/],
  ["ombro_posterior", /crucifixo inverso|face pull|elevacao posterior|pajaro|reverse fly|rotacao externa/],
  ["elevacao_lateral", /elevacao lateral|lateral raise/],
  ["elevacao_frontal", /elevacao frontal/],
  ["remada", /remada|serrote|\brow\b/],
  ["pulldown_reto", /bracos retos|straight arm/],
  ["puxada", /puxada|barra fixa|pulldown|pull-?up|chin-?up/],
  ["biceps", /rosca(?! (de )?triceps)|\bcurl\b/],
  ["triceps", /triceps|supino fechado|mergulho|extensao de cotovelo|skull/],
  ["trapezio", /encolhimento|shrug/],
  ["prancha", /prancha|plank|bear hold|l-?sit|hollow hold|isometria/],
  ["rotacao_core", /pallof|lenhador|wood chop|russian twist|rotacao russa|rotacao landmine|rotacao com medicine/],
  ["abdominal", /abdominal|crunch|canivete|v-up|elevacao de pernas|dead bug|tesoura|flutter|joelhos? ao peito/],
  ["lombar", /lombar|hiperextensao|superman|bird dog/],
];

export function padraoDoExercicio(nome) {
  const n = sem(nome);
  for (const [chave, re] of PADROES) if (re.test(n)) return chave;
  return "outro";
}

// Tipo de trabalho: força e afins trocam entre si; cardio com cardio; mobilidade e alongamento juntos.
const macro = (categoria) => {
  const c = sem(categoria);
  if (c === "cardio") return "cardio";
  if (c === "mobilidade" || c === "alongamento") return "mobilidade";
  return "forca";
};

// Grupos que trabalham a mesma região do corpo (o catálogo escreve "Pernas" e "Quadríceps" para o mesmo lado do corpo).
const REGIAO = {
  peito: "peito", costas: "costas", ombros: "ombros", biceps: "bracos", antebraco: "bracos", triceps: "bracos",
  quadriceps: "inferiores", pernas: "inferiores", "posterior de coxa": "inferiores", gluteos: "inferiores", panturrilha: "inferiores",
  adutores: "inferiores", quadril: "inferiores", tornozelos: "inferiores",
  abdomen: "core", core: "core", coluna: "core", "corpo todo": "corpo", cardio: "cardio", pescoco: "pescoco",
};
const regiaoDe = (grupo) => REGIAO[sem(grupo)] || sem(grupo) || null;

const angulo = (nome) => {
  const n = sem(nome);
  return /inclinad/.test(n) ? "inclinado" : /declinad/.test(n) ? "declinado" : "reto";
};
const unilateral = (nome) => /unilateral|alternad|um braco|uma perna|unipodal/.test(sem(nome));

// origem: { nome, categoria?, grupoMuscular?, equipamento? }; lista: a biblioteca; excluir: nomes que já estão no treino de hoje.
// Devolve { diretos, musculo }: cada item é { e, motivo }.
export function sugerirSubstitutos(origem, lista, { excluir = [], limiteDiretos = 8, limiteMusculo = 6 } = {}) {
  if (!origem || !origem.nome) return { diretos: [], musculo: [] };
  const base = (lista || []).find((e) => sem(nomeLimpo(e.nome)) === sem(nomeLimpo(origem.nome))) || {};
  const categoria = origem.categoria || base.categoria || "";
  const grupo = origem.grupoMuscular || base.grupoMuscular || "";
  const equip = origem.equipamento || base.equipamento || "";
  const tipo = macro(categoria);
  const padrao = padraoDoExercicio(origem.nome);
  const regiao = regiaoDe(grupo);
  const unidade = unidadeDoExercicio(origem.nome).chave;
  const fora = new Set([sem(nomeLimpo(origem.nome)), ...excluir.map((n) => sem(nomeLimpo(n)))]);

  const diretos = [];
  const musculo = [];
  for (const e of lista || []) {
    if (fora.has(sem(nomeLimpo(e.nome)))) continue;
    if (unidadeDoExercicio(e.nome).chave !== unidade) continue; // as séries são de repetições, segundos, minutos ou metros: não dá para misturar
    if (macro(e.categoria) !== tipo) continue;
    const pe = padraoDoExercicio(e.nome);
    const mesmoGrupo = !!grupo && sem(e.grupoMuscular) === sem(grupo);
    const mesmaRegiao = !!regiao && regiaoDe(e.grupoMuscular) === regiao;

    let nivel = 0;
    if (tipo === "cardio") nivel = 1; // cardio troca por cardio
    else if (tipo === "mobilidade") nivel = mesmoGrupo ? 1 : mesmaRegiao ? 2 : 0;
    else if (padrao !== "outro" && pe === padrao) nivel = 1;
    else if (mesmoGrupo) nivel = 2;
    else if (mesmaRegiao && padrao === "outro" && pe === "outro") nivel = 2;
    if (!nivel) continue;

    let pontos = nivel === 1 ? 100 : 50;
    if (sem(e.categoria) === sem(categoria)) pontos += 2;
    if (equip && e.equipamento && sem(e.equipamento) !== sem(equip)) pontos += 3; // outro equipamento: o motivo mais comum da troca
    if (angulo(e.nome) === angulo(origem.nome)) pontos += 4;
    if (unilateral(e.nome) === unilateral(origem.nome)) pontos += 2;
    if (e.videoUrl) pontos += 1;
    if (e.meu) pontos += 1;
    const motivo = [nivel === 1 ? (tipo === "mobilidade" ? "Mesma região" : tipo === "cardio" ? "Cardio" : "Mesmo movimento") : mesmoGrupo ? "Mesmo músculo" : "Mesma região", e.equipamento].filter(Boolean).join(" · ");
    (nivel === 1 ? diretos : musculo).push({ e, motivo, pontos });
  }
  const ordenar = (a, b) => b.pontos - a.pontos || a.e.nome.localeCompare(b.e.nome, "pt");
  return {
    diretos: diretos.sort(ordenar).slice(0, limiteDiretos).map(({ e, motivo }) => ({ e, motivo })),
    musculo: musculo.sort(ordenar).slice(0, limiteMusculo).map(({ e, motivo }) => ({ e, motivo })),
  };
}
