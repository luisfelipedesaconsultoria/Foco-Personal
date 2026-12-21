// GET /api/periodizacoes                     — catálogo de periodizações (o que é, para quem serve, evidência).
// GET /api/periodizacoes?acao=semanas&modelo=<chave>&semanas=<n> — as semanas de um modelo, prontas para editar.
// GET /api/periodizacoes?acao=recomendar&objetivo=&nivel=&dias=&local=&restricoes=joelho,lombar&idade=&pausa=1&semanas=
//     — a periodização indicada para o perfil, as alternativas e os treinos da biblioteca que combinam.
//     Aceita também tipo=<chave> (o personal escolheu o tipo) e as variáveis volume, esforco, reps, leve.
// GET /api/periodizacoes?acao=montar&objetivo=&nivel=&dias=&local=&minutos=&foco=&idade=&pausa=1&restricoes=&condicoes=
//     — monta o treino do zero para o perfil (sem partir de um modelo pronto). Variáveis de um toque: divisao, mvolume (menos|padrao|mais), enfase (grupos), mminutos, variar.
// Só o treinador usa: a montagem é dele. O aluno só vê o resultado (o resumo da semana, em treinos-atribuidos).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const P = require('../lib/periodizacao');
const { sugerirComplementos, doresRecentes } = require('../lib/complementos');
const { cicloDoAluno } = require('../lib/ciclo');
const { sugerirMetodos } = require('../lib/metodos-auto');
const { MODALIDADES, CHAVES: CHAVES_MODALIDADE } = require('../lib/modalidades');
const { assertAlunoDoTreinador } = require('../lib/auth-server');
const { montarTreino } = require('../lib/treino-montagem');

const OBJETIVOS = ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude'];
const LOCAIS = ['academia', 'maquinas', 'casa'];

const publico = P.publico;

// O treino montado do zero: perfil da consulta + as variáveis que o personal mexeu com um toque.
const lista = (v, max) => String(v || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, max);
const montadoDe = (q) => montarTreino(
  {
    objetivo: q.objetivo,
    nivel: q.nivel,
    dias: parseInt(q.dias, 10) || 3,
    local: q.local,
    modalidade: q.modalidade,
    restricoes: lista(q.restricoes, 7),
    condicoes: lista(q.condicoes, 8),
    idade: parseInt(q.idade, 10) || null,
    minutos: parseInt(q.minutos, 10) || null,
    foco: q.foco,
    pausa: q.pausa === '1' || q.pausa === 'true',
    conservador: q.conservador === '1',
  },
  { divisao: q.divisao, volume: q.mvolume, enfase: q.enfase !== undefined ? lista(q.enfase, 10) : undefined, minutos: parseInt(q.mminutos, 10) || undefined, variar: parseInt(q.variar, 10) || 0 }
);

