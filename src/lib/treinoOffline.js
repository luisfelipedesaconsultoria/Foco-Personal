// Treino sem sinal: a academia (subsolo, parede grossa) derruba a rede no meio da série. Duas coisas ficam guardadas no aparelho:
//   1) a FILA do que o aluno marcou e o servidor ainda não recebeu (séries feitas e exercícios encerrados), enviada em ordem
//      assim que a rede volta;
//   2) a FOTO do treino do dia, para o app reabrir no meio do treino mesmo sem rede.
// Nada aqui decide regra de treino: o servidor continua sendo quem calcula. A fila só repete, na mesma ordem, os mesmos pedidos que
// o app já fazia (marcar-serie e concluir-exercicio repetem sem efeito colateral: o servidor ignora série já feita e atualiza o feedback).
// Pura e testável: o armazenamento e o relógio entram por parâmetro.

const CHAVE_FILA = "foco:fila-treino:v1";
const CHAVE_TREINO = "foco:treino-do-dia:v1";
// Um treino esquecido no aparelho não pode marcar série num treino de outro dia: passou disso, a fila e a foto são descartadas.
export const VALIDADE_MS = 12 * 60 * 60 * 1000;
const MAX_ITENS = 400;

// Falha da rede (sem resposta, servidor acordando, limite): vale guardar e tentar depois. Erro do pedido (400, 404...) não.
export function ehFalhaDeRede(err) {
  const s = err && err.status;
  return s === 0 || s === 429 || s === 502 || s === 503 || s === 504;
}

function armazenamentoPadrao() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function criarTreinoOffline({ storage = armazenamentoPadrao(), agora = () => Date.now() } = {}) {
  const ouvintes = new Set();
  const emVoo = new Map();

  const ler = (chave) => {
    try {
      const bruto = storage && storage.getItem(chave);
      return bruto ? JSON.parse(bruto) : null;
    } catch {
      return null;
    }
  };
  const gravar = (chave, valor) => {
    try {
      if (!storage) return;
      if (valor == null) storage.removeItem(chave);
      else storage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* sem armazenamento (modo privado, cheio): o treino segue, só não fica guardado */
    }
  };
  const avisar = () => ouvintes.forEach((f) => f());
  const chaveFila = (dono) => `${CHAVE_FILA}:${dono}`;
  const chaveTreino = (dono) => `${CHAVE_TREINO}:${dono}`;

  const itens = (dono) => {
    const lista = dono ? ler(chaveFila(dono)) : null;
    if (!Array.isArray(lista)) return [];
    return lista.filter((i) => i && typeof i.caminho === "string" && agora() - (i.em || 0) < VALIDADE_MS);
  };
  const quantos = (dono) => itens(dono).length;

  // Série e encerramento do mesmo exercício substituem o anterior (marcar de novo não duplica); a ordem de chegada é mantida.
  const adicionar = (dono, tipo, caminho, corpo) => {
    if (!dono) return;
    const chave = (i) => `${i.tipo}|${i.corpo?.exercicioId}|${i.tipo === "serie" ? i.corpo?.serieIndex : ""}`;
    const novo = { tipo, caminho, corpo, em: agora() };
    // Parte da fila gravada, sem podar os vencidos: quem poda (e avisa o aluno) é o envio.
    const bruta = ler(chaveFila(dono));
    const lista = (Array.isArray(bruta) ? bruta : []).filter((i) => i && typeof i.caminho === "string" && chave(i) !== chave(novo));
    lista.push(novo);
    gravar(chaveFila(dono), lista.slice(-MAX_ITENS));
    avisar();
  };

  const limpar = (dono) => {
    if (!dono) return;
    gravar(chaveFila(dono), null);
    avisar();
  };

  // Itens que passaram de 12 h na fila (o treino de outro dia): saem sozinhos, e quem chama precisa avisar o aluno.
  const vencidos = (dono) => {
    const bruta = dono ? ler(chaveFila(dono)) : null;
    return Array.isArray(bruta) ? bruta.length - itens(dono).length : 0;
  };

  // Envia na ordem. Parou a rede: para no item que falhou e mantém ele e os seguintes. Erro do pedido: descarta o item e segue.
  // Duas chamadas ao mesmo tempo (volta do sinal + relógio) compartilham o mesmo envio.
  // `aoPerder({ recusados, vencidos })` roda uma vez, no fim, se algo que o aluno marcou não chegou ao servidor: nada some sem aviso.
  const enviar = (dono, enviarUm, aoPerder = null) => {
    if (!dono) return Promise.resolve({ enviados: 0, descartados: 0, restantes: 0 });
    if (emVoo.has(dono)) return emVoo.get(dono);
    const p = (async () => {
      let enviados = 0;
      let descartados = 0;
      const expirados = vencidos(dono);
      if (expirados) gravar(chaveFila(dono), itens(dono)); // poda uma vez; o aviso sai no fim
      for (;;) {
        const lista = itens(dono);
        if (!lista.length) break;
        const primeiro = lista[0];
        try {
          await enviarUm(primeiro);
          enviados += 1;
        } catch (err) {
          if (ehFalhaDeRede(err)) break;
          descartados += 1;
        }
        // Tira só o item enviado: o que entrou na fila durante o envio continua lá.
        const resto = itens(dono).filter((i) => !(i.em === primeiro.em && i.tipo === primeiro.tipo && i.caminho === primeiro.caminho && JSON.stringify(i.corpo) === JSON.stringify(primeiro.corpo)));
        gravar(chaveFila(dono), resto);
        avisar();
      }
      if (aoPerder && (descartados || expirados)) {
        try { aoPerder({ recusados: descartados, vencidos: expirados }); } catch { /* o aviso nunca derruba o envio */ }
      }
      return { enviados, descartados, restantes: quantos(dono) };
    })().finally(() => emVoo.delete(dono));
    emVoo.set(dono, p);
    return p;
  };

  // O que a tela precisa para reabrir no meio do treino: séries e exercícios que estão só na fila.
  const marcado = (dono) => {
    const locais = {};
    const fechados = {};
    for (const i of itens(dono)) {
      const c = i.corpo || {};
      if (i.tipo === "serie") locais[`${c.exercicioId}:${c.serieIndex}`] = { reps: c.reps, carga: c.carga, extras: c.extras };
      else if (i.tipo === "concluir") fechados[c.exercicioId] = { parcial: !!c.parcial };
    }
    return { locais, fechados };
  };

  // `dia` (AAAA-MM-DD, de quem chama): a foto de ontem nunca vale como o treino de hoje.
  const guardarTreino = (dono, treino, dia = null) => {
    if (!dono || !treino) return;
    gravar(chaveTreino(dono), { treino, em: agora(), dia });
  };
  const lerTreino = (dono, dia = null) => {
    const g = dono ? ler(chaveTreino(dono)) : null;
    if (!g || !g.treino || agora() - (g.em || 0) >= VALIDADE_MS) return null;
    return dia && g.dia !== dia ? null : g.treino;
  };
  const esquecerTreino = (dono) => dono && gravar(chaveTreino(dono), null);

  const observar = (f) => {
    ouvintes.add(f);
    return () => ouvintes.delete(f);
  };

  return { itens, quantos, adicionar, limpar, enviar, marcado, guardarTreino, lerTreino, esquecerTreino, observar };
}

export const treinoOffline = criarTreinoOffline();
