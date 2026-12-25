// A jornada do aluno em uma linha do tempo: as semanas do ciclo juntadas em fases com nome humano, onde ele está,
// o que vem a seguir e os marcos que já passou. Só leitura: tudo sai do que o app já tem (o ciclo da periodização
// e a contagem de treinos e avaliações). `ciclo` é a lista que o servidor manda em periodizacao.ciclo:
// [{ n, nome, tipo: base|progressao|pico|leve, estado: feita|atual|proxima }].

export const FASES = {
  base: { rotulo: "Adaptação", texto: "O corpo aprende os movimentos. Carga moderada e técnica primeiro." },
  progressao: { rotulo: "Construção", texto: "Mais volume e mais carga, aos poucos. É aqui que a força e o corpo mudam." },
  pico: { rotulo: "Pico", texto: "As semanas mais exigentes do ciclo, perto do seu limite, com técnica e descanso em dia." },
  leve: { rotulo: "Recuperação", texto: "Uma semana mais leve para o corpo absorver o trabalho e começar o próximo ciclo mais forte." },
};

const fase = (tipo) => FASES[tipo] || FASES.progressao;

// Junta semanas seguidas do mesmo tipo numa fase só. Devolve null quando não há ciclo para mostrar.
export function fasesDaJornada(ciclo) {
  const semanas = (Array.isArray(ciclo) ? ciclo : []).filter((s) => s && Number.isFinite(Number(s.n)));
  if (!semanas.length) return null;
  const fases = [];
  for (const s of semanas) {
    const ultima = fases[fases.length - 1];
    if (ultima && ultima.tipo === s.tipo) {
      ultima.ate = s.n;
      ultima.estados.push(s.estado);
    } else {
      fases.push({ tipo: s.tipo, rotulo: fase(s.tipo).rotulo, texto: fase(s.tipo).texto, de: s.n, ate: s.n, estados: [s.estado] });
    }
  }
  for (const f of fases) {
    f.semanas = f.ate - f.de + 1;
    f.estado = f.estados.includes("atual") ? "atual" : f.estados.every((e) => e === "feita") ? "feita" : "proxima";
    delete f.estados;
  }
  const total = semanas.length;
  const atualIdx = fases.findIndex((f) => f.estado === "atual");
  // Ciclo terminado (todas feitas): não há "atual" nem "próxima".
  const atual = atualIdx >= 0 ? fases[atualIdx] : null;
  const proxima = atualIdx >= 0 ? fases[atualIdx + 1] || null : fases.find((f) => f.estado === "proxima") || null;
  const feitas = semanas.filter((s) => s.estado === "feita").length;
  const semanaAtual = atual ? semanas.find((s) => s.estado === "atual")?.n ?? atual.de : feitas >= total ? total : feitas + 1;
  const terminou = feitas >= total;
  return {
    fases,
    atual,
    proxima,
    total,
    semanaAtual,
    terminou,
    restantes: terminou ? 0 : total - semanaAtual,
    pct: Math.round((Math.min(total, terminou ? total : semanaAtual - 1) / total) * 100),
    // Para quem lê a tela sem ver a barra.
    resumo: terminou
      ? `Ciclo de ${total} semanas concluído.`
      : `Semana ${semanaAtual} de ${total}${atual ? `, fase ${atual.rotulo.toLowerCase()}` : ""}${proxima ? `; a seguir, ${proxima.rotulo.toLowerCase()} na semana ${proxima.de}` : ""}.`,
  };
}

const DEGRAUS_TREINOS = [1, 10, 25, 50, 100, 200];

// Marcos do caminho: o que já foi feito (em ordem) e o próximo a conquistar. `dados`: { treinos, avaliacoes, semanasSeguidas }.
export function marcosDaJornada(dados = {}, { max = 4 } = {}) {
  const treinos = Math.max(0, Number(dados.treinos) || 0);
  const avaliacoes = Math.max(0, Number(dados.avaliacoes) || 0);
  const seguidas = Math.max(0, Number(dados.semanasSeguidas) || 0);
  const lista = [
    { id: "treino-1", titulo: "Primeiro treino", feito: treinos >= 1 },
    { id: "partida", titulo: "Ponto de partida registrado", feito: avaliacoes >= 1 },
    { id: "seguidas-4", titulo: "4 semanas seguidas", feito: seguidas >= 4 },
    { id: "comparacao", titulo: "Primeira comparação de avaliações", feito: avaliacoes >= 2 },
  ];
  for (const n of DEGRAUS_TREINOS.filter((d) => d > 1)) lista.push({ id: `treinos-${n}`, titulo: `${n} treinos feitos`, feito: treinos >= n });
  const feitos = lista.filter((m) => m.feito);
  const proximo = lista.find((m) => !m.feito) || null;
  const saida = [...feitos.slice(-(proximo ? max - 1 : max)), ...(proximo ? [proximo] : [])];
  return { marcos: saida, feitos: feitos.length, total: lista.length };
}
