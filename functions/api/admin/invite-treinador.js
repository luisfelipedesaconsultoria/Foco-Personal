// POST /api/admin/invite-treinador — o admin cadastra um novo treinador:
// cria o usuário no Firebase, gera o link mágico e cria a linha em
// `treinadores` com firebase_uid já preenchido (mesmo padrão de
// invite-student.js, um nível acima na hierarquia).

const admin = require('../../lib/firebase-admin');
const { contaParaConvite } = require('../../lib/contas');
const { linkDeAcesso } = require('../../lib/link-acesso');
const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');
const { registrarEvento } = require('../../lib/eventos');
const { registrarAuditoria } = require('../../lib/auditoria');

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

  let auth;
  try {
    auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'admin');
  } catch (err) {
    res.status(err.status || 401).json({ error: err.message });
    return;
  }

  const { nome, marca } = req.body || {};
  // Números de entrada validados: texto ou valor absurdo antes gerava erro interno.
  const mensalidadeNum = (req.body || {}).mensalidade === undefined || (req.body || {}).mensalidade === null || (req.body || {}).mensalidade === '' ? null : Math.round(Number((req.body || {}).mensalidade));
  const diasTrialNum = (req.body || {}).diasTrial === undefined || (req.body || {}).diasTrial === null || (req.body || {}).diasTrial === '' ? 14 : Math.round(Number((req.body || {}).diasTrial));
  if (mensalidadeNum !== null && (!Number.isFinite(mensalidadeNum) || mensalidadeNum < 0 || mensalidadeNum > 100000000)) {
    res.status(400).json({ error: 'Mensalidade inválida.' });
    return;
  }
  if (!Number.isFinite(diasTrialNum) || diasTrialNum < 1 || diasTrialNum > 365) {
    res.status(400).json({ error: 'Dias de trial deve ficar entre 1 e 365.' });
    return;
  }
  if (String(nome || '').length > 120 || String(marca || '').length > 120) {
    res.status(400).json({ error: 'Nome ou marca longos demais (até 120 caracteres).' });
    return;
  }
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  if (!nome || !email) {
    res.status(400).json({ error: 'nome e email são obrigatórios' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'E-mail inválido' });
    return;
  }

  try {
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (adminEmail && email === adminEmail) {
      res.status(409).json({ error: 'Este e-mail é o do admin da plataforma.' });
      return;
    }
    const { data: alunoMesmoEmail } = await supabase.from('alunos').select('id').eq('email', email).maybeSingle();
    if (alunoMesmoEmail) {
      res.status(409).json({ error: 'Este e-mail já está cadastrado como aluno.' });
      return;
    }

    const { user } = await contaParaConvite(admin, { email, nome });

    const link = await linkDeAcesso(admin, email);

    const trialTerminaEm = new Date(Date.now() + diasTrialNum * 24 * 60 * 60 * 1000).toISOString();

    // Reenviar o convite de quem já é treinador não pode rebaixar o plano nem reiniciar o trial.
    const { data: jaExiste } = await supabase.from('treinadores').select('id').eq('email', email).maybeSingle();
    let treinador;
    if (jaExiste) {
      const { data, error } = await supabase.from('treinadores').update({ firebase_uid: user.uid }).eq('id', jaExiste.id).select('id').single();
      if (error) throw error;
      treinador = data;
    } else {
      const { data, error } = await supabase
        .from('treinadores')
        .insert({ nome: String(nome).trim(), email, marca: marca ? String(marca).trim() : null, mensalidade: mensalidadeNum, plano: 'trial', trial_termina_em: trialTerminaEm, firebase_uid: user.uid })
        .select('id')
        .single();
      if (error) throw error;
      treinador = data;
      await registrarEvento(supabase, 'treinador_convidado', { treinadorId: treinador.id });
      await registrarAuditoria(supabase, { acao: 'convite', alvoId: treinador.id, alvoNome: marca || nome, resumo: `Treinador ${String(marca || nome).trim()} cadastrado (teste de ${diasTrialNum} dias)`, por: auth.email });
    }

    res.status(200).json({ success: true, uid: user.uid, treinadorId: treinador.id, link });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
