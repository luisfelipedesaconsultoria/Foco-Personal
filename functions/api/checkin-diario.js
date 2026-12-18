// Check-in diário do aluno (energia, sono, humor, dor).
// GET  /api/checkin-diario                 os últimos 28 dias (o personal passa ?alunoId=<id> de um aluno dele):
//                                  { dias, hoje, semana, medias, anteriores, leituras } (ver lib/checkin-diario.js).
// POST /api/checkin-diario                 (aluno) check-in rápido de hoje: { energia, sono, humor, dor, dorLocal, obs }. Refazer no mesmo dia atualiza.
//                                  Dor nova no dia avisa o personal (caixa de entrada + push).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { exigirAcesso } = require('../lib/bloqueio');
const { pushTreinador } = require('../lib/notificar');
const { lerCheckins, resumoCheckins, salvarCheckinDiario, checkinRapido } = require('../lib/checkin-diario');
const { hojeBR, inicioDaSemana } = require('../lib/tempo');

const semanaDe = () => hojeBR(inicioDaSemana()); // segunda-feira desta semana (AAAA-MM-DD)

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');

    if (req.method === 'GET') {
      let alunoId = auth.alunoId;
      if (auth.role === 'treinador') {
        alunoId = req.query.alunoId;
        if (!alunoId) {
          res.status(400).json({ error: 'alunoId é obrigatório' });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      }
      const dias = await lerCheckins(supabase, alunoId);
      res.status(200).json(resumoCheckins(dias, { inicioSemana: semanaDe() }));
      return;
    }

    if (auth.role !== 'aluno') {
      res.status(403).json({ error: 'Só o aluno faz o check-in rápido. No atendimento, o personal registra a chegada.' });
      return;
    }
    await exigirAcesso(supabase, auth);
    const checkin = checkinRapido(req.body);
    if (!checkin) {
      res.status(400).json({ error: 'Marque pelo menos uma nota (energia, sono ou humor) ou a dor.' });
      return;
    }
    const salvo = await salvarCheckinDiario(supabase, auth.alunoId, checkin, { origem: 'aluno' });
    if (checkin.dor && !salvo.jaTinhaDor) {
      const { data: quem } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
      const nome = (quem && quem.nome) || 'Aluno';
      const local = checkin.dorLocal ? ` (${checkin.dorLocal})` : '';
      await supabase.from('notificacoes').insert({ treinador_id: auth.treinadorId, aluno_id: auth.alunoId, titulo: 'Aluno relatou dor no check-in', corpo: `${nome} marcou dor hoje${local}.`, tipo: 'dor_relatada' });
      await pushTreinador(supabase, auth.treinadorId, { titulo: 'Aluno relatou dor no check-in', corpo: `${nome} marcou dor hoje${local}.`, caminho: `/treinador/alunos/${auth.alunoId}` });
    }
    const dias = await lerCheckins(supabase, auth.alunoId);
    res.status(200).json({ success: true, ...resumoCheckins(dias, { inicioSemana: semanaDe() }) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
