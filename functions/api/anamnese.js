// Anamnese (PAR-Q) + termo de consentimento LGPD.
// GET  /api/anamnese               — aluno: o próprio estado ({ respondida, termoVersao }).
// GET  /api/anamnese?alunoId=<id>  — treinador: situação e respostas de um aluno dele.
// POST /api/anamnese               — aluno envia as respostas e aceita o termo.
//
// É dado de saúde: o aluno só vê o próprio; o treinador só vê de aluno dele.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');

const TERMO_VERSAO = 1;
// Perguntas do PAR-Q (ids fixos: o app envia { p1: true|false, ... }).
const PERGUNTAS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);

    if (req.method === 'GET') {
      requireRole(auth, 'aluno', 'treinador');
      let alunoId = auth.alunoId;
      if (auth.role === 'treinador') {
        alunoId = req.query.alunoId;
        if (!alunoId) {
          res.status(400).json({ error: 'alunoId é obrigatório' });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      }
      const { data, error } = await supabase.from('anamneses').select('*').eq('aluno_id', alunoId).maybeSingle();
      if (error) throw error;
      res.status(200).json({
        respondida: !!(data && data.termo_aceito && data.termo_versao >= TERMO_VERSAO),
        termoVersao: TERMO_VERSAO,
        alerta: !!(data && data.alerta),
        respondidoEm: data ? data.respondido_em : null,
        // As respostas completas só vão para o treinador.
        respostas: auth.role === 'treinador' && data ? data.respostas : undefined,
        observacoes: auth.role === 'treinador' && data ? data.observacoes : undefined,
      });
      return;
    }

    if (req.method === 'POST') {
      requireRole(auth, 'aluno');
      const { respostas, observacoes, aceite, assinatura } = req.body || {};

      if (aceite !== true) {
        res.status(400).json({ error: 'Para continuar é preciso aceitar o termo de consentimento.' });
        return;
      }
      const nome = String(assinatura || '').trim();
      if (nome.length < 5 || nome.length > 120 || !nome.includes(' ')) {
        res.status(400).json({ error: 'Digite seu nome completo para assinar.' });
        return;
      }
      if (!respostas || typeof respostas !== 'object') {
        res.status(400).json({ error: 'Responda todas as perguntas.' });
        return;
      }
      const limpas = {};
      for (const id of PERGUNTAS) {
        if (typeof respostas[id] !== 'boolean') {
          res.status(400).json({ error: 'Responda todas as perguntas com Sim ou Não.' });
          return;
        }
        limpas[id] = respostas[id];
      }

      const registro = {
        aluno_id: auth.alunoId,
        respostas: limpas,
        observacoes: observacoes ? String(observacoes).trim().slice(0, 1000) : null,
        alerta: Object.values(limpas).some(Boolean),
        termo_aceito: true,
        termo_versao: TERMO_VERSAO,
        assinatura_nome: nome,
        respondido_em: new Date().toISOString(),
      };
      const { error } = await supabase.from('anamneses').upsert(registro, { onConflict: 'aluno_id' });
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};

module.exports.TERMO_VERSAO = TERMO_VERSAO;
