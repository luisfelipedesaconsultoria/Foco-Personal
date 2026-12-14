// Idade e FC máxima a partir da data de nascimento. A data é a fonte: a idade nunca fica "velha" (muda no aniversário)
// e a FC máxima estimada acompanha a idade em todo o sistema. A FC máxima medida pelo personal (alunos.fc_max) vale mais.
// A idade guardada em alunos.idade só serve quando não há data de nascimento.

const { hojeBR } = require('./tempo');

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const IDADE_MIN = 5;

// Data AAAA-MM-DD real, não futura e depois de 1920. Devolve a data ou null.
function dataDeNascimento(valor) {
  const d = String(valor || '');
  if (!DATA.test(d)) return null;
  const ms = Date.parse(`${d}T12:00:00Z`);
  if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== d) return null;
  if (d > hojeBR() || d < '1920-01-01') return null;
  return d;
}

// Anos completos em `hoje` (AAAA-MM-DD, padrão: hoje em Brasília). null se a data não vale.
function idadeDe(nascimento, hoje = hojeBR()) {
  const d = dataDeNascimento(nascimento);
  if (!d) return null;
  const [ay, am, ad] = hoje.split('-').map(Number);
  const [by, bm, bd] = d.split('-').map(Number);
  let idade = ay - by;
  if (am < bm || (am === bm && ad < bd)) idade -= 1;
  return idade >= 0 && idade <= 120 ? idade : null;
}

// Fórmula de Tanaka: 208 - 0,7 x idade.
const fcMaxPorIdade = (idade) => (Number.isFinite(Number(idade)) && Number(idade) > 0 ? Math.round(208 - 0.7 * Number(idade)) : null);

// Idade que o sistema usa para o aluno: da data de nascimento quando existe, senão a digitada.
function idadeAtual(aluno) {
  const daData = idadeDe(aluno && aluno.data_nascimento);
  if (daData !== null) return daData;
  const n = Number(aluno && aluno.idade);
  return Number.isFinite(n) && n > 0 ? n : null;
}

// { fcMax (medida pelo personal ou null), fcMaxAuto (pela idade ou null), fcMaxEfetiva (a que vale) }
function fcMaxDoAluno(aluno) {
  const manual = Number(aluno && aluno.fc_max) || null;
  const auto = fcMaxPorIdade(idadeAtual(aluno));
  return { fcMax: manual, fcMaxAuto: auto, fcMaxEfetiva: manual || auto };
}

module.exports = { IDADE_MIN, dataDeNascimento, idadeDe, fcMaxPorIdade, idadeAtual, fcMaxDoAluno };
