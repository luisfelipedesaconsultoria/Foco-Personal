// Testes sugeridos pelo perfil do aluno (anamnese + ficha). Função pura: recebe o perfil e devolve quais testes valem a pena,
// por quê, com que prioridade e se o aluno faz sozinho em segurança ou só com o personal. Nada aqui diagnostica doença:
// o app só organiza o que o aluno contou e deixa a decisão com o personal.
//
// Princípios:
//  - poucos testes (até 7), cada um com o motivo em uma frase;
//  - segurança primeiro: teste máximo nunca sai para quem tem alerta de saúde sem liberação, para gestante, idoso ou criança;
//  - teste que o aluno pode fazer sozinho ("auto") só tem material simples (cadeira, rua plana) e esforço baixo; o resto é presencial;
//  - o que foi feito há menos de 90 dias não volta; o que foi feito há mais vira "reteste".
// Os nomes são os da biblioteca (src/lib/testes.js): o resultado entra na mesma evolução dos testes feitos no atendimento.

const DIA_MS = 24 * 60 * 60 * 1000;
const RETESTE_DIAS = 90;
const LIMITE = 7;
const ORDEM = { essencial: 0, recomendado: 1, opcional: 2 };

const ESPORTES = ['futebol', 'corrida', 'lutas', 'natacao', 'ciclismo', 'outro'];
const CONCURSOS = ['pf', 'prf', 'espcex', 'bombeiros', 'outro'];
const QUEDAS = ['caiu', 'instavel', 'medo'];
const FUNCOES = ['tranquilo', 'custa', 'nao_consigo'];
const RECURSOS = ['cadeira', 'rua', 'barra', 'piscina'];

// Só os testes que têm característica própria. `auto`: o aluno faz sozinho em segurança. `max`: esforço máximo ou risco de queda/lesão.
// `medida`/`unidade`: como o resultado é lançado ('valor' com unidade, ou repetições), só nos que o aluno faz sozinho. `rec`: material que o aluno precisa ter. `evita`: regiões com dor em que o teste não vale. `min`: minutos para fazer.
// O que não está aqui é presencial e de esforço máximo (o caminho seguro).
const INFO = {
  'Caminhada de 6 minutos (metros)': { auto: true, medida: 'valor', unidade: 'm', rec: ['rua'], min: 8, evita: [] },
  'Marcha estacionária de 2 minutos (passos)': { auto: true, medida: 'reps', unidade: 'passos', rec: [], min: 4, evita: [] },
  'Sentar e levantar da cadeira (30 s)': { auto: true, medida: 'reps', unidade: 'reps', rec: ['cadeira'], min: 2, evita: ['joelho'] },
  'Sentar e levantar 5 vezes (segundos)': { auto: true, medida: 'valor', unidade: 's', rec: ['cadeira'], min: 2, evita: ['joelho'] },
  'Prancha abdominal (segundos)': { auto: true, medida: 'valor', unidade: 's', rec: [], min: 2, evita: ['ombro', 'punho'], adaptado: 'Prancha abdominal com joelhos apoiados (segundos)' },
  'Prancha abdominal com joelhos apoiados (segundos)': { auto: true, medida: 'valor', unidade: 's', rec: [], min: 2, evita: ['ombro', 'punho'] },
  'Flexão de braço': { auto: true, medida: 'reps', unidade: 'reps', rec: [], min: 3, evita: ['ombro', 'punho'], adaptado: 'Flexão de joelhos' },
  'Flexão de joelhos': { auto: true, medida: 'reps', unidade: 'reps', rec: [], min: 3, evita: ['ombro', 'punho'] },
  'Abdominal completo (sit-up)': { auto: true, medida: 'reps', unidade: 'reps', rec: [], min: 3, evita: ['lombar', 'pescoco'], adaptado: 'Abdominal supra em 3 minutos' },
  'Abdominal supra em 3 minutos': { auto: true, medida: 'reps', unidade: 'reps', rec: [], min: 4, evita: ['pescoco'] },
  // Bateria PROESP-Br: feita para crianças e adolescentes, com o professor ao lado (não é esforço máximo de carga).
  'Arremesso de medicine ball 2 kg (PROESP-Br)': { auto: false, max: false, rec: [], min: 3, evita: ['ombro'] },
  'Salto horizontal (broad jump)': { auto: false, max: false, rec: [], min: 3, evita: ['joelho', 'tornozelo'] },
  'Teste do quadrado 4x4 m (segundos)': { auto: false, max: false, rec: [], min: 3, evita: ['joelho', 'tornozelo'] },
  'Sprint de 20 m: tempo (segundos)': { auto: false, max: false, rec: [], min: 3, evita: ['joelho', 'tornozelo'] },
  // Fazem sentido, mas com o personal ao lado (queda, material ou técnica): não saem para o aluno sozinho.
  'Timed Up and Go (segundos)': { auto: false, max: false, rec: [], min: 3, evita: [] },
  'Equilíbrio em 4 estágios (CDC STEADI)': { auto: false, max: false, rec: [], min: 3, evita: [] },
  'Equilíbrio unipodal (segundos)': { auto: false, max: false, rec: [], min: 3, evita: ['tornozelo'] },
  'Rosca de braço com peso (30 s)': { auto: false, max: false, rec: [], min: 3, evita: ['punho'] },
  'Alcance das mãos atrás das costas (centímetros)': { auto: false, max: false, rec: [], min: 3, evita: [] }, // é justamente o teste de quem tem cuidado no ombro
  'Sentar e alcançar (centímetros)': { auto: false, max: false, rec: [], min: 3, evita: ['lombar'] },
  'Força de preensão manual (dinamômetro)': { auto: false, max: false, rec: [], min: 4, evita: ['punho'] },
  'Velocidade de marcha de 4 m (segundos)': { auto: false, max: false, rec: [], min: 3, evita: [] },
};
const info = (nome) => INFO[nome] || { auto: false, max: true, rec: [], min: 10, evita: [] };

