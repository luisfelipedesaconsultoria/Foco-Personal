// Avaliados: quem ainda não é aluno (compra uma aula ou um pacote, ou faz uma avaliação avulsa). Ficha própria, sem acesso ao app.
// GET  /api/avaliados — as fichas do personal (mais novas primeiro): { avaliados: [{ id, nome, telefone, email, nascimento, genero, observacoes, consentimento, alunoId, criadoEm }] }.
// POST /api/avaliados — cria { nome, telefone?, email?, nascimento?, genero?, observacoes?, consentimento? } ou, com `id`, atualiza a ficha.
//      `consentimento: true` guarda o dia em que a pessoa autorizou o uso dos dados (LGPD); sem ele a ficha vale só para vender aulas.
// POST /api/avaliados?acao=excluir { id } — apaga a ficha e tudo que está ligado a ela (vendas e avaliações dessa pessoa).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');

const CAMPOS = 'id, nome, telefone, email, nascimento, genero, observacoes, consentimento_em, aluno_id, created_at';
const GENEROS = ['masculino', 'feminino', 'outro'];
const texto = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

// Valida a ficha que o app mandou. { campos } (só o que veio) ou { erro }.
function limparAvaliado(b, { criando }) {
  const campos = {};
  if (b.nome !== undefined || criando) {
    const nome = texto(b.nome, 80);
    if (nome.length < 2) return { erro: 'Informe o nome da pessoa.' };
    campos.nome = nome;
  }
  if (b.telefone !== undefined) campos.telefone = texto(b.telefone, 30) || null;
  if (b.email !== undefined) {
    const email = texto(b.email, 120).toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: 'E-mail inválido.' };
    campos.email = email || null;
  }
  if (b.nascimento !== undefined) {
    const n = String(b.nascimento || '');
    if (n && (!/^\d{4}-\d{2}-\d{2}$/.test(n) || Number.isNaN(Date.parse(`${n}T12:00:00Z`)) || n > new Date().toISOString().slice(0, 10) || n < '1900-01-01')) return { erro: 'Data de nascimento inválida.' };
    campos.nascimento = n || null;
  }
  if (b.genero !== undefined) {
    if (b.genero && !GENEROS.includes(b.genero)) return { erro: 'Gênero inválido.' };
    campos.genero = b.genero || null;
  }
  if (b.observacoes !== undefined) campos.observacoes = texto(b.observacoes, 500) || null;
  if (b.consentimento === true) campos.consentimento_em = new Date().toISOString();
  if (b.consentimento === false) campos.consentimento_em = null;
  return { campos };
}

const paraApp = (a) => ({
  id: a.id,
  nome: a.nome,
  telefone: a.telefone,
  email: a.email,
  nascimento: a.nascimento,
  genero: a.genero,
  observacoes: a.observacoes,
  consentimento: !!a.consentimento_em,
  alunoId: a.aluno_id,
  criadoEm: a.created_at,
});

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');

    if (req.method === 'GET') {
      const { data, error } = await supabase.from('avaliados').select(CAMPOS).eq('treinador_id', auth.treinadorId).order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      res.status(200).json({ success: true, avaliados: (data || []).map(paraApp) });
      return;
    }

    const body = req.body || {};
    if (req.query.acao === 'excluir') {
      if (!body.id) {
        res.status(400).json({ error: 'id é obrigatório' });
        return;
      }
      const { data: alvo } = await supabase.from('avaliados').select('id').eq('id', String(body.id)).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!alvo) {
        res.status(404).json({ error: 'Avaliado não encontrado' });
        return;
      }
      const { error } = await supabase.from('avaliados').delete().eq('id', alvo.id);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    const r = limparAvaliado(body, { criando: !body.id });
    if (r.erro) {
      res.status(400).json({ error: r.erro });
      return;
    }
    if (body.id) {
      const { data, error } = await supabase.from('avaliados').update(r.campos).eq('id', String(body.id)).eq('treinador_id', auth.treinadorId).select(CAMPOS).maybeSingle();
      if (error) throw error;
      if (!data) {
        res.status(404).json({ error: 'Avaliado não encontrado' });
        return;
      }
      res.status(200).json({ success: true, avaliado: paraApp(data) });
      return;
    }
    const { data, error } = await supabase.from('avaliados').insert({ ...r.campos, treinador_id: auth.treinadorId }).select(CAMPOS).single();
    if (error) throw error;
    res.status(200).json({ success: true, avaliado: paraApp(data) });
  } catch (e) {
    console.error('Erro em /api/avaliados:', e.message);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erro interno' });
  }
};
