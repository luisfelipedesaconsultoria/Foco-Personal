// Avaliação física avulsa: o personal avalia quem ainda não é aluno (ficha em /api/avaliados) e entrega o relatório em PDF.
// GET  /api/avaliacoes-avulsas[?avaliadoId=] — as avaliações do personal (mais novas primeiro):
//      { ativo, avaliacoes: [{ id, avaliado: { id, nome, telefone, email, nascimento, genero }, data, avaliacoes: [{ tipo, medidas, resultado, observacoes? }],
//        testes: [{ nome, texto }], observacoes, valor, vendaId, status ('pendente' | 'pago' | null sem cobrança), criadoEm }] }
// POST /api/avaliacoes-avulsas — registra { avaliadoId, data?, avaliacoes: [{ tipo, medidas, observacoes? }], testes: [{ nome, texto }], observacoes?, valor? (centavos), pago? }.
//      Exige que a pessoa tenha autorizado o uso dos dados na ficha. Com valor, cria a venda (tipo 'avaliacao') no Financeiro; `pago` já a dá como recebida.
//      Responde { id, vendaId, avaliacao } com a avaliação já calculada, na mesma forma da lista (é dela que sai o PDF).
//      403 quando o personal desligou as vendas avulsas (Financeiro > Planos).
// POST /api/avaliacoes-avulsas?acao=excluir { id } — apaga a avaliação (e a cobrança dela, se ainda não foi recebida).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { hojeBR } = require('../lib/tempo');
const { limparAvaliacaoAvulsa } = require('../lib/avaliacao-avulsa');
const { receber } = require('../lib/vendas');

const CAMPOS = 'id, avaliado_id, data, avaliacoes, testes, observacoes, valor, venda_id, created_at';
const CAMPOS_AVALIADO = 'id, nome, telefone, email, nascimento, genero, consentimento_em';

// A avaliação como o app a recebe (a mesma forma na lista e logo depois de registrar, que o PDF usa).
const paraApp = (l, p = {}, status = null) => ({
  id: l.id,
  avaliado: { id: l.avaliado_id, nome: p.nome || 'Avaliado', telefone: p.telefone || null, email: p.email || null, nascimento: p.nascimento || null, genero: p.genero || null },
  data: l.data,
  avaliacoes: l.avaliacoes || [],
  testes: l.testes || [],
  observacoes: l.observacoes || null,
  valor: l.valor,
  vendaId: l.venda_id || null,
  status,
  criadoEm: l.created_at,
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
    const { data: treinador } = await supabase.from('treinadores').select('vendas_ativas').eq('id', auth.treinadorId).maybeSingle();
    const ativo = !treinador || treinador.vendas_ativas !== false;

    if (req.method === 'GET') {
      let q = supabase.from('avaliacoes_avulsas').select(CAMPOS).eq('treinador_id', auth.treinadorId).order('data', { ascending: false }).order('created_at', { ascending: false }).limit(200);
      if (req.query.avaliadoId) q = q.eq('avaliado_id', String(req.query.avaliadoId));
      const { data: linhas, error } = await q;
      if (error) throw error;
      const ids = [...new Set((linhas || []).map((l) => l.avaliado_id))];
      const vendaIds = (linhas || []).map((l) => l.venda_id).filter(Boolean);
      const [{ data: pessoas }, { data: vendas }] = await Promise.all([
        ids.length ? supabase.from('avaliados').select(CAMPOS_AVALIADO).in('id', ids) : { data: [] },
        vendaIds.length ? supabase.from('vendas_avulsas').select('id, status').in('id', vendaIds) : { data: [] },
      ]);
      const pessoa = Object.fromEntries((pessoas || []).map((p) => [p.id, p]));
      const statusDe = Object.fromEntries((vendas || []).map((v) => [v.id, v.status]));
      res.status(200).json({
        success: true,
        ativo,
        avaliacoes: (linhas || []).map((l) => paraApp(l, pessoa[l.avaliado_id], l.venda_id ? statusDe[l.venda_id] || null : null)),
      });
      return;
    }

    const body = req.body || {};
    if (req.query.acao === 'excluir') {
      const { data: av } = await supabase.from('avaliacoes_avulsas').select('id, venda_id').eq('id', String(body.id || '')).eq('treinador_id', auth.treinadorId).maybeSingle();
      if (!av) {
        res.status(404).json({ error: 'Avaliação não encontrada' });
        return;
      }
      if (av.venda_id) {
        const { data: venda } = await supabase.from('vendas_avulsas').select('id, status').eq('id', av.venda_id).maybeSingle();
        if (venda && venda.status === 'pendente') await supabase.from('vendas_avulsas').delete().eq('id', venda.id);
      }
      const { error } = await supabase.from('avaliacoes_avulsas').delete().eq('id', av.id);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }
    if (req.query.acao) {
      res.status(400).json({ error: 'Ação desconhecida' });
      return;
    }

    if (!ativo) {
      res.status(403).json({ error: 'As vendas avulsas estão desligadas. Ligue em Financeiro > Planos.' });
      return;
    }
    const { data: avaliado } = await supabase.from('avaliados').select(CAMPOS_AVALIADO).eq('id', String(body.avaliadoId || '')).eq('treinador_id', auth.treinadorId).maybeSingle();
    if (!avaliado) {
      res.status(404).json({ error: 'Avaliado não encontrado' });
      return;
    }
    if (!avaliado.consentimento_em) {
      res.status(400).json({ error: 'Registre a autorização da pessoa para guardar os dados da avaliação.' });
      return;
    }
    const hoje = hojeBR();
    const r = limparAvaliacaoAvulsa(body, { avaliado, hoje });
    if (r.erro) {
      res.status(400).json({ error: r.erro });
      return;
    }
    let vendaId = null;
    if (r.linha.valor > 0) {
      const { data: venda, error: ev } = await supabase
        .from('vendas_avulsas')
        .insert({ treinador_id: auth.treinadorId, aluno_id: null, avaliado_id: avaliado.id, tipo: 'avaliacao', titulo: 'Avaliação física', plano_id: null, quantidade: 1, valor_hora: r.linha.valor, desconto: 0, valor_total: r.linha.valor, data: r.linha.data, validade_em: null, status: 'pendente', pago_em: null, ajuste_aulas: 0 })
        .select('id, aluno_id, titulo, data, valor_total, pagamento_id')
        .single();
      if (ev) throw ev;
      vendaId = venda.id;
      if (body.pago === true) await receber(supabase, venda);
    }
    const { data: criada, error } = await supabase
      .from('avaliacoes_avulsas')
      .insert({ treinador_id: auth.treinadorId, avaliado_id: avaliado.id, data: r.linha.data, avaliacoes: r.linha.avaliacoes, testes: r.linha.testes, observacoes: r.linha.observacoes, valor: r.linha.valor, venda_id: vendaId })
      .select(CAMPOS)
      .single();
    if (error) throw error;
    res.status(200).json({ success: true, id: criada.id, vendaId, avaliacao: paraApp(criada, avaliado, vendaId ? (body.pago === true ? 'pago' : 'pendente') : null) });
  } catch (e) {
    console.error('Erro em /api/avaliacoes-avulsas:', e.message);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erro interno' });
  }
};
