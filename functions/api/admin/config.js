// Configurações da plataforma (só o admin).
// GET  /api/admin/config — { pixChave, plano: { preco, trialDias, carenciaDias }, padrao } a chave Pix que recebe a assinatura dos
//      treinadores e as regras do plano (o `padrao` é o que vale quando nada foi cadastrado).
// POST /api/admin/config — { pixChave } grava a chave (vazia apaga) e/ou { plano: { preco, trialDias, carenciaDias } } muda as regras
//      do plano (null em um campo volta ao padrão). Cada mudança fica no registro de ações. As regras valem em até 1 minuto.

const { getSupabaseAdmin } = require('../../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../../lib/auth-server');
const { pixPlataforma, configPlano, salvarConfigPlano, validarConfigPlano, PADRAO_PLANO } = require('../../lib/config-plataforma');
const { registrarAuditoria } = require('../../lib/auditoria');

const mascara = (chave) => (chave ? `${String(chave).slice(0, 3)}…${String(chave).slice(-2)}` : 'nenhuma');
const reais = (c) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`;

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
    requireRole(auth, 'admin');

    if (req.method === 'GET') {
      res.status(200).json({ pixChave: (await pixPlataforma(supabase)) || '', plano: await configPlano(supabase), padrao: PADRAO_PLANO });
      return;
    }

    const corpo = req.body || {};
    if (corpo.pixChave === undefined && corpo.plano === undefined) {
      res.status(400).json({ error: 'Nada para salvar.' });
      return;
    }

    // Confere tudo antes de gravar qualquer coisa.
    let chave = null;
    if (corpo.pixChave !== undefined) {
      chave = String(corpo.pixChave ?? '').trim();
      if (chave.length > 140 || /[\r\n]/.test(chave)) {
        res.status(400).json({ error: 'Chave Pix inválida (até 140 caracteres, em uma linha).' });
        return;
      }
    }
    const mudancasPlano = corpo.plano !== undefined ? validarConfigPlano(corpo.plano) : null;

    if (chave !== null) {
      const antes = await pixPlataforma(supabase);
      if (!chave) {
        const { error } = await supabase.from('plataforma_config').delete().eq('chave', 'pix_chave');
        if (error) throw error;
      } else {
        const { error } = await supabase.from('plataforma_config').upsert({ chave: 'pix_chave', valor: chave, atualizado_em: new Date().toISOString() });
        if (error) throw error;
      }
      if ((antes || '') !== chave) {
        await registrarAuditoria(supabase, { acao: 'config_pix', resumo: `Chave Pix da plataforma: ${mascara(antes)} → ${mascara(chave)}`, por: auth.email });
      }
    }
    if (mudancasPlano && Object.keys(mudancasPlano).length) {
      const antes = await configPlano(supabase);
      await salvarConfigPlano(supabase, mudancasPlano);
      const depois = await configPlano(supabase);
      const partes = [];
      if (antes.preco !== depois.preco) partes.push(`preço ${reais(antes.preco)} → ${reais(depois.preco)}`);
      if (antes.trialDias !== depois.trialDias) partes.push(`teste ${antes.trialDias} → ${depois.trialDias} dias`);
      if (antes.carenciaDias !== depois.carenciaDias) partes.push(`carência ${antes.carenciaDias} → ${depois.carenciaDias} dias`);
      if (partes.length) await registrarAuditoria(supabase, { acao: 'config_plano', resumo: `Regras do plano: ${partes.join('; ')}`, detalhes: { antes, depois }, por: auth.email });
    }
    res.status(200).json({ success: true, pixChave: (await pixPlataforma(supabase)) || '', plano: await configPlano(supabase), padrao: PADRAO_PLANO });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
