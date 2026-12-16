// Avisos de cuidado: sugestões prontas (aniversário, volta depois de um tempo parado, parabéns pela evolução).
// GET  /api/cuidados — o treinador vê as sugestões em aberto.
// POST /api/cuidados?acao=enviar|whatsapp|dispensar — { alunoId, tipo, chave }
//      enviar: o app manda o aviso ao aluno (push e sino) com o texto pronto · whatsapp: o personal conversa por fora
//      (só registra o contato) · dispensar: tira da lista sem falar com o aluno.
// A mensagem nunca vem do cliente: o servidor confere que a sugestão existe e usa o texto dele.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { notificarAluno } = require('../lib/notificar');
const { sugestoes, TIPOS } = require('../lib/cuidados');

const erro = (status, msg) => Object.assign(new Error(msg), { status });

const TITULO_AO_ALUNO = { aniversario: 'Feliz aniversário!', retorno: 'Bom te ver de volta!', parabens: 'Parabéns pela evolução!', mensal: 'Seu resumo do mês', reteste: 'Hora de reavaliar' };
const CAMINHO = { aniversario: '/aluno', retorno: '/aluno/treino', parabens: '/aluno/avaliacao?aba=progresso', mensal: '/aluno/avaliacao?aba=treinos', reteste: '/aluno/avaliacao?aba=testes' };

async function carregar(supabase, treinadorId) {
  const { data: treinador } = await supabase.from('treinadores').select('id, regras, automacoes, tolerancia_atraso_dias, gamificacao').eq('id', treinadorId).maybeSingle();
  const { data: alunos } = await supabase.from('alunos').select('id, nome, telefone, status, push_token, regras, data_nascimento, created_at').eq('treinador_id', treinadorId).eq('status', 'ativo');
  return sugestoes(supabase, { treinador: treinador || { id: treinadorId }, alunos: alunos || [] });
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');

    if (req.method === 'GET') {
      res.status(200).json({ itens: await carregar(supabase, auth.treinadorId) });
      return;
    }
    if (req.method !== 'POST') throw erro(405, 'Method not allowed');

    const acao = req.query.acao;
    if (!['enviar', 'whatsapp', 'dispensar'].includes(acao)) throw erro(400, 'Ação inválida.');
    const { alunoId, tipo, chave } = req.body || {};
    if (!alunoId || !TIPOS.includes(tipo) || !chave) throw erro(400, 'Sugestão inválida.');
    const itens = await carregar(supabase, auth.treinadorId);
    const alvo = itens.find((i) => i.alunoId === alunoId && i.tipo === tipo && i.chave === String(chave));
    if (!alvo) throw erro(404, 'Essa sugestão já foi tratada.');

    let enviado = false;
    if (acao === 'enviar') {
      const r = await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: TITULO_AO_ALUNO[tipo], corpo: alvo.mensagem, tipo: 'cuidado', caminho: CAMINHO[tipo] });
      enviado = !!r.enviado;
    }
    const { error } = await supabase.from('automacao_envios').insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, regra: `cuidado_${tipo}`, chave: String(chave), enviado_em: new Date().toISOString() });
    if (error && !/duplicate|unique/i.test(error.message || '')) throw error;
    if (acao !== 'dispensar') await supabase.from('contatos').insert({ treinador_id: auth.treinadorId, aluno_id: alunoId, canal: acao === 'whatsapp' ? 'whatsapp' : 'app', motivo: `cuidado_${tipo}` });

    res.status(200).json({ success: true, enviado, itens: itens.filter((i) => i !== alvo) });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
