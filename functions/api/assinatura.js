// Assinatura do treinador (plano fixo, ver lib/planos.js).
// GET  /api/assinatura — situação (teste, ativo, em atraso, vencido), valor, até quando vale, histórico de
//      pagamentos e a chave Pix da plataforma (se configurada em PLATAFORMA_PIX_CHAVE).
// POST /api/assinatura — o treinador avisa o admin que quer assinar ou renovar. Só registra o pedido; o admin
//      registra o pagamento pelo painel. É a única escrita permitida a um treinador só em consulta.
//      O pedido libera o painel por 48h (lib/planos.js); pedir de novo não renova o prazo, mas avisa o admin outra vez
//      depois de 24h. Se o admin não achar o pagamento e recusar, o painel volta a só consulta. Responde { success, provisorioAte }.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { PLANOS, REAVISO_HORAS, situacaoAssinatura } = require('../lib/planos');
const { pixPlataforma } = require('../lib/config-plataforma');
const { pushAdmin } = require('../lib/notificar');

module.exports = async (req, res) => {
  if (req.method !== 'POST' && req.method !== 'GET') {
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
    requireRole(auth, 'treinador');

    if (req.method === 'GET') {
      const [{ data: t, error }, { data: pagamentos }] = await Promise.all([
        supabase.from('treinadores').select('*').eq('id', auth.treinadorId).maybeSingle(),
        supabase.from('assinatura_pagamentos').select('id, valor, referencia, periodo_ate, pago_em').eq('treinador_id', auth.treinadorId).order('pago_em', { ascending: false }).limit(24),
      ]);
      if (error) throw error;
      if (!t) {
        res.status(404).json({ error: 'Treinador não encontrado' });
        return;
      }
      const chave = await pixPlataforma(supabase); // cadastrada pelo admin em Configurações
      res.status(200).json({
        plano: { id: PLANOS[0].id, nome: PLANOS[0].nome, recursos: PLANOS[0].recursos },
        ...situacaoAssinatura(t),
        solicitada: !!t.assinatura_solicitada_em,
        recusada: !!t.assinatura_recusada_em,
        avisadaEm: t.assinatura_avisada_em || t.assinatura_solicitada_em || null, // último aviso ao admin: depois de 24h dá para avisar de novo
        pix: chave ? { chave } : null,
        pagamentos: (pagamentos || []).map((p) => ({ id: p.id, valor: p.valor, referencia: p.referencia, periodoAte: p.periodo_ate, pagoEm: p.pago_em })),
      });
      return;
    }

    const { data: antes } = await supabase.from('treinadores').select('*').eq('id', auth.treinadorId).maybeSingle();
    if (!antes) {
      res.status(404).json({ error: 'Treinador não encontrado' });
      return;
    }
    const agora = Date.now();
    // O prazo do desbloqueio conta do primeiro pedido: pedir de novo não o renova.
    const campos = antes.assinatura_solicitada_em ? {} : { assinatura_solicitada_em: new Date(agora).toISOString() };
    // A administração fica sabendo na hora do primeiro pedido e de novo se ele continuar sem resposta por mais de 24h.
    const ultimoAviso = Date.parse(antes.assinatura_avisada_em || antes.assinatura_solicitada_em || '');
    const avisar = !antes.assinatura_solicitada_em || Number.isNaN(ultimoAviso) || agora - ultimoAviso >= REAVISO_HORAS * 3600 * 1000;
    if (avisar) campos.assinatura_avisada_em = new Date(agora).toISOString();
    if (Object.keys(campos).length) {
      const { error } = await supabase.from('treinadores').update(campos).eq('id', auth.treinadorId);
      if (error) throw error;
    }
    if (avisar) {
      await pushAdmin(supabase, { titulo: 'Pedido de assinatura', corpo: `${antes.marca || antes.nome || 'Um treinador'} quer assinar. Confirme o pagamento e ative o plano.`, caminho: '/admin/treinadores' });
    }
    const s = situacaoAssinatura({ ...antes, ...campos }, agora);
    res.status(200).json({ success: true, provisorioAte: s.provisorio ? s.provisorioAte : null });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
