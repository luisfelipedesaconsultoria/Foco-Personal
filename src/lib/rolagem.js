// Posição de rolagem por entrada do histórico: ao voltar, a tela retoma onde estava (e não pula para o topo nem para o meio da lista).
// Tela nova abre no topo. A memória guarda só as últimas entradas.

export function criarMemoriaDeRolagem(limite = 40) {
  const m = new Map();
  return {
    guardar(chave, y) {
      if (!chave || !Number.isFinite(y)) return;
      m.delete(chave);
      m.set(chave, Math.max(0, Math.round(y)));
      while (m.size > limite) m.delete(m.keys().next().value);
    },
    ler(chave) {
      return chave && m.has(chave) ? m.get(chave) : null;
    },
  };
}

// O conteúdo de uma tela costuma chegar depois da rota (carregando, lista): rola de novo até a página ficar alta o bastante.
// `rolar(y)` devolve a posição que de fato ficou; `agendar(f, ms)` é o setTimeout (entra de fora para o teste).
// Devolve a função que cancela (usada quando a pessoa mexe na tela ou troca de rota).
export function restaurarRolagem({ alvo, rolar, agendar = (f, ms) => setTimeout(f, ms), cancelar = (id) => clearTimeout(id), tentativas = 30, passoMs = 50 }) {
  let parado = false;
  let n = 0;
  let id = null;
  const tentar = () => {
    if (parado) return;
    const ficou = rolar(alvo);
    n += 1;
    if (Math.abs(ficou - alvo) <= 2 || n >= tentativas) return;
    id = agendar(tentar, passoMs);
  };
  tentar();
  return () => {
    parado = true;
    if (id != null) cancelar(id);
  };
}
