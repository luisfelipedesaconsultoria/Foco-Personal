// Assistente do personal: ações que o sistema deixa PRONTAS a partir do que o aluno já contou e fez, cada uma em um toque.
// O sistema prepara; quem decide é o personal. Troca de exercício, mudança de carga e decisão de saúde nunca saem daqui.
//   acolhimento  aluno novo (até 14 dias): plano dos primeiros dias + mensagem de boas-vindas
//   abandono     aluno recente que não começou ou está abaixo do ritmo combinado: mensagem de retomada, antes de virar "sumiu"
//   marco        a meta do diagnóstico chegou na metade, na reta final ou na última semana: mensagem de marco
//   agenda       aluno presencial sem horários fixos: encaixe nos horários livres que o próprio personal já usa
//   dicas        dica curta escolhida pelo que o aluno contou (sono curto, estresse alto, cuidados, começando agora)
//   renovar      o ciclo da periodização terminou: o próximo já abre montado (progride ou recomeça mais leve)
// Cada tipo é uma escolha do personal (regras `assistente`: perguntar, fazer sozinho ou desligado; padrão dele e exceção por aluno).
// "Fazer sozinho" só existe nas mensagens e dicas (comunicação de baixo risco); agenda e ciclo sempre esperam o toque.
// O que já foi enviado ou dispensado fica em automacao_envios (regra `assistente_<tipo>` / `assistente_dispensado`): sem migração.

const { efetivas } = require('./regras');
const { hojeBR, somarDias, diasEntre } = require('./agenda');
const { emLotes } = require('./atividade');
const { diasDeTreino } = require('./radar');
const { ciclosEncerrados } = require('./ciclo');
const { lerGuardado } = require('./diagnostico');
const { validarRotina, diaEHora, NOMES_DIA } = require('./rotina');
const { MODELOS } = require('./dicas');

const DIA_MS = 24 * 60 * 60 * 1000;
const TIPOS = ['acolhimento', 'abandono', 'marco', 'agenda', 'dicas', 'renovar'];
const AUTOMATICOS = ['acolhimento', 'abandono', 'marco', 'dicas'];
const TITULOS = { acolhimento: 'Acolher aluno novo', abandono: 'Risco de abandono', marco: 'Marco da meta', agenda: 'Encaixar na agenda', dicas: 'Dica pelo diagnóstico', renovar: 'Renovar o ciclo' };
const DIAS_ACOLHIMENTO = 14;
const DIAS_RECENTE = 75;
const DIAS_PARA_COMECAR = 4;
const DURACAO_MIN = 60;
const INTERVALO_DICA_DIAS = 7;

const primeiroNome = (nome) => String(nome || '').split(' ')[0];
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const verbo = (n) => (n === 1 ? 'Falta' : 'Faltam'); // "Falta 1 semana", "Faltam 3 semanas"
const dataBR = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// ---------- 1. Acolhimento ----------

// Plano dos primeiros dias, em frases curtas: o que o aluno contou define o tom (começo leve, cuidados, check-in).
function planoDeAcolhimento(r) {
  const plano = [];
  const leve = r.experiencia === 'nunca' || r.experiencia === 'ate6m' || r.situacao === 'parou_1_3m' || r.situacao === 'parou_3m_mais';
  plano.push(leve ? 'Primeira semana mais leve: aprender os movimentos, sem buscar carga.' : 'Primeira semana para reconhecer o ritmo e acertar as cargas.');
  plano.push('Pedir o check-in depois do 3º treino.');
  if ((r.cuidados && r.cuidados.length) || r.dorTexto) plano.push('Conferir os exercícios com o cuidado que ele informou.');
  if (r.dias) plano.push(`Combinar os ${r.dias} dias da semana que ele disse que consegue.`);
  return { plano, leve };
}

function itemAcolhimento({ aluno, respostas, hoje }) {
  const entrou = String(aluno.created_at || '').slice(0, 10);
  if (!entrou) return null;
  const dias = diasEntre(entrou, hoje);
  if (dias < 0 || dias > DIAS_ACOLHIMENTO) return null;
  const { plano, leve } = planoDeAcolhimento(respostas);
  const nome = primeiroNome(aluno.nome);
  const comeco = leve ? 'Nas primeiras semanas vamos com calma, no seu ritmo.' : 'Nas primeiras semanas vamos acertar o ritmo e as cargas juntos.';
  return {
    tipo: 'acolhimento',
    chave: 'boas-vindas',
    detalhe: `Entrou ${dias === 0 ? 'hoje' : `há ${plural(dias, 'dia', 'dias')}`}${respostas.dias ? ` · quer treinar ${respostas.dias}× por semana` : ''}`,
    plano,
    mensagem: `Oi, ${nome}! Boas-vindas! ${comeco} Depois do seu 3º treino eu te peço um check-in rápido. Se sentir dor ou tiver dúvida, me avisa pelo app.`,
    tituloAoAluno: 'Boas-vindas!',
    caminho: '/aluno',
  };
}

