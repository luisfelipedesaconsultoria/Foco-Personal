// Apaga um aluno de vez: arquivos no Storage, a ficha (as tabelas ligadas a ela saem em cascata) e o login.
// Usado pelo próprio aluno (LGPD, /api/conta?acao=excluir) e pelo personal (/api/alunos?acao=excluir).
//
// Ordem: arquivos → ficha → login. Falha em arquivo ou login não impede a exclusão dos dados (só é registrada);
// falha ao apagar a ficha para tudo e é devolvida a quem chamou. A ficha só sai se for do treinador informado.

const BUCKET = process.env.STORAGE_BUCKET || undefined;

// aluno: { id, treinador_id, firebase_uid }
async function apagarAluno({ admin, supabase, aluno }) {
  const uid = aluno.firebase_uid || null;

  // Fotos de avaliação: os arquivos listados nas avaliações (podem ter sido enviados pelo personal).
  try {
    const { data: avs } = await supabase.from('avaliacoes').select('fotos').eq('aluno_id', aluno.id);
    for (const a of avs || []) for (const f of Array.isArray(a.fotos) ? a.fotos : []) await admin.storage().bucket(BUCKET).file(f.path).delete().catch(() => {});
  } catch (err) {
    console.warn('Fotos de avaliação não apagadas:', err.message);
  }
  // Pastas do aluno (vídeos de execução, foto de perfil, fotos de evolução).
  if (uid) {
    for (const prefixo of [`videos/${uid}/`, `avatars/${uid}/`, `fotos/${uid}/`]) {
      try {
        await admin.storage().bucket(BUCKET).deleteFiles({ prefix: prefixo });
      } catch (err) {
        console.warn('Arquivos não apagados em', prefixo, err.message);
      }
    }
  }

  // As tabelas ligadas ao aluno saem em cascata.
  const { error } = await supabase.from('alunos').delete().eq('id', aluno.id).eq('treinador_id', aluno.treinador_id);
  if (error) throw error;

  // O login por último, e só se não for de um personal: libera o e-mail para um cadastro novo.
  if (uid) {
    try {
      const { data: dono } = await supabase.from('treinadores').select('id').eq('firebase_uid', uid).maybeSingle();
      if (!dono) await admin.auth().deleteUser(uid);
    } catch (err) {
      console.warn('Login não apagado:', err.code || err.message);
    }
  }
}

module.exports = { apagarAluno };
