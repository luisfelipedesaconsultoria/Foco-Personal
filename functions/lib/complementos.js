// Complementos do treino: mobilidade antes, alongamento e cardio (antes ou depois). O personal escolhe o padrão ao
// montar a periodização e o sistema sugere o que faz sentido para o aluno (objetivo, nível, idade, cuidados
// marcados e dor relatada nos treinos). Os exercícios saem da própria biblioteca, sempre com vídeo quando existe.

const { lerPaginas } = require('./atividade');
const { ESPORTIVAS } = require('./modalidades');
const { unidadeDoNome } = require('./unidades');
const { circuitoDeMobilidade } = require('./circuito');

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Onde o aluno sente: palavra no texto livre -> região. Cada região aponta para os grupos da biblioteca que ajudam.
const REGIOES = {
  ombro: { rotulo: 'ombro', grupos: ['Ombros', 'Coluna'] },
  joelho: { rotulo: 'joelho', grupos: ['Quadril', 'Tornozelos', 'Quadríceps', 'Posterior de coxa', 'Pernas'] },
  lombar: { rotulo: 'lombar', grupos: ['Coluna', 'Quadril', 'Glúteos'] },
  quadril: { rotulo: 'quadril', grupos: ['Quadril', 'Glúteos', 'Adutores'] },
  pescoco: { rotulo: 'pescoço', grupos: ['Pescoço', 'Ombros', 'Coluna'] },
  punho: { rotulo: 'punho ou cotovelo', grupos: ['Antebraço', 'Bíceps', 'Tríceps'] },
  tornozelo: { rotulo: 'tornozelo', grupos: ['Tornozelos', 'Panturrilha'] },
};
const PALAVRAS = [
  ['ombro', 'ombro'], ['manguito', 'ombro'], ['clavicula', 'ombro'],
  ['joelho', 'joelho'], ['patela', 'joelho'], ['menisco', 'joelho'],
  ['lombar', 'lombar'], ['coluna', 'lombar'], ['costas', 'lombar'], ['cervical', 'pescoco'], ['pescoco', 'pescoco'],
  ['quadril', 'quadril'], ['virilha', 'quadril'], ['gluteo', 'quadril'],
  ['punho', 'punho'], ['cotovelo', 'punho'], ['antebraco', 'punho'], ['mao', 'punho'],
  ['tornozelo', 'tornozelo'], ['canela', 'tornozelo'], ['panturrilha', 'tornozelo'], ['pe ', 'tornozelo'],
];

// "dor no ombro direito" -> ['ombro']. Aceita também as chaves já normalizadas (ombro, joelho, lombar).
function regioesDoTexto(texto) {
  const t = ` ${semAcento(texto)} `;
  const achadas = new Set();
  for (const [palavra, regiao] of PALAVRAS) if (t.includes(palavra)) achadas.add(regiao);
  return [...achadas];
}

// O que cada grupo trabalhado no dia pede de preparo.
const ALVOS_DO_DIA = {
  Peito: ['Peito', 'Ombros', 'Coluna'],
  Costas: ['Costas', 'Ombros', 'Coluna'],
  Ombros: ['Ombros', 'Coluna'],
  Trapézio: ['Ombros', 'Pescoço'],
  Bíceps: ['Ombros', 'Antebraço'],
  Tríceps: ['Ombros', 'Antebraço'],
  Antebraço: ['Antebraço'],
  Pernas: ['Quadril', 'Glúteos', 'Tornozelos', 'Posterior de coxa', 'Pernas'],
  Quadríceps: ['Quadril', 'Pernas', 'Tornozelos'],
  'Posterior de coxa': ['Posterior de coxa', 'Quadril', 'Coluna'],
  Glúteos: ['Glúteos', 'Quadril'],
  Adutores: ['Adutores', 'Quadril'],
  Panturrilha: ['Tornozelos', 'Panturrilha'],
  Core: ['Coluna', 'Quadril'],
  Abdômen: ['Coluna', 'Quadril'],
  Lombar: ['Coluna', 'Quadril'],
  Coluna: ['Coluna', 'Quadril'],
  Quadril: ['Quadril', 'Glúteos'],
  'Corpo todo': ['Quadril', 'Ombros', 'Coluna'],
};

