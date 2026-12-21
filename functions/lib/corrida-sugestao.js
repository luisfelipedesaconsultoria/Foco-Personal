// Plano de corrida sugerido pelo sistema, a partir da anamnese de corrida do aluno (lib/diagnostico.js) e do que ele já correu.
// Devolve o `corpo` que o assistente de prescrição já entende (prova, nível, dias, km atuais...) e, para cada escolha, o motivo em uma frase,
// para o personal conferir e trocar o que quiser. Nada é gravado aqui: é só o ponto de partida.

const { lerGuardado, semanasAte } = require('./diagnostico');

const DIAS_DA_SEMANA = { 3: [2, 4, 7], 4: [2, 4, 6, 7], 5: [1, 2, 4, 6, 7], 6: [1, 2, 3, 4, 6, 7] };
const KM_DA_FAIXA = { zero: 0, ate10: 8, '10a25': 18, '25a45': 35, mais45: 50 };
const PROVA_DO_NIVEL = { iniciante: '5k', intermediario: '10k', avancado: '21k' };
const ROTULO_LESAO = { joelho: 'joelho', canela: 'canela', tendao: 'tendão de Aquiles', pe: 'pé', quadril: 'quadril', costas: 'costas' };
const DIAS_MIN_DA_PROVA = { '30k': 4, '42k': 4, '55k': 5, ultra: 5 };
const ETAPA_DO_SEGUIDO = { nao: 0, ate5: 2, '5a10': 4, '10a20': 6 }; // etapa da corrida e caminhada pelo tempo que ele corre sem parar (0 a 7)
const KM_DO_MAIOR = { nenhum: 0, ate3: 2, '3a6': 4.5, '6a10': 8, '10a16': 13, mais16: 18 };

// Completa o que o personal não escolheu com o que o sistema sugere para o aluno (origem "automático"): ele escolhe a prova, os dias e as semanas,
// e o sistema monta o resto pelo perfil, qualquer que seja o nível da ficha. O que o personal escolheu nunca é trocado. Sem anamnese respondida, nada muda.
function completarComSugestao(corpo, sugestao) {
  const c = corpo || {};
  if (c.origem === 'manual' || !sugestao) return c;
  const s = sugestao.corpo;
  const falta = (k) => c[k] === undefined || c[k] === null || c[k] === '';
  const saida = { ...c };
  if (falta('nivel') && s.nivel !== undefined) saida.nivel = s.nivel; // o nível da ficha vale mesmo sem anamnese
  if (!sugestao.respondeu) return saida;
  for (const k of ['distribuicao', 'modelo', 'aliviar', 'ambicao']) if (falta(k) && s[k] !== undefined) saida[k] = s[k];
  if (s.estimulos) saida.estimulos = { ...s.estimulos, ...(c.estimulos || {}) };
  return saida;
}

