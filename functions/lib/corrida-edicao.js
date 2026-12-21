// Edição do plano de corrida pelo personal: o texto da semana, o treino de cada dia (trocar o estímulo, a distância, o dia, os blocos e zonas).
// Funções puras: recebem o plano e devolvem outro (quem grava é lib/corrida.js). Semana ou treino mexido pelo personal fica marcado
// (`editada`) e os reajustes automáticos do plano vivo passam a respeitá-lo.

const { construirQualidade, sLeve, sRecuperacao, sLongao, sLongaoProgressivo, agregarSemana, resumoDoPlano, fechar, criarRitmos, somar } = require('./corrida-plano');
const { explicarSemana } = require('./corrida-explicacao');

const erro = (msg) => Object.assign(new Error(msg), { status: 400 });
const arred = (n, c = 1) => Math.round(n * 10 ** c) / 10 ** c;

// Treinos que o personal pode pôr no lugar de outro (os que têm distância ou tempo livre). Prova, teste, ativação e shakeout não se trocam.
const TROCAVEIS = ['leve', 'recuperacao', 'longao', 'longao_progressivo', 'limiar', 'cruise', 'progressivo', 'moderado', 'intervalado', 'piramide', 'tiros', 'fartlek', 'subidas', 'ladeira', 'ritmo'];
const NAO_TROCAM = new Set(['prova', 'teste', 'ativacao', 'shakeout', 'caminhada_corrida']);
const ehSegundoDia = (s) => s.tipo === 'longao' && /dia 2/.test(s.nome); // o 2º dia do longão acompanha o 1º
const PAPEIS = ['aquecimento', 'principal', 'progressivo', 'ritmo', 'pausa', 'volta'];

const acharSemana = (plano, n) => {
  const i = plano.semanas.findIndex((s) => s.n === Number(n));
  if (i < 0) throw erro('Semana não encontrada.');
  return i;
};
const num = (v, nome, min, max) => {
  const x = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(x) || x < min || x > max) throw erro(`${nome}: de ${min} a ${max}.`);
  return x;
};

// Confere os blocos que o personal montou na mão. Devolve só os campos conhecidos.
function lerBlocos(brutos) {
  if (!Array.isArray(brutos) || brutos.length < 1 || brutos.length > 12) throw erro('O treino precisa ter de 1 a 12 blocos.');
  return brutos.map((b, i) => {
    if (!b || typeof b !== 'object') throw erro(`Bloco ${i + 1} inválido.`);
    const papel = PAPEIS.includes(b.papel) ? b.papel : 'principal';
    const zona = num(b.zona, `Zona do bloco ${i + 1}`, 1, 5);
    if (!Number.isInteger(zona)) throw erro(`Zona do bloco ${i + 1}: use 1, 2, 3, 4 ou 5.`);
    const saida = { papel, zona };
    if (b.reps !== undefined && b.reps !== null && b.reps !== '') {
      saida.reps = num(b.reps, `Repetições do bloco ${i + 1}`, 1, 50);
      if (!Number.isInteger(saida.reps)) throw erro(`Repetições do bloco ${i + 1}: número inteiro.`);
      if (b.metros) saida.metros = Math.round(num(b.metros, `Metros do bloco ${i + 1}`, 50, 5000));
      else if (b.seg) saida.seg = Math.round(num(b.seg, `Segundos do bloco ${i + 1}`, 10, 1800));
      else saida.min = arred(num(b.min, `Minutos do bloco ${i + 1}`, 0.25, 30), 2);
      const p = b.pausa || {};
      saida.pausa = { zona: p.zona ? Math.round(num(p.zona, 'Zona da pausa', 1, 5)) : 1, tipo: ['trote', 'caminhada'].includes(p.tipo) ? p.tipo : 'trote' };
      if (p.seg) saida.pausa.seg = Math.round(num(p.seg, 'Pausa em segundos', 5, 900));
      else saida.pausa.min = arred(num(p.min === undefined || p.min === '' ? 1 : p.min, 'Pausa em minutos', 0.1, 15), 2);
    } else if (b.km !== undefined && b.km !== null && b.km !== '') saida.km = arred(num(b.km, `Distância do bloco ${i + 1}`, 0.1, 100), 2);
    else saida.min = arred(num(b.min, `Minutos do bloco ${i + 1}`, 1, 600), 1);
    if (b.nota) saida.nota = String(b.nota).trim().slice(0, 160);
    return saida;
  });
}

// Refaz os números da semana (volume, tempo, zonas) e o resumo do plano depois de mexer em um treino.
function refazerSemana(plano, i, semanaNova) {
  const s = { ...semanaNova, ...agregarSemana(semanaNova.sessoes), editada: true };
  if (!s.explicacaoEditada) s.explicacao = explicarSemana({ semana: s, anteriorKm: i > 0 ? plano.semanas[i - 1].volumeKm : null, total: plano.semanas.length });
  const semanas = plano.semanas.map((x, j) => (j === i ? s : x));
  return { ...plano, semanas, resumo: resumoDoPlano(semanas, plano.resumo ? plano.resumo.fases : null) };
}