const MODALIDADES_DE_CAMPO = ESPORTIVAS;

// ---------- o que sugerir ----------

// perfil: { objetivo, nivel, idade, restricoes: ['joelho'], pausa, modalidade, dores: ['dor no ombro'] }
// Devolve o padrão sugerido e o porquê de cada item (para o personal aceitar ou mudar).
function sugerirComplementos(perfil = {}) {
  const { objetivo, nivel, idade, pausa, modalidade, conservador } = perfil;
  const regioes = new Set();
  for (const r of perfil.restricoes || []) for (const x of regioesDoTexto(r)) regioes.add(x);
  const doTreino = new Set();
  for (const d of perfil.dores || []) for (const x of regioesDoTexto(d)) doTreino.add(x);
  for (const x of doTreino) regioes.add(x);
  const lista = [...regioes];
  const rotulos = lista.map((r) => REGIOES[r].rotulo);
  const motivos = {};

  const mobilidade = true;
  if (lista.length) motivos.mobilidade = `Cuidado com ${rotulos.join(' e ')}${doTreino.size ? ' (o aluno relatou dor nos treinos)' : ''}: mobilidade antes da carga prepara a região.`;
  else if (pausa) motivos.mobilidade = 'Voltando de uma pausa: mobilizar as articulações antes reduz o risco de desconforto.';
  else if (idade && idade >= 50) motivos.mobilidade = 'A partir dos 50 anos a mobilidade antes do treino ajuda as articulações a render melhor.';
  else if (nivel === 'iniciante') motivos.mobilidade = 'Iniciante: a mobilidade ensina o movimento e prepara o corpo antes da carga.';
  else motivos.mobilidade = 'Prepara as articulações antes da carga e melhora a amplitude dos movimentos.';

  let alongamento = null;
  if (lista.length || pausa || conservador || (idade && idade >= 50) || objetivo === 'saude' || MODALIDADES_DE_CAMPO.includes(modalidade)) {
    alongamento = 'depois';
    motivos.alongamento = lista.length ? `Alongar ${rotulos.join(' e ')} ao final ajuda a recuperar e a manter a amplitude.` : MODALIDADES_DE_CAMPO.includes(modalidade) ? 'Esporte de impacto: alongar ao final ajuda a recuperar.' : 'Ao final do treino ajuda a recuperar e a manter a flexibilidade.';
  }

  let cardio = null;
  let cardioMin = 10;
  if (objetivo === 'emagrecimento') {
    cardio = 'depois';
    cardioMin = nivel === 'iniciante' ? 15 : 20;
    motivos.cardio = 'Emagrecimento: cardio depois da musculação gasta mais energia sem tirar força do treino.';
  } else if (objetivo === 'condicionamento') {
    cardio = 'depois';
    cardioMin = 15;
    motivos.cardio = 'Condicionamento: um bloco de cardio ao final constrói o fôlego sem atrapalhar a carga.';
  } else if (objetivo === 'saude' || (idade && idade >= 60)) {
    cardio = 'depois';
    cardioMin = 10;
    motivos.cardio = 'Saúde: cardio leve e constante protege o coração e ajuda na recuperação.';
  } else if (modalidade === 'futebol') {
    cardio = 'antes';
    cardioMin = 8;
    motivos.cardio = 'Futebol: um cardio leve antes eleva a temperatura do corpo e prepara para o jogo.';
  }
  return { mobilidade, alongamento, cardio, cardioMin, regioes: lista, motivos };
}

