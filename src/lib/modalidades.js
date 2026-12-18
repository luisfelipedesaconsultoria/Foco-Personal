// Modalidades e níveis dos programas: uma lista só para o questionário, a biblioteca de treinos e o editor.
// As chaves são as mesmas de functions/lib/modalidades.js.
export const MODALIDADES = [["musculacao", "Musculação"], ["funcional", "Funcional"], ["calistenia", "Calistenia"], ["corrida", "Corrida"], ["ambos", "Musculação e corrida"], ["ciclismo", "Ciclismo"], ["natacao", "Natação"], ["lutas", "Lutas"], ["futebol", "Futebol"]];
export const NIVEIS = [["iniciante", "Iniciante"], ["intermediario", "Intermediário"], ["avancado", "Avançado"]];
// Objetivos dos programas prontos, na ordem em que aparecem nos filtros.
export const OBJETIVOS = [["hipertrofia", "Hipertrofia"], ["forca", "Força"], ["emagrecimento", "Emagrecimento"], ["condicionamento", "Condicionamento"], ["saude", "Saúde e bem-estar"], ["futebol", "Futebol"], ["corrida", "Corrida de rua"]];

const achar = (lista, chave) => (lista.find(([k]) => k === chave) || [])[1];
export const rotuloModalidade = (chave) => achar(MODALIDADES, chave) || "Musculação";
export const rotuloNivel = (chave) => achar(NIVEIS, chave) || "";
export const rotuloObjetivo = (chave) => achar(OBJETIVOS, chave) || "";
export const ordemNivel = (chave) => NIVEIS.findIndex(([k]) => k === chave);
