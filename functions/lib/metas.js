// Metas do cardio (gamificação): o personal (ou o aluno, no treino dele) escolhe uma meta antes de começar a aula ou o treino.
// Três tipos: calorias queimadas, pontos de esforço (minutos x zona) e minutos nas zonas 4 e 5 (intensa).
// Bater a meta rende META_XP de bônus na sessão. O servidor refaz a conta com os números gravados: o app não decide se bateu.

const { esforco } = require('./cardio');

const META_XP = 25;
const TIPOS = {
  calorias: { rotulo: 'Calorias', unidade: 'kcal', opcoes: [150, 250, 400, 600], max: 3000 },
  pontos: { rotulo: 'Esforço', unidade: 'pts', opcoes: [40, 80, 120, 200], max: 1000 },
  intensa: { rotulo: 'Zona intensa', unidade: 'min', opcoes: [5, 10, 15, 20], max: 120 },
};

// Aceita null/undefined (sem meta). Devolve { meta } ou { erro }.
function lerMeta(bruta) {
  if (bruta === undefined || bruta === null || bruta === '') return { meta: null };
  const tipo = bruta && bruta.tipo;
  const alvo = Math.round(Number(bruta && bruta.alvo));
  const t = TIPOS[tipo];
  if (!t || !Number.isFinite(alvo) || alvo < 1 || alvo > t.max) return { erro: 'Meta inválida.' };
  return { meta: { tipo, alvo } };
}

// Lê a meta que já está gravada (jsonb); qualquer coisa fora do formato vale como "sem meta".
const metaGravada = (m) => (lerMeta(m).meta || null);

function valorDaMeta(meta, { calorias, zonasSeg } = {}) {
  const zonas = Array.isArray(zonasSeg) && zonasSeg.length === 5 ? zonasSeg.map((v) => Number(v) || 0) : null;
  if (meta.tipo === 'calorias') return Number(calorias) || 0;
  if (!zonas) return 0;
  if (meta.tipo === 'pontos') return esforco(zonas);
  return Math.round(((zonas[3] + zonas[4]) / 60) * 10) / 10; // minutos nas zonas 4 e 5
}

// { tipo, alvo, valor, pct (0 a 100), atingida }
function avaliarMeta(meta, medido) {
  if (!meta) return null;
  const valor = valorDaMeta(meta, medido);
  return { tipo: meta.tipo, alvo: meta.alvo, valor, pct: Math.min(100, Math.round((valor / meta.alvo) * 100)), atingida: valor >= meta.alvo };
}

module.exports = { META_XP, TIPOS, lerMeta, metaGravada, valorDaMeta, avaliarMeta };
