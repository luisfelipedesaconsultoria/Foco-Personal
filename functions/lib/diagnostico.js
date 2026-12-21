// Diagnóstico do aluno: o questionário de treino que ele responde ao entrar (objetivo, experiência, tempo, local, cuidados...).
// Tudo que o aluno responde vira a entrada da prescrição automática; o que ele deixa em branco vira um aviso ao personal na hora de
// prescrever, com a alternativa que o sistema usou. Nada aqui diagnostica doença: o app só organiza o que o aluno contou.
//
// perfilDePrescricao() devolve:
//   perfil   o que alimenta a periodização sugerida (objetivo, nível, dias, local, cuidados, pausa, modalidade, foco, semanas, minutos...)
//   itens    uma linha por assunto: o que veio do aluno, da ficha do personal ou foi assumido (com a alternativa e como foi usado)
//   avisos   o que o personal precisa conferir antes de atribuir
// Guardado em diagnosticos_aluno (migração 0050). O aluno só vê e edita o próprio; o personal só lê de aluno dele.

const { REGIOES, regioesDoTexto } = require('./complementos');
const { CHAVES: MODALIDADES } = require('./modalidades');
const { ESPORTES, CONCURSOS, QUEDAS, FUNCOES, RECURSOS } = require('./testes-sugeridos');

const OBJETIVOS = ['hipertrofia', 'forca', 'emagrecimento', 'condicionamento', 'saude'];
const EXPERIENCIAS = ['nunca', 'ate6m', '6m_2a', 'mais2a'];
const SITUACOES = ['treinando', 'parou_1_3m', 'parou_3m_mais'];
const MINUTOS = [30, 45, 60, 90];
const LOCAIS = ['academia', 'maquinas', 'casa'];
const EQUIPAMENTOS = ['halteres', 'elasticos', 'barra', 'banco', 'nenhum'];
const CONDICOES = ['hipertensao', 'diabetes', 'cardiopatia', 'asma', 'osteoporose', 'gestante', 'cirurgia', 'hernia'];
const SONOS = ['menos6', '6a7', '7a8', 'mais8'];
const ESTRESSES = ['baixo', 'medio', 'alto'];
const FOCOS = ['gluteo', 'abdomen', 'peito', 'costas', 'nenhum'];
// Anamnese de corrida (só para quem corre ou quer correr): alimenta a sugestão de plano de lib/corrida-sugestao.js.
const CORRIDA_TEMPO = ['nunca', 'ate6m', '6m_2a', 'mais2a'];
const CORRIDA_KM = ['zero', 'ate10', '10a25', '25a45', 'mais45'];
const CORRIDA_PROVAS = ['5k', '10k', '15k', '21k', '30k', '42k', '55k', 'ultra', 'nenhuma'];
const CORRIDA_DIAS = [3, 4, 5, 6];
const CORRIDA_5K = ['nao_sei', 'ate20', '20a25', '25a30', '30a40', 'mais40'];
const CORRIDA_LESOES = ['joelho', 'canela', 'tendao', 'pe', 'quadril', 'costas'];
const CORRIDA_LONGAO = ['sabado', 'domingo', 'livre'];
const CORRIDA_SEGUIDO = ['nao', 'ate5', '5a10', '10a20', '20a30', 'mais30']; // quanto tempo consegue correr sem parar hoje
const CORRIDA_MAIOR = ['nenhum', 'ate3', '3a6', '6a10', '10a16', 'mais16']; // o maior treino de corrida dos últimos 2 meses (km)
const CORRIDA_RETORNO = ['nao', 'liberado', 'aguardando']; // voltando de lesão ou cirurgia séria (já liberado pelo médico ou fisioterapeuta, ou ainda não)
const NIVEL_DA_EXPERIENCIA = { nunca: 'iniciante', ate6m: 'iniciante', '6m_2a': 'intermediario', mais2a: 'avancado' };
const ROTULO_OBJETIVO = { hipertrofia: 'ganhar massa', forca: 'ficar mais forte', emagrecimento: 'emagrecer', condicionamento: 'condicionamento', saude: 'saúde e longevidade' };
const ROTULO_CONDICAO = { hipertensao: 'pressão alta', diabetes: 'diabetes', cardiopatia: 'problema de coração', asma: 'asma', osteoporose: 'osteoporose', gestante: 'gestação', cirurgia: 'cirurgia recente', hernia: 'hérnia de disco' };
// Condições em que o aval do médico vale antes de qualquer treino (o app avisa e deixa pedir em um toque; quem decide é o médico e o personal).
const VERMELHAS = ['cardiopatia', 'gestante', 'cirurgia'];
const ROTULO_SITUACAO = { treinando: 'está treinando', parou_1_3m: 'parou há 1 a 3 meses', parou_3m_mais: 'parou há mais de 3 meses' };
const ROTULO_LOCAL = { academia: 'academia completa', maquinas: 'só máquinas', casa: 'em casa' };
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 24 * 60 * 60 * 1000;

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const unico = (lista, v) => lista.includes(v);

