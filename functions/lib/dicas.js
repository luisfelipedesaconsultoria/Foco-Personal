// Dicas do personal: mensagens curtas que o personal escreve (ou escolhe entre as sugestões prontas) e o app entrega aos
// alunos nos dias que ele marcar, escolhendo a dica pelo nível e pelo objetivo de cada aluno.
//   - Uma dica sem nível e sem objetivo vale para todos; com nível e/ou objetivo, só chega a quem combina.
//   - Aluno sem nível ou sem objetivo na ficha só recebe as dicas que não pedem aquele dado.
//   - Em cada dia marcado o aluno recebe UMA dica: a que ele recebeu há mais tempo (ou nunca recebeu); entre as empatadas, a feita
//     sob medida para ele (com nível e/ou objetivo) vem antes da geral. Quando acaba o ciclo, recomeça.
//   - O aviso abre "Dicas do seu personal" (/aluno/dicas), onde o aluno lê todas as dicas que combinam com ele.
// Ligar o envio e escolher os dias é do personal (regra `dicas` em lib/automacoes.js; exceção por aluno em lib/regras.js).

const { MODELOS_EXTRA } = require('./dicasModelos');

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const OBJETIVOS = ['saude', 'hipertrofia', 'emagrecimento', 'forca', 'condicionamento'];
const CATEGORIAS = ['treino', 'alimentacao', 'recuperacao', 'motivacao', 'saude', 'rotina', 'comportamento', 'cardio'];
// Não há limite de quantidade de dicas por personal: quanto mais dicas, mais demora o ciclo a recomeçar.

const texto = (v, max) => String(v == null ? '' : v).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

// Confere o que o personal mandou. Devolve { valor } (campos prontos para gravar) ou { erro }.
function validarDica(body) {
  const b = body && typeof body === 'object' ? body : {};
  const titulo = texto(b.titulo, 200);
  const corpo = texto(b.corpo, 2000);
  if (!titulo || titulo.length > 80) return { erro: 'Dê um título de até 80 caracteres.' };
  if (!corpo || corpo.length > 600) return { erro: 'Escreva a dica com até 600 caracteres.' };
  const categoria = b.categoria === undefined || b.categoria === '' ? 'treino' : b.categoria;
  if (!CATEGORIAS.includes(categoria)) return { erro: 'Assunto inválido.' };
  const lista = (v, validos, nome) => {
    if (v === undefined || v === null) return { itens: [] };
    if (!Array.isArray(v) || v.some((x) => !validos.includes(x))) return { erro: `${nome} inválido.` };
    return { itens: validos.filter((x) => v.includes(x)) };
  };
  const niveis = lista(b.niveis, NIVEIS, 'Nível');
  if (niveis.erro) return { erro: niveis.erro };
  const objetivos = lista(b.objetivos, OBJETIVOS, 'Objetivo');
  if (objetivos.erro) return { erro: objetivos.erro };
  if (b.ativa !== undefined && typeof b.ativa !== 'boolean') return { erro: 'Informe ativa ou pausada.' };
  return { valor: { titulo, corpo, categoria, niveis: niveis.itens, objetivos: objetivos.itens, ...(b.ativa !== undefined ? { ativa: b.ativa } : {}) } };
}

// A dica combina com o aluno? Lista vazia = vale para todos; aluno sem o dado não entra em dica que pede aquele dado.
function chegaAoAluno(dica, aluno) {
  const niveis = (dica && dica.niveis) || [];
  const objetivos = (dica && dica.objetivos) || [];
  if (niveis.length && !niveis.includes(aluno && aluno.nivel)) return false;
  if (objetivos.length && !objetivos.includes(aluno && aluno.objetivo)) return false;
  return true;
}

// Quando cada dica foi avisada a este aluno (chave do envio = "AAAA-MM-DD|<id da dica>"): { id: 'AAAA-MM-DD' } com a mais recente.
function ultimosEnvios(envios) {
  const mapa = {};
  for (const e of envios || []) {
    const [dia, id] = String(e.chave || '').split('|');
    if (!dia || !id) continue;
    if (!mapa[id] || dia > mapa[id]) mapa[id] = dia;
  }
  return mapa;
}

// Quantos filtros a dica tem (nível e objetivo): quanto mais, mais sob medida.
const especificidade = (d) => ((d.niveis || []).length ? 1 : 0) + ((d.objetivos || []).length ? 1 : 0);

