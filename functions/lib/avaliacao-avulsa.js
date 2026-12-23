// Avaliação física avulsa: o personal avalia quem ainda não é aluno. Valida o que o app mandou (avaliações dos modelos prontos, testes e valor
// cobrado) e faz as contas (IMC, % de gordura, VO2...) com as mesmas regras da avaliação do aluno (lib/avaliacoes.js).

const { validarMedidas, calcular, porId } = require('./avaliacoes');
const { idadeDe } = require('./idade');

const AVALIACOES_MAX = 5;
const TESTES_MAX = 30;
const VALOR_MAX = 100000000; // centavos

const texto = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d;

// entrada: { data?, avaliacoes: [{ tipo, medidas, observacoes? }], testes: [{ nome, texto }], observacoes?, valor? (centavos) }
// avaliado: a ficha ({ genero, nascimento }), que completa o cálculo de gordura. Devolve { linha } pronta para gravar ou { erro }.
function limparAvaliacaoAvulsa(entrada, { avaliado = {}, hoje } = {}) {
  const b = entrada || {};
  const data = b.data ? String(b.data) : hoje;
  if (!dataValida(data) || data > hoje) return { erro: 'Data da avaliação inválida.' };

  const brutas = Array.isArray(b.avaliacoes) ? b.avaliacoes : [];
  if (brutas.length > AVALIACOES_MAX) return { erro: `Escolha no máximo ${AVALIACOES_MAX} avaliações.` };
  const genero = avaliado.genero === 'masculino' || avaliado.genero === 'feminino' ? avaliado.genero : undefined;
  const idade = avaliado.nascimento ? idadeDe(avaliado.nascimento, data) : null;
  const vistos = new Set();
  const avaliacoes = [];
  for (const a of brutas) {
    const tipo = String((a && a.tipo) || '');
    if (!porId[tipo]) return { erro: 'Tipo de avaliação inválido.' };
    if (vistos.has(tipo)) return { erro: 'Avaliação repetida.' };
    vistos.add(tipo);
    const r = validarMedidas(tipo, a.medidas);
    if (r.erro) return { erro: `${porId[tipo].nome}: ${r.erro}` };
    const resultado = calcular(tipo, r.medidas, { genero, idade: idade || undefined });
    const obs = texto(a.observacoes, 300);
    avaliacoes.push({ tipo, medidas: r.medidas, resultado, ...(obs ? { observacoes: obs } : {}) });
  }

  const testesBrutos = Array.isArray(b.testes) ? b.testes : [];
  if (testesBrutos.length > TESTES_MAX) return { erro: `Escolha no máximo ${TESTES_MAX} testes.` };
  const nomes = new Set();
  const testes = [];
  for (const t of testesBrutos) {
    const nome = texto(t && t.nome, 80);
    const resultado = texto(t && t.texto, 60);
    if (!nome || !resultado) return { erro: 'Informe o resultado de cada teste escolhido.' };
    if (nomes.has(nome)) return { erro: 'Teste repetido.' };
    nomes.add(nome);
    testes.push({ nome, texto: resultado });
  }

  if (!avaliacoes.length && !testes.length) return { erro: 'Escolha ao menos uma avaliação ou um teste.' };

  const valor = b.valor === undefined || b.valor === null || b.valor === '' ? 0 : Number(b.valor);
  if (!Number.isInteger(valor) || valor < 0 || valor > VALOR_MAX) return { erro: 'Valor cobrado inválido.' };

  const observacoes = texto(b.observacoes, 500);
  return { linha: { data, avaliacoes, testes, observacoes: observacoes || null, valor } };
}

module.exports = { AVALIACOES_MAX, TESTES_MAX, limparAvaliacaoAvulsa };