// O texto da semana (em primeira pessoa), o nome e a nota. Texto vazio volta ao que o sistema escreveria.
function editarSemana(plano, corpo) {
  const i = acharSemana(plano, corpo.semana);
  const s = plano.semanas[i];
  const campos = {};
  if (corpo.explicacao !== undefined) {
    const t = String(corpo.explicacao || '').trim().slice(0, 1200);
    if (t) { campos.explicacao = t; campos.explicacaoEditada = true; } else { campos.explicacaoEditada = false; campos.explicacao = null; }
  }
  if (corpo.nome !== undefined) campos.nome = String(corpo.nome || '').trim().slice(0, 60) || s.nome;
  if (corpo.nota !== undefined) campos.nota = String(corpo.nota || '').trim().slice(0, 300) || s.nota;
  if (!Object.keys(campos).length) throw erro('Nada para mudar.');
  const novo = { ...s, ...campos, editada: true };
  if (novo.explicacao === null) novo.explicacao = explicarSemana({ semana: novo, anteriorKm: i > 0 ? plano.semanas[i - 1].volumeKm : null, total: plano.semanas.length });
  return { ...plano, semanas: plano.semanas.map((x, j) => (j === i ? novo : x)) };
}

// Muda um treino: `trocarPara` (outro estímulo), `distanciaKm`, `dia`, `nota` ou `blocos` (montados à mão). Só um tipo de mudança por vez.
function editarSessao(plano, corpo) {
  const i = acharSemana(plano, corpo.semana);
  const semana = plano.semanas[i];
  const j = semana.sessoes.findIndex((x) => x.id === corpo.id);
  if (j < 0) throw erro('Treino não encontrado.');
  const atual = semana.sessoes[j];
  const par = plano.parametros;
  const ritmo = criarRitmos(par.vamKmh, par.nivel);
  let sessao = atual;

  if (corpo.trocarPara !== undefined) {
    if (!TROCAVEIS.includes(corpo.trocarPara)) throw erro('Esse estímulo não existe.');
    if (NAO_TROCAM.has(atual.tipo) || ehSegundoDia(atual)) throw erro('Esse treino não pode ser trocado, mas dá para mudar a nota e os blocos.');
    const q = corpo.trocarPara;
    const km = Math.max(3, atual.distanciaKm);
    const prog = Math.min(1, Math.max(0.6, (i + 1) / Math.max(1, plano.semanas.length - 2)));
    let novo;
    if (q === 'leve') novo = sLeve(km, false);
    else if (q === 'recuperacao') novo = sRecuperacao(Math.min(km, 8));
    else if (q === 'longao') novo = sLongao(km, { caminhar: par.prova === 'ultra' || par.prova === '55k' });
    else if (q === 'longao_progressivo') novo = sLongaoProgressivo(km);
    else novo = construirQualidade(q, { V: semana.volumeKm, prog, k: i, par, ehPolimento: semana.tipo === 'polimento', ritmo });
    sessao = { ...fechar(novo, ritmo), id: atual.id, dia: atual.dia, data: atual.data };
    if (q === 'longao' || q === 'longao_progressivo') sessao.tipo = 'longao'; // o motor identifica o longão por este tipo
  } else if (corpo.distanciaKm !== undefined) {
    const alvo = num(corpo.distanciaKm, 'Distância', 1, 100);
    const flex = atual.blocos.filter((b) => b.km != null && !b.reps && b.papel !== 'caminhada_corrida');
    const fixoKm = atual.distanciaKm - flex.reduce((t, b) => t + b.km, 0);
    const flexKm = flex.reduce((t, b) => t + b.km, 0);
    if (!flex.length || flexKm <= 0) throw erro('Esse treino é por tempo ou por tiros: mude os blocos para ajustar.');
    const novoFlex = alvo - fixoKm;
    if (novoFlex < 0.5) throw erro('Distância pequena demais para este treino.');
    const f = novoFlex / flexKm;
    sessao = { ...fechar({ ...atual, blocos: atual.blocos.map((b) => (flex.includes(b) ? { ...b, km: arred(b.km * f, 2) } : b)) }, ritmo) };
  } else if (corpo.blocos !== undefined) {
    if (['prova', 'caminhada_corrida'].includes(atual.tipo)) throw erro('Os blocos desse treino não são editáveis.');
    sessao = fechar({ ...atual, blocos: lerBlocos(corpo.blocos) }, ritmo);
  } else if (corpo.dia !== undefined) {
    const dia = num(corpo.dia, 'Dia', 1, 7);
    if (!Number.isInteger(dia)) throw erro('Dia: de 1 (segunda) a 7 (domingo).');
    const outro = semana.sessoes.findIndex((x) => x.dia === dia && x.id !== atual.id);
    const sessoes = semana.sessoes.map((x, k) => {
      if (k === j) return { ...x, dia, data: somar(semana.inicio, dia - 1), editada: true };
      if (k === outro) return { ...x, dia: atual.dia, data: somar(semana.inicio, atual.dia - 1), editada: true };
      return x;
    });
    sessoes.sort((a, b) => a.dia - b.dia);
    return refazerSemana(plano, i, { ...semana, sessoes });
  } else if (corpo.nota === undefined) throw erro('Nada para mudar.');

  if (corpo.nota !== undefined) sessao = { ...sessao, nota: String(corpo.nota || '').trim().slice(0, 400) || null };
  sessao = { ...sessao, editada: true };
  return refazerSemana(plano, i, { ...semana, sessoes: semana.sessoes.map((x, k) => (k === j ? sessao : x)) });
}

// Depois de gerar o plano de novo (reajuste do plano vivo), as semanas que o personal editou voltam como estavam.
function preservarEditadas(novo, antigo) {
  const editadas = new Map((antigo.semanas || []).filter((s) => s.editada).map((s) => [s.n, s]));
  if (!editadas.size) return novo;
  const semanas = novo.semanas.map((s) => editadas.get(s.n) || s);
  return { ...novo, semanas, resumo: resumoDoPlano(semanas, novo.resumo ? novo.resumo.fases : null) };
}

module.exports = { TROCAVEIS, editarSemana, editarSessao, preservarEditadas, lerBlocos };
