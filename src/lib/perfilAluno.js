// Nível e objetivo do aluno: os mesmos rótulos na ficha, no assistente de periodização e nas dicas do personal.
// Os valores são os que o servidor guarda (functions/lib/dicas.js).
export const NIVEIS = [["iniciante", "Iniciante"], ["intermediario", "Intermediário"], ["avancado", "Avançado"]];
export const OBJETIVOS = [["hipertrofia", "Ganhar massa"], ["forca", "Ficar mais forte"], ["emagrecimento", "Emagrecer"], ["condicionamento", "Condicionamento"], ["saude", "Saúde e longevidade"]];

export const rotuloDe = (lista, valor) => (lista.find(([v]) => v === valor) || [])[1] || null;
