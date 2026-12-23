// POST /api/config-treinador — configurações do próprio treinador:
//   { lembretesAuto: boolean }                 liga/desliga os lembretes automáticos
//   { pix: { chave, tipo, cidade } }           cadastra a chave Pix que os alunos dele usam
//   { pix: { chave: '' } }                     remove a chave Pix
//   { toleranciaAtrasoDias: 0..30 }            dias depois do vencimento antes de bloquear o aluno
//   { gamificacao: boolean }                   mostra ou esconde níveis, XP e conquistas dos alunos
//   { nome, marca }                            o nome do personal e o da empresa/marca (aparecem para os alunos e nos cartões)
//   { planosPagamento: [{ id?, nome, valor, meses, descricao? }] }   os planos de pagamento que ele oferece (valor em reais: 149,90)
//   { vendasAtivas: boolean }                  liga ou desliga a área de vendas avulsas (aula avulsa, pacote de aulas)
//   { vitrine: { frase, cref, whatsapp, destaques, painel } }   o que o aluno vê no início e o painel do personal
//   { regras: { bloqueio: { ativo }, falta: { ativo, avisoHoras, reporDias, semAviso } } }   o padrão de regras do personal (cada aluno pode ter exceção)
// Pode vir um campo ou os dois na mesma chamada.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { validarPix } = require('../lib/pix');
const { limparVitrine } = require('../lib/vitrine');
const { limparPlanos } = require('../lib/planosPagamento');
const { validarDoPersonal } = require('../lib/regras');

// Cores de marca permitidas (mesmas do app: todas têm contraste garantido).
// (As cores antigas seguem válidas para quem já escolheu uma delas.)
const CORES_MARCA = [
  '#F2B705', '#FF9F1C', '#FF7A2F', '#FF4D4D', '#FF5C93', '#E04BD8', '#A27BFF', '#6E7BFF', '#3B9CFF', '#22D3EE', '#1FC8BE', '#31E17A', '#B6E63C', '#D5DAE1',
  '#FF8A3D', '#F2C230',
];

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

    const { lembretesAuto, pix, marcaCor, toleranciaAtrasoDias, gamificacao, vitrine, regras, nome, marca, planosPagamento, vendasAtivas } = req.body || {};
    const campos = {};

    if (nome !== undefined) {
      const n = String(nome || '').replace(/\s+/g, ' ').trim();
      if (n.length < 2 || n.length > 80) {
        res.status(400).json({ error: 'O nome deve ter de 2 a 80 caracteres.' });
        return;
      }
      campos.nome = n;
    }

    if (marca !== undefined) {
      const m = String(marca || '').replace(/\s+/g, ' ').trim();
      if (m.length > 120) {
        res.status(400).json({ error: 'O nome da marca é longo demais (até 120 caracteres).' });
        return;
      }
      campos.marca = m || null;
    }

    let planosSalvos;
    if (planosPagamento !== undefined) {
      const r = limparPlanos(planosPagamento);
      if (r.erro) {
        res.status(400).json({ error: r.erro });
        return;
      }
      campos.planos_pagamento = r.planos;
      planosSalvos = r.planos;
    }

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

    if (vendasAtivas !== undefined) {
      if (typeof vendasAtivas !== 'boolean') {
        res.status(400).json({ error: 'vendasAtivas deve ser true ou false' });
        return;
      }
      campos.vendas_ativas = vendasAtivas;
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

    if (regras !== undefined) {
      const { data: atual } = await supabase.from('treinadores').select('regras').eq('id', auth.treinadorId).maybeSingle();
      const r = validarDoPersonal(atual && atual.regras, regras);
      if (r.erro) {
        res.status(400).json({ error: r.erro });
        return;
      }
      campos.regras = r.valor;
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
    res.status(200).json({ success: true, lembretesAuto, pix: pixSalvo, marcaCor: campos.marca_cor, nome: campos.nome, marca: campos.marca, planosPagamento: planosSalvos, vitrine: vitrineSalva, regras: campos.regras, vendasAtivas: campos.vendas_ativas });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
