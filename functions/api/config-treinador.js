// POST /api/config-treinador — configurações do próprio treinador:
//   { lembretesAuto: boolean }                 liga/desliga os lembretes automáticos
//   { pix: { chave, tipo, cidade } }           cadastra a chave Pix que os alunos dele usam
//   { pix: { chave: '' } }                     remove a chave Pix
//   { toleranciaAtrasoDias: 0..30 }            dias depois do vencimento antes de bloquear o aluno
//   { gamificacao: boolean }                   mostra ou esconde níveis, XP e conquistas dos alunos
//   { vitrine: { frase, cref, whatsapp, destaques, painel } }   o que o aluno vê no início e o painel do personal
// Pode vir um campo ou os dois na mesma chamada.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { validarPix } = require('../lib/pix');
const { limparVitrine } = require('../lib/vitrine');

// Cores de marca permitidas (mesmas do app: todas têm contraste garantido).
const CORES_MARCA = ['#31E17A', '#3B9CFF', '#A27BFF', '#FF8A3D', '#FF5C93', '#1FC8BE', '#F2C230'];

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

    const { lembretesAuto, pix, marcaCor, toleranciaAtrasoDias, gamificacao, vitrine } = req.body || {};
    const campos = {};

    if (toleranciaAtrasoDias !== undefined) {
      const dias = Math.round(Number(toleranciaAtrasoDias));
      if (!Number.isFinite(dias) || dias < 0 || dias > 30) {
        res.status(400).json({ error: 'A tolerância de atraso deve ficar entre 0 e 30 dias.' });
        return;
      }
      campos.tolerancia_atraso_dias = dias;
    }

    if (gamificacao !== undefined) {
      if (typeof gamificacao !== 'boolean') {
        res.status(400).json({ error: 'gamificacao deve ser true ou false' });
        return;
      }
      campos.gamificacao = gamificacao;
    }

    if (lembretesAuto !== undefined) {
      if (typeof lembretesAuto !== 'boolean') {
        res.status(400).json({ error: 'lembretesAuto deve ser true ou false' });
        return;
      }
      campos.lembretes_auto = lembretesAuto;
    }

    if (marcaCor !== undefined) {
      const cor = marcaCor === null ? null : String(marcaCor).toUpperCase();
      if (cor !== null && !CORES_MARCA.includes(cor)) {
        res.status(400).json({ error: 'Cor de marca inválida.' });
        return;
      }
      campos.marca_cor = cor;
    }

    let vitrineSalva;
    if (vitrine !== undefined) {
      const r = limparVitrine(vitrine);
      if (r.erro) {
        res.status(400).json({ error: r.erro });
        return;
      }
      campos.vitrine = r.vitrine;
      vitrineSalva = r.vitrine;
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
    res.status(200).json({ success: true, lembretesAuto, pix: pixSalvo, marcaCor: campos.marca_cor, vitrine: vitrineSalva });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
