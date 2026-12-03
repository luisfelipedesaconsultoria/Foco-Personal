// POST /api/config-treinador — configurações do próprio treinador:
//   { lembretesAuto: boolean }                 liga/desliga os lembretes automáticos
//   { pix: { chave, tipo, cidade } }           cadastra a chave Pix que os alunos dele usam
//   { pix: { chave: '' } }                     remove a chave Pix
// Pode vir um campo ou os dois na mesma chamada.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { validarPix } = require('../lib/pix');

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
    requireRole(auth, 'treinador');

    const { lembretesAuto, pix } = req.body || {};
    const campos = {};

    if (lembretesAuto !== undefined) {
      if (typeof lembretesAuto !== 'boolean') {
        res.status(400).json({ error: 'lembretesAuto deve ser true ou false' });
        return;
      }
      campos.lembretes_auto = lembretesAuto;
    }

    let pixSalvo;
    if (pix !== undefined) {
      const r = validarPix(pix || {});
      if (r.erro) {
        res.status(400).json({ error: r.erro });
        return;
      }
      if (r.limpar) {
        campos.pix_chave = null;
        campos.pix_tipo = null;
        campos.pix_cidade = null;
        pixSalvo = { chave: null, tipo: null, cidade: null };
      } else {
        campos.pix_chave = r.pix.chave;
        campos.pix_tipo = r.pix.tipo;
        campos.pix_cidade = r.pix.cidade;
        pixSalvo = r.pix;
      }
    }

    if (!Object.keys(campos).length) {
      res.status(400).json({ error: 'Nada para atualizar' });
      return;
    }
    const { error } = await supabase.from('treinadores').update(campos).eq('id', auth.treinadorId);
    if (error) throw error;
    res.status(200).json({ success: true, lembretesAuto, pix: pixSalvo });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
