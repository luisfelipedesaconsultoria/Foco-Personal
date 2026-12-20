// Para onde cada aviso leva. O mesmo destino vale no sino do app e no push do celular.
// Só caminhos internos do papel certo são aceitos: nada de endereço externo vindo do banco.

// Chamado respondido pela administração: o aviso abre o chamado (o destino exato vem gravado no aviso).
const ALUNO = {
  avaliacao_pedida: '/aluno/avaliacao?aba=avaliacoes',
  cobranca: '/aluno/pagamentos',
  checkin: '/aluno/checkin',
  conquista: '/aluno/avaliacao',
  progresso: '/aluno/avaliacao?aba=progresso',
  combinados: '/aluno/perfil',
  chat_treinador: '/aluno/mensagens',
  relatorio: '/aluno/avaliacao?aba=relatorios',
  lembrete_auto: '/aluno/treino',
  treino: '/aluno/treino',
  aula: '/aluno/cardio',
  dica: '/aluno/dicas',
  diagnostico: '/aluno/diagnostico',
  testes_pedido: '/aluno/testes',
};

function destinoPadrao(papel, tipo, alunoId) {
  if (papel === 'aluno') return ALUNO[tipo] || '/aluno';
  switch (tipo) {
    case 'dor_relatada':
    case 'checkin_recebido':
    case 'avaliacao_recebida':
      return alunoId ? `/treinador/alunos/${alunoId}` : '/treinador/caixa';
    case 'aluno_faltou':
      return '/treinador/atencao';
    case 'aluno_cadastrou':
      return alunoId ? `/treinador/alunos/${alunoId}` : '/treinador/atencao';
    case 'diagnostico_respondido':
      return alunoId ? `/treinador/alunos/${alunoId}/gerar-plano?auto=1` : '/treinador/atencao';
    case 'diagnostico_atualizado':
      return alunoId ? `/treinador/alunos/${alunoId}/gerar-plano?editar=1` : '/treinador/atencao';
    case 'aluno_chegou':
      return alunoId ? `/treinador/atendimento/${alunoId}` : '/treinador/agenda';
    case 'cardio_extra':
    case 'aluno_treinou':
      return alunoId ? `/treinador/alunos/${alunoId}${tipo === 'cardio_extra' ? '?aba=cardio' : ''}` : '/treinador';
    case 'semana_aguardando':
      return alunoId ? `/treinador/alunos/${alunoId}?aba=cardio` : '/treinador';
    case 'mensagem_aluno':
      return '/treinador/caixa';
    case 'chat_aluno':
      return alunoId ? `/treinador/alunos/${alunoId}/mensagens` : '/treinador/caixa';
    case 'pagamento_recebido':
      return '/treinador/financeiro';
    case 'video_correcao':
      return '/treinador/videos';
    case 'assinatura':
      return '/treinador/plano';
    case 'assistente_feito':
      return '/treinador/preparado';
    case 'testes_feitos':
      return alunoId ? `/treinador/alunos/${alunoId}?aba=evolucao` : '/treinador/atencao';
    case 'suporte_resposta':
      return '/treinador/suporte';
    default:
      return '/treinador';
  }
}

const RAIZ = { aluno: '/aluno', treinador: '/treinador', admin: '/admin' };

// Devolve o caminho se for interno e do papel certo; senão null.
function destinoSeguro(papel, destino) {
  const raiz = RAIZ[papel];
  if (!raiz || typeof destino !== 'string') return null;
  if (destino.length > 200 || destino.includes('//') || destino.includes('..') || destino.includes('\\') || /[\s<>"']/.test(destino)) return null;
  if (destino === raiz || destino.startsWith(`${raiz}/`) || destino.startsWith(`${raiz}?`)) return destino;
  return null;
}

function resolverDestino(papel, n) {
  return destinoSeguro(papel, n.destino) || destinoPadrao(papel, n.tipo, n.aluno_id || n.alunoId);
}

module.exports = { destinoPadrao, destinoSeguro, resolverDestino };
