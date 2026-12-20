// Tabelas de referência dos testes físicos: o resultado do aluno é colocado numa faixa PUBLICADA, por idade e sexo.
// Regra de ouro: só entra aqui o que tem tabela oficial publicada e o protocolo do teste do app é o mesmo da tabela.
// Nada de faixa inventada: teste sem tabela oficial (prancha, saltos, 1RM, sprints...) só é comparado com o próprio aluno.
//
// Tabelas incluídas (conferidas em mais de uma fonte; ver `fonte` e `citacao` de cada uma):
//   · Teste de Cooper de 12 minutos  (Cooper, 1968): distância por sexo e idade, adultos de 20 anos ou mais.
//   · Flexão de braço (padrão, na ponta dos pés), homens de 20 a 69 anos: CSEP-PATH / ACSM (Payne et al., 2000).
//     A tabela das mulheres vale para a flexão com os joelhos apoiados, que não é a do app: elas ficam sem classificação.
//   · Sentar e levantar da cadeira em 30 s, 60 a 94 anos: corte de "abaixo da média" do CDC (STEADI, 2017).
// Ficaram de fora por falta de tabela que sirva ao protocolo do app: sentar e alcançar (depende da caixa usada), 6 minutos
// de caminhada (a equação precisa da altura/IMC, que não está no cadastro), alcance atrás das costas (a tabela mede sobreposição).

const { idadeAtual } = require('./idade');
const { efetivas } = require('./regras');

const SEXOS = ['masculino', 'feminino'];
const num = (n) => Number(n).toLocaleString('pt-BR');

// Faixas por limites inferiores. `topoEstrito`: a faixa mais alta é "acima de" (Cooper); senão é "a partir de".
function porLimites({ rotulos, limites, unidade, topoEstrito }) {
  const [r0, r1, r2, r3, r4] = rotulos;
  const [a, b, c, d] = limites;
  const u = unidade ? ` ${unidade}` : '';
  const faixas = [
    { rotulo: r0, de: null, ate: a, texto: `menos de ${num(a)}${u}` },
    { rotulo: r1, de: a, ate: b, texto: `${num(a)} a ${num(b - 1)}${u}` },
    { rotulo: r2, de: b, ate: c, texto: `${num(b)} a ${num(c - 1)}${u}` },
    topoEstrito ? { rotulo: r3, de: c, ate: d + 1, texto: `${num(c)} a ${num(d)}${u}` } : { rotulo: r3, de: c, ate: d, texto: `${num(c)} a ${num(d - 1)}${u}` },
    topoEstrito ? { rotulo: r4, de: d + 1, ate: null, texto: `mais de ${num(d)}${u}` } : { rotulo: r4, de: d, ate: null, texto: `${num(d)}${u} ou mais` },
  ];
  return faixas;
}

const nivelDe = (faixas, valor) => faixas.findIndex((f) => (f.de === null || valor >= f.de) && (f.ate === null || valor < f.ate));

// ---------- Cooper 12 min (metros) ----------
const COOPER_ROTULOS = ['Fraco', 'Abaixo da média', 'Média', 'Acima da média', 'Excelente'];
// [menor que (fraco), abaixo da média a partir de, média a partir de, acima da média a partir de, excelente: mais que]
const COOPER = {
  masculino: [
    { de: 20, ate: 29, limites: [1600, 2200, 2400, 2800] },
    { de: 30, ate: 39, limites: [1500, 1900, 2300, 2700] },
    { de: 40, ate: 49, limites: [1400, 1700, 2100, 2500] },
    { de: 50, ate: 200, limites: [1300, 1600, 2000, 2400], rotuloIdade: '50 anos ou mais' },
  ],
  feminino: [
    { de: 20, ate: 29, limites: [1500, 1800, 2200, 2700] },
    { de: 30, ate: 39, limites: [1400, 1700, 2000, 2500] },
    { de: 40, ate: 49, limites: [1200, 1500, 1900, 2300] },
    { de: 50, ate: 200, limites: [1100, 1400, 1700, 2200], rotuloIdade: '50 anos ou mais' },
  ],
};

