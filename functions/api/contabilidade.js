// Contabilidade do personal: compara pessoa física, MEI, Simples Nacional e Lucro Presumido com as regras de 2027.
//   GET /api/contabilidade[?despesasPct=&iss=&contador=&inss=normal|simplificado] — treinador: as tabelas de referência, a simulação para uma grade de
//        rendas mensais (mais a renda média que ele recebeu pelo app), o ponto em que a empresa passa a compensar e a renda dos últimos 12 meses.
// Só leitura: nada é gravado. A conta está em lib/contabilidade.js.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { montarContabilidade, rendaDoApp } = require('../lib/contabilidade');
const { hojeBR } = require('../lib/tempo');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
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
    const hoje = hojeBR();
    const [ano, mes] = hoje.split('-').map(Number);
    const desde = new Date(Date.UTC(ano, mes - 12, 1)).toISOString();
    const { data, error } = await supabase
      .from('pagamentos')
      .select('valor, pago_em, alunos!inner(treinador_id)')
      .eq('alunos.treinador_id', auth.treinadorId)
      .eq('status', 'pago')
      .gte('pago_em', desde);
    if (error) throw error;
    res.status(200).json({ success: true, ...montarContabilidade(req.query, rendaDoApp(data || [], hoje)) });
  } catch (e) {
    console.error('Erro em /api/contabilidade:', e.message);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Erro interno' });
  }
};
