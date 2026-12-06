// POST /api/mensagem-aluno — o aluno avisa o treinador com uma mensagem pronta ({ tipo, texto? }):
//   faltar ("Vou faltar"), dor ("Estou com dor"), duvida ("Tenho uma dúvida"), outro (texto livre curto).
// Não é um chat: cai na caixa de entrada do treinador (com push) e ele responde por aviso no app ou WhatsApp.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { pushTreinador } = require('../lib/notificar');

const TIPOS = {
  faltar: { titulo: 'vai faltar', corpo: 'Avisou que vai faltar ao treino.' },
  dor: { titulo: 'está com dor', corpo: 'Avisou que está com dor ou desconforto. Vale perguntar onde e ajustar o treino.' },
  duvida: { titulo: 'tem uma dúvida', corpo: 'Tem uma dúvida e espera sua resposta.' },
  outro: { titulo: 'mandou um recado', corpo: 'Mandou um recado.' },
};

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
    requireRole(auth, 'aluno');
    const { tipo, texto } = req.body || {};
    const modelo = TIPOS[tipo];
    if (!modelo) {
      res.status(400).json({ error: 'Tipo de mensagem inválido.' });
      return;
    }
    const livre = String(texto || '').trim().slice(0, 300);
    if (tipo === 'outro' && !livre) {
      res.status(400).json({ error: 'Escreva o recado.' });
      return;
    }
    // No máximo 10 por hora por aluno.
    const desde = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: recentes } = await supabase.from('notificacoes').select('id').eq('treinador_id', auth.treinadorId).eq('aluno_id', auth.alunoId).eq('tipo', 'mensagem_aluno').gte('enviado_em', desde);
    if (recentes && recentes.length >= 10) {
      res.status(429).json({ error: 'Muitas mensagens em pouco tempo. Aguarde um pouco.' });
      return;
    }
    const { data: aluno } = await supabase.from('alunos').select('nome').eq('id', auth.alunoId).maybeSingle();
    const nome = aluno?.nome || 'Aluno';
    const titulo = `${nome} ${modelo.titulo}`;
    const corpo = livre ? `${modelo.corpo === 'Mandou um recado.' ? '' : modelo.corpo + ' '}“${livre}”`.trim() : modelo.corpo;
    const { error } = await supabase.from('notificacoes').insert({ treinador_id: auth.treinadorId, aluno_id: auth.alunoId, titulo, corpo, tipo: 'mensagem_aluno' });
    if (error) throw error;
    await pushTreinador(supabase, auth.treinadorId, { titulo, corpo: corpo.slice(0, 140), caminho: '/treinador/caixa', regra: 't_mensagem' });
    res.status(200).json({ success: true });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