// `diagnostico`: { respostas } ou null · `aluno`: { nivel, idade } · `kmRecentes`: média de km por semana nas últimas 4 semanas (ou null)
function sugerirPlano({ diagnostico = null, aluno = {}, kmRecentes = null, hoje }) {
  const r = diagnostico ? lerGuardado(diagnostico.respostas) : {};
  const respondeu = ['corridaTempo', 'corridaKm', 'corridaProva', 'corridaDias', 'corridaMelhor5k', 'corridaLongao', 'corridaLesao', 'corridaSeguido', 'corridaMaior', 'corridaRetorno'].some((k) => r[k] !== undefined);
  const motivos = [];
  const motivo = (id, texto) => motivos.push({ id, texto });
  const corpo = { origem: 'sugerido' };

  // Quilometragem de hoje: o que o aluno correu de verdade vale mais do que o que ele disse.
  let kmAtuais = null;
  if (kmRecentes !== null && kmRecentes !== undefined) {
    kmAtuais = kmRecentes;
    motivo('kmAtuais', `Começa de ${String(kmRecentes).replace('.', ',')} km por semana: é a média das corridas que ele registrou nas últimas 4 semanas.`);
  } else if (r.corridaKm) {
    kmAtuais = KM_DA_FAIXA[r.corridaKm];
    motivo('kmAtuais', r.corridaKm === 'zero' ? 'Hoje não corre: o plano começa do zero, com corrida e caminhada.' : `Começa de cerca de ${kmAtuais} km por semana, o que ele contou na anamnese.`);
  }
  if (kmAtuais !== null) corpo.kmAtuais = kmAtuais;

  // Nível: tempo de corrida e quilometragem. Sem resposta, vale o nível da ficha.
  let nivel = ['iniciante', 'intermediario', 'avancado'].includes(aluno.nivel) ? aluno.nivel : 'intermediario';
  if (r.corridaTempo || r.corridaKm) {
    const pouco = ['nunca', 'ate6m'].includes(r.corridaTempo) || ['zero', 'ate10'].includes(r.corridaKm);
    const muito = r.corridaTempo === 'mais2a' && ['25a45', 'mais45'].includes(r.corridaKm);
    nivel = pouco ? 'iniciante' : muito ? 'avancado' : 'intermediario';
    motivo('nivel', pouco ? 'Nível iniciante: corre há pouco tempo ou pouco por semana, então vamos construir base com calma.' : muito ? 'Nível avançado: corre há mais de 2 anos e já faz boa quilometragem.' : 'Nível intermediário: já tem rotina de corrida, mas ainda há espaço para crescer com segurança.');
  } else motivo('nivel', `Nível ${nivel} (da ficha): o aluno ainda não contou sobre a corrida.`);
  corpo.nivel = nivel;

  // Como ele entra: voltando de lesão (mais devagar), do zero (corrida e caminhada) ou já correndo. O que ele consegue correr seguido define a etapa.
  const lesoes = (r.corridaLesao || []).filter((x) => x !== 'nenhum');
  const voltando = (r.corridaRetorno && r.corridaRetorno !== 'nao') || (r.condicoes || []).includes('cirurgia');
  const naoCorre = kmAtuais === 0 || (kmAtuais === null && (r.corridaTempo === 'nunca' || r.corridaKm === 'zero')) || ['nao', 'ate5'].includes(r.corridaSeguido);
  let entrada = voltando ? 'retorno' : naoCorre && (kmAtuais === null || kmAtuais < 6) ? 'zero' : 'regular';
  if (entrada === 'regular' && r.corridaSeguido === undefined && nivel === 'iniciante' && (kmAtuais === null || kmAtuais < 6)) entrada = 'zero';
  const perfil = { entrada, estagio: r.corridaSeguido in ETAPA_DO_SEGUIDO ? ETAPA_DO_SEGUIDO[r.corridaSeguido] : null, longaoAtualKm: r.corridaMaior ? KM_DO_MAIOR[r.corridaMaior] || null : null, lesoes };
  corpo.entrada = entrada;
  if (entrada !== 'regular' && perfil.estagio !== null) corpo.estagio = perfil.estagio;
  if (entrada === 'retorno') motivo('entrada', r.corridaRetorno === 'aguardando' ? 'Está voltando de uma lesão ou cirurgia e ainda sem liberação: o plano começa bem devagar, com corrida e caminhada. Só comece depois do aval do médico ou do fisioterapeuta.' : 'Está voltando de uma lesão ou cirurgia: o plano começa bem devagar, com corrida e caminhada, sem treino forte nas primeiras semanas.');
  else if (entrada === 'zero') motivo('entrada', 'Ainda não corre sem parar: começa com corrida e caminhada, em etapas que crescem de semana a semana. O teste de Cooper ajusta o ponto de partida.');
  else motivo('entrada', 'Já corre: começa direto nas corridas contínuas.');
  if (corpo.estagio !== undefined) motivo('estagio', `Etapa ${corpo.estagio + 1} de 8 da corrida e caminhada: é o que ele conseguiu correr sem parar (o teste, se ele fizer, pode adiantar ou atrasar).`);
  if (perfil.longaoAtualKm) motivo('longao', `O maior treino dele nos últimos 2 meses foi de cerca de ${String(perfil.longaoAtualKm).replace('.', ',')} km: o longão do plano parte daí.`);
  if (entrada !== 'regular') {
    corpo.ambicao = 'conservador';
    motivo('ambicao', 'Plano conservador: o longão e o volume de pico ficam um pouco abaixo da referência da prova, para proteger quem está começando ou voltando.');
  }

  // Prova.
  let prova = r.corridaProva && r.corridaProva !== 'nenhuma' ? r.corridaProva : null;
  if (prova) motivo('prova', 'A prova que o aluno disse que quer fazer.');
  else {
    prova = PROVA_DO_NIVEL[nivel];
    motivo('prova', `Ele ainda não escolheu a prova: sugeri ${prova === '5k' ? '5 km' : prova === '10k' ? '10 km' : 'a meia maratona'}, uma meta realista para o nível.`);
  }
  corpo.prova = prova;

  // Dias por semana: o que ele pode, com o mínimo que a prova pede.
  let nDias = r.corridaDias || ({ iniciante: 3, intermediario: 4, avancado: 5 })[nivel];
  const minimo = DIAS_MIN_DA_PROVA[prova] || 3;
  if (nDias < minimo) {
    motivo('dias', `${minimo} dias por semana: a ${prova === 'ultra' ? 'ultramaratona' : `prova de ${prova.replace('k', ' km')}`} pede ao menos isso (o aluno disse ${nDias}). Confirme com ele.`);
    nDias = minimo;
  } else motivo('dias', r.corridaDias ? `${nDias} dias por semana, como o aluno pode.` : `${nDias} dias por semana: o padrão para o nível. Ele não contou quantos dias pode correr.`);
  const dias = DIAS_DA_SEMANA[nDias] || DIAS_DA_SEMANA[4];
  // O longão no dia que ele prefere (sábado ou domingo), se couber nos dias escolhidos.
  const diaLongao = r.corridaLongao === 'sabado' && dias.includes(6) ? 6 : 7;
  corpo.dias = dias;
  corpo.diaLongao = diaLongao;
  if (r.corridaLongao) motivo('longao', `Longão no ${diaLongao === 6 ? 'sábado' : 'domingo'}, o dia que ele prefere.`);

  // Prazo: a data da meta, se ele informou uma e há tempo (8 semanas ou mais).
  const sem = r.metaData && hoje ? semanasAte(r.metaData, hoje) : null;
  if (r.metaData && sem && sem >= 8) {
    corpo.dataProva = r.metaData;
    motivo('prazo', 'O plano termina na data da meta que o aluno informou.');
  }

  // Segurança: progressão mais lenta para quem tem lesão, mais idade ou pouca recuperação.
  const idade = Number(aluno.idade) || null;
  const lento = nivel === 'iniciante' || lesoes.length > 0 || (idade && idade >= 50) || r.sono === 'menos6' || r.estresse === 'alto';
  // A progressão fica no automático (o sistema sobe o volume e o longão pelo que a prova pede, em passos do tamanho do perfil); quem é cauteloso alivia a cada 3 semanas.
  if (lento) corpo.aliviar = 3;
  perfil.cuidado = !!lento;
  const porque = [nivel === 'iniciante' ? 'é iniciante' : null, lesoes.length ? `já teve lesão (${lesoes.map((l) => ROTULO_LESAO[l]).join(', ')})` : null, idade && idade >= 50 ? 'tem 50 anos ou mais' : null, r.sono === 'menos6' ? 'dorme pouco' : null, r.estresse === 'alto' ? 'está com estresse alto' : null].filter(Boolean);
  motivo('progressao', lento ? `Progressão automática, com passos curtos e alívio a cada 3 semanas, porque ${porque.join(' e ')}.` : 'Progressão automática: o volume e o longão sobem até o que a prova pede, em passos seguros para quem já corre.');

  // Estímulos: o que fica desligado para proteger o aluno.
  const estimulos = {};
  const desliga = (ids, texto) => { ids.forEach((id) => { estimulos[id] = false; }); motivo('estimulos', texto); };
  if (nivel === 'iniciante') desliga(['tiros', 'piramide', 'ladeira', 'longao_progressivo'], 'Tiros, pirâmide, ladeira e longão progressivo ficam desligados: o iniciante ganha mais com estímulos intervalados curtos (fartlek) e ritmos moderados.');
  if (entrada === 'retorno') desliga(['intervalado', 'piramide', 'tiros', 'ladeira', 'subidas', 'longao_progressivo', 'strides'], 'Treinos fortes e aceleradas ficam desligados: quem volta de lesão primeiro reconstrói a base, sem impacto alto.');
  if (lesoes.some((l) => ['joelho', 'canela', 'tendao', 'pe'].includes(l))) desliga(['tiros', 'ladeira', 'subidas'], 'Tiros e subidas ficam desligados por causa da lesão relatada: o impacto alto é o que mais pesa nesses casos.');
  if (Object.keys(estimulos).length) corpo.estimulos = estimulos;

  // Modelo e distribuição de intensidade.
  corpo.modelo = nivel === 'iniciante' ? 'classica' : nivel === 'avancado' && ['5k', '10k'].includes(prova) ? 'blocos' : 'classica';
  motivo('modelo', corpo.modelo === 'blocos' ? 'Periodização em blocos: para o avançado em prova curta, concentra a intensidade em cada fase.' : 'Periodização clássica: base, desenvolvimento e específico, a mais segura e previsível.');
  corpo.distribuicao = ['5k', '10k', '15k'].includes(prova) && nivel !== 'iniciante' ? 'polarizado' : 'piramidal';
  motivo('distribuicao', corpo.distribuicao === 'polarizado' ? 'Intensidade polarizada: muito treino leve e poucos treinos fortes (o que a pesquisa mostra funcionar nas provas curtas).' : 'Intensidade piramidal: mais treino moderado, bom para provas longas e para quem ainda constrói base.');

  const faltando = [];
  if (!respondeu) faltando.push('O aluno ainda não respondeu a anamnese de corrida: peça para ele responder em Perfil de treino. Até lá, a sugestão usa só o nível da ficha.');
  return { respondeu, corpo, motivos, avisos: faltando, perfil };
}

module.exports = { sugerirPlano, completarComSugestao };