// ---------- Flexão de braço, homens (repetições) ----------
const FLEXAO_ROTULOS = ['Precisa melhorar', 'Razoável', 'Bom', 'Muito bom', 'Excelente'];
const FLEXAO_HOMENS = [
  { de: 20, ate: 29, limites: [17, 22, 29, 36] },
  { de: 30, ate: 39, limites: [12, 17, 22, 30] },
  { de: 40, ate: 49, limites: [10, 13, 17, 25] },
  { de: 50, ate: 59, limites: [7, 10, 13, 21] },
  { de: 60, ate: 69, limites: [5, 8, 11, 18] },
];

// ---------- Sentar e levantar da cadeira em 30 s (CDC): abaixo da média = menos que o corte ----------
const CADEIRA = [
  { de: 60, ate: 64, masculino: 14, feminino: 12 },
  { de: 65, ate: 69, masculino: 12, feminino: 11 },
  { de: 70, ate: 74, masculino: 12, feminino: 10 },
  { de: 75, ate: 79, masculino: 11, feminino: 10 },
  { de: 80, ate: 84, masculino: 10, feminino: 9 },
  { de: 85, ate: 89, masculino: 8, feminino: 8 },
  { de: 90, ate: 94, masculino: 7, feminino: 4 },
];

const NOME_SEXO = { masculino: 'homens', feminino: 'mulheres' };

// Preensão manual (EWGSOP2): abaixo disso é baixa força muscular, em kg.
const PREENSAO = { masculino: 27, feminino: 16 };

// Corte de um limite só (sim ou não): usado pelos testes de risco de queda e de força do idoso.
function corte({ risco, rotuloRisco, rotuloOk, texto, grupo, aviso }) {
  return { tipo: 'corte', rotulo: risco ? rotuloRisco : rotuloOk, nivel: risco ? 1 : 3, faixaTexto: texto, grupo, aviso };
}
const faixaEtaria = (g) => g.rotuloIdade || `${g.de} a ${g.ate} anos`;

const FONTES = {
  cooper: {
    fonte: 'Teste de Cooper de 12 minutos',
    citacao: 'Cooper KH. A means of assessing maximal oxygen uptake. JAMA 1968;203:201-204 (faixas por idade e sexo, como publicadas para o teste).',
  },
  flexao: {
    fonte: 'CSEP-PATH / ACSM',
    citacao: 'Canadian Society for Exercise Physiology (CSEP-PATH), a partir de Payne et al. Can J Appl Physiol 2000;25:430-442, reproduzida nas diretrizes do ACSM. Flexão padrão para homens.',
  },
  cadeira: {
    fonte: 'CDC · STEADI',
    citacao: 'CDC, STEADI: 30-Second Chair Stand (2017), a partir de Rikli & Jones. A tabela só define o corte de "abaixo da média" (risco de queda).',
  },
  steadi_tug: {
    fonte: 'CDC · STEADI',
    citacao: 'CDC, STEADI: Timed Up & Go (TUG), 2017, a partir de Podsiadlo & Richardson. J Am Geriatr Soc 1991;39:142-148. Adultos mais velhos que levam 12 segundos ou mais têm risco de queda.',
  },
  steadi_equilibrio: {
    fonte: 'CDC · STEADI',
    citacao: 'CDC, STEADI: 4-Stage Balance Test, 2017. Quem não consegue segurar a posição tandem (um pé na frente do outro) por 10 segundos tem risco aumentado de queda.',
  },
  ewgsop2_cadeira: {
    fonte: 'EWGSOP2 (2019)',
    citacao: 'Cruz-Jentoft AJ et al. Sarcopenia: revised European consensus on definition and diagnosis (EWGSOP2). Age Ageing 2019;48:16-31. Mais de 15 segundos para 5 levantadas da cadeira indica baixa força muscular.',
  },
  ewgsop2_marcha: {
    fonte: 'EWGSOP2 (2019)',
    citacao: 'Cruz-Jentoft AJ et al. EWGSOP2. Age Ageing 2019;48:16-31. Velocidade de marcha de 0,8 m/s ou menos indica desempenho físico baixo (4 m, passo habitual).',
  },
  ewgsop2_preensao: {
    fonte: 'EWGSOP2 (2019)',
    citacao: 'Cruz-Jentoft AJ et al. EWGSOP2. Age Ageing 2019;48:16-31. Preensão manual abaixo de 27 kg (homens) e 16 kg (mulheres) indica baixa força muscular.',
  },
};

