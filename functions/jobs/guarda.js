// Prazo de guarda dos vídeos de correção (rodado todo dia junto dos lembretes).
// O aluno envia um vídeo para o personal corrigir; depois do prazo que o personal escolheu em
// Regras e combinados (30, 60, 90 ou 180 dias, padrão 90), o arquivo é apagado do armazenamento.
// A correção continua: o comentário, o status e o tamanho ficam; só o caminho do arquivo some
// (`video_path` nulo com `video_bytes` preenchido = "vídeo apagado").
// Só os vídeos enviados pelo aluno entram aqui. Recados em vídeo do personal são dele e ele apaga quando quiser.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { lerPaginas } = require('../lib/atividade');
const { efetivas, PADRAO_GRUPOS } = require('../lib/regras');
const { registrarFalha } = require('../lib/falhas');

const DIA_MS = 24 * 3600 * 1000;
const LOTE = 200;

function arquivoDoStorage() {
  const admin = require('../lib/firebase-admin');
  const bucket = admin.storage().bucket(process.env.STORAGE_BUCKET || undefined);
  return async (caminho) => {
    try {
      await bucket.file(caminho).delete();
      return true;
    } catch (err) {
      // Já não existe: tudo certo, só falta limpar o registro.
      if (err && (err.code === 404 || /No such object|not found/i.test(String(err.message)))) return true;
      throw err;
    }
  };
}

// `apagar(caminho)` e `agora` entram de fora nos testes; em produção usam o Firebase Storage e o relógio.
async function apagarVideosAntigos({ supabase = getSupabaseAdmin(), apagar, agora = Date.now() } = {}) {
  if (!supabase) return { apagados: 0, motivo: 'Supabase não configurado' };
  const excluir = apagar || arquivoDoStorage();

  const treinadores = await lerPaginas(() => supabase.from('treinadores').select('id, regras'));

  let apagados = 0;
  let falhas = 0;
  const acumulando = [];
  for (const t of treinadores || []) {
    const dias = efetivas(t, { regras: {} }).guarda?.videosDias || PADRAO_GRUPOS.guarda.videosDias;
    const limite = new Date(agora - dias * DIA_MS).toISOString();
    const { data: antigos } = await supabase
      .from('revisoes_video')
      .select('id, video_path')
      .eq('treinador_id', t.id)
      .not('video_path', 'is', null)
      .lt('enviado_em', limite)
      .limit(LOTE);
    // Lote cheio: pode haver mais vencidos do que o dreno de hoje dá conta (a fila só cresce se isso se repetir).
    if ((antigos || []).length >= LOTE) acumulando.push(t.id);
    for (const r of antigos || []) {
      try {
        await excluir(r.video_path);
        const { error: erroAtualiza } = await supabase.from('revisoes_video').update({ video_path: null }).eq('id', r.id);
        if (erroAtualiza) throw erroAtualiza;
        apagados += 1;
      } catch (err) {
        // Um arquivo com problema não impede os outros; tenta de novo amanhã.
        falhas += 1;
        registrarFalha('exclusao-arquivo', err, { revisao: r.id });
      }
    }
  }
  return { apagados, falhas, acumulando: acumulando.length ? ['revisoes_video'] : [] };
}

module.exports = { apagarVideosAntigos };
