// Idade e FC máxima a partir da data de nascimento (AAAA-MM-DD). Espelha functions/lib/idade.js.
// O servidor já devolve `idade` e `fcMaxAuto` prontos para cada aluno; isto serve para mostrar a conta na hora, em quem está
// digitando a data no cadastro.

const DATA = /^\d{4}-\d{2}-\d{2}$/;

export const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Anos completos hoje; null se a data não vale (vazia, futura, antes de 1920 ou impossível).
export function idadeDe(nascimento, hoje = hojeISO()) {
  const d = String(nascimento || "");
  if (!DATA.test(d) || d > hoje || d < "1920-01-01") return null;
  const ms = Date.parse(`${d}T12:00:00Z`);
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== d) return null;
  const [ay, am, ad] = hoje.split("-").map(Number);
  const [by, bm, bd] = d.split("-").map(Number);
  let idade = ay - by;
  if (am < bm || (am === bm && ad < bd)) idade -= 1;
  return idade >= 0 && idade <= 120 ? idade : null;
}

// Fórmula de Tanaka: 208 - 0,7 x idade.
export const fcMaxPorIdade = (idade) => (Number(idade) > 0 ? Math.round(208 - 0.7 * Number(idade)) : null);