// Os testes que têm tabela: nome do catálogo (src/lib/testes.js) -> como classificar.
const TABELAS = {
  'Teste de Cooper: corrida de 12 minutos (metros)': {
    ...FONTES.cooper,
    unidade: 'm',
    classificar(valor, { sexo, idade }) {
      if (!SEXOS.includes(sexo)) return { motivo: 'Informe o sexo do aluno no cadastro para comparar com a tabela.' };
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      const g = COOPER[sexo].find((x) => idade >= x.de && idade <= x.ate);
      if (!g) return { motivo: 'A tabela do Cooper adotada vale para adultos de 20 anos ou mais.' };
      const faixas = porLimites({ rotulos: COOPER_ROTULOS, limites: g.limites, unidade: 'm', topoEstrito: true });
      return { tipo: 'faixa', faixas, nivel: nivelDe(faixas, valor), grupo: `${NOME_SEXO[sexo]} de ${faixaEtaria(g)}` };
    },
  },
  'Flexão de braço': {
    ...FONTES.flexao,
    unidade: 'reps',
    classificar(valor, { sexo, idade }) {
      if (sexo === 'feminino') return { motivo: 'A tabela oficial das mulheres é da flexão com os joelhos apoiados, diferente da flexão completa do app. Sem classificação.' };
      if (sexo !== 'masculino') return { motivo: 'Informe o sexo do aluno no cadastro para comparar com a tabela.' };
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      const g = FLEXAO_HOMENS.find((x) => idade >= x.de && idade <= x.ate);
      if (!g) return { motivo: 'A tabela vale para homens de 20 a 69 anos.' };
      const faixas = porLimites({ rotulos: FLEXAO_ROTULOS, limites: g.limites, unidade: 'reps', topoEstrito: false });
      return { tipo: 'faixa', faixas, nivel: nivelDe(faixas, valor), grupo: `homens de ${faixaEtaria(g)}` };
    },
  },
  'Sentar e levantar da cadeira (30 s)': {
    ...FONTES.cadeira,
    unidade: 'reps',
    classificar(valor, { sexo, idade }) {
      if (!SEXOS.includes(sexo)) return { motivo: 'Informe o sexo do aluno no cadastro para comparar com a tabela.' };
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      const g = CADEIRA.find((x) => idade >= x.de && idade <= x.ate);
      if (!g) return { motivo: 'A tabela do CDC vale para pessoas de 60 a 94 anos.' };
      const corte = g[sexo];
      const abaixo = valor < corte;
      return {
        tipo: 'corte',
        abaixo,
        corte,
        rotulo: abaixo ? 'Abaixo da média' : 'Na média ou acima',
        nivel: abaixo ? 1 : 3,
        faixaTexto: `abaixo da média: menos de ${corte} repetições`,
        grupo: `${NOME_SEXO[sexo]} de ${faixaEtaria(g)}`,
        aviso: abaixo ? 'Abaixo da média para a idade indica risco de queda.' : null,
      };
    },
  },
  'Timed Up and Go (segundos)': {
    ...FONTES.steadi_tug,
    unidade: 's',
    classificar(valor, { idade }) {
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      if (idade < 65) return { motivo: 'O corte do CDC vale para pessoas de 65 anos ou mais.' };
      const risco = valor >= 12;
      return corte({ risco, rotuloRisco: 'Risco de queda', rotuloOk: 'Abaixo do corte de risco', texto: '12 segundos ou mais indica risco de queda', grupo: 'pessoas de 65 anos ou mais', aviso: risco ? '12 segundos ou mais indica risco de queda.' : null });
    },
  },
  'Equilíbrio em 4 estágios (CDC STEADI)': {
    ...FONTES.steadi_equilibrio,
    unidade: 'estágios',
    classificar(valor, { idade }) {
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      if (idade < 65) return { motivo: 'O corte do CDC vale para pessoas de 65 anos ou mais.' };
      const risco = valor < 3;
      return corte({ risco, rotuloRisco: 'Risco de queda', rotuloOk: 'Segurou a posição tandem', texto: 'completar a posição tandem (3 estágios) por 10 segundos', grupo: 'pessoas de 65 anos ou mais', aviso: risco ? 'Não segurar a posição tandem por 10 segundos indica risco aumentado de queda.' : null });
    },
  },
  'Sentar e levantar 5 vezes (segundos)': {
    ...FONTES.ewgsop2_cadeira,
    unidade: 's',
    classificar(valor, { idade }) {
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      if (idade < 60) return { motivo: 'O corte do EWGSOP2 vale para pessoas de 60 anos ou mais.' };
      const risco = valor > 15;
      return corte({ risco, rotuloRisco: 'Baixa força muscular', rotuloOk: 'Dentro do esperado', texto: 'mais de 15 segundos indica baixa força muscular', grupo: 'pessoas de 60 anos ou mais', aviso: risco ? 'Mais de 15 segundos para 5 levantadas indica baixa força muscular.' : null });
    },
  },
  'Velocidade de marcha de 4 m (segundos)': {
    ...FONTES.ewgsop2_marcha,
    unidade: 's',
    classificar(valor, { idade }) {
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      if (idade < 60) return { motivo: 'O corte do EWGSOP2 vale para pessoas de 60 anos ou mais.' };
      const risco = 4 / valor <= 0.8;
      return corte({ risco, rotuloRisco: 'Desempenho físico baixo', rotuloOk: 'Acima do corte', texto: 'velocidade de 0,8 m/s ou menos (5 segundos ou mais nos 4 m)', grupo: 'pessoas de 60 anos ou mais', aviso: risco ? 'Velocidade de 0,8 m/s ou menos indica desempenho físico baixo.' : null });
    },
  },
  'Força de preensão manual (dinamômetro)': {
    ...FONTES.ewgsop2_preensao,
    unidade: 'kg',
    classificar(valor, { sexo, idade }) {
      if (!SEXOS.includes(sexo)) return { motivo: 'Informe o sexo do aluno no cadastro para comparar com a tabela.' };
      if (!Number.isFinite(idade)) return { motivo: 'Informe a data de nascimento do aluno para comparar com a tabela.' };
      if (idade < 60) return { motivo: 'O corte do EWGSOP2 vale para pessoas de 60 anos ou mais.' };
      const limite = PREENSAO[sexo];
      const risco = valor < limite;
      return corte({ risco, rotuloRisco: 'Baixa força muscular', rotuloOk: 'Acima do corte', texto: `abaixo de ${limite} kg indica baixa força muscular`, grupo: `${NOME_SEXO[sexo]} de 60 anos ou mais`, aviso: risco ? `Abaixo de ${limite} kg indica baixa força muscular.` : null });
    },
  },
};

