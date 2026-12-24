// Cloud Function única (HTTPS, 2ª geração) que serve toda a API.
// O Firebase Hosting reescreve /api/** pra cá (ver firebase.json), então
// cada rota é montada com o mesmo caminho que o front-end já chama
// (src/lib/api.js segue usando `/api/...` sem nenhuma mudança).
//
// Cada arquivo em api/*.js exporta exatamente `(req, res) => {...}` — o
// mesmo formato que já usávamos nas Vercel Functions — então a lógica de
// cada endpoint foi só movida pra cá, sem reescrever nada por dentro.

const { onRequest } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { defineSecret } = require('firebase-functions/params');
const express = require('express');

const supabaseServiceRoleKey = defineSecret('SUPABASE_SERVICE_ROLE_KEY');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true); // atrás do Firebase Hosting/Google: req.ip é o do visitante

// Limite de requisições por minuto (por sessão e por IP; ver lib/limite-requisicoes.js). Só conta como logado quem passa na
// verificação do token: um texto inventado em Authorization cai no limite sem-login.
const { criarLimitador } = require('./lib/limite-requisicoes');
app.use('/api', criarLimitador({ verificar: async (token) => (await require('./lib/firebase-admin').auth().verifyIdToken(token)).uid }));

// Erros 5xx nunca devolvem a mensagem interna (nomes de tabela, detalhes do banco): ela vai
// para o log do servidor e o cliente recebe um texto genérico.
app.use('/api', (req, res, next) => {
  const enviar = res.json.bind(res);
  res.json = (corpo) => {
    if (res.statusCode >= 500 && corpo && corpo.error) {
      console.error('Erro interno em', req.method, req.path, '-', corpo.error);
      corpo = { error: 'Erro interno. Tente de novo em instantes.' };
    }
    return enviar(corpo);
  };
  next();
});

// O arquivo da corrida (FIT, GPX, TCX) vai em base64 e passa dos 100 kb: só esta rota aceita corpo maior (até ~9 MB, o teto das funções).
app.use('/api/corrida', express.json({ limit: '9mb' }));
app.use(express.json({ limit: '100kb' }));
// Respostas da API são pessoais (saúde, pagamentos): nunca ficam em cache de
// navegador, CDN ou proxy.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

app.all('/api/me', require('./api/me'));
app.all('/api/foto', require('./api/foto'));
app.all('/api/conta', require('./api/conta'));
app.all('/api/cadastro-treinador', require('./api/cadastro-treinador'));
app.all('/api/cadastro-aluno', require('./api/cadastro-aluno'));
app.all('/api/convites-aluno', require('./api/convites-aluno'));
app.all('/api/recados', require('./api/recados'));
app.all('/api/alunos', require('./api/alunos'));
app.all('/api/alertas', require('./api/alertas'));
app.all('/api/agenda', require('./api/agenda'));
app.all('/api/presenca', require('./api/presenca'));
app.all('/api/faltas', require('./api/faltas'));
app.all('/api/cuidados', require('./api/cuidados'));
app.all('/api/assistente', require('./api/assistente'));
app.all('/api/saude', require('./api/saude'));
app.all('/api/contatos', require('./api/contatos'));
app.all('/api/combinados', require('./api/combinados'));
app.all('/api/progresso', require('./api/progresso'));
app.all('/api/periodizacoes', require('./api/periodizacoes'));
app.all('/api/ajustes', require('./api/ajustes'));
app.all('/api/config-treinador', require('./api/config-treinador'));
app.all('/api/assinatura', require('./api/assinatura'));
app.all('/api/resumo', require('./api/resumo'));
app.all('/api/checklist', require('./api/checklist'));
app.all('/api/anamnese', require('./api/anamnese'));
app.all('/api/periodos', require('./api/periodos'));
app.all('/api/avaliacoes', require('./api/avaliacoes'));
app.all('/api/progressao', require('./api/progressao'));
app.all('/api/caixa', require('./api/caixa'));
app.all('/api/mensagem-aluno', require('./api/mensagem-aluno'));
app.all('/api/mensagens', require('./api/mensagens'));
app.all('/api/automacoes', require('./api/automacoes'));
app.all('/api/dicas', require('./api/dicas'));
app.all('/api/diagnostico', require('./api/diagnostico'));
app.all('/api/modelos-avaliacao', require('./api/modelos-avaliacao'));
app.all('/api/checkin', require('./api/checkin'));
app.all('/api/checkin-diario', require('./api/checkin-diario'));
app.all('/api/pagamentos', require('./api/pagamentos'));
app.all('/api/pagina-publica', require('./api/pagina-publica'));
app.all('/api/hr-sessions', require('./api/hr-sessions'));
app.all('/api/aulas', require('./api/aulas'));
app.all('/api/notificacoes', require('./api/notificacoes/index'));
app.all('/api/notificacoes/curtir', require('./api/notificacoes/curtir'));
app.all('/api/invite-student', require('./api/invite-student'));
app.all('/api/save-push-token', require('./api/save-push-token'));
app.all('/api/suporte', require('./api/suporte'));
app.all('/api/testes-pedidos', require('./api/testes-pedidos'));
app.all('/api/zonas-corrida', require('./api/zonas-corrida'));
app.all('/api/revisoes', require('./api/revisoes'));
app.all('/api/corrida', require('./api/corrida'));
app.all('/api/contabilidade', require('./api/contabilidade'));
app.all('/api/vendas', require('./api/vendas'));
app.all('/api/avaliados', require('./api/avaliados'));
app.all('/api/avaliacoes-avulsas', require('./api/avaliacoes-avulsas'));
app.all('/api/send-notification', require('./api/send-notification'));
app.all('/api/exercicios', require('./api/exercicios'));
app.all('/api/treinos-templates', require('./api/treinos-templates'));
app.all('/api/treinos-atribuidos', require('./api/treinos-atribuidos'));
app.all('/api/revisoes-video', require('./api/revisoes-video'));
app.all('/api/treino-sessoes', require('./api/treino-sessoes'));
app.all('/api/admin/treinadores', require('./api/admin/treinadores'));
app.all('/api/admin/config', require('./api/admin/config'));
app.all('/api/admin/financeiro', require('./api/admin/financeiro'));
app.all('/api/admin/auditoria', require('./api/admin/auditoria'));
app.all('/api/admin/invite-treinador', require('./api/admin/invite-treinador'));
app.all('/api/erro-cliente', require('./api/erro-cliente'));
app.all('/api/admin/erros', require('./api/admin/erros'));
app.all('/api/diagnostico-rede', require('./api/diagnostico-rede')); // TEMPORÁRIO: medir saltos para fixar trust proxy (ver o arquivo)

