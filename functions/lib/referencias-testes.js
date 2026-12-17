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
};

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
    itens: lista.map((i) => ({ nome: i.nome, ...classificar(i.nome, i.valor, perfil) })),
  };
}

module.exports = { classificar, comTabela, referenciasDoAluno, perfilDoAluno, TABELAS };
