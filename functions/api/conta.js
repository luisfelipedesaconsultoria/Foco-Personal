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

const BUCKET = process.env.STORAGE_BUCKET || undefined;

// Tabelas com dados do aluno (todas têm a coluna aluno_id).
const TABELAS = ['anamneses', 'periodos', 'avaliacoes', 'treinos_atribuidos', 'treino_registros', 'pagamentos', 'notificacoes', 'revisoes_video', 'recados_vistos', 'foco_hr_sessions', 'notificacao_curtidas', 'propostas_periodizacao'];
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
      // Arquivos do aluno no Storage (vídeos de execução e foto). Se falhar, a exclusão dos dados segue.
      // Fotos de avaliação: apaga os arquivos listados nas avaliações (podem ter sido enviados pelo treinador) e a pasta do aluno.
      try {
        const { data: avs } = await supabase.from('avaliacoes').select('fotos').eq('aluno_id', auth.alunoId);
        for (const a of avs || []) for (const f of Array.isArray(a.fotos) ? a.fotos : []) await admin.storage().bucket(BUCKET).file(f.path).delete().catch(() => {});
      } catch (err) {
        console.warn('Fotos de avaliação não apagadas:', err.message);
      }
      for (const prefixo of [`videos/${auth.uid}/`, `avatars/${auth.uid}/`, `fotos/${auth.uid}/`]) {
        try {
          await admin.storage().bucket(BUCKET).deleteFiles({ prefix: prefixo });
        } catch (err) {
          console.warn('Arquivos não apagados em', prefixo, err.message);
        }
      }
      // As tabelas ligadas ao aluno saem em cascata.
      const { error } = await supabase.from('alunos').delete().eq('id', auth.alunoId).eq('treinador_id', auth.treinadorId);
      if (error) throw error;
      await registrarEvento(supabase, 'conta_excluida', { treinadorId: auth.treinadorId });
      try {
        await admin.auth().deleteUser(auth.uid);
      } catch (err) {
        console.warn('Login não apagado:', err.code || err.message);
      }
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