// Valida o que veio do app.
function lerComplementos(c) {
  if (!c || typeof c !== 'object') return null;
  const posicao = (v) => (v === 'antes' || v === 'depois' ? v : null);
  const min = Math.min(60, Math.max(5, Math.round(Number(c.cardioMin)) || 10));
  const regioes = (Array.isArray(c.regioes) ? c.regioes : []).map((r) => String(r)).filter((r) => REGIOES[r]).slice(0, 7);
  const out = { mobilidade: !!c.mobilidade, alongamento: posicao(c.alongamento), cardio: posicao(c.cardio), cardioMin: min, regioes, local: ['academia', 'maquinas', 'casa'].includes(c.local) ? c.local : 'academia' };
  return out.mobilidade || out.alongamento || out.cardio ? out : null;
}

// ---------- montar ----------

const unidade = unidadeDoNome;

// Cardio preferido por posição e lugar: o primeiro que existir na biblioteca (a ordem é a preferência).
const CARDIO_PREFERIDO = {
  antes: {
    ergo: ['Bicicleta ergométrica (minutos)', 'Esteira: caminhada rápida (minutos)', 'Elíptico (minutos)', 'Remo ergométrico (minutos)'],
    casa: ['Marcha no lugar (minutos)', 'Caminhada ao ar livre (minutos)', 'Corda de pular (minutos)'],
  },
  depois: {
    ergo: ['Esteira: caminhada inclinada (minutos)', 'Bicicleta ergométrica (minutos)', 'Elíptico (minutos)', 'Esteira: caminhada rápida (minutos)'],
    casa: ['Caminhada ao ar livre (minutos)', 'Marcha no lugar (minutos)', 'Dança aeróbica (minutos)'],
  },
};

function escolherCardio(biblioteca, posicao, local) {
  const porNome = new Map(biblioteca.map((e) => [e.nome, e]));
  const lista = CARDIO_PREFERIDO[posicao][local === 'casa' ? 'casa' : 'ergo'];
  for (const n of lista) if (porNome.has(n)) return porNome.get(n);
  return biblioteca.find((e) => e.categoria === 'Cardio' && unidade(e.nome) === 'min' && (local === 'casa' ? e.equipamento !== 'Ergômetro' : true)) || null;
}

function gruposDoDia(dia, indice) {
  const grupos = new Set();
  for (const l of dia.exercicios || []) {
    if (l.tipoComplemento) continue;
    const e = indice.get(semAcento(l.nome));
    if (e && e.grupo_muscular) for (const a of ALVOS_DO_DIA[e.grupo_muscular] || [e.grupo_muscular]) grupos.add(a);
  }
  return grupos;
}

function pontuar(e, alvosDoDia, foco) {
  let p = 0;
  if (foco.has(e.grupo_muscular)) p += 5;
  if (alvosDoDia.has(e.grupo_muscular)) p += 3;
  if (e.grupo_muscular === 'Corpo todo') p += 1;
  if (e.video_url) p += 1;
  return p;
}

function escolherDaCategoria(biblioteca, categoria, alvosDoDia, foco, quantos, excluir = () => false) {
  return biblioteca
    .filter((e) => e.categoria === categoria && !excluir(e))
    .map((e) => ({ e, p: pontuar(e, alvosDoDia, foco) }))
    .sort((a, b) => b.p - a.p || a.e.nome.localeCompare(b.e.nome, 'pt'))
    .slice(0, quantos)
    .map((x) => x.e);
}

function linha(e, tipo, fase, series, obs) {
  return { exercicioId: e.id || undefined, nome: e.nome, videoUrl: e.video_url || undefined, obs, series, tipoComplemento: tipo, fase };
}