const variaveisDe = (q) => P.lerVariaveis({ volume: q.volume, esforco: q.esforco, reps: q.reps, leve: q.leve });

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }
    const q = req.query || {};

    if (q.acao === 'semanas') {
      if (!P.MODELOS[q.modelo]) {
        res.status(400).json({ error: 'Periodização desconhecida.' });
        return;
      }
      const ciclo = P.gerarCiclo(q.modelo, q.semanas, variaveisDe(q));
      res.status(200).json({ semanas: ciclo.semanas, avisos: ciclo.avisos });
      return;
    }

    // Sugestão de métodos avançados (dropset, super-set, rest-pause...) pelo perfil: o personal decide se entram.
    if (q.acao === 'metodos') {
      const restricoes = String(q.restricoes || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 7);
      res.status(200).json(sugerirMetodos({
        objetivo: OBJETIVOS.includes(q.objetivo) ? q.objetivo : null,
        nivel: ['iniciante', 'intermediario', 'avancado'].includes(q.nivel) ? q.nivel : null,
        modalidade: CHAVES_MODALIDADE.includes(q.modalidade) ? q.modalidade : null,
        dias: parseInt(q.dias, 10) || null,
        idade: parseInt(q.idade, 10) || null,
        restricoes,
        pausa: q.pausa === '1' || q.pausa === 'true',
        conservador: q.conservador === '1',
      }));
      return;
    }

    // Como foi o ciclo atual do aluno: aderência e se o próximo progride ou recomeça mais leve (renovação na montagem).
    if (q.acao === 'ciclo') {
      if (!q.alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }
      res.status(200).json(await cicloDoAluno(supabase, { alunoId: q.alunoId, treinadorId: auth.treinadorId }));
      return;
    }

    // Sugestão de mobilidade, alongamento e cardio para o aluno (objetivo, nível, idade, cuidados e dor relatada).
    if (q.acao === 'complementos') {
      const restricoes = String(q.restricoes || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 7);
      let dores = [];
      if (q.alunoId) {
        await assertAlunoDoTreinador(supabase, auth.treinadorId, q.alunoId);
        dores = await doresRecentes(supabase, q.alunoId);
      }
      const sugestao = sugerirComplementos({
        objetivo: OBJETIVOS.includes(q.objetivo) ? q.objetivo : null,
        nivel: ['iniciante', 'intermediario', 'avancado'].includes(q.nivel) ? q.nivel : null,
        idade: parseInt(q.idade, 10) || null,
        restricoes,
        pausa: q.pausa === '1' || q.pausa === 'true',
        modalidade: CHAVES_MODALIDADE.includes(q.modalidade) ? q.modalidade : null,
        conservador: q.conservador === '1',
        dores,
      });
      res.status(200).json({ ...sugestao, dores });
      return;
    }

    if (q.acao === 'montar') {
      res.status(200).json(montadoDe(q));
      return;
    }

    if (q.acao === 'recomendar') {
      const objetivo = OBJETIVOS.includes(q.objetivo) ? q.objetivo : 'hipertrofia';
      const nivel = ['iniciante', 'intermediario', 'avancado'].includes(q.nivel) ? q.nivel : 'iniciante';
      const dias = Math.min(7, Math.max(1, parseInt(q.dias, 10) || 3));
      const idade = parseInt(q.idade, 10) || null;
      const local = LOCAIS.includes(q.local) ? q.local : 'academia';
      const restricoes = String(q.restricoes || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 7);
      const modalidade = CHAVES_MODALIDADE.includes(q.modalidade) ? q.modalidade : 'musculacao';
      const pausa = q.pausa === '1' || q.pausa === 'true';
      const condicoes = String(q.condicoes || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 8);
      const rec = P.recomendarModelo({ objetivo, nivel, dias, idade, pausa, restricoes, tipo: P.MODELOS[q.tipo] ? q.tipo : null, modalidade, conservador: q.conservador === '1' });
      const modelo = P.MODELOS[rec.modelo];

      const { data, error } = await supabase.from('treinos_templates').select('id, nome, nivel, objetivo, modalidade, dias, treinador_id, compartilhado').or(`treinador_id.eq.${auth.treinadorId},compartilhado.eq.true`);
      if (error) throw error;
      const treinos = P.rankearTreinos(
        (data || []).map((t) => ({ ...t, dias: Array.isArray(t.dias) ? t.dias : [] })),
        { objetivo, nivel, dias, local, restricoes, modalidade, pausa, condicoes, idade, foco: Object.prototype.hasOwnProperty.call(P.FOCOS_TREINO, q.foco) ? q.foco : null, genero: q.genero === 'feminino' || q.genero === 'masculino' ? q.genero : null, minutos: [30, 45, 60, 90].includes(parseInt(q.minutos, 10)) ? parseInt(q.minutos, 10) : null }
      );
      const ciclo = P.gerarCiclo(rec.modelo, q.semanas, variaveisDe(q));
      res.status(200).json({
        modelo: publico(modelo),
        motivos: rec.motivos,
        alternativas: rec.alternativas.map((c) => publico(P.MODELOS[c])),
        semanas: ciclo.semanas,
        avisos: ciclo.avisos,
        porque: P.porqueSugerido(modelo, rec.motivos),
        treinos,
      });
      return;
    }

    res.status(200).json({ modelos: P.lista().map(publico), familias: P.FAMILIAS, modalidades: MODALIDADES });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