// Lista de escolhas: só valores conhecidos, sem repetição. "nenhum" ("não tenho") vale sozinho e conta como respondido.
function lista(valor, permitidos, { aceitaNenhum = false } = {}) {
  if (!Array.isArray(valor)) return null;
  const todos = aceitaNenhum ? [...permitidos, 'nenhum'] : permitidos;
  if (!valor.every((v) => todos.includes(v))) return null;
  const sem = [...new Set(valor)];
  if (sem.includes('nenhum') && sem.length > 1) return sem.filter((v) => v !== 'nenhum');
  return sem;
}

const texto = (v, max) => {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'string') return null;
  const t = v.trim().replace(/\s+/g, ' ');
  return t.length > max ? null : t;
};

// Confere o que o aluno mandou. Tudo é opcional: quem deixa algo em branco só não manda a chave. Devolve { valor } ou { erro }.
function validar(corpo) {
  const b = obj(corpo);
  const v = {};
  const erro = (msg) => ({ erro: msg });
  const escolha = (chave, permitidos, rotulo) => {
    if (b[chave] === undefined || b[chave] === null || b[chave] === '') return null;
    if (!unico(permitidos, b[chave])) return erro(`${rotulo} inválido.`);
    v[chave] = b[chave];
    return null;
  };
  for (const [chave, permitidos, rotulo] of [
    ['objetivo', OBJETIVOS, 'Objetivo'], ['modalidade', MODALIDADES, 'Modalidade'], ['experiencia', EXPERIENCIAS, 'Experiência'],
    ['situacao', SITUACOES, 'Situação atual'], ['local', LOCAIS, 'Local de treino'], ['sono', SONOS, 'Sono'], ['estresse', ESTRESSES, 'Estresse'], ['foco', FOCOS, 'Foco'],
    ['corridaTempo', CORRIDA_TEMPO, 'Tempo de corrida'], ['corridaKm', CORRIDA_KM, 'Quilometragem atual'], ['corridaProva', CORRIDA_PROVAS, 'Prova de corrida'], ['corridaMelhor5k', CORRIDA_5K, 'Tempo de 5 km'], ['corridaLongao', CORRIDA_LONGAO, 'Dia do longão'], ['corridaSeguido', CORRIDA_SEGUIDO, 'Tempo correndo sem parar'], ['corridaMaior', CORRIDA_MAIOR, 'Maior treino recente'], ['corridaRetorno', CORRIDA_RETORNO, 'Retorno de lesão'],
    ['esporte', [...ESPORTES, 'nenhum'], 'Esporte'], ['concurso', [...CONCURSOS, 'nenhum'], 'Concurso'], ['funcao', FUNCOES, 'Levantar da cadeira'],
  ]) {
    const e = escolha(chave, permitidos, rotulo);
    if (e) return e;
  }
  if (b.dias !== undefined && b.dias !== null && b.dias !== '') {
    if (!Number.isInteger(b.dias) || b.dias < 1 || b.dias > 6) return erro('Dias por semana: escolha de 1 a 6.');
    v.dias = b.dias;
  }
  if (b.corridaDias !== undefined && b.corridaDias !== null && b.corridaDias !== '') {
    if (!unico(CORRIDA_DIAS, b.corridaDias)) return erro('Dias de corrida por semana: escolha de 3 a 6.');
    v.corridaDias = b.corridaDias;
  }
  if (b.minutos !== undefined && b.minutos !== null && b.minutos !== '') {
    if (!unico(MINUTOS, b.minutos)) return erro('Tempo por treino inválido.');
    v.minutos = b.minutos;
  }
  for (const [chave, permitidos, rotulo, aceitaNenhum] of [
    ['cuidados', Object.keys(REGIOES), 'Cuidado inválido.', true], ['condicoes', CONDICOES, 'Condição de saúde inválida.', true], ['equipamentos', EQUIPAMENTOS.filter((e) => e !== 'nenhum'), 'Equipamento inválido.', true],
    ['corridaLesao', CORRIDA_LESOES, 'Lesão de corrida inválida.', true], ['quedas', QUEDAS, 'Resposta sobre quedas inválida.', true], ['recursos', RECURSOS, 'Material para testes inválido.', true],
  ]) {
    if (b[chave] === undefined || b[chave] === null) continue;
    const l = lista(b[chave], permitidos, { aceitaNenhum });
    if (!l) return erro(rotulo);
    if (l.length) v[chave] = l;
  }
  for (const [chave, max, rotulo] of [['dorTexto', 200, 'O texto da dor ou lesão'], ['evitar', 200, 'O texto dos exercícios a evitar'], ['metaTexto', 120, 'O texto da meta'], ['observacoes', 500, 'As observações']]) {
    const t = texto(b[chave], max);
    if (t === null) return erro(`${rotulo} passou de ${max} caracteres.`);
    if (t) v[chave] = t;
  }
  if (b.metaData !== undefined && b.metaData !== null && b.metaData !== '') {
    if (typeof b.metaData !== 'string' || !DATA.test(b.metaData) || Number.isNaN(Date.parse(`${b.metaData}T12:00:00Z`))) return erro('Data da meta inválida.');
    v.metaData = b.metaData;
  }
  return { valor: v };
}