// ---------- Índices de concursos (TAF): o que o edital pede, comparado com o resultado do aluno ----------
// Só o que está publicado no edital (conferido no texto oficial). Não é tabela de faixas: é o mínimo e a nota máxima de cada prova.
// Cada concurso tem o seu edital e muda de uma seleção para outra: o app mostra o índice e sempre manda conferir o edital vigente.
// Campos de cada prova: min (desempenho mínimo), max (nota máxima, quando há pontuação), sentido ('maior' ou 'menor' é melhor),
// minExclusivo / maxExclusivo (precisa ser MELHOR que o número, não igual).
const EDITAIS = [
  {
    id: 'pf2021',
    nome: 'PF 2021',
    completo: 'Polícia Federal, Edital nº 1/2021 (Anexo III, Teste de Aptidão Física). Provas eliminatórias: mínimo de 2 pontos em cada uma e 10 no total. Aqui, o desempenho mínimo e o da nota máxima (5 pontos).',
    provas: {
      'Barra fixa': { masculino: { min: 2, max: 5, sentido: 'maior' } },
      'Barra fixa: suspensão com queixo acima (segundos)': { feminino: { min: 15, max: 30, sentido: 'maior' } },
      'Salto horizontal (broad jump)': { masculino: { min: 170, max: 200, sentido: 'maior' }, feminino: { min: 130, max: 160, sentido: 'maior' } },
      'Nado de 50 m: tempo (segundos)': { masculino: { min: 56, max: 50, sentido: 'menor', maxExclusivo: true }, feminino: { min: 64, max: 58, sentido: 'menor', maxExclusivo: true } },
      'Teste de Cooper: corrida de 12 minutos (metros)': { masculino: { min: 2000, max: 2600, sentido: 'maior', maxExclusivo: true }, feminino: { min: 1600, max: 2200, sentido: 'maior', maxExclusivo: true } },
    },
  },
  {
    id: 'prf2021',
    nome: 'PRF 2021',
    completo: 'Polícia Rodoviária Federal, Edital nº 1/2021 (Anexo III, Teste de Aptidão Física). Provas eliminatórias: mínimo de 2 pontos em cada uma e média 3. Aqui, o desempenho mínimo e o da nota máxima (5 pontos).',
    provas: {
      'Barra fixa': { masculino: { min: 3, max: 9, sentido: 'maior' } },
      'Barra fixa: suspensão com queixo acima (segundos)': { feminino: { min: 10, max: 28, sentido: 'maior' } },
      'Shuttle run 9,14 m com blocos (segundos)': { masculino: { min: 14, max: 11, sentido: 'menor', minExclusivo: true, maxExclusivo: true }, feminino: { min: 16, max: 13, sentido: 'menor', minExclusivo: true, maxExclusivo: true } },
      'Salto horizontal (broad jump)': { masculino: { min: 201, max: 231, sentido: 'maior' }, feminino: { min: 161, max: 191, sentido: 'maior' } },
      'Abdominal completo (sit-up)': { masculino: { min: 35, max: 59, sentido: 'maior' }, feminino: { min: 28, max: 46, sentido: 'maior' } },
      'Teste de Cooper: corrida de 12 minutos (metros)': { masculino: { min: 2301, max: 2901, sentido: 'maior' }, feminino: { min: 2001, max: 2601, sentido: 'maior' } },
    },
  },
  {
    id: 'espcex2026',
    nome: 'EsPCEx 2026/27',
    completo: 'Exército Brasileiro, Edital nº 01/26 da EsPCEx (Exame de Aptidão Física, Tabela 1). Resultado apto ou inapto, sem pontuação. Aqui, o índice mínimo de cada prova.',
    provas: {
      'Teste de Cooper: corrida de 12 minutos (metros)': { masculino: { min: 2450, sentido: 'maior' }, feminino: { min: 2100, sentido: 'maior' } },
      'Barra fixa': { masculino: { min: 3, sentido: 'maior' }, feminino: { min: 1, sentido: 'maior' } },
      'Flexão de braço': { masculino: { min: 21, sentido: 'maior' }, feminino: { min: 12, sentido: 'maior' } },
      'Abdominal supra em 3 minutos': { masculino: { min: 30, sentido: 'maior' }, feminino: { min: 27, sentido: 'maior' } },
    },
  },
];