// Os dois testes da força máxima estimada (carga x repetições): para quem já treina e quer força ou massa.
const CARGAS = ['Agachamento livre', 'Supino reto com barra'];

const BATERIAS_PUBLICAS = {
  proesp: ['Sentar e alcançar (centímetros)', 'Abdominal completo (sit-up)', 'Caminhada de 6 minutos (metros)', 'Arremesso de medicine ball 2 kg (PROESP-Br)', 'Salto horizontal (broad jump)', 'Teste do quadrado 4x4 m (segundos)', 'Sprint de 20 m: tempo (segundos)'],
  retorno: ['Salto unilateral em distância (single hop)', 'Salto vertical com contramovimento', 'Salto sem contramovimento (squat jump)', 'Equilíbrio unipodal (segundos)'],
  campo: ['Sprint de 20 m: tempo (segundos)', 'Teste de Illinois (segundos)', 'Salto vertical com contramovimento', 'Salto horizontal (broad jump)', 'Yo-Yo IR1: distância total (metros)'],
  pf2021: ['Barra fixa', 'Salto horizontal (broad jump)', 'Nado de 50 m: tempo (segundos)', 'Teste de Cooper: corrida de 12 minutos (metros)'],
  prf2021: ['Barra fixa', 'Shuttle run 9,14 m com blocos (segundos)', 'Salto horizontal (broad jump)', 'Abdominal completo (sit-up)', 'Teste de Cooper: corrida de 12 minutos (metros)'],
  espcex: ['Teste de Cooper: corrida de 12 minutos (metros)', 'Barra fixa', 'Flexão de braço', 'Abdominal supra em 3 minutos'],
  bombeiros: ['Teste de Cooper: corrida de 12 minutos (metros)', 'Flexão de braço', 'Abdominal remador em 1 minuto', 'Barra fixa', 'Corrida de 2.000 m: tempo (segundos)'],
};
const NOME_DO_EDITAL = { pf: 'PF', prf: 'PRF', espcex: 'EsPCEx', bombeiros: 'bombeiros', outro: 'concurso' };
const BATERIA_DO_EDITAL = { pf: 'pf2021', prf: 'prf2021', espcex: 'espcex', bombeiros: 'bombeiros', outro: 'espcex' };
const TESTE_DO_ESPORTE = {
  futebol: [['Yo-Yo IR1: distância total (metros)', 'Mede a capacidade de repetir corridas intensas, como no jogo.'], ['Sprint de 20 m: tempo (segundos)', 'Velocidade de arrancada.']],
  corrida: [['Corrida de 5 km: tempo (minutos)', 'Referência de ritmo para as zonas de treino.']],
  natacao: [['Nado de 400 m: tempo (segundos)', 'Base para o ritmo dos treinos na água.']],
  ciclismo: [['Bike: teste de 20 minutos (watts)', 'Base para as zonas de potência.']],
  lutas: [['Golpes no saco em 1 minuto', 'Resistência específica dos golpes.'], ['Yo-Yo IR1: distância total (metros)', 'Capacidade de repetir esforços intensos entre os rounds.']],
  outro: [['Sprint de 20 m: tempo (segundos)', 'Velocidade de arrancada, útil na maioria dos esportes.']],
};

