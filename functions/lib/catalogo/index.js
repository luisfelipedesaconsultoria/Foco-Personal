// Catálogo da plataforma: exercícios, vídeos de execução e programas prontos.
// Fica no código (versionado) e é sincronizado sozinho com o banco na primeira vez que um treinador ou o admin
// abre a biblioteca depois de uma nova versão. Sem SQL manual. Idempotente: pode rodar de novo sem duplicar.
//   - exercício novo entra se o nome ainda não existe entre os da plataforma;
//   - o vídeo curto novo substitui o antigo, exceto onde o admin trocou o vídeo à mão (catalogo_versao = MANUAL);
//   - programa pronto entra se a chave (catalogo_chave) ainda não existe.
// Subir CATALOGO_VERSAO faz a próxima abertura da biblioteca sincronizar de novo.

const { NOVOS: NOVOS_1 } = require('./exercicios-novos');
const { LOTE2 } = require('./exercicios-lote2');
const { LOTE3 } = require('./exercicios-lote3');
const { LOTE4 } = require('./exercicios-lote4');
const { LOTE5 } = require('./exercicios-lote5');
const { LOTE6 } = require('./exercicios-lote6');
const { LOTE7 } = require('./exercicios-lote7');
const { TESTES } = require('./exercicios-testes');
const { EXISTENTES_EN } = require('./exercicios-existentes');
const { programasMusculacao } = require('./programas-musculacao');
const { programasEsporte } = require('./programas-esporte');
const { programasModalidades } = require('./programas-modalidades');
const { programasExtras } = require('./programas-extras');
const { programasLacunasEsporte } = require('./programas-lacunas-esporte');
const { programasPublicos } = require('./programas-publicos');
const { circuitoDeMobilidade } = require('./../circuito');
const VIDEOS = require('./videos.json');

const NOVOS = [...NOVOS_1, ...LOTE2, ...LOTE3, ...LOTE4, ...LOTE5, ...LOTE6, ...LOTE7, ...TESTES];
const CATALOGO_VERSAO = 13;

// Máquinas de cardio que já existiam como "Máquina": passam a ter o equipamento próprio "Ergômetro" (só o que ainda é do catálogo).
const ERGOMETRICOS_EXISTENTES = ['Esteira: caminhada rápida (minutos)', 'Esteira: corrida leve (minutos)', 'Esteira: tiros de velocidade (minutos)', 'Esteira: caminhada inclinada (minutos)', 'Corrida intervalada na esteira (minutos)', 'Corrida em esteira inclinada (minutos)', 'Bicicleta ergométrica (minutos)', 'Remo ergométrico (minutos)', 'Elíptico (minutos)', 'Simulador de escada (minutos)', 'Ski erg (minutos)', 'Assault bike (minutos)'];
const MANUAL = 32767; // admin editou o vídeo à mão: o catálogo não mexe mais
const CHAVE = 'catalogo_versao';
const REVERIFICAR_MS = 10 * 60 * 1000;

const linkDoVideo = (v) => (v && v.id ? `https://www.youtube.com/${v.vertical ? 'shorts/' : 'watch?v='}${v.id}` : null);

const todosExercicios = () => [
  ...Object.keys(EXISTENTES_EN).map((nome) => ({ nome, existente: true })),
  ...NOVOS.map(([nome, categoria, grupo, equipamento, explicacao]) => ({ nome, categoria, grupo, equipamento, explicacao })),
];

const CATEGORIA = new Map(NOVOS.map(([nome, categoria]) => [nome, categoria]));
const categoriaDe = (nome) => CATEGORIA.get(nome) || '';

// Programas já prontos para gravar em treinos_templates (dias com id e exercícios do primeiro dia).
// Mobilidade e alongamento seguidos entram em circuito.
function programas() {
  return [...programasMusculacao(), ...programasEsporte(), ...programasModalidades(), ...programasExtras(), ...programasLacunasEsporte(), ...programasPublicos()].map((p) => {
    const dias = p.dias.map((d, i) => ({ id: `d${i}`, nome: d.nome, exercicios: circuitoDeMobilidade(d.exercicios, categoriaDe) }));
    return { ...p, dias, exercicios: dias[0].exercicios };
  });
}

// Dias do banco com o método e o descanso do circuito do catálogo. Devolve null se nada muda ou se os exercícios não batem.
function comCircuitos(atuais, novos) {
  if (!Array.isArray(atuais) || !Array.isArray(novos) || atuais.length !== novos.length) return null;
  let mudou = false;
  const dias = atuais.map((d, i) => {
    const lista = (d && d.exercicios) || [];
    const nova = novos[i].exercicios || [];
    if (lista.length !== nova.length || lista.some((e, k) => e.nome !== nova[k].nome)) return d;
    return {
      ...d,
      exercicios: lista.map((e, k) => {
        if (nova[k].metodo !== 'circuito' || e.metodo) return e;
        mudou = true;
        return { ...e, metodo: 'circuito', ...(e.descanso ? {} : { descanso: nova[k].descanso }) };
      }),
    };
  });
  return mudou ? dias : null;
}

async function emLotes(lista, tamanho, fn) {
  for (let i = 0; i < lista.length; i += tamanho) await Promise.all(lista.slice(i, i + tamanho).map(fn));
}

