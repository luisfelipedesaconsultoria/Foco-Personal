// O que o administrador da plataforma precisa ver de relance: quem pede ação e como está a carteira de treinadores.
// Função pura sobre a lista já montada em api/admin/treinadores.js.

const DIA_MS = 24 * 60 * 60 * 1000;

function painelAdmin(lista, agora = Date.now()) {
  const atencao = [];
  const nome = (t) => t.marca || t.nome || t.email || 'Treinador';
  for (const t of lista) {
    if (t.assinaturaSolicitadaEm) atencao.push({ tipo: 'pedido', peso: 0, id: t.id, nome: nome(t), texto: 'Pediu para assinar: confirme o pagamento e ative o plano' });
    else if (t.estado === 'vencido') atencao.push({ tipo: 'vencido', peso: 1, id: t.id, nome: nome(t), texto: 'Plano vencido, em modo somente leitura' });
    else if (t.estado === 'em_atraso') atencao.push({ tipo: 'atraso', peso: 2, id: t.id, nome: nome(t), texto: 'Mensalidade da plataforma em atraso (período de carência)' });
    else if (t.estado === 'trial_vencido') atencao.push({ tipo: 'trial_vencido', peso: 2, id: t.id, nome: nome(t), texto: t.totalAlunos ? `Teste acabou com ${t.totalAlunos} aluno(s) cadastrado(s): boa chance de converter` : 'Teste acabou sem usar: vale um contato' });
    else if (t.estado === 'trial' && t.diasRestantes != null && t.diasRestantes <= 3) atencao.push({ tipo: 'trial_acaba', peso: 3, id: t.id, nome: nome(t), texto: `Teste acaba em ${Math.max(0, t.diasRestantes)} dia(s)${t.totalAlunos ? `, já tem ${t.totalAlunos} aluno(s)` : ', sem alunos ainda'}` });
    const idadeDias = t.createdAt ? Math.floor((agora - new Date(t.createdAt).getTime()) / DIA_MS) : null;
    if ((t.estado === 'trial' || t.estado === 'ativo') && t.alunosAtivos === 0 && idadeDias != null && idadeDias >= 5) {
      atencao.push({ tipo: 'parado', peso: 4, id: t.id, nome: nome(t), texto: `Cadastrado há ${idadeDias} dias e ainda sem alunos ativos: ajude a começar` });
    }
  }
  atencao.sort((a, b) => a.peso - b.peso || String(a.nome).localeCompare(String(b.nome), 'pt-BR'));
  const pagantes = lista.filter((t) => t.estado === 'ativo' || t.estado === 'em_atraso');
  const jaTestaram = lista.filter((t) => t.plano === 'ativo' || t.estado === 'trial_vencido').length;
  return {
    atencao: atencao.slice(0, 30),
    novos7: lista.filter((t) => t.createdAt && agora - new Date(t.createdAt).getTime() <= 7 * DIA_MS).length,
    trialsExpirando: lista.filter((t) => t.estado === 'trial' && t.diasRestantes != null && t.diasRestantes <= 3).length,
    conversaoPct: jaTestaram ? Math.round((lista.filter((t) => t.plano === 'ativo').length / jaTestaram) * 100) : null,
    semAlunos: lista.filter((t) => (t.estado === 'trial' || t.estado === 'ativo') && t.alunosAtivos === 0).length,
    pagantes: pagantes.length,
  };
}

// Resumo do dia para a administração (push das 9h): o que vence, quem está devendo e quem pediu para assinar.
// itens: [{ estado, diasRestantes, pedido }] — um por treinador, com o estado de lib/planos.js. Sem nada a fazer devolve null.
function resumoDiarioAdmin(itens) {
  const lista = itens || [];
  const pedidos = lista.filter((t) => t.pedido).length;
  const vencendo = lista.filter((t) => t.estado === 'ativo' && t.diasRestantes != null && t.diasRestantes <= 3).length;
  const atraso = lista.filter((t) => t.estado === 'em_atraso' || t.estado === 'vencido').length;
  const testes = lista.filter((t) => t.estado === 'trial' && t.diasRestantes != null && t.diasRestantes <= 2).length;
  const partes = [];
  if (pedidos) partes.push(`${pedidos} pedido${pedidos === 1 ? '' : 's'} de assinatura`);
  if (atraso) partes.push(`${atraso} em atraso`);
  if (vencendo) partes.push(`${vencendo} vencendo em até 3 dias`);
  if (testes) partes.push(`${testes} teste${testes === 1 ? '' : 's'} acabando`);
  if (!partes.length) return null;
  return { titulo: 'Resumo da plataforma', corpo: `${partes.join(' · ')}.`, caminho: '/admin/faturamento' };
}

module.exports = { painelAdmin, resumoDiarioAdmin };
