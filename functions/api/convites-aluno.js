// Códigos para o aluno se cadastrar sozinho (tela "Convidar alunos" do personal).
//
// GET  /api/convites-aluno                    o código geral (criado na primeira vez), se está ligado, e os convites individuais
// POST /api/convites-aluno?acao=novo-codigo   troca o código geral (o antigo deixa de valer na hora)
// POST /api/convites-aluno?acao=criar         { nome?, telefone?, email?, dias?, interessadoId? } convite individual de uso único
// POST /api/convites-aluno?acao=revogar       { id } o convite deixa de valer
//
// Ligar/pausar o código geral e a aprovação são regras do grupo "cadastro" (Combinados), não daqui.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const {
  TAM_INDIVIDUAL, VALIDADE_PADRAO_DIAS, VALIDADE_MAX_DIAS, MAX_CONVITES_ABERTOS,
  gerarCodigo, garantirCodigoGeral, regraDoCadastro, linkDoCadastro,
} = require('../lib/cadastro-aluno');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const DIA_MS = 24 * 60 * 60 * 1000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function estadoDoConvite(c) {
  if (c.usado_em) return 'usado';
  if (c.revogado_em) return 'revogado';
  if (new Date(c.expira_em).getTime() <= Date.now()) return 'vencido';
  return 'aberto';
}
const paraApp = (c) => ({
  id: c.id,
  codigo: c.codigo,
  nome: c.nome || null,
  telefone: c.telefone || null,
  email: c.email || null,
  estado: estadoDoConvite(c),
  expiraEm: c.expira_em,
  usadoEm: c.usado_em || null,
  alunoId: c.aluno_id || null,
  criadoEm: c.created_at,
  link: linkDoCadastro(c.codigo),
});

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');
    const q = req.query || {};

    const { data: treinador } = await supabase.from('treinadores').select('*').eq('id', auth.treinadorId).maybeSingle();
    if (!treinador) throw erro(404, 'Personal não encontrado');

    if (req.method === 'GET') {
      const codigo = await garantirCodigoGeral(supabase, treinador);
      const { data: convites, error } = await supabase.from('convites_aluno').select('*').eq('treinador_id', auth.treinadorId).order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      const regra = regraDoCadastro(treinador);
      res.status(200).json({
        geral: { codigo, ativo: regra.codigoAtivo, link: linkDoCadastro(codigo) },
        aprovacao: regra.aprovacao,
        diagnostico: regra.diagnostico,
        convites: (convites || []).map(paraApp),
      });
      return;
    }
    if (req.method !== 'POST') throw erro(405, 'Method not allowed');

    if (q.acao === 'novo-codigo') {
      const codigo = await garantirCodigoGeral(supabase, treinador, { trocar: true });
      res.status(200).json({ success: true, geral: { codigo, ativo: regraDoCadastro(treinador).codigoAtivo, link: linkDoCadastro(codigo) } });
      return;
    }

    if (q.acao === 'criar') {
      const b = req.body || {};
      const nome = b.nome === undefined || b.nome === null || b.nome === '' ? null : String(b.nome).trim().replace(/\s+/g, ' ');
      if (nome !== null && (nome.length < 2 || nome.length > 80)) throw erro(400, 'Nome inválido (de 2 a 80 caracteres).');
      let telefone = null;
      if (b.telefone) {
        telefone = String(b.telefone).replace(/\D/g, '');
        if (telefone.length < 10 || telefone.length > 13) throw erro(400, 'WhatsApp inválido: use DDD e número.');
      }
      let email = null;
      if (b.email) {
        email = String(b.email).trim().toLowerCase();
        if (!EMAIL.test(email) || email.length > 200) throw erro(400, 'E-mail inválido.');
      }
      const dias = b.dias === undefined ? VALIDADE_PADRAO_DIAS : Math.round(Number(b.dias));
      if (!Number.isFinite(dias) || dias < 1 || dias > VALIDADE_MAX_DIAS) throw erro(400, `A validade deve ficar entre 1 e ${VALIDADE_MAX_DIAS} dias.`);

      let interessadoId = null;
      if (b.interessadoId) {
        const { data: i } = await supabase.from('interessados').select('id').eq('id', String(b.interessadoId)).eq('treinador_id', auth.treinadorId).maybeSingle();
        if (!i) throw erro(404, 'Contato não encontrado');
        interessadoId = i.id;
      }

      const { data: abertos } = await supabase.from('convites_aluno').select('id, usado_em, revogado_em, expira_em').eq('treinador_id', auth.treinadorId).is('usado_em', null).is('revogado_em', null);
      if ((abertos || []).filter((c) => new Date(c.expira_em).getTime() > Date.now()).length >= MAX_CONVITES_ABERTOS) {
        throw erro(400, 'Você já tem muitos convites abertos. Revogue os que não vai usar.');
      }

      let criado = null;
      for (let i = 0; i < 6 && !criado; i += 1) {
        const codigo = gerarCodigo(TAM_INDIVIDUAL);
        const { data: usado } = await supabase.from('convites_aluno').select('id').eq('codigo', codigo).maybeSingle();
        if (usado) continue;
        const { data, error } = await supabase
          .from('convites_aluno')
          .insert({ treinador_id: auth.treinadorId, codigo, nome, telefone, email, interessado_id: interessadoId, expira_em: new Date(Date.now() + dias * DIA_MS).toISOString() })
          .select('*')
          .single();
        if (error) throw error;
        criado = data;
      }
      if (!criado) throw erro(503, 'Não foi possível gerar o convite agora. Tente de novo.');
      res.status(200).json({ success: true, convite: paraApp(criado) });
      return;
    }

    if (q.acao === 'revogar') {
      const id = req.body && req.body.id ? String(req.body.id) : '';
      if (!id) throw erro(400, 'id é obrigatório');
      const { data: c } = await supabase.from('convites_aluno').select('*').eq('id', id).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!c) throw erro(404, 'Convite não encontrado');
      if (c.usado_em) throw erro(409, 'Este convite já foi usado.');
      const { error } = await supabase.from('convites_aluno').update({ revogado_em: new Date().toISOString() }).eq('id', id).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    throw erro(400, 'Ação inválida');
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