async function sincronizar(supabase) {
  const resumo = { exerciciosNovos: 0, videosAtualizados: 0, programasNovos: 0 };

  // ----- exercícios -----
  const { data: atuais, error } = await supabase.from('exercicios').select('id, nome, video_url, equipamento, catalogo_versao').eq('compartilhado', true);
  if (error) throw error;
  const porNome = new Map((atuais || []).map((e) => [e.nome, e]));
  const novos = NOVOS.filter(([nome]) => !porNome.has(nome)).map(([nome, categoria, grupo, equipamento, explicacao]) => ({
    treinador_id: null,
    compartilhado: true,
    nome,
    categoria,
    grupo_muscular: grupo,
    equipamento,
    explicacao,
    video_url: linkDoVideo(VIDEOS[nome]),
    catalogo_versao: CATALOGO_VERSAO,
  }));
  for (let i = 0; i < novos.length; i += 60) {
    const { error: e2 } = await supabase.from('exercicios').insert(novos.slice(i, i + 60));
    if (e2) throw e2;
  }
  resumo.exerciciosNovos = novos.length;

  const reclassificar = (atuais || []).filter((e) => ERGOMETRICOS_EXISTENTES.includes(e.nome) && e.equipamento !== 'Ergômetro' && (e.catalogo_versao ?? 0) !== MANUAL);
  await emLotes(reclassificar, 12, async (e) => {
    const { error: e7 } = await supabase.from('exercicios').update({ equipamento: 'Ergômetro' }).eq('id', e.id);
    if (e7) throw e7;
  });
  resumo.ergometricos = reclassificar.length;

  const trocas = (atuais || [])
    .filter((e) => (e.catalogo_versao ?? 0) < CATALOGO_VERSAO && linkDoVideo(VIDEOS[e.nome]) && linkDoVideo(VIDEOS[e.nome]) !== e.video_url)
    .map((e) => ({ id: e.id, video_url: linkDoVideo(VIDEOS[e.nome]) }));
  await emLotes(trocas, 12, async (t) => {
    const { error: e3 } = await supabase.from('exercicios').update({ video_url: t.video_url, catalogo_versao: CATALOGO_VERSAO }).eq('id', t.id);
    if (e3) throw e3;
  });
  resumo.videosAtualizados = trocas.length;

  // ----- programas prontos -----
  const { data: jaTem, error: e4 } = await supabase.from('treinos_templates').select('id, catalogo_chave, nome, dias').eq('compartilhado', true);
  if (e4) throw e4;
  const chaves = new Set((jaTem || []).map((t) => t.catalogo_chave).filter(Boolean));
  const nomes = new Set((jaTem || []).map((t) => t.nome));
  const faltam = programas()
    .filter((p) => !chaves.has(p.chave) && !nomes.has(p.nome))
    .map((p) => ({
      treinador_id: null,
      compartilhado: true,
      modalidade: p.modalidade,
      nome: p.nome,
      nivel: p.nivel,
      objetivo: p.objetivo,
      semanas: p.semanas,
      descricao: p.descricao,
      dias: p.dias,
      exercicios: p.exercicios,
      catalogo_chave: p.chave,
    }));
  for (let i = 0; i < faltam.length; i += 20) {
    const { error: e5 } = await supabase.from('treinos_templates').insert(faltam.slice(i, i + 20));
    if (e5) throw e5;
  }
  resumo.programasNovos = faltam.length;

  // Programas da plataforma que já estavam no banco: mobilidade e alongamento passam a ser circuito.
  // Só mexe onde os exercícios são os mesmos do catálogo (o que o admin editou à mão fica como está).
  const doCatalogo = new Map(programas().map((p) => [p.chave, p]));
  const circuitos = [];
  for (const t of jaTem || []) {
    const p = t.catalogo_chave && doCatalogo.get(t.catalogo_chave);
    const dias = p && comCircuitos(t.dias, p.dias);
    if (dias) circuitos.push({ id: t.id, dias });
  }
  await emLotes(circuitos, 12, async (c) => {
    const { error: e8 } = await supabase.from('treinos_templates').update({ dias: c.dias, exercicios: c.dias[0].exercicios }).eq('id', c.id);
    if (e8) throw e8;
  });
  resumo.programasComCircuito = circuitos.length;

  // A versão só é gravada no fim: se algo falhar no meio, a próxima abertura tenta de novo.
  const agora = new Date().toISOString();
  const { data: cfg } = await supabase.from('plataforma_config').select('chave').eq('chave', CHAVE).maybeSingle();
  const { error: e6 } = cfg
    ? await supabase.from('plataforma_config').update({ valor: String(CATALOGO_VERSAO), atualizado_em: agora }).eq('chave', CHAVE)
    : await supabase.from('plataforma_config').insert({ chave: CHAVE, valor: String(CATALOGO_VERSAO), atualizado_em: agora });
  if (e6) throw e6;
  return resumo;
}

let emAndamento = null;
let ultimaChecagem = 0;

// Chamada pelas telas da biblioteca. Nunca derruba a resposta: se a sincronização falhar, só registra no log.
async function garantirCatalogo(supabase) {
  if (process.env.CATALOGO_AUTO === 'nao') return null; // testes: o catálogo é sincronizado só onde o teste pede
  if (emAndamento) return emAndamento;
  if (Date.now() - ultimaChecagem < REVERIFICAR_MS) return null;
  emAndamento = (async () => {
    try {
      const { data } = await supabase.from('plataforma_config').select('valor').eq('chave', CHAVE).maybeSingle();
      if (data && Number(data.valor) >= CATALOGO_VERSAO) {
        ultimaChecagem = Date.now();
        return null;
      }
      const r = await sincronizar(supabase);
      ultimaChecagem = Date.now();
      console.log('Catálogo sincronizado:', JSON.stringify(r));
      return r;
    } catch (err) {
      console.error('Falha ao sincronizar o catálogo:', err.message);
      return null;
    } finally {
      emAndamento = null;
    }
  })();
  return emAndamento;
}

const reiniciarChecagem = () => {
  ultimaChecagem = 0;
};

module.exports = { CATALOGO_VERSAO, MANUAL, todosExercicios, programas, sincronizar, garantirCatalogo, reiniciarChecagem, linkDoVideo };
