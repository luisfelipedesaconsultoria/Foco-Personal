// GET  /api/mensagens?alunoId=X (treinador) ou sem alunoId (aluno, sempre o próprio) — histórico
//      da conversa com o treinador/aluno, mais antiga primeiro.
// POST /api/mensagens { texto, alunoId? } — envia uma mensagem. O servidor decide quem é o
//      remetente pelo próprio token (nunca aceita isso do cliente); o treinador informa
//      alunoId no corpo, o aluno não precisa (é sempre a conversa com o próprio treinador).
// POST /api/mensagens?acao=marcar-lida — marca como lidas as mensagens do outro lado da conversa.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { notificarAluno, pushTreinador } = require('../lib/notificar');

// Mensagens que o aluno pode mandar ao personal a cada 10 minutos.
const MSG_ALUNO_LIMITE = 20;
const erro = (status, msg) => Object.assign(new Error(msg), { status });

function formatar(m) {
  return { id: m.id, remetente: m.remetente, texto: m.texto, enviadoEm: m.enviado_em, lida: !!m.lida_em };
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador', 'aluno');

    const alunoId = auth.role === 'aluno' ? auth.alunoId : req.query.alunoId || (req.body && req.body.alunoId);
    if (!alunoId) throw erro(400, 'alunoId é obrigatório');
    if (auth.role === 'treinador') await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
    const treinadorId = auth.treinadorId;

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('mensagens')
        .select('id, remetente, texto, enviado_em, lida_em')
        .eq('treinador_id', treinadorId)
        .eq('aluno_id', alunoId)
        .order('enviado_em', { ascending: true })
        .limit(500);
      if (error) throw error;
      res.status(200).json({ mensagens: (data || []).map(formatar) });
      return;
    }

    if (req.method === 'POST') {
      if (req.query.acao === 'marcar-lida') {
        const deQuem = auth.role === 'treinador' ? 'aluno' : 'treinador';
        const { error } = await supabase
          .from('mensagens')
          .update({ lida_em: new Date().toISOString() })
          .eq('treinador_id', treinadorId)
          .eq('aluno_id', alunoId)
          .eq('remetente', deQuem)
          .is('lida_em', null);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      const texto = String((req.body && req.body.texto) || '').trim().slice(0, 2000);
      if (!texto) throw erro(400, 'Escreva uma mensagem.');
      const remetente = auth.role === 'treinador' ? 'treinador' : 'aluno';

      // Freio contra spam: cada mensagem do aluno gera um aviso no celular do personal. No máximo MSG_ALUNO_LIMITE a cada 10 minutos.
      if (remetente === 'aluno') {
        const desde = new Date(Date.now() - 10 * 60 * 1000).toISOString();
        const { data: recentes, error: erroRecentes } = await supabase.from('mensagens').select('id').eq('treinador_id', treinadorId).eq('aluno_id', alunoId).eq('remetente', 'aluno').gte('enviado_em', desde).limit(MSG_ALUNO_LIMITE);
        if (erroRecentes) throw erroRecentes;
        if (recentes && recentes.length >= MSG_ALUNO_LIMITE) throw erro(429, 'Você mandou muitas mensagens seguidas. Espere alguns minutos.');
      }

      const { data, error } = await supabase
        .from('mensagens')
        .insert({ treinador_id: treinadorId, aluno_id: alunoId, remetente, texto })
        .select('id, remetente, texto, enviado_em, lida_em')
        .single();
      if (error) throw error;

      // Tipos diferentes pra cada direção: "chat_aluno" é só da caixa de entrada do treinador
      // (como checkin_recebido, nunca aparece no feed do próprio aluno); "chat_treinador" é o
      // que o aluno vê no feed/sino dele.
      const destinoThread = `/treinador/alunos/${alunoId}/mensagens`; // botão Mensagens do perfil do aluno
      if (remetente === 'aluno') {
        const { data: quem } = await supabase.from('alunos').select('nome').eq('id', alunoId).maybeSingle();
        const titulo = `${quem?.nome || 'Aluno'} mandou uma mensagem`;
        const corpo = texto.slice(0, 140);
        await supabase.from('notificacoes').insert({ treinador_id: treinadorId, aluno_id: alunoId, audience: quem?.nome || null, titulo, corpo, tipo: 'chat_aluno', destino: destinoThread });
        await pushTreinador(supabase, treinadorId, { titulo, corpo, caminho: destinoThread, regra: 't_mensagem' });
      } else {
        // Mensagem humana e explícita do treinador: sempre entregue, sem passar pelas automações do aluno.
        await notificarAluno(supabase, { treinadorId, alunoId, titulo: 'Seu treinador mandou uma mensagem', corpo: texto.slice(0, 140), tipo: 'chat_treinador', caminho: '/aluno/mensagens' });
      }

      res.status(200).json({ success: true, mensagem: formatar(data) });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