// ---------- 2. Risco de abandono ----------

// dias: Set de 'AAAA-MM-DD' em que o aluno treinou (últimos 28 dias).
function itemAbandono({ aluno, respostas, dias, temTreino, hoje }) {
  const entrou = String(aluno.created_at || '').slice(0, 10);
  if (!entrou || !temTreino) return null;
  const idade = diasEntre(entrou, hoje);
  if (idade < DIAS_PARA_COMECAR || idade > DIAS_RECENTE) return null;
  const treinados = [...dias].sort();
  const nome = primeiroNome(aluno.nome);
  if (!treinados.length) {
    // Quem treinou antes da janela de 28 dias e sumiu já aparece em "Sumiu" na Atenção; aqui só quem nunca treinou nesse período e é novo.
    if (idade > 28) return null;
    return {
      tipo: 'abandono',
      chave: 'nao-comecou',
      detalhe: `Entrou há ${plural(idade, 'dia', 'dias')} e ainda não fez o primeiro treino`,
      mensagem: `Oi, ${nome}! Ainda não vi o seu primeiro treino no app. Posso te ajudar a começar? Se preferir, deixo a primeira semana mais leve e mais curta.`,
      tituloAoAluno: 'Posso te ajudar a começar?',
      caminho: '/aluno/treino',
    };
  }
  const ultimo = treinados[treinados.length - 1];
  const parado = diasEntre(ultimo, hoje);
  if (idade < 14 || parado >= 7) return null; // parado há 7 dias ou mais já é o sinal "Sumiu"
  const porSemana = Number(respostas.dias) || Number(aluno.meta_semanal) || 3;
  const previstos = porSemana * 2;
  const corte = somarDias(hoje, -13);
  const feitos = treinados.filter((d) => d >= corte).length;
  if (feitos * 2 > previstos) return null; // fez mais da metade do combinado
  return {
    tipo: 'abandono',
    chave: `ritmo|${ultimo}`,
    detalhe: `${plural(feitos, 'treino', 'treinos')} nas últimas 2 semanas, de ${previstos} combinados · entrou há ${plural(idade, 'dia', 'dias')}`,
    mensagem: `Oi, ${nome}! Percebi que o seu começo ficou mais devagar do que combinamos (${feitos} de ${previstos} treinos nas últimas 2 semanas). Quer que eu deixe o treino mais curto ou mude os dias para ficar fácil de encaixar?`,
    tituloAoAluno: 'Vamos ajustar o seu ritmo?',
    caminho: '/aluno/treino',
  };
}

// ---------- 3. Marcos da meta ----------

function itemMarco({ aluno, respostas, inicio, hoje }) {
  const meta = respostas.metaData;
  if (!meta || !inicio) return null;
  const total = diasEntre(inicio, meta);
  const faltam = diasEntre(hoje, meta);
  if (total < 21 || faltam < 0) return null;
  const passou = total - faltam;
  const nome = primeiroNome(aluno.nome);
  const alvo = respostas.metaTexto ? `“${respostas.metaTexto}”` : `a meta de ${dataBR(meta)}`;
  const sem = Math.max(1, Math.round(faltam / 7));
  let marco = null;
  if (faltam <= 7) marco = { id: 'ultima', texto: `Última semana até ${alvo}. Vamos fechar com força e sem pressa: me conta como você está.`, detalhe: faltam === 0 ? 'A meta é hoje' : `${verbo(faltam)} ${plural(faltam, 'dia', 'dias')} para a meta` };
  else if (faltam <= 28) marco = { id: 'reta', texto: `${verbo(sem)} cerca de ${plural(sem, 'semana', 'semanas')} para ${alvo}. É a reta final: vale uma reavaliação para ver o quanto você já avançou?`, detalhe: `Reta final: ${verbo(sem).toLowerCase()} ${plural(sem, 'semana', 'semanas')} para a meta` };
  else if (passou * 2 >= total) marco = { id: 'meio', texto: `Você já passou da metade do caminho até ${alvo}! ${verbo(sem)} cerca de ${plural(sem, 'semana', 'semanas')}. Vamos manter o ritmo?`, detalhe: `Metade do caminho (${Math.round((passou / total) * 100)}%) · meta em ${dataBR(meta)}` };
  if (!marco) return null;
  return {
    tipo: 'marco',
    chave: `${marco.id}|${meta}`,
    detalhe: marco.detalhe,
    mensagem: `Oi, ${nome}! ${marco.texto}`,
    tituloAoAluno: marco.id === 'meio' ? 'Metade do caminho!' : marco.id === 'reta' ? 'Reta final da sua meta' : 'Última semana da meta',
    caminho: '/aluno/avaliacao?aba=progresso',
    link: marco.id === 'meio' ? null : { rotulo: 'Reavaliar', caminho: `/treinador/alunos/${aluno.id}` },
  };
}

