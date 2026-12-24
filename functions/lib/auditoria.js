// Registro de ações da administração (tabela admin_auditoria): quem mexeu em quê e quando.
// Gravar o registro nunca atrapalha a ação principal: se falhar, só vai para o log do servidor.

// Tipos de ação (o app mostra o rótulo). Quem grava usa uma destas chaves.
const ACOES = {
  pagamento: 'Pagamento registrado',
  estorno: 'Pagamento estornado',
  plano: 'Plano alterado',
  mensalidade: 'Mensalidade alterada',
  trial: 'Teste estendido',
  pedido: 'Pedido de assinatura recusado',
  convite: 'Treinador cadastrado',
  link: 'Link de acesso gerado',
  config_pix: 'Chave Pix alterada',
  config_plano: 'Regras do plano alteradas',
  exclusao_pendente: 'Exclusão de conta com arquivo ou login pendente',
};

const LIMITE_PADRAO = 100;
const LIMITE_MAXIMO = 300;

async function registrarAuditoria(supabase, { acao, alvoId = null, alvoNome = null, resumo, detalhes = null, por = null }) {
  try {
    if (!ACOES[acao]) return;
    const { error } = await supabase.from('admin_auditoria').insert({
      acao,
      alvo_id: alvoId || null,
      alvo_nome: alvoNome ? String(alvoNome).slice(0, 120) : null,
      resumo: String(resumo || ACOES[acao]).slice(0, 300),
      detalhes: detalhes || null,
      por: por ? String(por).slice(0, 200) : null,
    });
    if (error) console.warn('Registro de ação não gravado:', error.message);
  } catch (err) {
    console.warn('Registro de ação não gravado:', err.message);
  }
}

// Últimas ações, da mais nova para a mais antiga. `acao` filtra por tipo; `alvoId`, por treinador.
async function listarAuditoria(supabase, { limite = LIMITE_PADRAO, acao = null, alvoId = null } = {}) {
  const n = Math.min(Math.max(parseInt(limite, 10) || LIMITE_PADRAO, 1), LIMITE_MAXIMO);
  let q = supabase.from('admin_auditoria').select('id, acao, alvo_id, alvo_nome, resumo, por, criado_em').order('criado_em', { ascending: false }).limit(n);
  if (acao && ACOES[acao]) q = q.eq('acao', acao);
  if (alvoId) q = q.eq('alvo_id', alvoId);
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map((l) => ({ id: l.id, acao: l.acao, rotulo: ACOES[l.acao] || l.acao, alvoId: l.alvo_id, alvoNome: l.alvo_nome, resumo: l.resumo, por: l.por, em: l.criado_em }));
}

module.exports = { registrarAuditoria, listarAuditoria, ACOES };
