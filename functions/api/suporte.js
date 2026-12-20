// Suporte entre o personal e a administração.
// GET  /api/suporte                 — lista os chamados (personal: os dele; admin: todos, com o nome do personal).
//        ?status=aberto|resolvido   — filtra (sem isso, todos).
// GET  /api/suporte?resumo=1        — só quantos chamados têm resposta nova para quem pergunta (selo do menu).
// GET  /api/suporte?id=X            — um chamado com a conversa inteira.
// POST /api/suporte { acao: 'abrir', categoria, titulo?, texto, rota? }  — só o personal.
// POST /api/suporte { acao: 'responder', id, texto }                     — os dois lados.
// POST /api/suporte { acao: 'status', id, status: 'aberto'|'resolvido' } — os dois lados.
// POST /api/suporte { acao: 'ler', id }                                  — marca como visto (só o que era para quem pergunta).
// Quem fala é decidido pelo token, nunca pelo corpo. O personal só enxerga os chamados dele (os dos outros respondem 404).
// Avisos: personal fala → push para a administração; administração fala → aviso no sino do personal (+ push, se a regra t_suporte
// estiver ligada) abrindo o chamado.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { pushTreinador, pushAdmin } = require('../lib/notificar');
const { situacaoAssinatura } = require('../lib/planos');
const S = require('../lib/suporte');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const COLUNAS = 'id, treinador_id, categoria, titulo, status, ultima_msg_por, ultima_previa, nao_lido_admin, nao_lido_treinador, contexto, criado_em, atualizado_em, resolvido_em';

function formatar(c, papel, treinador) {
  return {
    id: c.id,
    categoria: c.categoria,
    titulo: c.titulo,
    status: c.status,
    situacao: S.situacaoDe(c),
    ultimaMsgPor: c.ultima_msg_por,
    previa: c.ultima_previa,
    naoLido: papel === 'admin' ? !!c.nao_lido_admin : !!c.nao_lido_treinador,
    criadoEm: c.criado_em,
    atualizadoEm: c.atualizado_em,
    resolvidoEm: c.resolvido_em,
    ...(papel === 'admin' ? { contexto: c.contexto || {}, treinador: { id: c.treinador_id, nome: (treinador && treinador.nome) || 'Personal', marca: (treinador && treinador.marca) || null, email: (treinador && treinador.email) || null } } : {}),
  };
}

// Os mais urgentes primeiro: quem espera resposta de quem lê, depois o resto pela data; resolvidos no fim.
function ordenar(lista, papel) {
  const peso = (c) => (c.situacao === 'resolvido' ? 2 : c.situacao === (papel === 'admin' ? 'espera_admin' : 'espera_treinador') ? 0 : 1);
  return [...lista].sort((a, b) => peso(a) - peso(b) || String(b.atualizadoEm).localeCompare(String(a.atualizadoEm)));
}

async function carregar(supabase, id, auth) {
  let q = supabase.from('suporte_chamados').select(COLUNAS).eq('id', String(id || ''));
  if (auth.role === 'treinador') q = q.eq('treinador_id', auth.treinadorId);
  const { data } = await q.maybeSingle();
  if (!data) throw erro(404, 'Chamado não encontrado.');
  return data;
}

