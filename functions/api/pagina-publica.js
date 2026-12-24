// Página pública do personal e os contatos de quem quer treinar.
// Público (sem login):
//   GET  /api/pagina-publica?slug=<slug>   a página (só campos públicos); 404 se não existe ou está desligada
//   POST /api/pagina-publica?slug=<slug>   { nome, telefone, email?, servico?, mensagem?, consentimento, site }  "Quero treinar"
//        `site` é o campo-isca: bot preenche, pessoa não vê. Limite por IP e por página, para barrar abuso.
// Personal (com login):
//   GET  /api/pagina-publica?minha=1                { pagina, url }
//   POST /api/pagina-publica?acao=salvar            { pagina }
//   GET  /api/pagina-publica?acao=interessados      os contatos em aberto (novo) e os recentes
//   POST /api/pagina-publica?acao=interessado       { id, status: contatado | descartado | aluno }

const crypto = require('crypto');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { avisarTreinador } = require('../lib/notificar');
const { limparPagina, comPlanos, contatoDe, paginaPublica, limparInteresse } = require('../lib/pagina');
const { efetivas } = require('../lib/regras');

const HORA_MS = 3600 * 1000;
const POR_IP_HORA = 3;
const POR_PAGINA_HORA = 20;
const STATUS_PERSONAL = ['contatado', 'descartado', 'aluno'];

const hashIp = (ip) => crypto.createHash('sha256').update(`${ip || ''}:foco-interessados`).digest('hex').slice(0, 32);

