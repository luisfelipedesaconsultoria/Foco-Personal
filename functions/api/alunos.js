// GET  /api/alunos — roster do treinador.
// POST /api/alunos?acao=status — o treinador marca um aluno seu como ativo ou
//      inativo (aluno inativo perde o acesso ao app e sai da contagem).
// POST /api/alunos?acao=atualizar — o treinador edita os dados de um aluno seu
//      (nome, telefone, tipo, modalidade, nível, idade, gênero).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');
const { ultimaAtividade } = require('../lib/atividade');

const MODALIDADES = ['musculacao', 'corrida', 'ambos'];
const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const GENEROS = ['masculino', 'feminino'];

// Monta só os campos enviados e válidos. Devolve { campos } ou { erro }.
function validarEdicao(body) {
  const campos = {};
  if (body.nome !== undefined) {
    const nome = String(body.nome).trim();
    if (!nome || nome.length > 120) return { erro: 'Nome inválido.' };
    campos.nome = nome;
  }
  if (body.telefone !== undefined) {
    const tel = String(body.telefone || '').trim();
    if (tel.length > 30) return { erro: 'Telefone inválido.' };
    campos.telefone = tel || null;
  }
  if (body.tipo !== undefined) {
    if (!['presencial', 'consultoria'].includes(body.tipo)) return { erro: 'Tipo de atendimento inválido.' };
    campos.tipo = body.tipo;
  }
  if (body.modalidade !== undefined) {
    if (body.modalidade && !MODALIDADES.includes(body.modalidade)) return { erro: 'Modalidade inválida.' };
    campos.modalidade = body.modalidade || null;
  }
  if (body.nivel !== undefined) {
    if (body.nivel && !NIVEIS.includes(body.nivel)) return { erro: 'Nível inválido.' };
    campos.nivel = body.nivel || null;
  }
  if (body.genero !== undefined) {
    if (body.genero && !GENEROS.includes(body.genero)) return { erro: 'Gênero inválido.' };
    campos.genero = body.genero || null;
  }
  if (body.metaSemanal !== undefined) {
    const meta = Math.round(Number(body.metaSemanal));
    if (!Number.isFinite(meta) || meta < 1 || meta > 7) return { erro: 'A meta semanal deve ficar entre 1 e 7 dias.' };
    campos.meta_semanal = meta;
  }
  if (body.idade !== undefined) {
    if (body.idade === null || body.idade === '') {
      campos.idade = null;
    } else {
      const idade = Math.round(Number(body.idade));
      if (!Number.isFinite(idade) || idade < 10 || idade > 100) return { erro: 'Idade deve estar entre 10 e 100.' };
      campos.idade = idade;
    }
  }
  return { campos };
}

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
    if (auth.role !== 'treinador') {
      res.status(403).json({ error: 'Só o treinador pode ver o roster' });
      return;
    }

    if (req.method === 'POST') {
      const { alunoId } = req.body || {};
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }

      if (req.query.acao === 'status') {
        const { status } = req.body || {};
        if (status !== 'ativo' && status !== 'inativo') {
          res.status(400).json({ error: "status deve ser 'ativo' ou 'inativo'" });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
        const { error } = await supabase.from('alunos').update({ status }).eq('id', alunoId).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      if (req.query.acao === 'atualizar') {
        const { campos, erro } = validarEdicao(req.body || {});
        if (erro) {
          res.status(400).json({ error: erro });
          return;
        }
        if (!Object.keys(campos).length) {
          res.status(400).json({ error: 'Nada para atualizar' });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
        const { error } = await supabase.from('alunos').update(campos).eq('id', alunoId).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      res.status(400).json({ error: 'acao inválida' });
      return;
    }

    const { data, error } = await supabase
      .from('alunos')
      .select('id, nome, email, telefone, tipo, status, idade, peso_kg, genero, modalidade, nivel, meta_semanal, push_token, foto_url')
      .eq('treinador_id', auth.treinadorId)
      .order('nome');
    if (error) throw error;

    // Última atividade de cada aluno (treino, cardio, check-in): alimenta "treinou há X dias" e os filtros.
    const lista = data || [];
    let atividade = { ultima: {}, comTreino: new Set() };
    try {
      atividade = await ultimaAtividade(supabase, lista.map((a) => a.id));
    } catch (err) {
      console.warn('Atividade dos alunos indisponível:', err.message);
    }
    const agora = Date.now();
    const DIA_MS = 24 * 60 * 60 * 1000;

    res.status(200).json({
      alunos: lista.map((a) => ({
        ultimaAtividadeEm: atividade.ultima[a.id] ? new Date(atividade.ultima[a.id]).toISOString() : null,
        diasSemTreinar: atividade.ultima[a.id] ? Math.floor((agora - atividade.ultima[a.id]) / DIA_MS) : null,
        comTreino: atividade.comTreino.has(a.id),
        id: a.id,
        nome: a.nome,
        fotoUrl: a.foto_url || null,
        email: a.email,
        telefone: a.telefone,
        tipo: a.tipo,
        status: a.status,
        idade: a.idade,
        pesoKg: a.peso_kg,
        genero: a.genero,
        modalidade: a.modalidade,
        nivel: a.nivel,
        metaSemanal: a.meta_semanal || 3,
        pushAtivo: !!a.push_token,
      })),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