// ---------- 4. Dicas pelo diagnóstico ----------

// O que o aluno contou escolhe as dicas (textos gerais já existentes em lib/dicas.js, sem prescrição individual), da mais relevante para a menos.
function chavesDeDica(r) {
  const chaves = [];
  if (r.sono === 'menos6') chaves.push(['sono', 'dorme menos de 6 h por noite']);
  if (r.estresse === 'alto') chaves.push(['dia-ruim', 'está com o estresse alto']);
  if ((r.cuidados && r.cuidados.length) || r.dorTexto) chaves.push(['aquecimento', 'tem um cuidado ou dor informados']);
  if (r.experiencia === 'nunca' || r.experiencia === 'ate6m') chaves.push(['ini-tecnica', 'está começando']);
  if (r.situacao === 'parou_1_3m' || r.situacao === 'parou_3m_mais') chaves.push(['ini-constancia', 'está voltando de uma pausa']);
  return chaves;
}

function itemDica({ aluno, respostas, enviadas }) {
  const nome = primeiroNome(aluno.nome);
  for (const [chave, motivo] of chavesDeDica(respostas)) {
    if (enviadas.has(chave)) continue;
    const modelo = MODELOS.find((m) => m.chave === chave);
    if (!modelo) continue;
    return {
      tipo: 'dicas',
      chave,
      detalhe: `${nome} ${motivo}: dica “${modelo.titulo}”`,
      mensagem: modelo.corpo,
      tituloAoAluno: modelo.titulo,
      caminho: '/aluno/dicas',
      notificacao: 'dica',
    };
  }
  return null;
}

// ---------- 5. Encaixe na agenda ----------

const minutosDe = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const horaDe = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// linhas: atendimentos da agenda do personal (repete 'semanal' vale toda semana; os demais, só na data). Devolve a grade semanal ocupada.
function gradeOcupada(linhas, hoje, agora) {
  const grade = [];
  const fim = Date.parse(`${somarDias(hoje, 7)}T00:00:00-03:00`);
  for (const l of linhas) {
    if (l.status === 'cancelado' || !l.inicio) continue;
    const semanal = l.repete === 'semanal';
    if (semanal && l.ate && String(l.ate).slice(0, 10) < hoje) continue;
    const t = Date.parse(l.inicio);
    if (!semanal && (t < agora - DIA_MS || t >= fim)) continue;
    const { dia, hora } = diaEHora(l.inicio);
    grade.push({ dia, ini: minutosDe(hora), fim: minutosDe(hora) + (Number(l.duracao_min) || DURACAO_MIN), semanal });
  }
  return grade;
}

