// Modelos de avaliação personalizados do personal (só fotos, só peso, perguntas de bem-estar...).
// GET  /api/modelos-avaliacao — treinador: os dele. Aluno: os do treinador dele (para escolher ao avaliar).
// POST /api/modelos-avaliacao — cria { nome, campos }.
// POST /api/modelos-avaliacao?acao=atualizar&id=<id> — edita { nome, campos }.
// POST /api/modelos-avaliacao?acao=excluir&id=<id> — apaga (avaliações já feitas guardam o modelo da época).
// Os modelos prontos do app (básica, medidas, dobras, bioimpedância, desempenho) não ficam aqui: são fixos.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { validarModelo } = require('../lib/avaliacoes');

const LIMITE = 30;
const erro = (status, msg) => Object.assign(new Error(msg), { status });
const mapModelo = (m) => ({ id: m.id, nome: m.nome, campos: m.campos || [], atualizadoEm: m.updated_at });

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador', 'aluno');

    if (req.method === 'GET') {
      const { data, error } = await supabase.from('avaliacao_modelos').select('*').eq('treinador_id', auth.treinadorId).order('nome');
      if (error) throw error;
      res.status(200).json({ modelos: (data || []).map(mapModelo) });
      return;
    }
    if (req.method !== 'POST') throw erro(405, 'Method not allowed');
    requireRole(auth, 'treinador');
    const acao = req.query.acao;
    const body = req.body || {};

    if (acao === 'excluir') {
      const id = String(req.query.id || '');
      const { data: m } = await supabase.from('avaliacao_modelos').select('id').eq('id', id).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!m) throw erro(404, 'Modelo não encontrado');
      const { error } = await supabase.from('avaliacao_modelos').delete().eq('id', id);
      if (error) throw error;
      // Alunos que tinham este modelo como padrão voltam a escolher na hora.
      await supabase.from('alunos').update({ avaliacao_modelo_id: null }).eq('treinador_id', auth.treinadorId).eq('avaliacao_modelo_id', id);
      res.status(200).json({ success: true });
      return;
    }

    const nome = String(body.nome || '').trim();
    if (!nome || nome.length > 80) throw erro(400, 'Dê um nome ao modelo (até 80 caracteres).');
    const { campos, erro: msg } = validarModelo(body.campos);
    if (msg) throw erro(400, msg);

    if (acao === 'atualizar') {
      const id = String(req.query.id || '');
      const { data: m } = await supabase.from('avaliacao_modelos').select('id').eq('id', id).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!m) throw erro(404, 'Modelo não encontrado');
      const { error } = await supabase.from('avaliacao_modelos').update({ nome, campos, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
      res.status(200).json({ success: true, id });
      return;
    }
    if (acao) throw erro(400, 'Ação inválida.');

    const { data: existentes } = await supabase.from('avaliacao_modelos').select('id').eq('treinador_id', auth.treinadorId);
    if ((existentes || []).length >= LIMITE) throw erro(400, `Você já tem ${LIMITE} modelos. Apague algum para criar outro.`);
    const { data, error } = await supabase.from('avaliacao_modelos').insert({ treinador_id: auth.treinadorId, nome, campos }).select().single();
    if (error) throw error;
    res.status(200).json({ success: true, id: data.id });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