// Rota desconhecida e erros de parsing sempre em JSON (o front lê `error`).
app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: status === 400 ? 'Requisição inválida (JSON malformado).' : status === 413 ? 'Requisição grande demais.' : 'Erro interno.' });
});

// minInstances: 1 mantém uma instância sempre acordada: o primeiro toque do dia não espera a função "esquentar" (era a fonte dos
// avisos de erro e da tela carregando em camadas). Custo: uma instância pequena ligada o mês todo.
exports.api = onRequest({ secrets: [supabaseServiceRoleKey], region: 'southamerica-east1', minInstances: 1, maxInstances: 20 }, app);

// Lembrete de atendimento (aluno) e resumo da manhã (personal): a cada 15 minutos; o próprio job decide quem recebe.
// Os jobs rodam em outra instância: antes de tudo leem as regras do plano que o admin mudou (carência), para decidirem quem está só em consulta.
async function regrasDoPlano() {
  try {
    await require('./lib/config-plataforma').configPlano(require('./lib/supabase-admin').getSupabaseAdmin());
  } catch (e) {
    console.warn('Regras do plano indisponíveis:', e && e.message);
  }
}
exports.agendaPush = onSchedule(
  { schedule: 'every 15 minutes', timeZone: 'America/Sao_Paulo', region: 'southamerica-east1', secrets: [supabaseServiceRoleKey] },
  async () => {
    try {
      await regrasDoPlano();
      const r = await require('./jobs/agenda').rodarAgenda();
      if (r.lembretes || r.resumos) console.log('agendaPush', JSON.stringify(r));
    } catch (e) {
      await falhaDeJob('agendaPush', e);
    }
  }
);

// Lembretes automáticos: todo dia às 9h (Brasília), só para treinadores que ligaram a opção.
// Cada etapa é isolada: se uma falhar (rede, banco), o erro vai para o log e as seguintes do dia ainda rodam.
// Falha de job: log estruturado (procure "[FALHA_JOB]" nos logs), linha em erros_sistema e push para a administração.
async function falhaDeJob(nome, e) {
  console.error('[FALHA_JOB]', JSON.stringify({ job: nome, mensagem: e && e.message }));
  await require('./lib/erros').registrarErro(require('./lib/supabase-admin').getSupabaseAdmin(), { origem: 'job', area: nome, mensagem: (e && e.message) || 'falha sem mensagem', pilha: e && e.stack });
}
async function etapa(nome, executar) {
  try {
    const resultado = await executar();
    console.log(nome, JSON.stringify(resultado));
    // Falha parcial (arquivo que não apagou, tabela que não limpou) é erro com aviso à administração; acúmulo é só alerta no log.
    const sinais = require('./lib/falhas').sinaisDoJob(resultado);
    if (sinais.acumulando.length) console.warn('[ALERTA_JOB]', JSON.stringify({ job: nome, acumulando: sinais.acumulando }));
    if (sinais.falhas) await falhaDeJob(nome, new Error(`${sinais.falhas} item(ns) falharam nesta rodada`));
  } catch (e) {
    await falhaDeJob(nome, e);
  }
}
exports.lembretesDiarios = onSchedule(
  { schedule: '0 9 * * *', timeZone: 'America/Sao_Paulo', region: 'southamerica-east1', secrets: [supabaseServiceRoleKey] },
  async () => {
    await regrasDoPlano();
    await etapa('lembretesDiarios', () => require('./jobs/lembretes').rodarLembretes());
    await etapa('automacoesDiarias', () => require('./jobs/automacoes').rodarAutomacoes());
    await etapa('dicasDiarias', () => require('./jobs/dicas').rodarDicas());
    await etapa('assistenteDiario', () => require('./jobs/assistente').rodarAssistente());
    await etapa('aguardandoAprovacao', () => require('./jobs/aguardando').rodarAguardando());
    await etapa('lembretesDeTestes', () => require('./jobs/testes-pedidos').rodarLembretesDeTestes());
    await etapa('assinaturasDiarias', () => require('./jobs/assinaturas').avisarAssinaturas());
    await etapa('guardaVideos', () => require('./jobs/guarda').apagarVideosAntigos());
    await etapa('interessadosAntigos', () => require('./jobs/interessados').apagarInteressadosAntigos());
    // Por último: a limpeza só roda depois dos avisos e automações do dia.
    await etapa('retencao', () => require('./jobs/retencao').limparAntigos());
    await etapa('tentativasAntigas', () => require('./jobs/retencao').limparTentativas());
  }
);
