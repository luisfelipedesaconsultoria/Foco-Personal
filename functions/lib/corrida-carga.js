// Plano vivo da corrida: o que o aluno fez de verdade muda o que vem pela frente.
// Contas puras sobre o plano (lib/corrida-plano.js) e as corridas registradas.
//
// O que o motor olha:
//   - Aderência da semana (km feitos / km previstos) e esforço percebido das corridas (escala de 1 a 10).
//   - Carga de cada corrida = minutos x esforço percebido (a "sRPE" de Foster e cols., 2001); soma da semana, monotonia e tensão (Foster, 1998).
//   - Razão entre a carga dos últimos 7 dias e a média das 4 semanas ("aguda:crônica"). É só um AVISO suave: a literatura mostra que a razão
//     sozinha prevê lesão mal (Impellizzeri e cols., 2020), então ela nunca muda o plano sozinha.
// O que o motor propõe (nunca mexe em semana que já passou):
//   - Reduzir 15% a próxima semana (e 7% na seguinte) quando há dor em 2 ou mais corridas ou esforço médio alto (8,5+) em 3 ou mais corridas dos últimos 7 dias.
//   - Recomeçar do que o aluno realmente corre quando a aderência da última semana foi baixa (menos de 60%): o plano sobe a partir do feito, não do previsto,
//     e o aluno não "compensa" o que perdeu.

const { somar, paraTempo } = require('./corrida-plano');

const DIA_MS = 86400000;
const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;
const diasEntre = (a, b) => Math.round((paraTempo(b) - paraTempo(a)) / DIA_MS);

const carga = (r) => (Number(r.duracao_seg) / 60) * (Number(r.esforco) || 5);
const km = (r) => Number(r.distancia_m) / 1000;

// Em que semana do plano a data cai (índice de base 0). Antes do início: -1. Depois do fim: o total.
function indiceDaData(plano, data) {
  const d = diasEntre(plano.inicio, data);
  if (d < 0) return -1;
  const i = Math.floor(d / 7);
  return i >= plano.semanas.length ? plano.semanas.length : i;
}

// Resumo de uma semana do plano: o previsto, o feito, a aderência, o esforço médio e a carga.
function resumoDaSemana(plano, i, registros) {
  const sem = plano.semanas[i];
  const ini = sem.inicio;
  const fim = somar(ini, 6);
  const da = registros.filter((r) => r.data >= ini && r.data <= fim);
  const feito = da.reduce((t, r) => t + km(r), 0);
  const comEsforco = da.filter((r) => r.esforco);
  const previsto = sem.sessoes.filter((s) => s.tipo !== 'prova').reduce((t, s) => t + s.distanciaKm, 0) || sem.volumeKm;
  return {
    n: sem.n,
    previstoKm: arred(previsto),
    feitoKm: arred(feito),
    aderencia: previsto > 0 ? arred(feito / previsto, 2) : null,
    corridas: da.length,
    sessoesPrevistas: sem.sessoes.filter((s) => s.tipo !== 'prova').length,
    esforcoMedio: comEsforco.length ? arred(comEsforco.reduce((t, r) => t + Number(r.esforco), 0) / comEsforco.length) : null,
    dor: da.filter((r) => r.dor).length,
    carga: Math.round(da.reduce((t, r) => t + carga(r), 0)),
  };
}

// Carga dos últimos 7 dias contra a média das 4 semanas, e monotonia/tensão da semana (Foster).
function cargaAgudaCronica(registros, hoje) {
  const naJanela = (de, ate) => registros.filter((r) => r.data >= somar(hoje, -de) && r.data <= somar(hoje, -ate));
  const aguda = naJanela(6, 0).reduce((t, r) => t + carga(r), 0);
  const cronica = naJanela(27, 0).reduce((t, r) => t + carga(r), 0) / 4;
  const porDia = [];
  for (let d = 6; d >= 0; d -= 1) porDia.push(registros.filter((r) => r.data === somar(hoje, -d)).reduce((t, r) => t + carga(r), 0));
  const media = porDia.reduce((a, b) => a + b, 0) / 7;
  const desvio = Math.sqrt(porDia.reduce((t, x) => t + (x - media) ** 2, 0) / 7);
  const monotonia = desvio > 0 ? media / desvio : null;
  const razao = cronica > 0 ? aguda / cronica : null;
  return {
    aguda: Math.round(aguda),
    cronica: Math.round(cronica),
    razao: razao == null ? null : arred(razao, 2),
    monotonia: monotonia == null ? null : arred(monotonia, 1),
    tensao: monotonia == null ? null : Math.round(aguda * monotonia),
    nivel: razao == null ? 'sem_base' : razao > 1.5 ? 'alta' : razao < 0.8 ? 'baixa' : 'ok',
  };
}

