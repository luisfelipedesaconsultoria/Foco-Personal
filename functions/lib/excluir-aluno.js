// Apaga um aluno de vez: arquivos no Storage, a ficha (as tabelas ligadas a ela saem em cascata) e o login.
// Quando um arquivo ou o login não sai, a exclusão dos dados segue e a falha vai para o Registro da administração (ação
// "exclusao_pendente", só com os caminhos, sem dado pessoal) para alguém apagar à mão. O aluno nunca vê um sucesso mudo.
// Usado pelo próprio aluno (LGPD, /api/conta?acao=excluir) e pelo personal (/api/alunos?acao=excluir).
//
// Ordem: arquivos → ficha → login. Falha em arquivo ou login não impede a exclusão dos dados (só é registrada);
// falha ao apagar a ficha para tudo e é devolvida a quem chamou. A ficha só sai se for do treinador informado.

const { registrarAuditoria } = require('./auditoria');

const BUCKET = process.env.STORAGE_BUCKET || undefined;

// aluno: { id, treinador_id, firebase_uid }
async function apagarAluno({ admin, supabase, aluno }) {
  const uid = aluno.firebase_uid || null;
  const pendencias = []; // caminhos de arquivo (ou "login") que não foi possível apagar
  const apagarArquivo = async (caminho) => {
    try {
      await admin.storage().bucket(BUCKET).file(caminho).delete({ ignoreNotFound: true });
    } catch (err) {
      pendencias.push(caminho);
    }
  };

  // Fotos de avaliação: os arquivos listados nas avaliações (podem ter sido enviados pelo personal).
  try {
    const { data: avs } = await supabase.from('avaliacoes').select('fotos').eq('aluno_id', aluno.id);
    for (const a of avs || []) for (const f of Array.isArray(a.fotos) ? a.fotos : []) if (f && f.path) await apagarArquivo(f.path);
  } catch (err) {
    console.warn('Fotos de avaliação não apagadas:', err.message);
    pendencias.push('fotos de avaliação (lista não lida)');
  }
  // Vídeos de recado do personal para este aluno (recados/<uid do personal>/...) e vídeos de correção: ficam fora das pastas do
  // aluno, então o caminho é lido antes da exclusão da ficha (que apaga as linhas em cascata).
  for (const tabela of ['recados_video', 'revisoes_video']) {
    try {
      const { data: videos } = await supabase.from(tabela).select('video_path').eq('aluno_id', aluno.id);
      for (const v of videos || []) if (v.video_path) await apagarArquivo(v.video_path);
    } catch (err) {
      console.warn('Vídeos não apagados em', tabela, err.message);
      pendencias.push(`vídeos de ${tabela} (lista não lida)`);
    }
  }
  // Pastas do aluno (vídeos de execução, foto de perfil, fotos de evolução).
  if (uid) {
    for (const prefixo of [`videos/${uid}/`, `avatars/${uid}/`, `fotos/${uid}/`]) {
      try {
        await admin.storage().bucket(BUCKET).deleteFiles({ prefix: prefixo });
      } catch (err) {
        console.warn('Arquivos não apagados em', prefixo, err.message);
        pendencias.push(prefixo);
      }
    }
  }

  // Ficha de avaliado e convite ligados ao aluno guardam nome, telefone e e-mail e a chave estrangeira é "set null": não saem em cascata.
  // Decisão do dono (23/12/2026): APAGAR, sem anonimizar. Falha aqui para a exclusão, para não deixar dado pessoal para trás.
  for (const tabela of ['avaliados', 'convites_aluno']) {
    const { error: erroTabela } = await supabase.from(tabela).delete().eq('aluno_id', aluno.id).eq('treinador_id', aluno.treinador_id);
    if (erroTabela) throw erroTabela;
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
      pendencias.push('login (Firebase Auth)');
    }
  }

  if (pendencias.length) {
    await registrarAuditoria(supabase, { acao: 'exclusao_pendente', alvoId: aluno.treinador_id, resumo: `Exclusão de aluno deixou ${pendencias.length} item(ns) para apagar à mão`, detalhes: { pendencias } });
  }
  return { pendencias };
}

module.exports = { apagarAluno };
