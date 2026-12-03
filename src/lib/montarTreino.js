// Ajudantes para programas de treino (modelos e treinos atribuídos).
// Um programa tem um ou vários dias (A, B, C...) e cada dia, uma lista de
// exercícios com séries, vídeo e observação.

// Dias de um modelo no formato do editor. Modelo antigo (sem `dias`) vira um dia só.
export function diasDoModelo(modelo) {
  if (!modelo) return [];
  if (Array.isArray(modelo.dias) && modelo.dias.length) return modelo.dias;
  return [{ nome: modelo.nome, exercicios: modelo.exercicios || [] }];
}

export function totalExercicios(modelo) {
  return diasDoModelo(modelo).reduce((a, d) => a + (d.exercicios?.length || 0), 0);
}

// "3 treinos · 17 exercícios · 8 semanas"
export function resumoModelo(modelo) {
  const dias = diasDoModelo(modelo);
  const partes = [];
  if (dias.length > 1) partes.push(`${dias.length} treinos`);
  const n = totalExercicios(modelo);
  partes.push(`${n} ${n === 1 ? "exercício" : "exercícios"}`);
  if (modelo.semanas) partes.push(`${modelo.semanas} ${modelo.semanas === 1 ? "semana" : "semanas"}`);
  return partes.join(" · ");
}

// Procura o exercício no banco pelo id e, na falta, pelo nome (sem acento ou caixa).
const chave = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export function acharNoBanco(linha, banco) {
  if (!banco?.length) return null;
  if (linha.exercicioId) {
    const porId = banco.find((e) => e.id === linha.exercicioId);
    if (porId) return porId;
  }
  const alvo = chave(linha.nome);
  return banco.find((e) => chave(e.nome) === alvo) || null;
}

// Preenche o vídeo e a explicação que faltam com os do banco de exercícios.
export function enriquecerLinha(linha, banco) {
  const e = acharNoBanco(linha, banco);
  if (!e) return linha;
  return { ...linha, exercicioId: linha.exercicioId || e.id, videoUrl: linha.videoUrl || e.videoUrl || undefined, dica: e.explicacao || undefined };
}
