// Dicas do personal para os alunos (ver lib/dicas.js).
// GET    /api/dicas             (aluno) as dicas que combinam com o nível e o objetivo dele: { dicas: [{ id, titulo, corpo, categoria, enviadaEm }] }
// GET    /api/dicas             (personal) { dicas (com o alcance de cada uma), modelos, ligado, dias, alunosAtivos, semNivel, semObjetivo }
// POST   /api/dicas             (personal) { acao: 'criar', titulo, corpo, categoria, niveis: [], objetivos: [] } cria uma dica;
//                               { acao: 'modelos', modelos: ['agua', ...] } adiciona sugestões prontas;
//                               { acao: 'editar', id, ...campos } edita ou pausa (ativa: false); { acao: 'apagar', id } apaga
// Ligar o envio e escolher os dias da semana: /api/automacoes (regra `dicas` e `dicasDias`).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { configuracao } = require('../lib/automacoes');
const { MODELOS, MAX_DICAS, validarDica, dicasDoAluno, alcance } = require('../lib/dicas');

const COLUNAS = 'id, titulo, corpo, categoria, niveis, objetivos, ativa, created_at';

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

    if (auth.role === 'aluno') {
      if (req.method !== 'GET') {
        res.status(403).json({ error: 'Só o personal escreve as dicas.' });
        return;
      }
      const { data: aluno } = await supabase.from('alunos').select('id, nivel, objetivo').eq('id', auth.alunoId).maybeSingle();
      const { data: dicas } = await supabase.from('dicas_personal').select(COLUNAS).eq('treinador_id', auth.treinadorId).eq('ativa', true);
      const { data: envios } = await supabase.from('automacao_envios').select('chave').eq('aluno_id', auth.alunoId).eq('regra', 'dica');
      res.status(200).json({ dicas: dicasDoAluno(dicas || [], aluno || {}, envios || []) });
      return;
    }

    const treinadorId = auth.treinadorId;
    const { data: existentes, error: erroLista } = await supabase.from('dicas_personal').select(COLUNAS).eq('treinador_id', treinadorId).order('created_at', { ascending: false });
    if (erroLista) throw erroLista;
    const lista = existentes || [];

    if (req.method === 'POST') {
      const body = req.body || {};
      if (!['criar', 'modelos', 'editar', 'apagar'].includes(body.acao)) {
        res.status(400).json({ error: 'Ação inválida.' });
        return;
      }
      if (body.acao === 'modelos') {
        const escolhidos = MODELOS.filter((m) => Array.isArray(body.modelos) && body.modelos.includes(m.chave));
        if (!escolhidos.length) {
          res.status(400).json({ error: 'Escolha pelo menos uma sugestão.' });
          return;
        }
        const novos = escolhidos.filter((m) => !lista.some((d) => d.titulo === m.titulo));
        if (lista.length + novos.length > MAX_DICAS) {
          res.status(400).json({ error: `Você pode ter até ${MAX_DICAS} dicas.` });
          return;
        }
        if (novos.length) {
          const { error } = await supabase.from('dicas_personal').insert(novos.map((m) => ({ treinador_id: treinadorId, titulo: m.titulo, corpo: m.corpo, categoria: m.categoria, niveis: m.niveis, objetivos: m.objetivos })));
          if (error) throw error;
        }
      } else if (body.acao === 'criar') {
        const { valor, erro } = validarDica(body);
        if (erro) {
          res.status(400).json({ error: erro });
          return;
        }
        if (lista.length >= MAX_DICAS) {
          res.status(400).json({ error: `Você pode ter até ${MAX_DICAS} dicas. Apague ou pause alguma.` });
          return;
        }
        const { error } = await supabase.from('dicas_personal').insert({ treinador_id: treinadorId, ...valor });
        if (error) throw error;
      } else if (body.acao === 'editar') {
        const atual = lista.find((d) => d.id === body.id);
        if (!atual) {
          res.status(404).json({ error: 'Dica não encontrada.' });
          return;
        }
        const { valor, erro } = validarDica({ titulo: atual.titulo, corpo: atual.corpo, categoria: atual.categoria, niveis: atual.niveis, objetivos: atual.objetivos, ativa: atual.ativa, ...body });
        if (erro) {
          res.status(400).json({ error: erro });
          return;
        }
        const { error } = await supabase.from('dicas_personal').update({ ...valor, atualizado_em: new Date().toISOString() }).eq('id', atual.id).eq('treinador_id', treinadorId);
        if (error) throw error;
      } else {
        if (!lista.some((d) => d.id === body.id)) {
          res.status(404).json({ error: 'Dica não encontrada.' });
          return;
        }
        const { error } = await supabase.from('dicas_personal').delete().eq('id', body.id).eq('treinador_id', treinadorId);
        if (error) throw error;
      }
    }

    const { data: atuais } = req.method === 'GET' ? { data: lista } : await supabase.from('dicas_personal').select(COLUNAS).eq('treinador_id', treinadorId).order('created_at', { ascending: false });
    const { data: t } = await supabase.from('treinadores').select('automacoes').eq('id', treinadorId).maybeSingle();
    const { data: todos } = await supabase.from('alunos').select('id, status, nivel, objetivo').eq('treinador_id', treinadorId);
    const alunos = (todos || []).filter((a) => a.status === 'ativo');
    const cfg = configuracao(t && t.automacoes);
    const dicas = (atuais || []).map((d) => ({ id: d.id, titulo: d.titulo, corpo: d.corpo, categoria: d.categoria, niveis: d.niveis || [], objetivos: d.objetivos || [], ativa: d.ativa !== false, alcance: alcance(d, alunos) }));
    res.status(200).json({
      dicas,
      modelos: MODELOS.map((m) => ({ chave: m.chave, titulo: m.titulo, corpo: m.corpo, categoria: m.categoria, niveis: m.niveis, objetivos: m.objetivos, adicionada: dicas.some((d) => d.titulo === m.titulo) })),
      ligado: cfg.ativo.dicas,
      dias: cfg.dicasDias,
      alunosAtivos: alunos.length,
      semNivel: alunos.filter((a) => !a.nivel).length,
      semObjetivo: alunos.filter((a) => !a.objetivo).length,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
