// Os jobs diários varrem todos os treinadores: acima de 1000 linhas o Supabase corta sem avisar, e os excedentes
// pararam de receber lembretes. A varredura lê em páginas (lerPaginas).
const test = require('node:test');
const assert = require('node:assert/strict');
const { criarBanco, cortarEm, estado, arquivos } = require('./_ambiente');
const { avisarAssinaturas } = require('../jobs/assinaturas');

const DIA = 24 * 3600 * 1000;

test('o 1001º treinador entra no job das 9h (assinaturas)', async () => {
  const treinadores = Array.from({ length: 1100 }, (_, i) => ({ id: `t${i}`, nome: `T${i}`, plano: 'ativo', plano_ate: new Date(Date.now() - 2 * DIA).toISOString(), mensalidade: 2990 }));
  estado.banco = cortarEm(criarBanco({ treinadores, alunos: [], admin_auditoria: [], plataforma_config: [], eventos: [], admin_aparelhos: [{ token: 'tok-admin', atualizado_em: '2026-01-01' }], automacao_envios: [], notificacoes: [] }));
  arquivos.pushes.length = 0;
  const r = await avisarAssinaturas({ supabase: estado.banco });
  assert.equal(r.avisos, 1100, 'todos os 1100 foram avisados, não só os 1000 primeiros');
  const doAdmin = arquivos.pushes.filter((p) => p.data && p.data.para === 'admin');
  assert.match(doAdmin[0].notification.body, /^1100 em atraso/);
});
