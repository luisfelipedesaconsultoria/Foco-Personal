// GET /api/periodizacoes                     — catálogo de periodizações (o que é, para quem serve, evidência).
// GET /api/periodizacoes?acao=semanas&modelo=<chave>&semanas=<n> — as semanas de um modelo, prontas para editar.
// GET /api/periodizacoes?acao=recomendar&objetivo=&nivel=&dias=&local=&restricoes=joelho,lombar&idade=&pausa=1&semanas=
//     — a periodização indicada para o perfil, as alternativas e os treinos da biblioteca que combinam.
//     Aceita também tipo=<chave> (o personal escolheu o tipo) e as variáveis volume, esforco, reps, leve.
// Só o treinador usa: a montagem é dele. O aluno só vê o resultado (o resumo da semana, em treinos-atribuidos).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const P = require('../lib/periodizacao');

const OBJETIVOS = ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude'];
const LOCAIS = ['academia', 'maquinas', 'casa'];

const publico = P.publico;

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

    if (q.acao === 'recomendar') {
      const objetivo = OBJETIVOS.includes(q.objetivo) ? q.objetivo : 'hipertrofia';
      const nivel = ['iniciante', 'intermediario', 'avancado'].includes(q.nivel) ? q.nivel : 'iniciante';
      const dias = Math.min(7, Math.max(1, parseInt(q.dias, 10) || 3));
      const idade = parseInt(q.idade, 10) || null;
      const local = LOCAIS.includes(q.local) ? q.local : 'academia';
      const restricoes = String(q.restricoes || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 5);
      const rec = P.recomendarModelo({ objetivo, nivel, dias, idade, pausa: q.pausa === '1' || q.pausa === 'true', restricoes, tipo: P.MODELOS[q.tipo] ? q.tipo : null });
      const modelo = P.MODELOS[rec.modelo];

      const { data, error } = await supabase.from('treinos_templates').select('id, nome, nivel, objetivo, modalidade, dias, treinador_id, compartilhado').or(`treinador_id.eq.${auth.treinadorId},compartilhado.eq.true`);
      if (error) throw error;
      const treinos = P.rankearTreinos(
        (data || []).map((t) => ({ ...t, dias: Array.isArray(t.dias) ? t.dias : [] })),
        { objetivo, nivel, dias, local, restricoes }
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

    res.status(200).json({ modelos: P.lista().map(publico), familias: P.FAMILIAS });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
