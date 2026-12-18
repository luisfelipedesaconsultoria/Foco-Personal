// Direitos do titular dos dados (LGPD), pelo próprio aluno:
//
// GET  /api/conta?acao=exportar — devolve tudo que o app guarda sobre o aluno, em JSON.
// POST /api/conta?acao=excluir  — apaga a conta e os dados ({ confirmar: 'EXCLUIR' }): perfil, avaliações,
//                                 treinos, registros, cobranças, vídeos enviados, foto e o acesso (login).
//
// Treinador e administrador não excluem a conta por aqui (apagaria os dados de todos os alunos
// do treinador): o pedido é feito ao administrador da plataforma.

const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { registrarEvento } = require('../lib/eventos');

const { apagarAluno } = require('../lib/excluir-aluno');

// Tabelas com dados do aluno (todas têm a coluna aluno_id).
const TABELAS = ['anamneses', 'periodos', 'avaliacoes', 'treinos_atribuidos', 'treino_registros', 'pagamentos', 'notificacoes', 'revisoes_video', 'recados_vistos', 'foco_hr_sessions', 'notificacao_curtidas', 'propostas_periodizacao', 'diagnosticos_aluno', 'checkins_diarios'];
// Campos internos que não fazem sentido para o titular.
const OCULTOS = ['push_token', 'firebase_uid'];

function limpar(linha) {
  const copia = { ...linha };
  for (const c of OCULTOS) delete copia[c];
  return copia;
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }

  try {
    // Quem se cadastrou sozinho e espera a aprovação também pode exportar e apagar os próprios dados (LGPD).
    const auth = await verifyRequestAuth(req, supabase, { permitirAguardando: true });
    requireRole(auth, 'aluno');
    const acao = req.query.acao;

    if (req.method === 'GET' && acao === 'exportar') {
      const { data: aluno, error } = await supabase.from('alunos').select('*').eq('id', auth.alunoId).maybeSingle();
      if (error) throw error;
      const dados = { geradoEm: new Date().toISOString(), aluno: aluno ? limpar(aluno) : null };
      for (const tabela of TABELAS) {
        try {
          const { data } = await supabase.from(tabela).select('*').eq('aluno_id', auth.alunoId);
          dados[tabela] = (data || []).map(limpar);
        } catch (err) {
          dados[tabela] = [];
        }
      }
      await registrarEvento(supabase, 'dados_exportados', { treinadorId: auth.treinadorId, alunoId: auth.alunoId });
      res.status(200).json(dados);
      return;
    }

    if (req.method === 'POST' && acao === 'excluir') {
      if ((req.body || {}).confirmar !== 'EXCLUIR') {
        res.status(400).json({ error: 'Para excluir, confirme digitando EXCLUIR.' });
        return;
      }
      // Arquivos, ficha (as tabelas ligadas saem em cascata) e login. Falha em arquivo ou login não impede a exclusão dos dados.
      await apagarAluno({ admin, supabase, aluno: { id: auth.alunoId, treinador_id: auth.treinadorId, firebase_uid: auth.uid } });
      await registrarEvento(supabase, 'conta_excluida', { treinadorId: auth.treinadorId });
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
