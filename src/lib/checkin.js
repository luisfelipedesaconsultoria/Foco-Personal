// Check-in de chegada (atendimento presencial): como o aluno chegou para treinar. Espelha functions/lib/sessoes.js.
// Escalas de 1 a 5 (energia, sono, humor), dor com o local e perguntas de escolha sobre dieta, refeição, álcool e água.

export const ROTULOS_ESCALA = ["Péssimo", "Ruim", "Normal", "Bom", "Ótimo"];

// Perguntas de escolha: `campo` é o que o servidor grava; `opcoes` são [valor, rótulo].
export const PERGUNTAS_ESCOLHA = [
  { campo: "dieta", rotulo: "Seguiu a dieta?", opcoes: [["sim", "Sim"], ["parte", "Em parte"], ["nao", "Não"], ["sem", "Sem dieta"]] },
  { campo: "refeicao", rotulo: "Comeu antes do treino?", opcoes: [["sim", "Sim"], ["leve", "Algo leve"], ["nao", "Não"]] },
  { campo: "alcool", rotulo: "Bebida alcoólica nas últimas 24 h", opcoes: [["nao", "Não"], ["pouco", "Pouco"], ["muito", "Bastante"]] },
  { campo: "agua", rotulo: "Hidratação do dia", opcoes: [["pouca", "Pouca"], ["ok", "Ok"], ["boa", "Boa"]] },
];

const rotuloDe = (campo, valor) => PERGUNTAS_ESCOLHA.find((p) => p.campo === campo)?.opcoes.find(([v]) => v === valor)?.[1] || null;

// Pontos de atenção que o personal deve ter em mente na hora de montar a carga do dia.
// `grave` pinta de vermelho (dor, muito álcool, energia ou sono muito baixos).
export function alertasDoCheckin(c) {
  if (!c) return [];
  const a = [];
  if (c.dor) a.push({ id: "dor", texto: c.dorLocal ? `Dor em ${c.dorLocal}` : "Sentindo dor", grave: true });
  if (c.alcool === "muito") a.push({ id: "alcool", texto: "Bebeu bastante nas últimas 24 h", grave: true });
  else if (c.alcool === "pouco") a.push({ id: "alcool", texto: "Bebeu um pouco nas últimas 24 h", grave: false });
  if (c.energia && c.energia <= 2) a.push({ id: "energia", texto: "Energia baixa", grave: c.energia === 1 });
  if (c.sono && c.sono <= 2) a.push({ id: "sono", texto: "Dormiu mal", grave: c.sono === 1 });
  if (c.humor && c.humor <= 2) a.push({ id: "humor", texto: "Humor baixo", grave: false });
  if (c.agua === "pouca") a.push({ id: "agua", texto: "Bebeu pouca água", grave: false });
  if (c.refeicao === "nao") a.push({ id: "refeicao", texto: "Veio sem comer", grave: false });
  if (c.dieta === "nao") a.push({ id: "dieta", texto: "Fora da dieta", grave: false });
  return a;
}

// Linha de resumo: "energia 4/5 · sono 3/5 · humor 4/5 · dieta: em parte · álcool: não ...".
export function resumoDoCheckin(c) {
  if (!c) return "";
  const partes = [];
  if (c.energia) partes.push(`energia ${c.energia}/5`);
  if (c.sono) partes.push(`sono ${c.sono}/5`);
  if (c.humor) partes.push(`humor ${c.humor}/5`);
  if (c.dieta) partes.push(`dieta: ${String(rotuloDe("dieta", c.dieta) || c.dieta).toLowerCase()}`);
  if (c.refeicao) partes.push(`comeu antes: ${String(rotuloDe("refeicao", c.refeicao) || c.refeicao).toLowerCase()}`);
  if (c.alcool) partes.push(`álcool: ${String(rotuloDe("alcool", c.alcool) || c.alcool).toLowerCase()}`);
  if (c.agua) partes.push(`água: ${String(rotuloDe("agua", c.agua) || c.agua).toLowerCase()}`);
  return partes.join(" · ");
}