const diasDesde = (data, hoje) => Math.round((Date.parse(`${hoje}T12:00:00Z`) - Date.parse(`${String(data).slice(0, 10)}T12:00:00Z`)) / DIA_MS);

// O perfil que a sugestão usa, tirado do que já existe: o diagnóstico lido (perfil), as respostas novas e a ficha.
function contexto({ perfil = {}, respostas = {}, aluno = {}, triagem = null }) {
  const idade = Number.isFinite(Number(perfil.idade || aluno.idade)) ? Number(perfil.idade || aluno.idade) : null;
  const modalidade = perfil.modalidade || aluno.modalidade || 'musculacao';
  const tipo = aluno.tipo === 'presencial' ? 'presencial' : 'consultoria';
  const quedas = (respostas.quedas || []).filter((q) => QUEDAS.includes(q));
  return {
    idade, modalidade, tipo,
    nivel: perfil.nivel || aluno.nivel || 'iniciante',
    objetivo: perfil.objetivo || aluno.objetivo || 'saude',
    pausa: !!perfil.pausa,
    cuidados: perfil.restricoes || [],
    condicoes: perfil.condicoes || [],
    menor: idade !== null && idade < 18,
    idoso: (idade !== null && idade >= 60) || modalidade === 'idosos',
    jovem: modalidade === 'jovens' || (idade !== null && idade < 18),
    esporte: ESPORTES.includes(respostas.esporte) ? respostas.esporte : null,
    concurso: CONCURSOS.includes(respostas.concurso) ? respostas.concurso : modalidade === 'taf' ? 'outro' : null,
    quedas,
    funcao: FUNCOES.includes(respostas.funcao) ? respostas.funcao : null,
    recursos: Array.isArray(respostas.recursos) ? respostas.recursos.filter((r) => RECURSOS.includes(r)) : null,
    triagem: triagem ? triagem.nivel : 'verde',
    liberado: !!(triagem && triagem.liberado),
  };
}

