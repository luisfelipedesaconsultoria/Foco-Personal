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
const { lerPaginas } = require('../lib/atividade');

// Tabelas com dados do aluno (todas têm a coluna aluno_id). A chave é a tabela; o valor, a coluna que dá a ordem estável na leitura
// em páginas (tabela sem coluna id usa outra). O teste conferido contra o esquema de produção (test/exportar-dados.test.js)
// reprova se uma tabela com aluno_id não estiver aqui nem em EXCLUIDAS.
const TABELAS = {
  anamneses: 'id', periodos: 'id', avaliacoes: 'id', treinos_atribuidos: 'id', treino_registros: 'id', pagamentos: 'id', notificacoes: 'id',
  revisoes_video: 'id', recados_vistos: 'recado_id', foco_hr_sessions: 'id', notificacao_curtidas: 'notificacao_id', propostas_periodizacao: 'id',
  diagnosticos_aluno: 'aluno_id', checkins_diarios: 'id',
  mensagens: 'id', treino_sessoes: 'id', treino_feedbacks: 'id', revisoes_sessao: 'id', agenda: 'id', presencas: 'id', agenda_faltas: 'id',
  agenda_inscricoes: 'id', contatos: 'id', testes_pedidos: 'id', corrida_referencia: 'aluno_id', planos_corrida: 'id', corridas_registradas: 'id',
  recados_video: 'id', vendas_avulsas: 'id', automacao_envios: 'id', convites_aluno: 'id', avaliados: 'id', aluno_tipo_historico: 'id',
};
// Tabelas com aluno_id que ficam de fora da exportação, e por quê.
const EXCLUIDAS = {
  eventos: 'registro técnico de uso (tipo e data), sem conteúdo escrito pelo aluno',
};
// Arquivos (fotos de avaliação, vídeos de execução, foto de perfil, recados em vídeo) não vão dentro do JSON: o arquivo traz a lista de
// caminhos em "arquivos" e o aviso em "arquivosForaDoJson".
const OCULTOS = ['push_token', 'firebase_uid'];

function limpar(linha) {
  const copia = { ...linha };
  for (const c of OCULTOS) delete copia[c];
  return copia;
}

// Caminhos dos arquivos do aluno no armazenamento (fotos de avaliação e vídeos de recado), sem baixar nada.
function caminhosDeArquivos(dados) {
  const lista = [];
  for (const a of dados.avaliacoes || []) for (const f of Array.isArray(a.fotos) ? a.fotos : []) if (f && f.path) lista.push(f.path);
  for (const r of dados.recados_video || []) if (r.video_path) lista.push(r.video_path);
  for (const r of dados.revisoes_video || []) if (r.video_path) lista.push(r.video_path);
  return lista;
}

module.exports = Object.assign(async (req, res) => {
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
      // Cada tabela é lida inteira, em páginas. Se uma falhar, o arquivo diz quais ficaram de fora (nunca uma lista vazia calada).
      const incompleto = [];
      for (const [tabela, ordem] of Object.entries(TABELAS)) {
        try {
          const linhas = await lerPaginas(() => supabase.from(tabela).select('*').eq('aluno_id', auth.alunoId), { ordem });
          dados[tabela] = linhas.map(limpar);
        } catch (err) {
          console.error('Exportação: falha em', tabela, '-', err.message);
          incompleto.push(tabela);
        }
      }
      if (incompleto.length) dados.incompleto = incompleto;
      dados.arquivosForaDoJson = 'Fotos, vídeos e a foto de perfil ficam guardados como arquivos e não vêm neste JSON; peça-os ao seu personal ou ao suporte. Os caminhos estão em "arquivos".';
      dados.arquivos = caminhosDeArquivos(dados);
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
      const { pendencias } = await apagarAluno({ admin, supabase, aluno: { id: auth.alunoId, treinador_id: auth.treinadorId, firebase_uid: auth.uid } });
      await registrarEvento(supabase, 'conta_excluida', { treinadorId: auth.treinadorId });
      // pendencias: arquivos ou login que não saíram na hora; a administração recebe o aviso para apagar à mão.
      res.status(200).json({ success: true, pendencias: pendencias.length });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
}, { TABELAS, EXCLUIDAS });
