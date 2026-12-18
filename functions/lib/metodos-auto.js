// Métodos avançados de musculação na prescrição: dropset, super-set, rest-pause, myo-reps e outros.
// O personal decide se entram ou não ao montar a periodização, e o sistema sugere pelo perfil do aluno (objetivo, nível,
// idade, cuidados e pausa). Os métodos que o sistema colocou ficam marcados (`metodoAuto`) para serem refeitos sem
// duplicar, e o que o personal escolheu à mão em cada exercício nunca é sobrescrito.

const { CHAVES_METODO } = require('./metodos');
const { emTempoOuDistancia } = require('./unidades');

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Métodos que o sistema sabe aplicar sozinho em exercícios de musculação.
const APLICAVEIS = ['dropset', 'dropmecanico', 'restpause', 'myoreps', 'cluster', 'falha', 'parcialalongado', 'parciais', 'umemeia', 'pausada', 'negativa', 'picocontracao', 'tempo', 'unilateral', 'biset', 'superset', 'triset', 'giantset', 'gvt', 'fst7'];
const EM_BLOCO = ['biset', 'superset', 'triset', 'giantset'];
// Métodos de intensidade: ficam de fora nas semanas leves da periodização.
const INTENSOS = ['dropset', 'dropmecanico', 'restpause', 'myoreps', 'cluster', 'falha', 'parcialalongado', 'parciais', 'umemeia', 'gvt', 'fst7', 'giantset', 'triset', 'negativa'];
const INTENSIDADES = ['leve', 'moderada', 'alta'];
const ORCAMENTO = { leve: 1, moderada: 2, alta: 3 };

// ---------- o que é cada exercício ----------

const COMPOSTO = /(agachamento|leg press|hack|afundo|passada|avanco|levantamento terra|terra |stiff|supino|flexao de braco|paralelas|mergulho|desenvolvimento|remada|puxada|barra fixa|pulldown|hip thrust|elevacao pelvica|arremesso|swing|barra livre)/;
const ISOLADO = /(rosca|triceps|testa|frances|extensora|flexora|elevacao lateral|elevacao frontal|crucifixo|voador|peck|crossover|panturrilha|gemeos|abdutora|adutora|face pull|encolhimento|coice|kickback|pullover|biceps)/;

function grupoDe(nome) {
  const n = semAcento(nome);
  if (/(supino|crucifixo|voador|peck|crossover|flexao de braco)/.test(n)) return 'peito';
  if (/(remada|puxada|barra fixa|pulldown|pullover|serrote)/.test(n)) return 'costas';
  if (/(rosca|biceps)/.test(n)) return 'biceps';
  if (/(triceps|testa|frances|mergulho|paralelas)/.test(n)) return 'triceps';
  if (/(desenvolvimento|elevacao lateral|elevacao frontal|face pull|encolhimento)/.test(n)) return 'ombro';
  if (/(gluteo|hip thrust|elevacao pelvica|coice|kickback|abdutora)/.test(n)) return 'gluteo';
  if (/(stiff|flexora|levantamento terra|terra )/.test(n)) return 'posterior';
  if (/(agachamento|leg press|hack|extensora|afundo|passada|avanco)/.test(n)) return 'quadriceps';
  if (/(panturrilha|gemeos)/.test(n)) return 'panturrilha';
  return null;
}
const OPOSTO = { peito: 'costas', costas: 'peito', biceps: 'triceps', triceps: 'biceps', quadriceps: 'posterior', posterior: 'quadriceps' };

function tipoDe(nome) {
  const n = semAcento(nome);
  if (ISOLADO.test(n) && !/(agachamento|supino|remada|desenvolvimento|terra)/.test(n)) return 'isolado';
  if (COMPOSTO.test(n)) return 'composto';
  return 'outro';
}
const ehMaquina = (nome) => /(maquina|polia|cabo|crossover|voador|peck|leg press|hack|extensora|flexora|puxada|pulldown|smith|cadeira)/.test(semAcento(nome));
const ehLivre = (nome) => /(barra|halter|halteres|haltere)/.test(semAcento(nome));

// ---------- sugestão pelo perfil ----------

