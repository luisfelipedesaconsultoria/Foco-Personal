// Adaptar o treino aos cuidados do aluno: confere cada exercício contra as regiões de cuidado (ficha de saúde), o que o aluno pediu
// para evitar e o equipamento que ele tem em casa, e propõe uma troca para cada um que não combina. É sugestão: o personal vê a lista,
// aplica todas ou desfaz uma. Nada muda no treino sem ele.
//   - Por região de cuidado, a lista de palavras abaixo aponta os exercícios de maior exigência para aquela articulação. É uma regra
//     simples e conservadora, não um parecer clínico: o personal conhece o aluno e decide.
//   - A troca vem do catálogo (mesmo grupo muscular, mesma categoria primeiro), sem repetir o que já está no programa e sem cair na
//     mesma restrição. Sem alternativa segura no catálogo, o exercício aparece sem troca para o personal resolver.

const { REGIOES } = require('./complementos');

const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Exercícios que sobrecarregam cada região (palavras do nome, sem acento).
const RISCOS = {
  joelho: { motivo: 'alta carga no joelho', palavras: ['agachamento', 'afundo', 'avanco', 'passada', 'leg press', 'cadeira extensora', 'extensora', 'salto', 'pulo', 'burpee', 'bulgaro', 'hack', 'step up', 'sissy', 'box jump', 'pular corda'] },
  lombar: { motivo: 'sobrecarga na lombar', palavras: ['levantamento terra', 'terra', 'stiff', 'good morning', 'bom dia', 'remada curvada', 'cavalinho', 'agachamento livre', 'agachamento frontal', 'agachamento com barra', 'desenvolvimento em pe', 'swing', 'hiperextensao'] },
  ombro: { motivo: 'sobrecarga no ombro', palavras: ['desenvolvimento', 'elevacao frontal', 'remada alta', 'mergulho', 'paralelas', 'nuca', 'arnold', 'snatch', 'arremesso', 'pike', 'parada de mao', 'supino inclinado'] },
  quadril: { motivo: 'sobrecarga no quadril', palavras: ['sumo', 'bulgaro', 'afundo', 'avanco', 'passada', 'cadeira abdutora', 'step up'] },
  pescoco: { motivo: 'sobrecarga no pescoço', palavras: ['encolhimento', 'remada alta', 'nuca', 'ponte de pescoco'] },
  punho: { motivo: 'sobrecarga no punho ou cotovelo', palavras: ['rosca punho', 'rosca direta', 'flexao de braco', 'prancha', 'burpee', 'mergulho', 'triceps testa', 'triceps frances'] },
  tornozelo: { motivo: 'impacto no tornozelo', palavras: ['salto', 'pulo', 'pular corda', 'corrida', 'sprint', 'burpee', 'polichinelo', 'box jump', 'agilidade'] },
};
// "Peso do corpo" e "Ao ar livre" não pedem nada; "Outros", "Kettlebell" e "Ergômetro" não dá para afirmar: não são cobrados.
const EQUIPAMENTOS_CASA = { halteres: ['Halteres'], elasticos: ['Elástico'], barra: ['Barra'], banco: [] };
const EXIGENTES = ['Máquina', 'Polia / cabo', 'Barra', 'Halteres', 'Elástico'];
const SEM_TROCA = ['Mobilidade', 'Alongamento'];
const PALAVRAS_VAZIAS = new Set(['nao', 'gosto', 'quero', 'posso', 'consigo', 'evitar', 'odeio', 'detesto', 'muito', 'para', 'fazer', 'exercicio', 'exercicios', 'treino', 'com', 'sem', 'dor', 'tenho', 'minha', 'meu', 'que', 'uma', 'uns', 'umas', 'por', 'das', 'dos', 'pra', 'quando', 'sinto', 'machuca', 'incomoda', 'preciso', 'nada', 'nenhum', 'nenhuma', 'tudo', 'tanto', 'mais']);

const contem = (nome, palavra) => semAcento(nome).includes(palavra);

// O que o aluno pediu para evitar, em termos: cada trecho (separado por vírgula, ponto e vírgula ou " e ") vira uma lista de palavras
// que precisam aparecer todas no nome do exercício ("agachamento búlgaro" só pega o búlgaro, não todo agachamento).
function termosParaEvitar(texto) {
  return String(texto || '')
    .split(/[,;\n.]| e /i)
    .map((trecho) => ({ trecho: trecho.trim(), palavras: semAcento(trecho).split(/[^a-z0-9]+/).filter((p) => p.length >= 4 && !PALAVRAS_VAZIAS.has(p)) }))
    .filter((t) => t.palavras.length);
}

const exercicioEvitado = (nome, termos) => termos.find((t) => t.palavras.every((p) => semAcento(nome).includes(p)));

// Regiões de cuidado afetadas por este exercício.
function riscosDoExercicio(nome, regioes) {
  return (regioes || []).filter((r) => RISCOS[r] && RISCOS[r].palavras.some((p) => contem(nome, p)));
}

// Em casa, o exercício pede um equipamento que o aluno não tem?
function faltaEquipamento(equipamento, local, equipamentosCasa) {
  if (local !== 'casa' || !equipamento || !EXIGENTES.includes(equipamento)) return false;
  const tem = new Set((equipamentosCasa || []).flatMap((e) => EQUIPAMENTOS_CASA[e] || []));
  return !tem.has(equipamento);
}

