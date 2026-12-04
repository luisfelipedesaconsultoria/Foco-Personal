// Automações de comunicação do personal: o que existe, o padrão de cada uma e os textos.
// A configuração fica em treinadores.automacoes (jsonb); o que falta usa o padrão daqui.
// Os "lembretes para quem sumiu" seguem na coluna lembretes_auto (job próprio, lembretes.js).

// Regras com liga/desliga. `padrao`: ligada ou não até o personal mexer.
const REGRAS = [
  { id: 'pagamento', nome: 'Lembretes de pagamento', descricao: 'Aviso 3 dias antes do vencimento, no dia, e 1 e 7 dias depois, enquanto a cobrança estiver pendente.', padrao: true },
  { id: 'treino', nome: 'Lembrete do treino', descricao: 'Aviso no dia em que o aluno ainda não treinou e não bateu a meta da semana (no máximo 3 por semana).', padrao: false },
  { id: 'bemestar', nome: 'Check-in de bem-estar', descricao: 'Toda segunda-feira pergunta como foi a semana: sono, energia e humor, em 3 toques.', padrao: false },
  { id: 'resumo', nome: 'Resumo da semana', descricao: 'Toda segunda-feira o aluno recebe quantos treinos fez, e você recebe o balanço dos seus alunos.', padrao: false },
  { id: 'avaliacao', nome: 'Avaliação periódica', descricao: 'Pede ao aluno a avaliação no intervalo que você definir na ficha dele (mensal, quinzenal...).', padrao: true },
];

// Textos padrão. Marcadores: {nome} (primeiro nome), {valor}, {data}, {dias}, {treinos}, {meta}, {treino}.
const TEXTOS = {
  pagamento_antes: { titulo: 'Mensalidade vence em breve', corpo: '{nome}, sua mensalidade de {valor} vence em {data}. Pague pelo Pix direto no app.' },
  pagamento_hoje: { titulo: 'Mensalidade vence hoje', corpo: '{nome}, sua mensalidade de {valor} vence hoje. Pague pelo Pix no app e avise que pagou.' },
  pagamento_atraso: { titulo: 'Mensalidade em atraso', corpo: '{nome}, sua mensalidade de {valor} venceu em {data}. Regularize pelo Pix no app para manter seu acesso.' },
  treino: { titulo: 'Hora do treino', corpo: '{nome}, hoje tem {treino}. Vamos manter a sequência?' },
  bemestar: { titulo: 'Como foi sua semana?', corpo: '{nome}, responda o check-in em 3 toques: sono, energia e humor.' },
  resumo: { titulo: 'Sua semana', corpo: '{nome}, semana passada você treinou {treinos} de {meta} dias. Vamos pra mais uma!' },
  avaliacao: { titulo: 'Hora de registrar sua avaliação', corpo: '{nome}, seu personal pediu uma nova avaliação para acompanhar sua evolução.' },
};

function configuracao(salva) {
  const s = salva && typeof salva === 'object' ? salva : {};
  const ativo = {};
  for (const r of REGRAS) ativo[r.id] = typeof s[r.id]?.ativo === 'boolean' ? s[r.id].ativo : r.padrao;
  const textos = {};
  for (const [k, padrao] of Object.entries(TEXTOS)) {
    const t = s.textos && s.textos[k];
    textos[k] = { titulo: typeof t?.titulo === 'string' && t.titulo.trim() ? t.titulo : padrao.titulo, corpo: typeof t?.corpo === 'string' && t.corpo.trim() ? t.corpo : padrao.corpo };
  }
  return { ativo, textos };
}

// Valida o que o personal mandou e devolve o jsonb a gravar (ou { erro }).
function validar(atual, body) {
  const novo = { ...(atual && typeof atual === 'object' ? atual : {}) };
  if (body.ativo !== undefined) {
    if (!body.ativo || typeof body.ativo !== 'object') return { erro: 'Formato inválido.' };
    for (const [id, v] of Object.entries(body.ativo)) {
      if (!REGRAS.some((r) => r.id === id) || typeof v !== 'boolean') return { erro: 'Automação inválida.' };
      novo[id] = { ...(novo[id] || {}), ativo: v };
    }
  }
  if (body.textos !== undefined) {
    if (!body.textos || typeof body.textos !== 'object') return { erro: 'Formato inválido.' };
    novo.textos = { ...(novo.textos || {}) };
    for (const [k, t] of Object.entries(body.textos)) {
      if (!TEXTOS[k]) return { erro: 'Texto inválido.' };
      if (t === null) {
        delete novo.textos[k];
        continue;
      }
      const titulo = String(t?.titulo || '').trim();
      const corpo = String(t?.corpo || '').trim();
      if (!titulo || !corpo || titulo.length > 80 || corpo.length > 300) return { erro: 'O título (até 80) e a mensagem (até 300 caracteres) são obrigatórios.' };
      novo.textos[k] = { titulo, corpo };
    }
  }
  return { valor: novo };
}

const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const formatarValor = (centavos) => (centavos == null ? 'a combinar' : (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const formatarData = (iso) => String(iso).slice(0, 10).split('-').reverse().join('/');

// Preenche os marcadores do texto.
function montar(texto, dados) {
  const v = {
    nome: primeiroNome(dados.nome),
    valor: formatarValor(dados.valor),
    data: dados.data ? formatarData(dados.data) : '',
    dias: dados.dias ?? '',
    treinos: dados.treinos ?? '',
    meta: dados.meta ?? '',
    treino: dados.treino || 'treino',
  };
  const trocar = (s) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  return { titulo: trocar(texto.titulo), corpo: trocar(texto.corpo) };
}

module.exports = { REGRAS, TEXTOS, configuracao, validar, montar, primeiroNome, formatarValor };