const MOTIVO = {
  tempo: 'Cadência controlada ensina o movimento e dá mais qualidade a cada repetição.',
  pausada: 'A pausa na parte difícil tira o impulso e melhora a técnica e a força.',
  negativa: 'A descida lenta reforça músculo e tendão com cargas moderadas.',
  unilateral: 'Treinar um lado por vez corrige diferenças de força.',
  superset: 'Pares de músculos opostos rendem o mesmo volume em menos tempo.',
  biset: 'Dois exercícios do mesmo músculo seguidos aumentam a intensidade sem alongar o treino.',
  triset: 'Três exercícios seguidos para treino curto e intenso.',
  giantset: 'Série gigante para esgotar um músculo; só para quem já tem boa base.',
  dropset: 'Na última série, tirar carga e continuar junta volume em pouco tempo.',
  dropmecanico: 'Troca para uma variação mais fácil e continua a série sem mexer nas anilhas.',
  restpause: 'Pausas de 15 segundos permitem mais repetições com a mesma carga.',
  myoreps: 'Uma série de ativação e mini-séries juntam muito volume útil em poucos minutos.',
  parcialalongado: 'Parciais no alongamento ajudam a crescer músculos que respondem ao alongamento.',
  cluster: 'Pausas curtas dentro da série mantêm a carga alta com técnica boa.',
  umemeia: 'Mais tempo na parte difícil do movimento.',
  gvt: 'Volume alto em um exercício-chave; só para avançados e por poucas semanas.',
  fst7: 'Sete séries no fim do treino do músculo, para volume extra de bombeamento.',
  falha: 'Ir até a falha só na última série de um isolamento.',
};

function sugerirMetodos({ objetivo, nivel, modalidade, dias, idade, restricoes = [], pausa = false, conservador = false } = {}) {
  const modo = modalidade || 'musculacao';
  const base = { incluir: false, intensidade: 'leve', metodos: [], motivos: {}, aviso: null, porque: '' };
  if (!['musculacao', 'ambos', 'calistenia'].includes(modo)) {
    return { ...base, aviso: 'Nesta modalidade o treino já traz o seu próprio formato (circuito, intervalos). Se quiser, você pode escolher os métodos mesmo assim.', porque: 'Modalidade de condicionamento: sem métodos de musculação.' };
  }
  const nv = ['iniciante', 'intermediario', 'avancado'].includes(nivel) ? nivel : 'iniciante';
  const cuidados = (restricoes || []).length > 0 || !!pausa || !!conservador || (Number(idade) || 0) >= 60;
  let metodos;
  let intensidade;
  if (modo === 'calistenia') {
    metodos = nv === 'iniciante' ? ['tempo'] : ['pausada', 'tempo', 'negativa'];
    intensidade = 'leve';
  } else if (cuidados || nv === 'iniciante') {
    metodos = nv === 'iniciante' ? ['tempo', 'unilateral'] : ['tempo', 'pausada', 'unilateral'];
    intensidade = 'leve';
  } else if (objetivo === 'forca') {
    metodos = nv === 'avancado' ? ['pausada', 'cluster', 'umemeia'] : ['pausada', 'cluster', 'negativa'];
    intensidade = nv === 'avancado' ? 'moderada' : 'leve';
  } else if (objetivo === 'emagrecimento' || objetivo === 'condicionamento') {
    metodos = nv === 'avancado' ? ['superset', 'biset', 'dropset', 'triset'] : ['superset', 'biset', 'dropset'];
    intensidade = 'moderada';
  } else if (objetivo === 'saude') {
    metodos = ['tempo', 'unilateral'];
    intensidade = 'leve';
  } else {
    metodos = nv === 'avancado' ? ['superset', 'dropset', 'restpause', 'myoreps', 'parcialalongado'] : ['superset', 'dropset', 'myoreps'];
    intensidade = nv === 'avancado' ? 'alta' : 'moderada';
  }
  const recomendado = !cuidados && nv !== 'iniciante' && ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento'].includes(objetivo) && modo !== 'calistenia';
  const motivos = {};
  for (const m of metodos) motivos[m] = MOTIVO[m];
  let aviso = null;
  let porque;
  if (nv === 'iniciante') {
    aviso = 'Para quem está começando, dominar a técnica vale mais do que técnicas avançadas. Só a cadência controlada e o trabalho unilateral entram.';
    porque = 'Iniciante: técnica primeiro.';
  } else if (cuidados) {
    aviso = 'Há cuidado com dor, pausa ou idade: os métodos de alta intensidade ficam de fora.';
    porque = 'Aluno com cuidados: só métodos de controle.';
  } else {
    porque = `${nv === 'avancado' ? 'Avançado' : 'Intermediário'} em ${objetivo === 'forca' ? 'força' : objetivo === 'hipertrofia' ? 'hipertrofia' : objetivo === 'emagrecimento' ? 'emagrecimento' : 'condicionamento'}: ${metodos.length} métodos em intensidade ${intensidade}.`;
  }
  if (Number(dias) && Number(dias) <= 2 && recomendado) aviso = aviso || 'Com poucos treinos por semana, prefira poucos métodos por treino.';
  return { incluir: recomendado, intensidade, metodos: metodos.filter((m) => APLICAVEIS.includes(m)), motivos, aviso, porque };
}

