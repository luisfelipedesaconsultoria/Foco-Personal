const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');
const { pushTreinador } = require('../lib/notificar');
const { exigirAcesso } = require('../lib/bloqueio');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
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
    if (auth.role !== 'aluno') {
      res.status(403).json({ error: 'Só o aluno faz check-in' });
      return;
    }
    await exigirAcesso(supabase, auth);

    const { adesao, energia, satisfacao, dieta, alcool } = req.body || {};
    // Cada nota é um inteiro de 1 a 5; qualquer outra coisa é recusada em vez
    // de gravar lixo (antes aceitava "abc" ou 9999).
    const nota = (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 5 ? Number(v) : null);
    const ratings = { adesao: nota(adesao), energia: nota(energia), satisfacao: nota(satisfacao) };
    if (Object.values(ratings).some((n) => n === null)) {
      res.status(400).json({ error: 'Responda as três perguntas com notas de 1 a 5.' });
      return;
    }
    // Perguntas extras do mês (opcionais): adesão à dieta (1 a 5) e bebida alcoólica no período.
    const dietaNota = dieta === undefined || dieta === null || dieta === '' ? null : nota(dieta);
    if (dieta !== undefined && dieta !== null && dieta !== '' && dietaNota === null) {
      res.status(400).json({ error: 'A adesão à dieta deve ser uma nota de 1 a 5.' });
      return;
    }
    if (dietaNota !== null) ratings.dieta = dietaNota;
    if (alcool !== undefined && alcool !== null && alcool !== '') {
      if (!['nao', 'pouco', 'frequente'].includes(alcool)) {
        res.status(400).json({ error: 'Resposta inválida sobre bebida alcoólica.' });
        return;
      }
      ratings.alcool = alcool;
    }
    const texto = req.body && req.body.texto ? String(req.body.texto).trim().slice(0, 1000) : null;

    const { data: ultimo } = await supabase
      .from('periodos')
      .select('id')
      .eq('aluno_id', auth.alunoId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (ultimo) {
      await supabase.from('periodos').update({ ratings_json: ratings, quote: texto || null }).eq('id', ultimo.id);
    } else {
      await supabase.from('periodos').insert({
        aluno_id: auth.alunoId,
        label: new Date().toLocaleString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }),
        ratings_json: ratings,
        quote: texto || null,
        origem: 'aluno',
      });
    }

    const { data: aluno } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).single();
    await supabase.from('notificacoes').insert({
      treinador_id: auth.treinadorId,
      aluno_id: auth.alunoId,
      titulo: 'Check-in recebido',
      corpo: `${aluno?.nome || 'Aluno'} respondeu o check-in mensal.`,
      tipo: 'checkin_recebido',
    });
    await pushTreinador(supabase, auth.treinadorId, { titulo: 'Check-in recebido', corpo: `${aluno?.nome || 'Aluno'} respondeu o check-in.`, caminho: `/treinador/alunos/${auth.alunoId}`, regra: 't_checkin' });

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