// Por que este exercício não combina com o aluno (ou null).
//   ctx: { regioes, termos, local, equipamentos }   info: { equipamento, categoria } do catálogo (pode faltar)
function motivoDoExercicio(nome, info, ctx) {
  if (info && SEM_TROCA.includes(info.categoria)) return null;
  const evitado = exercicioEvitado(nome, ctx.termos);
  if (evitado) return { origem: 'evitar', motivo: `você pediu para evitar "${evitado.trecho}"`, regioes: [] };
  const regioes = riscosDoExercicio(nome, ctx.regioes);
  if (regioes.length) return { origem: 'cuidado', motivo: `${regioes.map((r) => RISCOS[r].motivo).join(' e ')} (cuidado registrado)`, regioes };
  if (info && faltaEquipamento(info.equipamento, ctx.local, ctx.equipamentos)) return { origem: 'equipamento', motivo: `pede ${info.equipamento.toLowerCase()} e o aluno treina em casa sem isso`, regioes: [] };
  return null;
}

// Função pura. dias: [{ exercicios: [{ nome }] }] · infos: Map(nome → { equipamento, categoria, grupo }) · candidatos: [{ nome, grupo, categoria, equipamento, videoUrl }]
// Devolve [{ dia, indice, de, origem, motivo, por: { nome, ... } | null }] na ordem do treino.
function propor({ dias, infos, candidatos, regioes, evitar, local, equipamentos }) {
  const ctx = { regioes: (regioes || []).filter((r) => REGIOES[r]), termos: termosParaEvitar(evitar), local, equipamentos: equipamentos || [] };
  const nomesNoPrograma = new Set((dias || []).flatMap((d) => (d.exercicios || []).map((e) => semAcento(e.nome))));
  const usados = new Set();
  const trocas = [];
  (dias || []).forEach((d, dia) => {
    (d.exercicios || []).forEach((e, indice) => {
      const info = infos.get(e.nome) || null;
      const m = motivoDoExercicio(e.nome, info, ctx);
      if (!m) return;
      let por = null;
      if (info && info.grupo) {
        por = (candidatos || [])
          .filter((c) => c.grupo === info.grupo && semAcento(c.nome) !== semAcento(e.nome) && !nomesNoPrograma.has(semAcento(c.nome)) && !usados.has(semAcento(c.nome)))
          .filter((c) => !SEM_TROCA.includes(c.categoria) && (c.categoria !== 'Cardio' || info.categoria === 'Cardio'))
          .filter((c) => !motivoDoExercicio(c.nome, { equipamento: c.equipamento, categoria: c.categoria }, ctx))
          .sort((a, b) => Number(b.categoria === info.categoria) - Number(a.categoria === info.categoria) || Number(b.equipamento === info.equipamento) - Number(a.equipamento === info.equipamento) || a.nome.localeCompare(b.nome, 'pt-BR'))[0] || null;
        if (por) usados.add(semAcento(por.nome));
      }
      trocas.push({ dia, indice, de: e.nome, origem: m.origem, motivo: m.motivo, por: por ? { nome: por.nome, grupo: por.grupo, categoria: por.categoria, equipamento: por.equipamento || null, videoUrl: por.videoUrl || null } : null });
    });
  });
  return trocas;
}

// Busca no catálogo (exercícios do personal e os compartilhados) o que a análise precisa. Devolve { infos, candidatos }.
async function dadosDoCatalogo(supabase, treinadorId, dias) {
  const nomes = [...new Set((dias || []).flatMap((d) => (d.exercicios || []).map((e) => e.nome)))].slice(0, 300);
  const escopo = `treinador_id.eq.${treinadorId},compartilhado.eq.true`;
  const infos = new Map();
  if (nomes.length) {
    const { data, error } = await supabase.from('exercicios').select('nome, grupo_muscular, categoria, equipamento').in('nome', nomes).or(escopo);
    if (error) throw error;
    for (const x of data || []) if (!infos.has(x.nome)) infos.set(x.nome, { grupo: x.grupo_muscular || null, categoria: x.categoria || null, equipamento: x.equipamento || null });
  }
  const grupos = [...new Set([...infos.values()].map((i) => i.grupo).filter(Boolean))];
  let candidatos = [];
  if (grupos.length) {
    const { data, error } = await supabase.from('exercicios').select('nome, grupo_muscular, categoria, equipamento, video_url').in('grupo_muscular', grupos).or(escopo).limit(1200);
    if (error) throw error;
    candidatos = (data || []).map((x) => ({ nome: x.nome, grupo: x.grupo_muscular, categoria: x.categoria, equipamento: x.equipamento, videoUrl: x.video_url }));
  }
  return { infos, candidatos };
}

// Confere o corpo vindo do app: até 14 treinos de até 40 exercícios, só nomes.
function lerDias(corpo) {
  if (!Array.isArray(corpo) || corpo.length === 0 || corpo.length > 14) return null;
  const dias = [];
  for (const d of corpo) {
    const ex = d && Array.isArray(d.exercicios) ? d.exercicios : null;
    if (!ex || ex.length > 40) return null;
    dias.push({ exercicios: ex.map((e) => ({ nome: String((e && e.nome) || '').trim().slice(0, 120) })) });
  }
  return dias;
}

module.exports = { propor, dadosDoCatalogo, lerDias, termosParaEvitar, riscosDoExercicio, faltaEquipamento, motivoDoExercicio, RISCOS };