// Sugere os testes. `feitos`: [{ nome, data }] (último resultado de cada teste). Devolve:
//   sugestoes  [{ nome, prioridade, motivo, modo: 'auto'|'presencial', minutos, adaptado?, reteste?, bloqueado? }]
//   pacote     nomes que o aluno online pode fazer sozinho agora (até 3, cerca de 15 minutos)
//   bateria    id da bateria pronta que combina (src/lib/testes.js) ou null
//   publico    'jovens' | 'idosos' | 'taf' | 'performance' | 'geral' (rotula o cartão)
//   avisos     frases para o personal
function sugerirTestes(entrada, { hoje, feitos = [] } = {}) {
  const c = contexto(entrada);
  const lista = [];
  const avisos = [];
  const add = (nome, prioridade, motivo) => {
    const antes = lista.find((x) => x.nome === nome);
    if (!antes) lista.push({ nome, prioridade, motivo });
    else if (ORDEM[prioridade] < ORDEM[antes.prioridade]) Object.assign(antes, { prioridade, motivo });
  };
  let bateria = null;
  let publico = 'geral';

  if (c.jovem) {
    publico = 'jovens';
    bateria = 'proesp';
    BATERIAS_PUBLICAS.proesp.forEach((n, i) => add(n, i < 3 ? 'essencial' : 'recomendado', i === 0 ? 'Bateria PROESP-Br: o padrão brasileiro para crianças e adolescentes.' : 'Faz parte da bateria PROESP-Br.'));
    avisos.push(c.menor ? 'Menor de idade: o responsável deve acompanhar os testes e nada de esforço máximo ou carga.' : 'Aluno jovem: priorize a bateria PROESP-Br, sem testes de carga máxima.');
  } else if (c.idoso) {
    publico = 'idosos';
    bateria = c.quedas.length ? 'queda' : 'rikli';
    if (c.quedas.length) {
      add('Timed Up and Go (segundos)', 'essencial', 'Triagem de risco de queda (CDC STEADI): você contou sobre queda, instabilidade ou medo de cair.');
      add('Equilíbrio em 4 estágios (CDC STEADI)', 'essencial', 'Mostra se o equilíbrio está comprometido (CDC STEADI).');
      add('Sentar e levantar da cadeira (30 s)', 'essencial', 'Força das pernas, ligada ao risco de queda.');
    } else {
      add('Sentar e levantar da cadeira (30 s)', 'essencial', 'Força das pernas e autonomia no dia a dia (Senior Fitness Test).');
      add('Marcha estacionária de 2 minutos (passos)', 'essencial', 'Condicionamento sem correr e sem precisar de rua (Senior Fitness Test).');
      add('Timed Up and Go (segundos)', 'recomendado', 'Agilidade e equilíbrio ao andar e sentar (Senior Fitness Test).');
    }
    add('Caminhada de 6 minutos (metros)', 'recomendado', 'Resistência aeróbia de base.');
    add('Rosca de braço com peso (30 s)', 'recomendado', 'Força dos braços (Senior Fitness Test).');
    if (c.idade !== null && c.idade >= 65) {
      add('Força de preensão manual (dinamômetro)', 'opcional', 'Triagem de sarcopenia (EWGSOP2).');
      add('Velocidade de marcha de 4 m (segundos)', 'opcional', 'Triagem de sarcopenia (EWGSOP2).');
    }
    if (c.funcao === 'nao_consigo') avisos.push('A pessoa não consegue levantar da cadeira sem apoiar as mãos: comece pelos testes com você ao lado e use a versão com apoio.');
    avisos.push('Idoso: só testes de baixo risco, nunca esforço máximo.');
  } else if (c.concurso) {
    publico = 'taf';
    bateria = BATERIA_DO_EDITAL[c.concurso];
    const nome = NOME_DO_EDITAL[c.concurso];
    BATERIAS_PUBLICAS[bateria].forEach((n, i) => add(n, 'essencial', i === 0 ? `Prova do edital (${nome}): mede onde a pessoa está hoje para planejar até a data da prova.` : `Prova do edital (${nome}).`));
    if (c.concurso === 'outro') avisos.push('Edital não informado: usei as provas mais comuns. Confira os índices do edital real antes de planejar.');
    else avisos.push('Os índices mudam a cada edital: confira o do concurso atual.');
  } else if (c.esporte || c.modalidade === 'performance') {
    publico = 'performance';
    const esporte = c.esporte || 'outro';
    for (const [n, motivo] of TESTE_DO_ESPORTE[esporte]) add(n, 'essencial', motivo);
    add('Salto vertical com contramovimento', 'essencial', 'Potência das pernas: acompanha a prontidão ao longo da temporada.');
    add('Teste de Illinois (segundos)', 'recomendado', 'Agilidade com mudança de direção.');
    const voltando = c.cuidados.some((r) => ['joelho', 'tornozelo', 'quadril'].includes(r));
    bateria = voltando ? 'retorno' : 'campo';
    if (voltando) {
      add('Salto unilateral em distância (single hop)', 'essencial', 'Retorno após lesão: compare a perna lesionada com a outra.');
      add('Equilíbrio unipodal (segundos)', 'recomendado', 'Controle do joelho e do tornozelo no retorno.');
      avisos.push('Dor ou lesão informada: faça os saltos com você ao lado e compare os dois lados (meta usual: 90% ou mais).');
    }
  } else {
    // Perfil geral: o que orienta a prescrição, em poucos minutos.
    const base = c.nivel === 'iniciante' || c.pausa || ['saude', 'emagrecimento'].includes(c.objetivo);
    if (c.nivel === 'avancado' && !c.pausa && ['condicionamento', 'emagrecimento'].includes(c.objetivo)) add('Teste de Cooper: corrida de 12 minutos (metros)', 'recomendado', 'Condicionamento de quem já treina forte: base para as zonas do cardio.');
    else add('Caminhada de 6 minutos (metros)', base ? 'essencial' : 'recomendado', c.pausa ? 'Volta de uma pausa: mede o ponto de partida sem exagerar.' : 'Condicionamento de base para escolher a intensidade do cardio.');
    add('Sentar e levantar da cadeira (30 s)', base ? 'essencial' : 'recomendado', 'Força das pernas e ponto de partida para comparar nos próximos meses.');
    add('Flexão de braço', 'recomendado', 'Força de empurrar com o peso do corpo.');
    add('Prancha abdominal (segundos)', 'opcional', 'Resistência do core, útil para escolher exercícios de tronco.');
    if (['forca', 'hipertrofia'].includes(c.objetivo) && c.nivel !== 'iniciante' && !c.pausa) {
      for (const n of CARGAS) add(n, 'recomendado', 'Estima a força máxima (1RM) sem levantar o máximo de verdade: base para as cargas.');
    }
    if (c.cuidados.includes('lombar') || c.cuidados.includes('quadril') || c.cuidados.includes('joelho')) add('Sentar e alcançar (centímetros)', 'opcional', 'Você tem cuidado com lombar, quadril ou joelho: a mobilidade ajuda a escolher os exercícios.');
    if (c.cuidados.includes('ombro')) add('Alcance das mãos atrás das costas (centímetros)', 'opcional', 'Você tem cuidado com o ombro: confere a mobilidade antes dos exercícios de empurrar.');
  }

  const gestante = c.condicoes.includes('gestante');
  const semLiberacao = c.triagem === 'vermelho';
  const quedasSerias = c.quedas.includes('caiu') || c.quedas.includes('instavel');
  const final = [];
  for (const t of lista) {
    let nome = t.nome;
    let i = info(nome);
    let adaptado = null;
    let motivo = t.motivo;
    // Dor na região do teste: usa a versão adaptada, se houver e servir; senão o teste sai.
    if (i.evita.some((r) => c.cuidados.includes(r))) {
      const alt = i.adaptado && info(i.adaptado);
      if (alt && !alt.evita.some((r) => c.cuidados.includes(r))) {
        adaptado = nome;
        nome = i.adaptado;
        i = alt;
        motivo = `${motivo} (versão adaptada, pelo cuidado informado)`;
      } else {
        avisos.push(`Tirei "${nome}" porque o aluno tem cuidado na região que ele exige.`);
        continue;
      }
    }
    // Iniciante, volta de pausa ou 50+: o teste de empurrar e o de core começam pela versão mais leve.
    const leve = c.nivel === 'iniciante' || c.pausa || (c.idade !== null && c.idade >= 50);
    if (!adaptado && leve && i.adaptado && ['Flexão de braço', 'Prancha abdominal (segundos)'].includes(nome)) {
      adaptado = nome;
      nome = i.adaptado;
      i = info(nome);
    }
    if (gestante && (i.max || /Prancha|Abdominal/.test(nome))) {
      avisos.push(`Tirei "${nome}" porque a aluna informou gestação.`);
      continue;
    }
    if ((c.idoso || c.menor) && i.max) continue;
    const ultimo = feitos.find((f) => f.nome === nome || f.nome === adaptado);
    const dias = ultimo && hoje ? diasDesde(ultimo.data, hoje) : null;
    if (dias !== null && dias < RETESTE_DIAS) continue;
    const faltaMaterial = c.recursos && !i.rec.every((r) => c.recursos.includes(r));
    const modo = i.auto && !faltaMaterial && !(quedasSerias && c.idoso) && !c.menor ? 'auto' : 'presencial';
    const item = { nome, prioridade: t.prioridade, motivo, modo, minutos: i.min };
    if (adaptado) item.adaptado = adaptado;
    if (dias !== null) item.reteste = true;
    if (semLiberacao) item.bloqueado = 'Peça a liberação médica antes de aplicar.';
    final.push(item);
  }
  final.sort((a, b) => ORDEM[a.prioridade] - ORDEM[b.prioridade]);
  const sugestoes = final.slice(0, LIMITE);

  if (semLiberacao) avisos.unshift('Saúde em vermelho: nenhum teste sai para o aluno antes da liberação médica registrada na ficha.');
  if (gestante) avisos.push('Gestação informada: sem testes de esforço máximo, abdominal ou prancha.');

  let minutos = 0;
  const pacote = [];
  if (!semLiberacao && !c.menor) {
    for (const s of sugestoes) {
      if (s.modo !== 'auto' || s.prioridade === 'opcional') continue;
      if (pacote.length >= 3 || minutos + s.minutos > 15) break;
      pacote.push(s.nome);
      minutos += s.minutos;
    }
  }
  return { publico, bateria: sugestoes.length ? bateria : null, sugestoes, pacote, minutosDoPacote: minutos, avisos };
}

// O que fazer com a sugestão quando o aluno é de consultoria (online): cria o pedido e avisa o aluno, cria e espera a aprovação do
// personal, ou nada. `automatico`: a regra do personal (padrão ou exceção do aluno). Menor de idade sempre espera o personal.
function decidirPedido(sug, { tipo, automatico, menor = false }) {
  if (tipo !== 'consultoria') return { criar: false, motivo: 'presencial' };
  if (!sug.pacote.length) return { criar: false, motivo: sug.avisos.some((a) => /liberação/.test(a)) ? 'saude' : 'sem-teste' };
  return { criar: true, enviar: !!automatico && !menor, testes: sug.pacote };
}

module.exports = { sugerirTestes, decidirPedido, contexto, INFO, BATERIAS_PUBLICAS, ESPORTES, CONCURSOS, QUEDAS, FUNCOES, RECURSOS, RETESTE_DIAS, LIMITE };
