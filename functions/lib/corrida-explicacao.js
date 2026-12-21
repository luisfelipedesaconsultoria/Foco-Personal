// Explicação de cada semana do plano de corrida, escrita em primeira pessoa, como se o personal falasse com o aluno.
// É só um ponto de partida: o personal pode reescrever o texto de qualquer semana (e a semana editada deixa de ser mexida pelos reajustes).
// Texto montado de contas e frases fixas (sem sorteio): a mesma semana dá sempre a mesma explicação.

const { POR_ID } = require('./corrida-estimulos');

const DIA = ['', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const km = (n) => `${String(Math.round(Number(n) * 10) / 10).replace('.', ',')} km`;
// O tipo da sessão -> o estímulo do catálogo (o id do interruptor).
const TIPO_PARA_ESTIMULO = { repeticao: 'tiros', ritmo: 'ritmo', limiar: 'limiar', intervalado: 'intervalado', fartlek: 'fartlek', subidas: 'subidas', moderado: 'moderado', progressivo: 'progressivo', cruise: 'cruise', piramide: 'piramide', ladeira: 'ladeira' };
const NAO_E_FORTE = new Set(['leve', 'recuperacao', 'longao', 'caminhada_corrida', 'ativacao', 'shakeout', 'prova', 'teste']);

const ABERTURA = {
  base: 'Nesta fase eu quero construir a sua base: volume com conforto, sem pressa de acelerar.',
  desenvolvimento: 'Agora eu coloco qualidade no plano, para você correr mais forte sem se desgastar.',
  especifico: 'Entramos na fase específica: os treinos começam a parecer com a prova.',
};
const FECHO = [
  'Qualquer dor diferente do normal, me avise antes de treinar.',
  'Se o corpo pedir, troque um treino forte por um leve e me conte depois.',
  'Capriche no sono: é ele que transforma treino em resultado.',
];

// `semana`: a semana do plano (n, fase, faseNome, tipo, volumeKm, longaoKm, sessoes); `anteriorKm`: o volume da semana anterior (ou null).
function explicarSemana({ semana, anteriorKm = null, total }) {
  const sessoes = semana.sessoes || [];
  const partes = [];
  if (semana.tipo === 'prova') {
    partes.push('Chegou a semana da prova! Eu quero você descansado e confiante: treinos curtos e leves, sono em dia e boa hidratação.');
    const prova = sessoes.find((s) => s.tipo === 'prova');
    if (prova) partes.push(`No ${DIA[prova.dia]} é o dia: largue no ritmo que treinamos e guarde energia para o final.`);
    return partes.join(' ');
  }
  if (semana.tipo === 'polimento') {
    partes.push(`Estamos no polimento: reduzi o volume para ${km(semana.volumeKm)} para você chegar descansado, mantendo um treino curto de ritmo para não perder a afiação. É normal sentir as pernas sobrando.`);
  } else if (semana.tipo === 'leve') {
    partes.push(`Esta é uma semana de alívio: tirei cerca de 25% do volume (${km(semana.volumeKm)}) para o corpo assimilar o que você construiu. Não compense correndo mais: o descanso também treina.`);
  } else {
    const nome = semana.faseNome ? `, fase de ${semana.faseNome.toLowerCase()}` : '';
    partes.push(`Semana ${semana.n} de ${total}${nome}. ${semana.tipo === 'pico' ? 'É uma semana de pico, o maior volume do plano, e eu confio em você.' : ABERTURA[semana.fase] || ''}`.trim());
    if (anteriorKm == null) partes.push(`Começamos com ${km(semana.volumeKm)}.`);
    else {
      const d = (semana.volumeKm - anteriorKm) / Math.max(1, anteriorKm);
      partes.push(d > 0.03 ? `Subi o volume para ${km(semana.volumeKm)}.` : d < -0.03 ? `Reduzi o volume para ${km(semana.volumeKm)}.` : `Mantive o volume em ${km(semana.volumeKm)}.`);
    }
  }

  const fortes = sessoes.filter((s) => !NAO_E_FORTE.has(s.tipo));
  if (fortes.length) {
    const lista = fortes.map((s) => {
      const e = POR_ID[TIPO_PARA_ESTIMULO[s.tipo]];
      return e ? `${DIA[s.dia]}, ${e.como} (para ${e.paraQue})` : `${DIA[s.dia]}, ${s.nome.toLowerCase()}`;
    });
    partes.push(`${fortes.length === 1 ? 'O treino forte é' : 'Os treinos fortes são'}: ${lista.join('; ')}.`);
  }
  const teste = sessoes.find((s) => s.tipo === 'teste');
  if (teste) partes.push(`No ${DIA[teste.dia]} tem o teste: corra o máximo que conseguir manter e anote a distância, que eu ajusto as suas zonas com o seu resultado real.`);
  const longao = sessoes.find((s) => s.tipo === 'longao');
  if (longao) {
    const dois = sessoes.filter((s) => s.tipo === 'longao').length > 1; // longão em dois dias seguidos
    partes.push(`${dois ? 'O longão é dividido em dois dias seguidos' : `O longão de ${km(longao.distanciaKm)} fica no ${DIA[longao.dia]}`}${dois ? `, começando no ${DIA[longao.dia]}` : ''}: constante e confortável.`);
  }
  partes.push(FECHO[semana.n % FECHO.length]);
  return partes.join(' ');
}

module.exports = { explicarSemana };