// O último treino pede atenção? { indice, motivo } para o plano segurar a semana (modo "travas"), ou null.
function sinalParaSegurar(plano, registros) {
  const ordenadas = [...registros].sort((a, b) => String(a.data).localeCompare(String(b.data)) || String(a.criado_em || '').localeCompare(String(b.criado_em || '')));
  const ult = ordenadas[ordenadas.length - 1];
  if (!ult) return null;
  const penult = ordenadas[ordenadas.length - 2];
  const i = indiceDaData(plano, ult.data);
  if (i < 0 || i >= plano.semanas.length) return null;
  if (ult.dor) return { motivo: 'dor', indice: i };
  if (Number(ult.esforco) >= 9 && penult && Number(penult.esforco) >= 9) return { motivo: 'pesado', indice: i };
  return null;
}

// Avalia o plano em `hoje`. Devolve { semanaIndice, resumoSemanas, carga, alertas, proposta } (a proposta é null se nada precisa mudar).
function reavaliar(plano, registros, { hoje, progressao = 8 }) {
  const idx = indiceDaData(plano, hoje);
  const total = plano.semanas.length;
  const lista = [...registros].sort((a, b) => String(a.data).localeCompare(String(b.data)));
  const resumoSemanas = [];
  for (let i = 0; i < Math.min(Math.max(idx + 1, 0), total); i += 1) resumoSemanas.push(resumoDaSemana(plano, i, lista));
  const c = cargaAgudaCronica(lista, hoje);
  const alertas = [];
  if (c.nivel === 'alta') alertas.push({ tipo: 'carga_alta', texto: 'A carga dos últimos 7 dias está bem acima da média das últimas semanas. Vale olhar como o aluno está se sentindo.' });
  if (c.nivel === 'baixa' && c.cronica > 0) alertas.push({ tipo: 'carga_baixa', texto: 'A carga dos últimos 7 dias está abaixo da média das últimas semanas.' });
  if (c.monotonia != null && c.monotonia > 2 && c.aguda > 0) alertas.push({ tipo: 'monotonia', texto: 'Os treinos da semana foram parecidos demais: falta variar a intensidade (a monotonia passou de 2).' });

  let proposta = null;
  if (idx >= 0 && idx < total - 1 && plano.semanas[idx].fase !== 'prova') {
    const ultimos7 = lista.filter((r) => r.data >= somar(hoje, -6) && r.data <= hoje);
    const comDor = ultimos7.filter((r) => r.dor).length;
    const comEsforco = ultimos7.filter((r) => r.esforco);
    const esforcoMedio = comEsforco.length ? comEsforco.reduce((t, r) => t + Number(r.esforco), 0) / comEsforco.length : null;
    const jaCorreuNaSemana = lista.some((r) => r.data >= plano.semanas[idx].inicio && r.data <= somar(plano.semanas[idx].inicio, 6));
    const semanaDe = (jaCorreuNaSemana ? idx + 1 : idx) + 1; // número (base 1) da primeira semana que pode mudar
    const alvo = plano.semanas[semanaDe - 1];
    if (alvo && alvo.fase !== 'prova' && semanaDe <= total - 1) {
      if (comDor >= 2 || (comEsforco.length >= 3 && esforcoMedio >= 8.5)) {
        const motivo = comDor >= 2 ? `Dor relatada em ${comDor} corridas nos últimos 7 dias.` : `Esforço médio de ${arred(esforcoMedio)} em ${comEsforco.length} corridas nos últimos 7 dias.`;
        proposta = { tipo: 'reduzir', semanaDe, fatores: { [semanaDe]: 0.85, ...(semanaDe + 1 <= total - 1 ? { [semanaDe + 1]: 0.93 } : {}) }, motivo, deKm: alvo.alvoKm, paraKm: arred(alvo.alvoKm * 0.85) };
      } else if (idx >= 1) {
        const ant = resumoDaSemana(plano, idx - 1, lista);
        if (ant.aderencia != null && ant.aderencia < 0.6 && ant.previstoKm >= 6) {
          const alvoNovo = Math.max(ant.feitoKm * (1 + progressao / 100), ant.previstoKm * 0.5);
          const f = Math.max(0.5, Math.min(1, alvoNovo / alvo.alvoKm));
          if (f < 0.95) proposta = { tipo: 'recomecar', semanaDe, fatores: { [semanaDe]: arred(f, 2), ...(semanaDe + 1 <= total - 1 ? { [semanaDe + 1]: arred((f + 1) / 2, 2) } : {}) }, motivo: `Na semana ${ant.n} o aluno correu ${ant.feitoKm} km dos ${ant.previstoKm} previstos (${Math.round(ant.aderencia * 100)}%). O plano recomeça do que ele realmente fez, sem compensar.`, deKm: alvo.alvoKm, paraKm: arred(alvo.alvoKm * f) };
        }
      }
    }
  }
  return { semanaIndice: idx, resumoSemanas, carga: c, alertas, proposta };
}

module.exports = { indiceDaData, resumoDaSemana, cargaAgudaCronica, sinalParaSegurar, reavaliar, carga };