const UNIDADE_PROVA = {
  'Barra fixa': 'reps',
  'Barra fixa: suspensão com queixo acima (segundos)': 's',
  'Salto horizontal (broad jump)': 'cm',
  'Nado de 50 m: tempo (segundos)': 's',
  'Teste de Cooper: corrida de 12 minutos (metros)': 'm',
  'Shuttle run 9,14 m com blocos (segundos)': 's',
  'Abdominal completo (sit-up)': 'reps',
  'Flexão de braço': 'reps',
  'Abdominal supra em 3 minutos': 'reps',
};

// "mínimo: 2 reps", "até 56 s", "abaixo de 14 s", "mais de 2.600 m"...
function textoLimite(n, un, sentido, exclusivo) {
  const v = `${num(n)} ${un}`;
  if (sentido === 'maior') return exclusivo ? `mais de ${v}` : `${v} ou mais`;
  return exclusivo ? `abaixo de ${v}` : `até ${v}`;
}
const bate = (valor, limite, sentido, exclusivo) => (sentido === 'maior' ? (exclusivo ? valor > limite : valor >= limite) : exclusivo ? valor < limite : valor <= limite);

// Os índices dos concursos que pedem este teste, para o sexo do aluno. Lista vazia: nenhum edital usa este teste.
function editaisDoTeste(nome, valor, sexo) {
  const v = Number(valor);
  const lista = EDITAIS.filter((e) => e.provas[nome]);
  if (!lista.length) return [];
  const un = UNIDADE_PROVA[nome];
  const itens = [];
  for (const e of lista) {
    const base = { id: e.id, nome: e.nome, completo: e.completo };
    if (!SEXOS.includes(sexo)) {
      itens.push({ ...base, aplicavel: false, motivo: 'Informe o sexo do aluno no cadastro para comparar com o edital.' });
      continue;
    }
    const p = e.provas[nome][sexo];
    if (!p) continue;
    const atingiu = Number.isFinite(v) && v > 0 ? bate(v, p.min, p.sentido, !!p.minExclusivo) : null;
    itens.push({
      ...base,
      aplicavel: true,
      atingiu,
      minimo: textoLimite(p.min, un, p.sentido, !!p.minExclusivo),
      maximo: p.max != null ? textoLimite(p.max, un, p.sentido, !!p.maxExclusivo) : null,
      notaMaxima: p.max != null && atingiu != null ? bate(v, p.max, p.sentido, !!p.maxExclusivo) : false,
    });
  }
  return itens;
}

