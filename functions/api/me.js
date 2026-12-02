const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth } = require('../lib/auth-server');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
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

    if (auth.role === 'admin') {
      res.status(200).json({ role: 'admin', admin: { email: auth.email } });
      return;
    }

    if (auth.role === 'treinador') {
      const { data: treinador } = await supabase.from('treinadores').select('*').eq('id', auth.treinadorId).single();
      res.status(200).json({
        role: 'treinador',
        treinador: {
          id: treinador.id,
          nome: treinador.nome,
          marca: treinador.marca,
          plano: treinador.plano,
          trialTerminaEm: treinador.trial_termina_em,
          mensalidade: treinador.mensalidade,
          lembretesAuto: !!treinador.lembretes_auto,
        },
      });
      return;
    }

    const { data: aluno } = await supabase.from('alunos').select('*').eq('id', auth.alunoId).single();
    // Primeiro acesso: quem entrou pelo link do convite passa a "ativo".
    // Assim o painel do treinador deixa de mostrar o aluno como pendente.
    if (aluno.status === 'convite_enviado') {
      const { error: statusError } = await supabase.from('alunos').update({ status: 'ativo' }).eq('id', aluno.id);
      if (!statusError) aluno.status = 'ativo';
    }
    res.status(200).json({
      role: 'aluno',
      aluno: {
        id: aluno.id,
        nome: aluno.nome,
        email: aluno.email,
        tipo: aluno.tipo,
        status: aluno.status,
        idade: aluno.idade,
        pesoKg: aluno.peso_kg,
        genero: aluno.genero,
        treinadorId: aluno.treinador_id,
        pushAtivo: !!aluno.push_token,
      },
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