// Lê o que está guardado já limpo (ignora chave desconhecida ou valor fora da lista).
const lerGuardado = (guardado) => validar(guardado).valor || {};

const semanasAte = (data, hoje) => {
  const dias = Math.round((Date.parse(`${data}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / DIA_MS);
  return dias >= 14 ? Math.min(16, Math.max(4, Math.ceil(dias / 7))) : null;
};

const diasDaRotina = (rotina) => (Array.isArray(rotina) ? new Set(rotina.map((r) => r && r.dia).filter((d) => Number.isInteger(d))).size : 0);

// Junta o diagnóstico, a ficha do aluno e a ficha de saúde na entrada da prescrição.
//   diagnostico: { respostas, respondidoEm } ou null   aluno: { nivel, objetivo, modalidade, idade, genero, rotina, metaSemanal }
//   ficha: { regioes }   anamnese: { termo_aceito, alerta } ou null   hoje: 'AAAA-MM-DD'
function perfilDePrescricao({ diagnostico = null, aluno = {}, ficha = { regioes: [] }, anamnese = null, hoje }) {
  const r = diagnostico ? lerGuardado(diagnostico.respostas) : {};
  const respondido = !!diagnostico;
  const itens = [];
  const avisos = [];
  const perfil = {};
  const aviso = (tipo, textoAviso) => avisos.push({ tipo, texto: textoAviso });
  // origem: 'aluno' (respondeu) · 'ficha' (veio do cadastro do aluno) · 'assumido' (em branco: o sistema escolheu e o personal confere)
  const item = (id, origem, valor, uso, lacuna = null) => itens.push({ id, origem, valor, uso, ...(lacuna ? { lacuna } : {}) });

  // Objetivo: a ficha (escolha do personal) manda; senão o que o aluno disse; senão o mais seguro.
  const objFicha = OBJETIVOS.includes(aluno.objetivo) ? aluno.objetivo : null;
  if (objFicha) {
    perfil.objetivo = objFicha;
    item('objetivo', r.objetivo ? 'aluno' : 'ficha', objFicha, 'sugestao');
    if (r.objetivo && r.objetivo !== objFicha) aviso('info', `O aluno disse que quer ${ROTULO_OBJETIVO[r.objetivo]}, mas a ficha dele diz ${ROTULO_OBJETIVO[objFicha]}. Usei a ficha.`);
  } else if (r.objetivo) {
    perfil.objetivo = r.objetivo;
    item('objetivo', 'aluno', r.objetivo, 'sugestao');
  } else {
    perfil.objetivo = 'saude';
    item('objetivo', 'assumido', 'saude', 'sugestao', { aviso: 'O aluno não informou o objetivo.', alternativa: 'Usei saúde e longevidade (esforço confortável e constância). Troque se combinarem outro objetivo.' });
  }

  // Nível: experiência do aluno (a ficha do personal manda); em branco, o mais seguro é começar como iniciante.
  const nivelFicha = ['iniciante', 'intermediario', 'avancado'].includes(aluno.nivel) ? aluno.nivel : null;
  const nivelDoAluno = r.experiencia ? NIVEL_DA_EXPERIENCIA[r.experiencia] : null;
  if (nivelFicha) {
    perfil.nivel = nivelFicha;
    item('nivel', nivelDoAluno ? 'aluno' : 'ficha', nivelFicha, 'sugestao');
    if (nivelDoAluno && nivelDoAluno !== nivelFicha) aviso('info', `Pela experiência que o aluno contou, o nível seria ${nivelDoAluno}; a ficha diz ${nivelFicha}. Usei a ficha.`);
  } else if (nivelDoAluno) {
    perfil.nivel = nivelDoAluno;
    item('nivel', 'aluno', nivelDoAluno, 'sugestao');
  } else {
    perfil.nivel = 'iniciante';
    item('nivel', 'assumido', 'iniciante', 'sugestao', { aviso: 'O aluno não contou a experiência com treino.', alternativa: 'Comecei como iniciante (o mais seguro). Dá para subir o nível depois das primeiras semanas, pela carga que ele atingir.' });
  }

  // Parou há quanto tempo: pausa longa recomeça mais leve.
  perfil.pausa = r.situacao === 'parou_1_3m' || r.situacao === 'parou_3m_mais';
  if (r.situacao) item('situacao', 'aluno', r.situacao, 'sugestao');
  else item('situacao', 'assumido', 'treinando', 'sugestao', { aviso: 'O aluno não disse se está treinando ou parado.', alternativa: 'Considerei que ele está treinando. Se voltou de uma pausa, ligue "Voltando de uma pausa" na sugestão.' });

  // Dias por semana: o que o aluno pode; senão a rotina da ficha; senão a meta semanal; senão 3.
  const diasRotina = diasDaRotina(aluno.rotina);
  if (r.dias) {
    perfil.dias = r.dias;
    item('dias', 'aluno', r.dias, 'sugestao');
    if (diasRotina && diasRotina !== r.dias) aviso('info', `O aluno pode treinar ${r.dias} dias, mas a rotina da ficha tem ${diasRotina}. Usei o que ele respondeu.`);
  } else if (diasRotina) {
    perfil.dias = Math.min(6, diasRotina);
    item('dias', 'ficha', perfil.dias, 'sugestao');
  } else {
    perfil.dias = 3;
    item('dias', 'assumido', 3, 'sugestao', { aviso: 'O aluno não disse quantos dias por semana consegue treinar.', alternativa: 'Usei 3 treinos por semana, que funciona para quase todo mundo. Ajuste se a rotina dele permitir mais.' });
  }

  // Tempo por treino: escolhe treinos que cabem; em branco, 60 minutos.
  if (r.minutos) {
    perfil.minutos = r.minutos;
    item('minutos', 'aluno', r.minutos, 'sugestao');
    if (r.minutos <= 30) aviso('info', 'O aluno tem só 30 minutos por treino: os treinos mais curtos sobem na lista e vale usar bi-sets para ganhar tempo.');
  } else {
    perfil.minutos = 60;
    item('minutos', 'assumido', 60, 'sugestao', { aviso: 'O aluno não disse quanto tempo tem por treino.', alternativa: 'Considerei 60 minutos. Se ele tiver menos, escolha um treino mais curto.' });
  }

  // Local.
  if (r.local) {
    perfil.local = r.local;
    item('local', 'aluno', r.local, 'sugestao');
    if (r.local === 'casa') {
      const eq = r.equipamentos || [];
      item('equipamentos', eq.length ? 'aluno' : 'assumido', eq.length ? eq : ['nenhum'], 'conferir', eq.length ? null : { aviso: 'O aluno treina em casa e não disse que equipamentos tem.', alternativa: 'Considerei só o peso do corpo. Pergunte se ele tem halteres, elásticos ou barra para ampliar as opções.' });
      if (eq.includes('nenhum') || !eq.length) aviso('atencao', 'Treino em casa sem equipamento: prefira treinos de peso do corpo e acrescente elástico ou halteres quando ele tiver.');
    }
  } else {
    perfil.local = 'academia';
    item('local', 'assumido', 'academia', 'sugestao', { aviso: 'O aluno não disse onde vai treinar.', alternativa: 'Considerei academia completa. Se for em casa ou só com máquinas, troque nos filtros.' });
  }

  // Modalidade: o que o aluno quer treinar; senão a do cadastro; senão musculação.
  if (r.modalidade) {
    perfil.modalidade = r.modalidade;
    item('modalidade', 'aluno', r.modalidade, 'sugestao');
  } else if (MODALIDADES.includes(aluno.modalidade)) {
    perfil.modalidade = aluno.modalidade;
    item('modalidade', 'ficha', aluno.modalidade, 'sugestao');
  } else {
    perfil.modalidade = 'musculacao';
    item('modalidade', 'assumido', 'musculacao', 'sugestao', { aviso: 'Não há modalidade informada.', alternativa: 'Usei musculação, a mais comum. Troque se o aluno quer corrida, funcional ou outro esporte.' });
  }

  // Cuidados: junta a ficha de saúde, o que o aluno marcou e o que ele escreveu sobre dor ou lesão.
  const doTexto = new Set();
  for (const reg of regioesDoTexto(r.dorTexto)) doTexto.add(reg);
  const marcados = (r.cuidados || []).filter((c) => c !== 'nenhum');
  const regioes = [...new Set([...(ficha.regioes || []), ...marcados, ...doTexto])];
  perfil.restricoes = regioes;
  const respondeuCuidados = Array.isArray(r.cuidados);
  if (regioes.length) item('cuidados', marcados.length || doTexto.size ? 'aluno' : 'ficha', regioes, 'sugestao');
  else if (respondeuCuidados) item('cuidados', 'aluno', ['nenhum'], 'sugestao');
  else item('cuidados', 'assumido', [], 'sugestao', { aviso: 'O aluno não respondeu se sente dor ou tem lesão.', alternativa: 'Considerei sem restrições. Pergunte antes de atribuir: dor em ombro, joelho ou lombar muda os exercícios.' });
  if (doTexto.size && !marcados.length) aviso('info', `Pelo que o aluno escreveu, marquei cuidado com ${[...doTexto].map((x) => REGIOES[x].rotulo).join(' e ')}. Confira.`);
  if (r.dorTexto) item('dorTexto', 'aluno', r.dorTexto, 'conferir');

  // Condições de saúde: deixam a prescrição conservadora e lembram da liberação médica.
  const condicoes = (r.condicoes || []).filter((c) => c !== 'nenhum');
  perfil.conservador = condicoes.length > 0;
  perfil.condicoes = condicoes;
  if (condicoes.length) {
    item('condicoes', 'aluno', condicoes, 'sugestao');
    aviso('atencao', `O aluno informou ${condicoes.map((c) => ROTULO_CONDICAO[c]).join(', ')}. Deixei a sugestão mais conservadora.`);
  } else if (Array.isArray(r.condicoes)) {
    item('condicoes', 'aluno', ['nenhum'], 'sugestao');
  } else {
    item('condicoes', 'assumido', [], 'sugestao', { aviso: 'O aluno não respondeu sobre pressão, diabetes, coração e outras condições.', alternativa: 'Considerei que não há. Confirme com ele (e veja o PAR-Q) antes de intensificar.' });
  }

  // PAR-Q: o termo e as sete perguntas continuam sendo a base da segurança.
  if (!anamnese || !anamnese.termo_aceito) aviso('atencao', 'O aluno ainda não respondeu o questionário de saúde (PAR-Q).');
  else if (anamnese.alerta) aviso('atencao', 'O PAR-Q do aluno tem alerta (alguma resposta "sim"): confira a ficha de saúde e a liberação médica.');

  // Recuperação: sono curto ou estresse alto pedem esforço conservador e semana leve mais frequente.
  const recuperaMal = r.sono === 'menos6' || r.estresse === 'alto';
  if (r.sono || r.estresse) {
    item('recuperacao', 'aluno', { sono: r.sono || null, estresse: r.estresse || null }, 'sugestao');
    if (recuperaMal) aviso('info', 'Sono curto ou estresse alto: o esforço foi para "conservador" e entra uma semana leve a cada 4 semanas.');
  } else {
    item('recuperacao', 'assumido', null, 'sugestao', { aviso: 'O aluno não contou sobre sono e estresse.', alternativa: 'Mantive o esforço padrão do tipo de periodização. Ajuste em "Variáveis" se ele dorme pouco.' });
  }
  perfil.esforco = recuperaMal || perfil.conservador ? 'conservador' : 'padrao';
  perfil.leve = recuperaMal ? '4' : '';

  // Foco corporal e meta com data.
  if (r.foco && r.foco !== 'nenhum') {
    perfil.foco = r.foco;
    item('foco', 'aluno', r.foco, 'sugestao');
  } else item('foco', r.foco ? 'aluno' : 'assumido', r.foco || null, 'sugestao');
  const semanas = r.metaData && hoje ? semanasAte(r.metaData, hoje) : null;
  if (r.metaTexto || r.metaData) {
    item('meta', 'aluno', { texto: r.metaTexto || null, data: r.metaData || null }, semanas ? 'sugestao' : 'conferir');
    if (semanas) {
      perfil.semanas = semanas;
      aviso('info', `Há uma meta com data${r.metaTexto ? ` (${r.metaTexto})` : ''}: montei o ciclo com ${semanas} semanas para chegar a ela.`);
    } else if (r.metaData) aviso('info', 'A data da meta é muito próxima ou já passou: usei a duração padrão do ciclo.');
  }
  if (r.evitar) {
    item('evitar', 'aluno', r.evitar, 'conferir');
    aviso('atencao', `O aluno pediu para evitar: "${r.evitar}". Confira os exercícios do treino antes de atribuir.`);
  }
  if (r.observacoes) item('observacoes', 'aluno', r.observacoes, 'conferir');

  if (!respondido) aviso('atencao', 'O aluno ainda não respondeu o diagnóstico: a sugestão usa as alternativas abaixo. Peça agora e refaça em um toque quando ele responder.');
  else if (itens.filter((i) => i.origem === 'assumido').length) aviso('info', 'O aluno deixou algumas perguntas em branco: veja abaixo o que o sistema assumiu em cada uma.');

  const triagem = triagemDeSaude({ condicoes, anamnese, ficha, idade: aluno.idade, cuidados: perfil.restricoes });
  return { respondido, respondidoEm: diagnostico ? diagnostico.respondidoEm || null : null, perfil: { ...perfil, idade: aluno.idade || null, genero: aluno.genero || null }, itens, avisos, triagem, recado: recadoDoAluno(r, perfil, hoje) };
}

// Triagem de saúde em três cores, para o personal ver de relance: vermelho (pede o aval do médico e ele ainda não está registrado),
// amarelo (há algo a observar) e verde. O app não diagnostica: junta o que o aluno contou, o PAR-Q e a liberação que o personal registrou.
function triagemDeSaude({ condicoes = [], anamnese = null, ficha = null, idade = null, cuidados = [] }) {
  const motivos = [];
  const vermelhas = condicoes.filter((c) => VERMELHAS.includes(c));
  const parq = !!(anamnese && anamnese.termo_aceito && anamnese.alerta);
  const liberado = !!(ficha && ficha.liberacao);
  const precisaLiberacao = vermelhas.length > 0 || parq;
  if (vermelhas.length) motivos.push(`Pede o aval do médico antes de intensificar: ${vermelhas.map((c) => ROTULO_CONDICAO[c]).join(', ')}`);
  if (parq) motivos.push('O PAR-Q tem alerta (alguma resposta "sim")');
  const outras = condicoes.filter((c) => !VERMELHAS.includes(c));
  if (outras.length) motivos.push(`Condição informada: ${outras.map((c) => ROTULO_CONDICAO[c]).join(', ')}`);
  if (idade && idade >= 60) motivos.push('Aluno com 60 anos ou mais');
  if (cuidados.length >= 2) motivos.push(`Cuidado em ${cuidados.length} regiões do corpo`);
  if (precisaLiberacao && liberado) motivos.push('Liberação médica já registrada na ficha');
  const nivel = precisaLiberacao && !liberado ? 'vermelho' : motivos.length ? 'amarelo' : 'verde';
  return { nivel, motivos, precisaLiberacao, liberado };
}

// O "porquê" do treino em palavras do aluno, só com o que ele realmente respondeu. O personal lê, muda o que quiser e atribui.
function recadoDoAluno(r, perfil, hoje) {
  const partes = [];
  const como = [];
  if (r.dias) como.push(`${r.dias} ${r.dias === 1 ? 'treino' : 'treinos'} por semana`);
  if (r.minutos) como.push(`cerca de ${r.minutos} minutos cada`);
  if (como.length) partes.push(`Montei ${como.join(', ')}${r.objetivo ? `, pensando em ${ROTULO_OBJETIVO[r.objetivo]}` : ''}.`);
  else if (r.objetivo) partes.push(`Montei o seu treino pensando em ${ROTULO_OBJETIVO[r.objetivo]}.`);
  if (r.local === 'casa') partes.push('Pensei no treino em casa, com o que você tem.');
  if (perfil.restricoes && perfil.restricoes.length) partes.push(`Levei em conta o cuidado com ${perfil.restricoes.map((x) => REGIOES[x].rotulo).join(' e ')}.`);
  if (r.situacao === 'parou_1_3m' || r.situacao === 'parou_3m_mais') partes.push('Como você ficou um tempo parado, começamos mais leve para o corpo reaprender.');
  if (r.sono === 'menos6' || r.estresse === 'alto') partes.push('Ajustei o esforço para respeitar o seu sono e a sua rotina.');
  else if ((r.condicoes || []).some((c) => c !== 'nenhum')) partes.push('Deixei o esforço mais conservador por causa da sua saúde.');
  if (perfil.semanas) partes.push(`Nosso foco é chegar bem em ${r.metaTexto ? `"${r.metaTexto}"` : 'sua meta'} em ${perfil.semanas} semanas.`);
  return partes.join(' ').slice(0, 420);
}

// O que mudou de uma resposta para outra, só o que importa para o treino (dor nova, menos dias, outro local...). Lista de frases curtas.
function mudancasDoDiagnostico(antes, depois) {
  const a = lerGuardado(antes);
  const d = lerGuardado(depois);
  const m = [];
  const novos = (chave) => (d[chave] || []).filter((x) => x !== 'nenhum' && !(a[chave] || []).includes(x));
  const regioes = novos('cuidados');
  if (regioes.length) m.push(`dor nova (${regioes.map((x) => REGIOES[x].rotulo).join(', ')})`);
  else if (d.dorTexto && d.dorTexto !== a.dorTexto) m.push(`dor: "${d.dorTexto.slice(0, 60)}"`);
  const condicoes = novos('condicoes');
  if (condicoes.length) m.push(`condição nova: ${condicoes.map((x) => ROTULO_CONDICAO[x]).join(', ')}`);
  if (d.dias && a.dias && d.dias !== a.dias) m.push(`dias por semana: ${a.dias} → ${d.dias}`);
  if (d.minutos && a.minutos && d.minutos !== a.minutos) m.push(`tempo por treino: ${a.minutos} → ${d.minutos} min`);
  if (d.local && a.local && d.local !== a.local) m.push(`local: ${ROTULO_LOCAL[a.local]} → ${ROTULO_LOCAL[d.local]}`);
  if (d.situacao && d.situacao !== a.situacao && d.situacao !== 'treinando') m.push(`${ROTULO_SITUACAO[d.situacao]}`);
  if (d.objetivo && a.objetivo && d.objetivo !== a.objetivo) m.push(`objetivo: ${ROTULO_OBJETIVO[a.objetivo]} → ${ROTULO_OBJETIVO[d.objetivo]}`);
  if (d.sono === 'menos6' && a.sono !== 'menos6') m.push('dorme menos de 6 h');
  if (d.estresse === 'alto' && a.estresse !== 'alto') m.push('estresse alto');
  if (d.evitar && d.evitar !== a.evitar) m.push(`quer evitar: "${d.evitar.slice(0, 60)}"`);
  return m;
}

module.exports = {
  CORRIDA_TEMPO, CORRIDA_KM, CORRIDA_PROVAS, CORRIDA_DIAS, CORRIDA_5K, CORRIDA_LESOES, CORRIDA_LONGAO, CORRIDA_SEGUIDO, CORRIDA_MAIOR, CORRIDA_RETORNO, OBJETIVOS, EXPERIENCIAS, SITUACOES, MINUTOS, LOCAIS, EQUIPAMENTOS, CONDICOES, SONOS, ESTRESSES, FOCOS, NIVEL_DA_EXPERIENCIA, VERMELHAS, triagemDeSaude, mudancasDoDiagnostico,
  validar, lerGuardado, perfilDePrescricao, semanasAte,
};