async function treinadorDaPagina(supabase, slug) {
  if (!/^[a-z0-9-]{3,40}$/.test(String(slug || ''))) return null;
  const { data, error } = await supabase.from('treinadores').select('id, nome, marca, marca_cor, foto_url, logo_url, pix_chave, pix_tipo, pagina, planos_pagamento, vitrine').eq('pagina_slug', slug).maybeSingle();
  if (error) throw error;
  if (!data || !data.pagina || data.pagina.ativa !== true) return null;
  return data;
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const q = req.query || {};

    // ---------- público ----------
    if (q.slug) {
      const t = await treinadorDaPagina(supabase, q.slug);
      if (!t) {
        res.status(404).json({ error: 'Página não encontrada.' });
        return;
      }
      if (req.method === 'GET') {
        res.status(200).json({ pagina: paginaPublica(t, t.pagina) });
        return;
      }
      if (req.method !== 'POST') {
        res.status(405).json({ error: 'Method not allowed' });
        return;
      }
      if (t.pagina.formulario === false) {
        res.status(404).json({ error: 'Esta página não recebe contatos pelo formulário.' });
        return;
      }
      const corpo = req.body || {};
      // Campo-isca preenchido: parece sucesso, mas nada é guardado.
      if (corpo.site) {
        res.status(200).json({ success: true });
        return;
      }
      const l = limparInteresse(corpo, t.pagina.servicos || []);
      if (l.erro) {
        res.status(400).json({ error: l.erro });
        return;
      }
      const ip = hashIp(req.ip);
      const desde = new Date(Date.now() - HORA_MS).toISOString();
      const { data: recentes, error: e1 } = await supabase.from('interessados').select('id, ip_hash, treinador_id').eq('treinador_id', t.id).gte('created_at', desde);
      if (e1) throw e1;
      if ((recentes || []).filter((r) => r.ip_hash === ip).length >= POR_IP_HORA || (recentes || []).length >= POR_PAGINA_HORA) {
        res.status(429).json({ error: 'Muitos pedidos em pouco tempo. Tente de novo mais tarde ou chame pelo WhatsApp.' });
        return;
      }
      const { error } = await supabase.from('interessados').insert({ treinador_id: t.id, ip_hash: ip, status: 'novo', ...l.dados });
      if (error) throw error;
      // Avisa o personal (se ele não desligou o aviso). Falha no aviso não derruba o pedido.
      const titulo = l.preCadastro ? 'Pré-cadastro novo na sua página' : 'Novo contato pela sua página';
      const aviso = l.preCadastro ? `${l.dados.nome} escolheu o plano ${l.plano} e fez o pré-cadastro. Aguardando a sua aprovação.` : `${l.dados.nome} quer treinar${l.dados.servico ? ` (${l.dados.servico})` : ''}.`;
      await avisarTreinador(supabase, t.id, { regra: 't_interessado', titulo, corpo: aviso, tipo: 'interessado', caminho: '/treinador/atencao' }).catch(() => {});
      // Pré-cadastro: devolve como pagar (Pix) só se o personal ligou isso na página de vendas.
      const vendas = t.pagina.vendas && t.pagina.vendas.ativo ? t.pagina.vendas : null;
      const pix = l.preCadastro && vendas && vendas.mostrarPix && t.pix_chave ? { chave: t.pix_chave, tipo: t.pix_tipo || null } : null;
      res.status(200).json({ success: true, preCadastro: !!l.preCadastro, pix });
      return;
    }

    // ---------- personal ----------
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');

    if (req.method === 'GET' && q.acao === 'interessados') {
      const { data, error } = await supabase
        .from('interessados')
        .select('id, nome, telefone, email, servico, mensagem, status, created_at, contatado_em')
        .eq('treinador_id', auth.treinadorId)
        .order('created_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      // Chamado e sem desfecho há mais que o prazo do personal (regra atencao.interessado): volta para a Atenção como "retomar".
      const { data: trein } = await supabase.from('treinadores').select('regras').eq('id', auth.treinadorId).maybeSingle();
      const lembrarDias = efetivas(trein || {}, null).atencao.interessado;
      const agora = Date.now();
      const lista = (data || []).map((i) => {
        const chamadoEm = i.contatado_em ? Date.parse(i.contatado_em) : NaN;
        const parado = i.status === 'contatado' && !Number.isNaN(chamadoEm);
        return {
          id: i.id, nome: i.nome, telefone: i.telefone, email: i.email || null, servico: i.servico || null, mensagem: i.mensagem || null, status: i.status,
          preCadastro: String(i.mensagem || "").startsWith('[Pré-cadastro]'), criadoEm: i.created_at, contatadoEm: i.contatado_em || null,
          chamadoDias: parado ? Math.floor((agora - chamadoEm) / 86400000) : null,
          retomar: parado && lembrarDias > 0 && agora - chamadoEm >= lembrarDias * 86400000,
        };
      });
      res.status(200).json({ interessados: lista, novos: lista.filter((i) => i.status === 'novo').length, retomar: lista.filter((i) => i.retomar).length });
      return;
    }

    if (req.method === 'GET') {
      const { data, error } = await supabase.from('treinadores').select('pagina, pagina_slug, planos_pagamento, vitrine').eq('id', auth.treinadorId).maybeSingle();
      if (error) throw error;
      const contato = contatoDe(data, data && data.pagina);
      res.status(200).json({ pagina: data && data.pagina ? { ...comPlanos(data.pagina, data.planos_pagamento), ...contato } : null, slug: data ? data.pagina_slug || null : null, contato });
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }
    const body = req.body || {};

    if (q.acao === 'salvar') {
      const { data: dono0 } = await supabase.from('treinadores').select('planos_pagamento, vitrine, pagina').eq('id', auth.treinadorId).maybeSingle();
      const l = limparPagina(body.pagina, auth.uid, dono0 && dono0.planos_pagamento, contatoDe(dono0, body.pagina));
      if (l.erro) {
        res.status(400).json({ error: l.erro });
        return;
      }
      if (l.slug) {
        const { data: dono, error: e0 } = await supabase.from('treinadores').select('id').eq('pagina_slug', l.slug).maybeSingle();
        if (e0) throw e0;
        if (dono && dono.id !== auth.treinadorId) {
          res.status(409).json({ error: 'Este endereço já está em uso. Escolha outro.' });
          return;
        }
      }
      const { error } = await supabase.from('treinadores').update({ pagina: l.pagina, pagina_slug: l.slug }).eq('id', auth.treinadorId);
      if (error) {
        res.status(error.code === '23505' ? 409 : 500).json({ error: error.code === '23505' ? 'Este endereço já está em uso. Escolha outro.' : error.message });
        return;
      }
      res.status(200).json({ success: true, pagina: l.pagina });
      return;
    }

    if (q.acao === 'interessado') {
      if (!STATUS_PERSONAL.includes(body.status) || typeof body.id !== 'string') {
        res.status(400).json({ error: 'Dados inválidos.' });
        return;
      }
      const campos = { status: body.status, ...(body.status === 'contatado' ? { contatado_em: new Date().toISOString() } : {}) };
      const { error } = await supabase.from('interessados').update(campos).eq('id', body.id).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      res.status(200).json({ success: true });
      return;
    }

    res.status(400).json({ error: 'Ação inválida' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