async function dadosDoTreinador(supabase, ids) {
  if (!ids.length) return {};
  const { data } = await supabase.from('treinadores').select('id, nome, marca, email').in('id', ids);
  return Object.fromEntries((data || []).map((t) => [t.id, t]));
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador', 'admin');
    const papel = auth.role;

    if (req.method === 'GET') {
      const campoNaoLido = papel === 'admin' ? 'nao_lido_admin' : 'nao_lido_treinador';

      if (req.query.resumo) {
        let q = supabase.from('suporte_chamados').select('id', { count: 'exact', head: true }).eq(campoNaoLido, true);
        if (papel === 'treinador') q = q.eq('treinador_id', auth.treinadorId);
        const { count, error } = await q;
        if (error) throw error;
        res.status(200).json({ naoLidos: count || 0 });
        return;
      }

      if (req.query.id) {
        const c = await carregar(supabase, req.query.id, auth);
        const { data: msgs, error } = await supabase.from('suporte_mensagens').select('id, autor, texto, criado_em').eq('chamado_id', c.id).order('criado_em', { ascending: true }).limit(500);
        if (error) throw error;
        const t = papel === 'admin' ? (await dadosDoTreinador(supabase, [c.treinador_id]))[c.treinador_id] : null;
        res.status(200).json({ chamado: formatar(c, papel, t), mensagens: (msgs || []).map((m) => ({ id: m.id, remetente: m.autor, texto: m.texto, enviadoEm: m.criado_em })) });
        return;
      }

      let q = supabase.from('suporte_chamados').select(COLUNAS).order('atualizado_em', { ascending: false }).limit(100);
      if (papel === 'treinador') q = q.eq('treinador_id', auth.treinadorId);
      if (S.STATUS.includes(req.query.status)) q = q.eq('status', req.query.status);
      const { data, error } = await q;
      if (error) throw error;
      const quem = papel === 'admin' ? await dadosDoTreinador(supabase, [...new Set((data || []).map((c) => c.treinador_id))]) : {};
      const lista = ordenar((data || []).map((c) => formatar(c, papel, quem[c.treinador_id])), papel);
      res.status(200).json({ chamados: lista, naoLidos: lista.filter((c) => c.naoLido).length });
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }
    const corpo = req.body || {};
    const acao = corpo.acao || req.query.acao;

    if (acao === 'abrir') {
      requireRole(auth, 'treinador');
      const dados = S.validarAbertura(corpo);
      const { data: abertos } = await supabase.from('suporte_chamados').select('id').eq('treinador_id', auth.treinadorId).eq('status', 'aberto').limit(S.ABERTOS_MAX + 1);
      if ((abertos || []).length >= S.ABERTOS_MAX) throw erro(429, 'Você já tem chamados abertos demais. Resolva ou espere a resposta antes de abrir outro.');
      const { data: t } = await supabase.from('treinadores').select('id, nome, alunos_ativos, plano, trial_termina_em, plano_ate, mensalidade').eq('id', auth.treinadorId).maybeSingle();
      const contexto = S.montarContexto(t, t ? situacaoAssinatura(t) : null, corpo.rota);
      const { data: novo, error } = await supabase
        .from('suporte_chamados')
        .insert({ treinador_id: auth.treinadorId, categoria: dados.categoria, titulo: dados.titulo, contexto, ...S.aoResponder('treinador', dados.texto) })
        .select(COLUNAS)
        .single();
      if (error) throw error;
      const { error: erroMsg } = await supabase.from('suporte_mensagens').insert({ chamado_id: novo.id, autor: 'treinador', texto: dados.texto });
      if (erroMsg) throw erroMsg;
      const aviso = S.avisoParaAdmin({ nome: t && t.nome, titulo: dados.titulo, texto: dados.texto, novo: true });
      await pushAdmin(supabase, { ...aviso, caminho: `/admin/suporte/${novo.id}` });
      res.status(200).json({ success: true, chamado: formatar(novo, papel) });
      return;
    }

    if (!corpo.id) throw erro(400, 'id é obrigatório');
    const c = await carregar(supabase, corpo.id, auth);

    if (acao === 'ler') {
      const campo = papel === 'admin' ? 'nao_lido_admin' : 'nao_lido_treinador';
      if (c[campo]) {
        const { error } = await supabase.from('suporte_chamados').update({ [campo]: false }).eq('id', c.id);
        if (error) throw error;
      }
      res.status(200).json({ success: true });
      return;
    }

    if (acao === 'responder') {
      const texto = S.limparTexto(corpo.texto);
      if (papel === 'treinador') {
        const { data: meus } = await supabase.from('suporte_chamados').select('id').eq('treinador_id', auth.treinadorId);
        const desde = new Date(Date.now() - S.MENSAGENS_JANELA.minutos * 60 * 1000).toISOString();
        const { data: recentes } = await supabase.from('suporte_mensagens').select('id').in('chamado_id', (meus || []).map((m) => m.id)).eq('autor', 'treinador').gte('criado_em', desde).limit(S.MENSAGENS_JANELA.max);
        if ((recentes || []).length >= S.MENSAGENS_JANELA.max) throw erro(429, 'Você mandou muitas mensagens seguidas. Espere alguns minutos.');
      }
      const { data: msg, error } = await supabase.from('suporte_mensagens').insert({ chamado_id: c.id, autor: papel, texto }).select('id, autor, texto, criado_em').single();
      if (error) throw error;
      const { error: erroChamado } = await supabase.from('suporte_chamados').update(S.aoResponder(papel, texto)).eq('id', c.id);
      if (erroChamado) throw erroChamado;

      if (papel === 'treinador') {
        const { data: t } = await supabase.from('treinadores').select('nome').eq('id', c.treinador_id).maybeSingle();
        await pushAdmin(supabase, { ...S.avisoParaAdmin({ nome: t && t.nome, titulo: c.titulo, texto, novo: false }), caminho: `/admin/suporte/${c.id}` });
      } else {
        await avisar(supabase, c, S.avisoParaTreinador({ resolvido: false, titulo: c.titulo, texto }));
      }
      res.status(200).json({ success: true, mensagem: { id: msg.id, remetente: msg.autor, texto: msg.texto, enviadoEm: msg.criado_em } });
      return;
    }

    if (acao === 'status') {
      const mudanca = S.aoMudarStatus(corpo.status);
      if (c.status === mudanca.status) {
        res.status(200).json({ success: true });
        return;
      }
      // Quem resolve não precisa ler o próprio aviso; reabrir vira "espera resposta" de quem não reabriu.
      const { error } = await supabase.from('suporte_chamados').update({ ...mudanca, ...(mudanca.status === 'aberto' ? { ultima_msg_por: papel, [papel === 'admin' ? 'nao_lido_treinador' : 'nao_lido_admin']: true } : {}) }).eq('id', c.id);
      if (error) throw error;
      if (papel === 'admin' && mudanca.status === 'resolvido') await avisar(supabase, c, S.avisoParaTreinador({ resolvido: true, titulo: c.titulo }));
      if (papel === 'treinador' && mudanca.status === 'aberto') {
        const { data: t } = await supabase.from('treinadores').select('nome').eq('id', c.treinador_id).maybeSingle();
        await pushAdmin(supabase, { ...S.avisoParaAdmin({ nome: t && t.nome, titulo: c.titulo, reaberto: true }), caminho: `/admin/suporte/${c.id}` });
      }
      res.status(200).json({ success: true });
      return;
    }

    throw erro(400, 'Ação inválida');
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};

// A administração falou: o aviso entra no sino do personal (abre o chamado) e vira push se ele deixou a regra t_suporte ligada.
async function avisar(supabase, c, aviso) {
  const destino = `/treinador/suporte/${c.id}`;
  await supabase.from('notificacoes').insert({ treinador_id: c.treinador_id, aluno_id: null, titulo: aviso.titulo, corpo: aviso.corpo, tipo: 'suporte_resposta', destino });
  await pushTreinador(supabase, c.treinador_id, { titulo: aviso.titulo, corpo: aviso.corpo, caminho: destino, regra: 't_suporte' });
}
