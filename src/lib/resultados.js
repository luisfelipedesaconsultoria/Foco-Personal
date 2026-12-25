// O relatório de resultados de um aluno em uma página: o sistema monta com o que já existe e o personal só aprova.
// Tudo vem de dados prontos: o progresso do servidor (/api/progresso: medidas, cargas, fotos, frase de destaque), o resumo
// do treino e a jornada. Respeita o tipo do aluno: presencial e consultoria mostram frequência de treino; o avulso mostra
// as aulas (nunca "meta da semana" ou presença que ele não tem).

import { tipoDe } from "./tipoAluno.js";

const virgula = (n) => String(n).replace(".", ",");
const sinal = (d) => `${d > 0 ? "+" : d < 0 ? "−" : ""}${virgula(Math.abs(d))}`;
const primeiroNome = (n) => String(n || "").trim().split(/\s+/)[0] || "";

export function tempoTexto(dias) {
  if (dias < 14) return `${dias} ${dias === 1 ? "dia" : "dias"}`;
  if (dias < 60) return `${Math.round(dias / 7)} semanas`;
  const m = Math.round(dias / 30);
  return `${m} ${m === 1 ? "mês" : "meses"}`;
}

// O número grande do pôster: a melhora que mais pesa (medida que melhorou, depois carga), senão os treinos feitos.
function destaqueDe(c, treinosTotal) {
  const medida = (c?.medidas || []).filter((m) => m.situacao === "melhorou").sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  if (medida) return { valor: `${sinal(medida.delta)} ${medida.unidade}`, rotulo: `${medida.rotulo.toLowerCase()} em ${tempoTexto(c.dias)}`, bom: true };
  const carga = (c?.cargas || []).slice().sort((a, b) => b.variacaoPct - a.variacaoPct)[0];
  if (carga && carga.variacaoPct > 0) return { valor: `+${Math.round(carga.variacaoPct)}%`, rotulo: `${carga.nome.toLowerCase()} em ${tempoTexto(c.dias)}`, bom: true };
  const treinos = c?.treinos || treinosTotal || 0;
  if (treinos > 0) return { valor: String(treinos), rotulo: treinos === 1 ? "treino feito" : "treinos feitos", bom: null };
  return null;
}

// A frequência, do jeito que faz sentido para o tipo do aluno.
function frequenciaDe({ aluno, resumo }) {
  const tipo = tipoDe(aluno);
  const s = resumo?.semana || {};
  const total = resumo?.totalSessoes ?? 0;
  const seguidas = resumo?.semanasSeguidas || 0;
  if (tipo === "avulso") {
    const saldo = Number.isFinite(Number(aluno?.saldoAulas)) ? Number(aluno.saldoAulas) : null;
    return {
      titulo: "Aulas",
      linhas: [
        total ? { rotulo: "Treinos registrados", valor: String(total) } : null,
        saldo !== null ? { rotulo: "Saldo de aulas", valor: String(saldo) } : null,
      ].filter(Boolean),
    };
  }
  const meta = Math.max(1, Number(aluno?.metaSemanal) || 3);
  return {
    titulo: "Frequência",
    linhas: [
      s.diasTreinados != null ? { rotulo: "Esta semana", valor: `${s.diasTreinados} de ${meta} dias` } : null,
      seguidas > 0 ? { rotulo: "Semanas seguidas na meta", valor: String(seguidas) } : null,
      total ? { rotulo: "Treinos registrados", valor: String(total) } : null,
    ].filter(Boolean),
  };
}

// O próximo foco: a fase que vem na jornada; sem ciclo, uma frase por tipo.
function proximoFocoDe({ aluno, jornada, progresso }) {
  const tipo = tipoDe(aluno);
  if (jornada && jornada.atual && jornada.proxima) {
    return { titulo: `Próxima fase: ${jornada.proxima.rotulo}`, texto: `${jornada.proxima.texto} Começa na semana ${jornada.proxima.de} de ${jornada.total}.` };
  }
  if (jornada && jornada.terminou) return { titulo: "Próximo ciclo", texto: "Você concluiu o ciclo. O próximo passo é montar o ciclo seguinte a partir deste resultado." };
  if (tipo === "avulso") {
    const saldo = Number(aluno?.saldoAulas);
    return Number.isFinite(saldo) && saldo <= 1
      ? { titulo: "Próximo foco", texto: "Seu pacote está acabando. Renove para manter a sequência das aulas." }
      : { titulo: "Próximo foco", texto: "Seguir com as aulas e registrar uma nova avaliação para medir a evolução." };
  }
  if (!progresso?.inicio) return { titulo: "Próximo foco", texto: "Fazer uma nova avaliação para comparar com o ponto de partida." };
  return { titulo: "Próximo foco", texto: "Manter a constância e repetir a avaliação para medir o que mudou." };
}

// `progresso` = resposta de /api/progresso · `resumo` = /api/resumo · `jornada` = fasesDaJornada(...) (ou null).
export function montarResultados({ aluno, progresso, resumo, jornada = null, agora = new Date() }) {
  const tipo = tipoDe(aluno);
  const c = progresso?.inicio || progresso?.ultima || null;
  const totalTreinos = resumo?.totalSessoes ?? 0;
  const medidas = (c?.medidas || []).map((m) => ({ ...m, texto: `${virgula(m.antes)} → ${virgula(m.depois)} ${m.unidade}`, variacao: m.situacao === "igual" ? "Igual" : `${sinal(m.delta)} ${m.unidade}`, bom: m.situacao === "melhorou" ? true : m.situacao === "piorou" ? false : null }));
  const cargas = (c?.cargas || []).filter((x) => x.variacaoPct > 0).slice(0, 3).map((x) => ({ ...x, texto: `${virgula(x.antes.carga)} → ${virgula(x.depois.carga)} kg`, variacao: `+${Math.round(x.variacaoPct)}%` }));
  const melhoraram = medidas.filter((m) => m.bom === true).length;
  return {
    tipo,
    nome: aluno?.nome || "",
    primeiroNome: primeiroNome(aluno?.nome),
    emitidoEm: agora.toLocaleDateString("pt-BR"),
    periodo: c ? { de: c.de, ate: c.ate, dias: c.dias, texto: tempoTexto(c.dias) } : null,
    destaque: destaqueDe(c, totalTreinos),
    frase: c?.destaque || null,
    numeros: [
      { valor: String(c?.treinos || totalTreinos || 0), rotulo: "treinos feitos" },
      { valor: String(melhoraram), rotulo: melhoraram === 1 ? "medida melhorou" : "medidas melhoraram" },
      { valor: String(cargas.length), rotulo: cargas.length === 1 ? "carga subiu" : "cargas subiram" },
    ],
    medidas,
    cargas,
    fotos: c?.fotos || null,
    frequencia: frequenciaDe({ aluno, resumo }),
    jornada,
    proximoFoco: proximoFocoDe({ aluno, jornada, progresso }),
    // Sem nenhum registro não há o que aprovar: a tela explica o que falta em vez de mostrar um pôster vazio.
    vazio: !progresso?.possui && !totalTreinos,
  };
}