// Acrescenta os complementos a cada dia do programa, sem duplicar (o que já era complemento é refeito).
function aplicarComplementos(dias, bruto, biblioteca) {
  const cfg = lerComplementos(bruto);
  const sem = (dias || []).map((d) => ({ ...d, exercicios: (d.exercicios || []).filter((l) => !l.tipoComplemento) }));
  if (!cfg) return sem;
  const indice = new Map(biblioteca.map((e) => [semAcento(e.nome), e]));
  const foco = new Set();
  for (const r of cfg.regioes) for (const g of REGIOES[r].grupos) foco.add(g);
  const cardioAntes = cfg.cardio === 'antes' ? escolherCardio(biblioteca, 'antes', cfg.local) : null;
  const cardioDepois = cfg.cardio === 'depois' ? escolherCardio(biblioteca, 'depois', cfg.local) : null;

  return sem.map((dia) => {
    const alvos = gruposDoDia(dia, indice);
    const antes = [];
    const depois = [];
    if (cardioAntes) antes.push(linha(cardioAntes, 'cardio', 'pre', [{ reps: Math.min(cfg.cardioMin, 10), carga: null }], 'Leve, só para aquecer. Dá para conversar durante.'));
    if (cfg.mobilidade) {
      const mob = escolherDaCategoria(biblioteca, 'Mobilidade', alvos, foco, 3, (e) => /^alongamento|^liberacao|^rolo/.test(semAcento(e.nome)) || unidade(e.nome) === 'm');
      for (const e of mob) {
        const u = unidade(e.nome);
        antes.push(linha(e, 'mobilidade', 'pre', u === 'min' ? [{ reps: 5, carga: null }] : [{ reps: 10, carga: null }, { reps: 10, carga: null }], 'Mobilidade antes do treino. Movimento controlado, sem forçar.'));
      }
    }
    if (cfg.alongamento) {
      const alo = escolherDaCategoria(biblioteca, 'Alongamento', alvos, foco, 3);
      const lista = alo.map((e) => linha(e, 'alongamento', cfg.alongamento === 'antes' ? 'pre' : 'pos', unidade(e.nome) === 'min' ? [{ reps: 5, carga: null }] : [{ reps: 30, carga: null }, { reps: 30, carga: null }], cfg.alongamento === 'antes' ? 'Alongamento leve antes do treino. Sem dor.' : 'Ao final do treino. Respire e solte, sem dor.'));
      (cfg.alongamento === 'antes' ? antes : depois).push(...lista);
    }
    if (cardioDepois) depois.push(linha(cardioDepois, 'cardio', 'pos', [{ reps: cfg.cardioMin, carga: null }], 'Ao final do treino, em ritmo constante.'));
    // O cardio depois vem antes do alongamento final.
    depois.sort((a, b) => (a.tipoComplemento === 'cardio' ? -1 : 0) - (b.tipoComplemento === 'cardio' ? -1 : 0));
    // Mobilidade e alongamento seguidos viram um circuito (uma volta = um de cada, descanso curto só no fim da volta).
    const categoriaDe = (n) => (indice.get(semAcento(n)) || {}).categoria || '';
    return { ...dia, exercicios: [...circuitoDeMobilidade(antes, categoriaDe), ...dia.exercicios, ...circuitoDeMobilidade(depois, categoriaDe)].slice(0, 40) };
  });
}

// A biblioteca que o personal enxerga (da plataforma e dele), só o que o montador precisa.
const bibliotecaDoTreinador = (supabase, treinadorId) =>
  lerPaginas(() => supabase.from('exercicios').select('id, nome, categoria, grupo_muscular, equipamento, video_url').or(`compartilhado.eq.true,treinador_id.eq.${treinadorId}`));

// Dor que o aluno relatou nos treinos dos últimos 60 dias: textos do local ("ombro direito") para sugerir cuidados.
async function doresRecentes(supabase, alunoId) {
  const desde = new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString();
  const { data, error } = await supabase.from('treino_feedbacks').select('dor, dor_local, created_at').eq('aluno_id', alunoId).eq('dor', true).gte('created_at', desde).order('created_at', { ascending: false }).limit(30);
  if (error) throw error;
  return [...new Set((data || []).map((f) => String(f.dor_local || '').trim()).filter(Boolean))].slice(0, 6);
}

module.exports = { bibliotecaDoTreinador, doresRecentes, sugerirComplementos, aplicarComplementos, lerComplementos, regioesDoTexto, REGIOES };
