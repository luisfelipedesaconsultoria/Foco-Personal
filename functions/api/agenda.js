// Calendário de tudo que acontece e atendimentos agendados.
// GET  /api/agenda?de=AAAA-MM-DD&ate=AAAA-MM-DD[&alunoId=]   eventos do período (até 93 dias).
//        treinador: todos os alunos dele (ou um, com alunoId) · aluno: só os dele.
// POST /api/agenda?acao=criar        (treinador) { titulo, inicio (ISO), alunoId?, duracaoMin?, repete?: 'semanal', ate?, obs? }
// POST /api/agenda?acao=atualizar    (treinador) { id, ...campos } · status: agendado | feito | cancelado
// POST /api/agenda?acao=excluir      (treinador) { id }

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { eventosDoPeriodo, dataValida, hojeBR, diaDe, somarDias, diasEntre } = require('../lib/agenda');
const { notificarAluno } = require('../lib/notificar');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const UUID = /^[A-Za-z0-9_-]{1,60}$/; // formato do id; quem não é do personal cai no 404 da conferência de dono

function lerCampos(b, { parcial = false } = {}) {
  const c = {};
  if (!parcial || b.titulo !== undefined) {
    const t = String(b.titulo || '').trim();
    if (!t || t.length > 80) throw erro(400, 'Dê um título de até 80 letras.');
    c.titulo = t;
  }
  if (!parcial || b.inicio !== undefined) {
    const t = Date.parse(b.inicio);
    if (Number.isNaN(t)) throw erro(400, 'Escolha o dia e a hora.');
    if (t < Date.parse('2020-01-01') || t > Date.now() + 2 * 365 * 86400000) throw erro(400, 'Data fora do intervalo permitido.');
    c.inicio = new Date(t).toISOString();
  }
  if (b.duracaoMin !== undefined) {
    const d = Number(b.duracaoMin);
    if (!Number.isInteger(d) || d < 5 || d > 600) throw erro(400, 'A duração vai de 5 a 600 minutos.');
    c.duracao_min = d;
  }
  if (b.repete !== undefined) {
    if (!['nenhuma', 'semanal'].includes(b.repete)) throw erro(400, 'Repetição inválida.');
    c.repete = b.repete;
  }
  if (b.ate !== undefined) {
    if (b.ate !== null && !dataValida(b.ate)) throw erro(400, 'Data final inválida.');
    c.ate = b.ate;
  }
  if (b.obs !== undefined) {
    const o = b.obs === null ? null : String(b.obs).trim().slice(0, 300);
    c.obs = o || null;
  }
  if (b.status !== undefined) {
    if (!['agendado', 'feito', 'cancelado'].includes(b.status)) throw erro(400, 'Situação inválida.');
    c.status = b.status;
  }
  return c;
}

const horaBR = (iso) => new Date(Date.parse(iso) - 3 * 3600 * 1000).toISOString().slice(11, 16);
const diaBR = (iso) => {
  const d = diaDe(iso);
  return `${d.slice(8, 10)}/${d.slice(5, 7)}`;
};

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
      const hoje = hojeBR();
      const de = req.query.de || `${hoje.slice(0, 8)}01`;
      const ate = req.query.ate || somarDias(`${hoje.slice(0, 8)}01`, 31).slice(0, 8) + '01';
      if (!dataValida(de) || !dataValida(ate) || ate < de) throw erro(400, 'Período inválido.');
      if (diasEntre(de, ate) > 93) throw erro(400, 'Peça no máximo 93 dias por vez.');
      let alunoId = auth.role === 'aluno' ? auth.alunoId : null;
      if (auth.role === 'treinador' && req.query.alunoId) {
        if (!UUID.test(String(req.query.alunoId))) throw erro(400, 'Aluno inválido.');
        await assertAlunoDoTreinador(supabase, auth.treinadorId, req.query.alunoId);
        alunoId = req.query.alunoId;
      }
      const eventos = await eventosDoPeriodo(supabase, { papel: auth.role, treinadorId: auth.treinadorId, alunoId, de, ate });
      res.status(200).json({ de, ate, hoje, eventos });
      return;
    }

    requireRole(auth, 'treinador');
    const acao = req.query.acao;
    const b = req.body || {};

    if (acao === 'criar') {
      const campos = lerCampos(b);
      if (b.alunoId) {
        if (!UUID.test(String(b.alunoId))) throw erro(400, 'Aluno inválido.');
        await assertAlunoDoTreinador(supabase, auth.treinadorId, b.alunoId);
        campos.aluno_id = b.alunoId;
      }
      const { data, error } = await supabase.from('agenda').insert({ ...campos, treinador_id: auth.treinadorId }).select('id').single();
      if (error) throw error;
      if (campos.aluno_id && Date.parse(campos.inicio) > Date.now()) {
        await notificarAluno(supabase, {
          treinadorId: auth.treinadorId,
          alunoId: campos.aluno_id,
          titulo: 'Atendimento marcado',
          corpo: `${campos.titulo}: ${diaBR(campos.inicio)} às ${horaBR(campos.inicio)}${campos.repete === 'semanal' ? ', toda semana' : ''}.`,
          tipo: 'aula',
          caminho: '/aluno/agenda',
          regra: 'agenda_marcou',
        }).catch(() => {});
      }
      res.status(200).json({ success: true, id: data?.id });
      return;
    }

    if (acao === 'atualizar' || acao === 'excluir') {
      if (!UUID.test(String(b.id || ''))) throw erro(400, 'Atendimento inválido.');
      const { data: item } = await supabase.from('agenda').select('id').eq('id', b.id).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!item) throw erro(404, 'Atendimento não encontrado.');
      if (acao === 'excluir') {
        const { error } = await supabase.from('agenda').delete().eq('id', b.id).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }
      const campos = lerCampos(b, { parcial: true });
      if (!Object.keys(campos).length) throw erro(400, 'Nada para atualizar.');
      const { error } = await supabase.from('agenda').update(campos).eq('id', b.id).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    res.status(400).json({ error: 'acao inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Erro interno' });
  }
};