// ---------- aplicação nos exercícios do programa ----------

const limpar = (cfg) => {
  const metodos = [...new Set((Array.isArray(cfg && cfg.metodos) ? cfg.metodos : []).filter((m) => APLICAVEIS.includes(m) && CHAVES_METODO.includes(m)))];
  const intensidade = INTENSIDADES.includes(cfg && cfg.intensidade) ? cfg.intensidade : 'moderada';
  return { metodos, intensidade };
};

const serieDe = (reps) => ({ reps, carga: null, feita: false });

// Devolve os dias com os métodos escolhidos distribuídos. Não mexe em mobilidade, alongamento, cardio nem em exercícios
// medidos em tempo; o que o personal marcou à mão fica como está.
function aplicarMetodos(dias, cfg) {
  const { metodos, intensidade } = limpar(cfg);
  const lista = (Array.isArray(dias) ? dias : []).map((d) => ({
    ...d,
    exercicios: (d.exercicios || []).map((e) => {
      if (e.metodoAuto) {
        const { metodo, metodoAuto, ...resto } = e;
        return resto;
      }
      return { ...e };
    }),
  }));
  if (!metodos.length) return lista;
  const orcamento = ORCAMENTO[intensidade];

  for (const dia of lista) {
    const ex = dia.exercicios;
    const livre = (i) => !ex[i].metodo && !ex[i].tipoComplemento && !emTempoOuDistancia(ex[i].nome);
    const usados = new Set();
    let gastos = 0;
    const marcar = (i, metodo, extra = {}) => {
      ex[i] = { ...ex[i], metodo, metodoAuto: true, ...extra };
      usados.add(i);
    };
    const indices = (f) => ex.map((_, i) => i).filter((i) => livre(i) && !usados.has(i) && f(ex[i], i));

    // 1) blocos em sequência (um por treino; dois com intensidade alta)
    let blocos = 0;
    const maxBlocos = intensidade === 'alta' ? 2 : 1;
    for (const m of metodos.filter((x) => EM_BLOCO.includes(x))) {
      if (blocos >= maxBlocos) break;
      const tam = m === 'triset' ? 3 : m === 'giantset' ? 4 : 2;
      for (let i = 0; i + tam <= ex.length && blocos < maxBlocos; i++) {
        const grupo = Array.from({ length: tam }, (_, k) => i + k);
        if (!grupo.every((k) => livre(k) && !usados.has(k) && tipoDe(ex[k].nome) !== 'outro')) continue;
        const gs = grupo.map((k) => grupoDe(ex[k].nome));
        const iguais = gs.every((g) => g && g === gs[0]);
        const opostos = tam === 2 && gs[0] && gs[1] && OPOSTO[gs[0]] === gs[1];
        const ok = m === 'superset' ? opostos : m === 'biset' ? iguais && tam === 2 : iguais;
        if (!ok) continue;
        const rodadas = Math.max(...grupo.map((k) => (ex[k].series || []).length));
        grupo.forEach((k) => {
          marcar(k, m);
          if ((ex[k].series || []).length < rodadas) ex[k].series = [...(ex[k].series || []), ...Array.from({ length: rodadas - (ex[k].series || []).length }, () => ({ ...(ex[k].series || [serieDe(10)])[0], feita: false }))];
        });
        blocos += 1;
        gastos += 1;
        break;
      }
    }

    // 2) intensificadores de um exercício só, até o orçamento do treino
    const unicos = metodos.filter((x) => !EM_BLOCO.includes(x));
    for (const m of unicos) {
      if (gastos >= orcamento) break;
      let alvo = -1;
      const ultimo = (lst) => (lst.length ? lst[lst.length - 1] : -1);
      if (m === 'dropset' || m === 'falha' || m === 'parcialalongado' || m === 'parciais' || m === 'picocontracao') {
        alvo = ultimo(indices((e) => tipoDe(e.nome) === 'isolado' && (m !== 'dropset' ? true : ehMaquina(e.nome) || !ehLivre(e.nome))));
        if (alvo < 0 && m === 'dropset') alvo = ultimo(indices((e) => tipoDe(e.nome) === 'isolado'));
      } else if (m === 'dropmecanico') {
        alvo = ultimo(indices((e) => tipoDe(e.nome) === 'isolado' && ehLivre(e.nome)));
      } else if (m === 'myoreps') {
        const lst = indices((e) => tipoDe(e.nome) === 'isolado');
        alvo = lst.length > 1 ? lst[0] : ultimo(lst);
      } else if (m === 'restpause') {
        alvo = ultimo(indices((e) => tipoDe(e.nome) === 'composto' && ehMaquina(e.nome)));
        if (alvo < 0) alvo = ultimo(indices((e) => tipoDe(e.nome) === 'composto'));
      } else if (m === 'cluster' || m === 'pausada' || m === 'umemeia') {
        alvo = indices((e) => tipoDe(e.nome) === 'composto' && (ehLivre(e.nome) || m !== 'cluster'))[0] ?? -1;
      } else if (m === 'negativa') {
        alvo = ultimo(indices((e) => tipoDe(e.nome) !== 'outro' && ehMaquina(e.nome)));
      } else if (m === 'tempo') {
        alvo = indices((e) => tipoDe(e.nome) === 'composto')[0] ?? -1;
      } else if (m === 'unilateral') {
        alvo = indices((e) => /(afundo|passada|avanco|serrote|unilateral|bulgaro)/.test(semAcento(e.nome)))[0] ?? -1;
      } else if (m === 'gvt') {
        alvo = indices((e) => tipoDe(e.nome) === 'composto')[0] ?? -1;
      } else if (m === 'fst7') {
        alvo = ultimo(indices((e) => tipoDe(e.nome) !== 'outro' && ehMaquina(e.nome)));
      }
      if (alvo < 0) continue;
      if (m === 'gvt') marcar(alvo, m, { series: Array.from({ length: 10 }, () => serieDe(10)), descanso: 75 });
      else if (m === 'fst7') marcar(alvo, m, { series: Array.from({ length: 7 }, () => serieDe(10)), descanso: 40 });
      else marcar(alvo, m);
      gastos += 1;
    }
  }
  return lista;
}

// Nas semanas leves a intensidade sai: métodos de esforço viram série normal (o aluno vê o aviso).
function semMetodosIntensos(exercicio) {
  if (!exercicio || !INTENSOS.includes(exercicio.metodo)) return exercicio;
  return { ...exercicio, metodo: undefined, metodoPausado: exercicio.metodo };
}

// O que já está no programa (para o personal editar sem recomeçar): { metodos, intensidade } ou null.
function metodosDosDias(dias) {
  const linhas = (dias || []).flatMap((d) => d.exercicios || []).filter((e) => e.metodoAuto && e.metodo);
  if (!linhas.length) return null;
  const metodos = [...new Set(linhas.map((e) => e.metodo))];
  const porDia = Math.max(...(dias || []).map((d) => (d.exercicios || []).filter((e) => e.metodoAuto && e.metodo).length), 1);
  return { metodos, intensidade: porDia >= 4 ? 'alta' : porDia >= 2 ? 'moderada' : 'leve' };
}

module.exports = { APLICAVEIS, EM_BLOCO, INTENSOS, INTENSIDADES, sugerirMetodos, aplicarMetodos, semMetodosIntensos, metodosDosDias, grupoDe, tipoDe };