// Escolhe `n` horários livres nos horários em que o personal já atende (o que ele mais usa vem primeiro), em dias diferentes e,
// quando dá, não colados. Sem agenda semanal para servir de modelo, não propõe nada.
function propostaDeAgenda({ n, linhas, hoje, agora = Date.now() }) {
  const grade = gradeOcupada(linhas, hoje, agora);
  const usados = new Map();
  for (const g of grade) if (g.semanal) usados.set(g.ini, (usados.get(g.ini) || 0) + 1);
  const horas = [...usados.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([h]) => h);
  if (!horas.length || !(n >= 1)) return [];
  const livre = (dia, ini) => !grade.some((g) => g.dia === dia && ini < g.fim && g.ini < ini + DURACAO_MIN);
  const cargaDoDia = (dia) => grade.filter((g) => g.dia === dia).length;
  const candidatos = [];
  for (let dia = 1; dia <= 6; dia += 1) for (const ini of horas) if (livre(dia, ini)) candidatos.push({ dia, ini });
  const escolhidos = [];
  const dadas = new Set();
  const colado = (dia) => [...dadas].some((d) => Math.abs(d - dia) === 1);
  for (const rodada of [true, false]) {
    while (escolhidos.length < n) {
      const opcoes = candidatos.filter((c) => !dadas.has(c.dia) && (!rodada || !colado(c.dia)));
      if (!opcoes.length) break;
      opcoes.sort((a, b) => horas.indexOf(a.ini) - horas.indexOf(b.ini) || cargaDoDia(a.dia) - cargaDoDia(b.dia) || a.dia - b.dia);
      escolhidos.push(opcoes[0]);
      dadas.add(opcoes[0].dia);
    }
  }
  if (escolhidos.length < n) return [];
  return escolhidos.sort((a, b) => a.dia - b.dia).map((c) => ({ dia: c.dia, hora: horaDe(c.ini) }));
}

const textoProposta = (p) => p.map((r) => `${NOMES_DIA[r.dia]} ${r.hora.replace(':00', 'h').replace(':', 'h')}`).join(' · ');

function itemAgenda({ aluno, respostas, linhas, hoje, agora }) {
  if (aluno.tipo !== 'presencial') return null;
  if (Array.isArray(aluno.rotina) && aluno.rotina.length) return null;
  const n = Number(respostas.dias);
  if (!(n >= 1)) return null;
  const proposta = propostaDeAgenda({ n, linhas, hoje, agora });
  if (!proposta.length) return null;
  return {
    tipo: 'agenda',
    chave: proposta.map((p) => `${p.dia}@${p.hora}`).join(','),
    detalhe: `Quer treinar ${n}× por semana e ainda não tem horário fixo`,
    proposta,
    resumoProposta: textoProposta(proposta),
    mensagem: `Oi, ${primeiroNome(aluno.nome)}! Combinei os seus horários de treino: ${textoProposta(proposta)}. Eles já estão na sua agenda. Se algum não servir, me fala que a gente troca.`,
    tituloAoAluno: 'Seus horários de treino',
    caminho: '/aluno',
  };
}

// ---------- 6. Renovar o ciclo ----------

function itemRenovar({ aluno, ciclo }) {
  return {
    tipo: 'renovar',
    chave: `ciclo|${ciclo.semanasTotais}|${ciclo.semanasDepois}`.slice(0, 40),
    detalhe: `Ciclo de ${ciclo.semanasTotais} semanas terminou · aderência de ${ciclo.aderencia}% · ${ciclo.decisao === 'progredir' ? 'o próximo pode progredir' : 'sugiro recomeçar mais leve'}`,
    link: { rotulo: 'Renovar o ciclo', caminho: `/treinador/alunos/${aluno.id}/gerar-plano?renovar=1` },
  };
}

// ---------- Carregar tudo ----------

const regraDe = (tipo) => `assistente_${tipo}`;

// Tabela sem coluna id (o diagnóstico tem uma linha por aluno): lê em partes pequenas, sem paginar por id.
async function porAluno(supabase, tabela, colunas, ids) {
  const partes = [];
  for (let i = 0; i < ids.length; i += 200) partes.push(ids.slice(i, i + 200));
  const respostas = await Promise.all(partes.map((lote) => supabase.from(tabela).select(colunas).in('aluno_id', lote)));
  const linhas = [];
  for (const r of respostas) {
    if (r.error) throw r.error;
    linhas.push(...(r.data || []));
  }
  return linhas;
}