// Os testes que têm índice de concurso (para o app saber quais mostram o bloco).
const comEdital = () => [...new Set(EDITAIS.flatMap((e) => Object.keys(e.provas)))];

// Um teste e um resultado contra a tabela. Devolve:
//   { referencia: false }                                  não há tabela oficial para este teste
//   { referencia: true, aplicavel: false, motivo, fonte }   há tabela, mas ela não cobre este aluno
//   { referencia: true, aplicavel: true, tipo, rotulo, nivel (0 a 4), grupo, faixaTexto, faixas?, fonte, citacao }
function classificar(nome, valor, perfil = {}) {
  const t = TABELAS[nome];
  if (!t) return { referencia: false };
  const base = { referencia: true, fonte: t.fonte, citacao: t.citacao };
  const v = Number(valor);
  if (!Number.isFinite(v) || v <= 0) return { ...base, aplicavel: false, motivo: 'Sem resultado para comparar.' };
  const r = t.classificar(v, perfil);
  if (r.motivo) return { ...base, aplicavel: false, motivo: r.motivo };
  const atual = r.faixas ? r.faixas[r.nivel] : null;
  return {
    ...base,
    aplicavel: true,
    tipo: r.tipo,
    nivel: r.nivel,
    rotulo: r.rotulo || atual.rotulo,
    faixaTexto: r.faixaTexto || atual.texto,
    grupo: r.grupo,
    ...(r.faixas ? { faixas: r.faixas.map((f, i) => ({ rotulo: f.rotulo, texto: f.texto, atual: i === r.nivel })) } : {}),
    ...(r.aviso ? { aviso: r.aviso } : {}),
  };
}

// Nomes dos testes que têm tabela (para o app saber quais mostram a referência).
const comTabela = () => Object.keys(TABELAS);

const perfilDoAluno = (aluno) => ({ sexo: aluno && aluno.genero, idade: idadeAtual(aluno || {}) });

// Lê os itens pedidos ([{ nome, valor }], no máximo 40) e classifica cada um para o aluno.
// O personal vê sempre; o aluno só vê se o personal deixou ligada a regra testes.classificacao (Combinados).
async function referenciasDoAluno(supabase, { alunoId, treinadorId, comoPersonal, itens }) {
  const lista = (Array.isArray(itens) ? itens : []).filter((i) => i && typeof i.nome === 'string').slice(0, 40);
  const [{ data: aluno, error: e1 }, { data: trein, error: e2 }] = await Promise.all([
    supabase.from('alunos').select('genero, idade, data_nascimento, regras').eq('id', alunoId).maybeSingle(),
    supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', treinadorId).maybeSingle(),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  const liberado = !!efetivas(trein || {}, aluno || {}).testes.classificacao;
  if (!comoPersonal && !liberado) return { oculto: true, itens: [] };
  const perfil = perfilDoAluno(aluno);
  return {
    oculto: false,
    liberadoAoAluno: liberado,
    itens: lista.map((i) => ({ nome: i.nome, ...classificar(i.nome, i.valor, perfil), editais: editaisDoTeste(i.nome, i.valor, perfil.sexo) })),
  };
}

module.exports = { classificar, comTabela, comEdital, editaisDoTeste, EDITAIS, referenciasDoAluno, perfilDoAluno, TABELAS };
