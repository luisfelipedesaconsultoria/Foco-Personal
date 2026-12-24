// Job diário: manda um push de lembrete aos alunos que sumiram, só dos
// treinadores que ligaram "lembretes automáticos" no perfil.
//
// Regras para não virar spam:
//   - aluno ativo, com push ativado e com treino atribuído;
//   - entre 3 e 14 dias sem atividade (depois disso o treinador resolve);
//   - no máximo um lembrete automático a cada 4 dias por aluno.

const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { ultimaAtividade, lerPaginas } = require('../lib/atividade');
const { webpushPara } = require('../lib/notificar');

// Tocar no lembrete abre o treino do aluno.
const DESTINO = '/aluno/treino';
const { trialVencido } = require('../lib/auth-server');

const DIA_MS = 24 * 60 * 60 * 1000;
const MIN_DIAS = 3;
const MAX_DIAS = 14;
const INTERVALO_DIAS = 4;
const TOKEN_INVALIDO = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

async function rodarLembretes() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { enviados: 0, motivo: 'Supabase não configurado' };

  const treinadores = await lerPaginas(() => supabase.from('treinadores').select('id, nome, plano, trial_termina_em, plano_ate, mensalidade').eq('lembretes_auto', true));
  let enviados = 0;

  for (const t of treinadores || []) {
    // Treinador com trial vencido está em modo só leitura: não dispara avisos.
    if (trialVencido(t)) continue;
    const alunos = await lerPaginas(() => supabase
      .from('alunos')
      .select('id, nome, push_token, created_at')
      .eq('treinador_id', t.id)
      .eq('status', 'ativo')
      .not('push_token', 'is', null));
    if (!alunos?.length) continue;

    const ids = alunos.map((a) => a.id);
    const { ultima, comTreino } = await ultimaAtividade(supabase, ids);

    const desde = new Date(Date.now() - INTERVALO_DIAS * DIA_MS).toISOString();
    const { data: recentes } = await supabase
      .from('notificacoes')
      .select('aluno_id')
      .eq('treinador_id', t.id)
      .eq('tipo', 'lembrete_auto')
      .gte('enviado_em', desde);
    const jaLembrados = new Set((recentes || []).map((n) => n.aluno_id));

    const alvos = alunos.filter((a) => {
      if (!comTreino.has(a.id) || jaLembrados.has(a.id)) return false;
      const ref = ultima[a.id] || new Date(a.created_at).getTime();
      const dias = Math.floor((Date.now() - ref) / DIA_MS);
      return dias >= MIN_DIAS && dias <= MAX_DIAS;
    });

    for (const aluno of alvos) {
      const nome = String(aluno.nome || '').split(' ')[0];
      const titulo = 'Bora treinar?';
      const corpo = `${nome}, faz uns dias que seu treino está parado. Dá só uma passada hoje — seu treinador está de olho no seu progresso.`;
      try {
        await admin.messaging().send({ notification: { title: titulo, body: corpo }, data: { para: 'aluno', destino: DESTINO }, webpush: webpushPara('aluno', DESTINO), token: aluno.push_token });
        await supabase.from('notificacoes').insert({ treinador_id: t.id, aluno_id: aluno.id, audience: aluno.nome, titulo, corpo, tipo: 'lembrete_auto', destino: DESTINO });
        enviados += 1;
      } catch (err) {
        if (TOKEN_INVALIDO.includes(err.code)) {
          await supabase.from('alunos').update({ push_token: null }).eq('id', aluno.id).eq('push_token', aluno.push_token);
        } else {
          console.error('Falha ao enviar lembrete', aluno.id, err.code || err.message);
        }
      }
    }
  }
  return { enviados };
}

module.exports = { rodarLembretes };
