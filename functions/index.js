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
app.use(express.json({ limit: '100kb' }));
// Respostas da API são pessoais (saúde, pagamentos): nunca ficam em cache de
// navegador, CDN ou proxy.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

app.all('/api/me', require('./api/me'));
app.all('/api/alunos', require('./api/alunos'));
app.all('/api/alertas', require('./api/alertas'));
app.all('/api/config-treinador', require('./api/config-treinador'));
app.all('/api/assinatura', require('./api/assinatura'));
app.all('/api/resumo', require('./api/resumo'));
app.all('/api/checklist', require('./api/checklist'));
app.all('/api/anamnese', require('./api/anamnese'));
app.all('/api/periodos', require('./api/periodos'));
app.all('/api/checkin', require('./api/checkin'));
app.all('/api/pagamentos', require('./api/pagamentos'));
app.all('/api/hr-sessions', require('./api/hr-sessions'));
app.all('/api/notificacoes', require('./api/notificacoes/index'));
app.all('/api/notificacoes/curtir', require('./api/notificacoes/curtir'));
app.all('/api/invite-student', require('./api/invite-student'));
app.all('/api/save-push-token', require('./api/save-push-token'));
app.all('/api/send-notification', require('./api/send-notification'));
app.all('/api/exercicios', require('./api/exercicios'));
app.all('/api/treinos-templates', require('./api/treinos-templates'));
app.all('/api/treinos-atribuidos', require('./api/treinos-atribuidos'));
app.all('/api/revisoes-video', require('./api/revisoes-video'));
app.all('/api/propostas-periodizacao', require('./api/propostas-periodizacao'));
app.all('/api/admin/treinadores', require('./api/admin/treinadores'));
app.all('/api/admin/invite-treinador', require('./api/admin/invite-treinador'));

// Rota desconhecida e erros de parsing sempre em JSON (o front lê `error`).
app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: status === 400 ? 'Requisição inválida (JSON malformado).' : status === 413 ? 'Requisição grande demais.' : 'Erro interno.' });
});

exports.api = onRequest({ secrets: [supabaseServiceRoleKey], region: 'southamerica-east1' }, app);

// Lembretes automáticos: todo dia às 9h (Brasília), só para treinadores que ligaram a opção.
exports.lembretesDiarios = onSchedule(
  { schedule: '0 9 * * *', timeZone: 'America/Sao_Paulo', region: 'southamerica-east1', secrets: [supabaseServiceRoleKey] },
  async () => {
    const resultado = await require('./jobs/lembretes').rodarLembretes();
    console.log('lembretesDiarios', JSON.stringify(resultado));
  }
);