// Itens em aberto do personal. `alunos`: ativos com id, nome, telefone, status, tipo, push_token, regras, created_at, rotina, meta_semanal.
// Devolve também `modos` por aluno e tipo, para quem executa sozinho.
async function preparar(supabase, { treinador, alunos, agora = Date.now() }) {
  const ativos = alunos.filter((a) => a.status === 'ativo');
  if (!ativos.length) return { itens: [], feitos7d: 0 };
  const hoje = hojeBR(agora);
  const ef = new Map(ativos.map((a) => [a.id, efetivas(treinador, a).assistente]));
  const quer = (a, tipo) => ef.get(a.id)[tipo] !== 'desligado';
  const ids = ativos.map((a) => a.id);

  const [diags, feitos, treinos] = await Promise.all([
    porAluno(supabase, 'diagnosticos_aluno', 'aluno_id, respostas, respondido_em', ids),
    supabase.from('automacao_envios').select('aluno_id, regra, chave, enviado_em').eq('treinador_id', treinador.id).in('regra', [...TIPOS.map(regraDe), 'assistente_dispensado']),
    emLotes(ids, (lote) => supabase.from('treinos_atribuidos').select('id, aluno_id').in('aluno_id', lote)),
  ]);
  if (feitos.error) throw feitos.error;
  const respostasDe = new Map(diags.map((d) => [d.aluno_id, d]));
  const comTreino = new Set(treinos.map((t) => t.aluno_id));
  const ja = new Set();
  const dicasEnviadas = new Map();
  const ultimaDica = new Map(); // uma dica por semana por aluno: o assistente não vira spam
  let feitos7d = 0;
  for (const f of feitos.data || []) {
    const tipo = f.regra === 'assistente_dispensado' ? String(f.chave).split('|')[0] : f.regra.replace('assistente_', '');
    const chave = f.regra === 'assistente_dispensado' ? String(f.chave).split('|').slice(1).join('|') : f.chave;
    ja.add(`${tipo}|${f.aluno_id}|${chave}`);
    if (tipo === 'dicas') {
      dicasEnviadas.set(f.aluno_id, (dicasEnviadas.get(f.aluno_id) || new Set()).add(chave));
      if (f.regra !== 'assistente_dispensado') ultimaDica.set(f.aluno_id, Math.max(ultimaDica.get(f.aluno_id) || 0, Date.parse(f.enviado_em) || 0));
    }
    if (f.regra !== 'assistente_dispensado' && Date.parse(f.enviado_em) >= agora - 7 * DIA_MS) feitos7d += 1;
  }
  const pendente = (tipo, alunoId, chave) => !ja.has(`${tipo}|${alunoId}|${chave}`);

  const itens = [];
  const juntar = (a, base) => {
    if (!base || !pendente(base.tipo, a.id, base.chave)) return;
    itens.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone || null, pushAtivo: !!a.push_token, titulo: TITULOS[base.tipo], modo: ef.get(a.id)[base.tipo], ...base });
  };
  const respostas = (a) => (respostasDe.has(a.id) ? lerGuardado(respostasDe.get(a.id).respostas) : {});

  for (const a of ativos) {
    if (quer(a, 'acolhimento')) juntar(a, itemAcolhimento({ aluno: a, respostas: respostas(a), hoje }));
    if (quer(a, 'marco') && respostasDe.has(a.id)) {
      const inicio = String(respostasDe.get(a.id).respondido_em || a.created_at || '').slice(0, 10);
      juntar(a, itemMarco({ aluno: a, respostas: respostas(a), inicio, hoje }));
    }
    if (quer(a, 'dicas') && respostasDe.has(a.id) && agora - (ultimaDica.get(a.id) || 0) >= INTERVALO_DICA_DIAS * DIA_MS) juntar(a, itemDica({ aluno: a, respostas: respostas(a), enviadas: dicasEnviadas.get(a.id) || new Set() }));
  }

  const querAbandono = ativos.filter((a) => quer(a, 'abandono'));
  if (querAbandono.length) {
    const dias = await diasDeTreino(supabase, querAbandono.map((a) => a.id), agora, 28);
    for (const a of querAbandono) juntar(a, itemAbandono({ aluno: a, respostas: respostas(a), dias: dias.get(a.id) || new Set(), temTreino: comTreino.has(a.id), hoje }));
  }

  const querAgenda = ativos.filter((a) => quer(a, 'agenda') && a.tipo === 'presencial' && !(Array.isArray(a.rotina) && a.rotina.length) && respostas(a).dias);
  if (querAgenda.length) {
    const [fixas, avulsas] = await Promise.all([
      supabase.from('agenda').select('id, inicio, duracao_min, repete, ate, status').eq('treinador_id', treinador.id).eq('repete', 'semanal'),
      supabase.from('agenda').select('id, inicio, duracao_min, repete, ate, status').eq('treinador_id', treinador.id).gte('inicio', new Date(agora - DIA_MS).toISOString()),
    ]);
    if (fixas.error) throw fixas.error;
    if (avulsas.error) throw avulsas.error;
    const linhas = [...new Map([...(fixas.data || []), ...(avulsas.data || [])].map((l) => [l.id, l])).values()];
    for (const a of querAgenda) juntar(a, itemAgenda({ aluno: a, respostas: respostas(a), linhas, hoje, agora }));
  }

  const querCiclo = ativos.filter((a) => quer(a, 'renovar'));
  if (querCiclo.length) {
    const encerrados = await ciclosEncerrados(supabase, { alunos: querCiclo.map((a) => ({ id: a.id, minimo: efetivas(treinador, a).atencao.cicloAderencia })), agora });
    const porId = new Map(querCiclo.map((a) => [a.id, a]));
    for (const c of encerrados) juntar(porId.get(c.alunoId), itemRenovar({ aluno: porId.get(c.alunoId), ciclo: c }));
  }

  const ordem = Object.fromEntries(TIPOS.map((t, i) => [t, i]));
  const prioridade = { abandono: 0, renovar: 1, marco: 2, acolhimento: 3, agenda: 4, dicas: 5 };
  itens.sort((x, y) => prioridade[x.tipo] - prioridade[y.tipo] || String(x.nome).localeCompare(String(y.nome), 'pt-BR') || ordem[x.tipo] - ordem[y.tipo]);
  return { itens, feitos7d };
}