// A dica de hoje para o aluno: a ativa que combina e foi avisada há mais tempo (nunca avisada primeiro); empate: a mais sob medida, depois a mais antiga.
// Já recebeu uma hoje: nenhuma.
function proximaDica(dicas, aluno, envios, hoje) {
  const ultimo = ultimosEnvios(envios);
  if (Object.values(ultimo).includes(hoje)) return null;
  const candidatas = (dicas || []).filter((d) => d.ativa !== false && chegaAoAluno(d, aluno));
  candidatas.sort((a, b) => (ultimo[a.id] || '').localeCompare(ultimo[b.id] || '') || especificidade(b) - especificidade(a) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
  return candidatas[0] || null;
}

// O que o aluno lê em "Dicas do seu personal": só as ativas que combinam com ele; as já avisadas primeiro (a mais recente no topo),
// depois as demais da mais nova para a mais antiga.
function dicasDoAluno(dicas, aluno, envios) {
  const ultimo = ultimosEnvios(envios);
  return (dicas || [])
    .filter((d) => d.ativa !== false && chegaAoAluno(d, aluno))
    .map((d) => ({ id: d.id, titulo: d.titulo, corpo: d.corpo, categoria: d.categoria, enviadaEm: ultimo[d.id] || null, criada: d.created_at || '' }))
    .sort((a, b) => (b.enviadaEm || '').localeCompare(a.enviadaEm || '') || b.criada.localeCompare(a.criada))
    .map(({ criada, ...resto }) => resto);
}

// Para quantos alunos ativos cada dica chega (o personal vê isso ao escrever) e quantos ficam fora de dicas com filtro por falta de nível ou objetivo.
function alcance(dica, alunos) {
  return (alunos || []).filter((a) => chegaAoAluno(dica, a)).length;
}

// Frase curta para o push: o começo da dica, sem cortar palavra no meio.
function resumoCurto(corpo, max = 140) {
  const t = String(corpo || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max - 1);
  const ate = corte.lastIndexOf(' ');
  return `${(ate > 60 ? corte.slice(0, ate) : corte).replace(/[\s,.;:–-]+$/, '')}…`;
}

// Sugestões prontas: o personal toca em Adicionar e a dica passa a ser dele (pode editar). Textos gerais, sem prescrição individual.
const MODELOS_BASE = [
  { chave: 'agua', categoria: 'recuperacao', niveis: [], objetivos: [], titulo: 'Água ao longo do dia', corpo: 'Não espere sentir sede para beber água: comece o dia com um copo e leve uma garrafa para o treino. Xixi clarinho é um bom sinal de que você está bem hidratado(a).' },
  { chave: 'sono', categoria: 'recuperacao', niveis: [], objetivos: [], titulo: 'O sono faz parte do treino', corpo: 'É dormindo que o corpo repara o músculo e recarrega a energia do dia seguinte. Tente dormir e acordar em horários parecidos e deixe o celular longe da cama 30 minutos antes.' },
  { chave: 'checkin', categoria: 'motivacao', niveis: [], objetivos: [], titulo: 'Seu check-in me ajuda a ajustar o treino', corpo: 'Leva 15 segundos: energia, sono, humor e dor. Com ele eu sei quando aliviar ou apertar o seu treino. Toque em Check-in de hoje no seu Início.' },
  { chave: 'aquecimento', categoria: 'treino', niveis: [], objetivos: [], titulo: 'Aquecer leva 5 minutos e protege', corpo: 'Antes das séries pesadas, faça 5 minutos de movimento leve e uma ou duas séries com carga baixa do primeiro exercício. O corpo responde melhor e o risco de incômodo cai.' },
  { chave: 'medir', categoria: 'motivacao', niveis: [], objetivos: [], titulo: 'Meça para ver o progresso', corpo: 'O espelho do dia a dia esconde as mudanças. Registre sua avaliação no prazo: medidas, fotos e cargas mostram a evolução real na aba Evolução do app.' },
  { chave: 'dia-ruim', categoria: 'motivacao', niveis: [], objetivos: [], titulo: 'Dia ruim? Faça o mínimo', corpo: 'Sem energia hoje? Faça a versão de 20 minutos do treino ou só o aquecimento e o primeiro exercício. Manter o hábito vale mais do que a intensidade de um dia.' },
  { chave: 'pre-treino', categoria: 'alimentacao', niveis: [], objetivos: [], titulo: 'Comer antes de treinar', corpo: 'Muita gente rende mais com uma refeição leve 1 a 2 horas antes do treino (fruta, pão, iogurte). Teste o que cai melhor em você e me conte como foi.' },
  { chave: 'mobilidade', categoria: 'treino', niveis: [], objetivos: [], titulo: 'Mobilidade é investimento', corpo: 'Dez minutos de mobilidade duas a três vezes por semana melhoram a amplitude dos movimentos e deixam o treino mais seguro e confortável.' },

  { chave: 'ini-tecnica', categoria: 'treino', niveis: ['iniciante'], objetivos: [], titulo: 'Técnica antes de carga', corpo: 'Nas primeiras semanas o objetivo é aprender o movimento: carga leve, descida controlada e só aumente quando as últimas repetições saírem limpas. Ficou em dúvida? Grave um vídeo e envie pelo app.' },
  { chave: 'ini-constancia', categoria: 'motivacao', niveis: ['iniciante'], objetivos: [], titulo: 'Constância vale mais que intensidade', corpo: 'Três treinos simples por semana, todas as semanas, vencem um mês heroico seguido de pausa. O que importa agora é criar o hábito.' },
  { chave: 'ini-dor', categoria: 'saude', niveis: ['iniciante'], objetivos: [], titulo: 'Cansaço é normal; dor aguda, não', corpo: 'Músculo cansado e um pouco dolorido no dia seguinte é esperado no começo. Dor aguda, que piora ou aparece na articulação: pare o exercício e me avise pelo check-in do app.' },
  { chave: 'ini-descanso', categoria: 'recuperacao', niveis: ['iniciante'], objetivos: [], titulo: 'Respeite o descanso entre as séries', corpo: 'Descansar o tempo pedido no treino não é moleza: é o que deixa você repetir a carga com qualidade e aprender o movimento sem pressa.' },

  { chave: 'hiper-proteina', categoria: 'alimentacao', niveis: [], objetivos: ['hipertrofia'], titulo: 'Proteína nas refeições', corpo: 'Distribuir proteína ao longo do dia ajuda a recuperar e construir músculo: ovos, frango, peixe, carne magra, iogurte, queijo e leguminosas. A quantidade certa é individual: combine com seu nutricionista.' },
  { chave: 'hiper-progressao', categoria: 'treino', niveis: ['intermediario', 'avancado'], objetivos: ['hipertrofia'], titulo: 'Progressão é o motor do ganho', corpo: 'Quando todas as repetições saem com boa técnica, suba um pouco a carga no próximo treino. O app mostra a sugestão de aumento no seu treino: confie no processo.' },
  { chave: 'hiper-descanso', categoria: 'recuperacao', niveis: [], objetivos: ['hipertrofia'], titulo: 'Músculo cresce no descanso', corpo: 'O estímulo acontece no treino, mas o crescimento vem na recuperação. Respeite os dias de descanso e os intervalos entre as séries pedidos no seu programa.' },

  { chave: 'emag-passos', categoria: 'treino', niveis: [], objetivos: ['emagrecimento'], titulo: 'Movimento fora do treino também conta', corpo: 'Caminhar mais no dia, subir escadas e levantar a cada hora somam bastante ao longo da semana e ajudam no emagrecimento junto com o treino.' },
  { chave: 'emag-dieta', categoria: 'alimentacao', niveis: [], objetivos: ['emagrecimento'], titulo: 'Fuja das dietas radicais', corpo: 'Cortes drásticos derrubam energia, treino e constância. Pequenas trocas que você mantém (mais proteína e fibras, menos ultraprocessados e líquidos calóricos) funcionam melhor. Combine com seu nutricionista.' },
  { chave: 'emag-balanca', categoria: 'motivacao', niveis: [], objetivos: ['emagrecimento'], titulo: 'A balança não conta tudo', corpo: 'O peso oscila com água, sal e sono. Olhe também as medidas, as fotos e as cargas na aba Evolução do app: elas mostram o progresso de verdade.' },

  { chave: 'forca-descanso', categoria: 'treino', niveis: ['intermediario', 'avancado'], objetivos: ['forca'], titulo: 'Descanse entre as séries pesadas', corpo: 'Em exercícios de força, 2 a 4 minutos entre as séries pesadas deixam você repetir a carga com qualidade. Descanso curto demais derruba o rendimento.' },
  { chave: 'forca-video', categoria: 'treino', niveis: [], objetivos: ['forca'], titulo: 'Grave a sua série mais pesada', corpo: 'Um vídeo curto mostra detalhes que você não sente na hora. Envie pelo app: eu corrijo e você sobe a carga com segurança.' },
  { chave: 'avancado-leve', categoria: 'recuperacao', niveis: ['avancado'], objetivos: [], titulo: 'Semana leve também é treino', corpo: 'A cada 4 a 8 semanas, uma semana com menos volume ou carga deixa o corpo absorver o trabalho. O app já planeja essas semanas na sua periodização.' },

  { chave: 'cond-zonas', categoria: 'treino', niveis: [], objetivos: ['condicionamento'], titulo: 'Use o bracelete a seu favor', corpo: 'No cardio, deixe a maior parte do tempo numa zona confortável (dá para conversar) e reserve só alguns blocos para a intensidade alta. O bracelete mostra a zona em tempo real.' },

  { chave: 'saude-rotina', categoria: 'saude', niveis: [], objetivos: ['saude'], titulo: 'Saúde se constrói com rotina', corpo: 'Treinar duas a três vezes por semana, dormir bem e comer com variedade já mudam disposição, humor e saúde. O foco é continuar, não ser perfeito.' },
];

const MODELOS = [...MODELOS_BASE, ...MODELOS_EXTRA];

module.exports = { NIVEIS, OBJETIVOS, CATEGORIAS, MODELOS, validarDica, chegaAoAluno, ultimosEnvios, proximaDica, dicasDoAluno, alcance, resumoCurto };