// Tudo do personal de uma vez: lê as regras e os alunos ativos e devolve o que está pronto.
async function carregar(supabase, treinadorId, agora = Date.now()) {
  const { data: treinador } = await supabase.from('treinadores').select('id, regras, automacoes, tolerancia_atraso_dias, gamificacao').eq('id', treinadorId).maybeSingle();
  const { data: alunos, error } = await supabase
    .from('alunos')
    .select('id, nome, telefone, status, tipo, push_token, regras, created_at, rotina, meta_semanal')
    .eq('treinador_id', treinadorId)
    .eq('status', 'ativo');
  if (error) throw error;
  const lista = alunos || [];
  return { alunos: lista, ...(await preparar(supabase, { treinador: treinador || { id: treinadorId }, alunos: lista, agora })) };
}

// ---------- Executar ----------

// Grava que a ação foi tratada (enviada ou dispensada). Repetido não duplica.
async function registrar(supabase, { treinadorId, alunoId, tipo, chave, dispensado = false, agora = Date.now() }) {
  const linha = dispensado ? { regra: 'assistente_dispensado', chave: `${tipo}|${chave}` } : { regra: regraDe(tipo), chave };
  const { error } = await supabase.from('automacao_envios').insert({ treinador_id: treinadorId, aluno_id: alunoId, ...linha, enviado_em: new Date(agora).toISOString() });
  if (error && !/duplicate|unique/i.test(error.message || '')) throw error;
}

// Aplica o encaixe: grava a rotina do aluno e a agenda do personal acompanha (mesmo caminho do cadastro da rotina).
async function aplicarAgenda(supabase, { treinadorId, aluno, proposta, agora }) {
  const v = validarRotina(proposta, { presencial: true });
  if (v.erro) {
    const err = new Error(v.erro);
    err.status = 400;
    throw err;
  }
  const { error } = await supabase.from('alunos').update({ rotina: v.rotina, meta_semanal: v.rotina.length }).eq('id', aluno.id).eq('treinador_id', treinadorId);
  if (error) throw error;
  const { sincronizarRotina } = require('./rotina');
  await sincronizarRotina(supabase, { treinadorId, alunoId: aluno.id, nome: aluno.nome, tipo: 'presencial', rotina: v.rotina, agora });
}

// Executa o item no app: avisa o aluno (e, no encaixe, grava os horários antes). Devolve { enviado } (push chegou ao aparelho).
async function executar(supabase, { treinadorId, item, aluno, agora = Date.now() }) {
  const { notificarAluno } = require('./notificar');
  if (item.tipo === 'agenda') await aplicarAgenda(supabase, { treinadorId, aluno, proposta: item.proposta, agora });
  const r = await notificarAluno(supabase, { treinadorId, alunoId: item.alunoId, titulo: item.tituloAoAluno, corpo: item.mensagem, tipo: item.notificacao || 'cuidado', caminho: item.caminho });
  await registrar(supabase, { treinadorId, alunoId: item.alunoId, tipo: item.tipo, chave: item.chave, agora });
  return { enviado: !!r.enviado };
}

module.exports = {
  TIPOS, AUTOMATICOS, TITULOS, DIAS_ACOLHIMENTO,
  itemAcolhimento, itemAbandono, itemMarco, itemDica, itemAgenda, itemRenovar, propostaDeAgenda, planoDeAcolhimento, chavesDeDica,
  preparar, carregar, executar, registrar,
};
