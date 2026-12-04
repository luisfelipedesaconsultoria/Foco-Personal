// Avaliações físicas: modelos prontos (avaliacoes-modelos.json, os mesmos que o app mostra),
// validação das medidas e cálculos (IMC, relação cintura-altura, % de gordura, VO2 máximo).

const { modelos } = require('./avaliacoes-modelos.json');

const porId = Object.fromEntries(modelos.map((m) => [m.id, m]));
const arred = (n, casas = 1) => (Number.isFinite(n) ? Math.round(n * 10 ** casas) / 10 ** casas : null);

// Só aceita as medidas do modelo, como número dentro da faixa plausível. Devolve { medidas } ou { erro }.
function validarMedidas(tipo, bruto, extras = {}) {
  const modelo = porId[tipo];
  if (!modelo) return { erro: 'Tipo de avaliação inválido.' };
  const entrada = bruto && typeof bruto === 'object' ? bruto : {};
  const medidas = {};
  for (const c of modelo.campos) {
    const v = entrada[c.key];
    if (v === undefined || v === null || v === '') {
      if (c.obrigatorio) return { erro: `Informe ${c.label.toLowerCase()}.` };
      continue;
    }
    const n = Number(String(v).replace(',', '.'));
    if (!Number.isFinite(n) || n < c.min || n > c.max) return { erro: `${c.label}: use um valor entre ${c.min} e ${c.max} ${c.unit}.` };
    medidas[c.key] = n;
  }
  // Dados que o cálculo de gordura (dobras) precisa e o cadastro pode não ter.
  for (const k of ['sexo', 'idade']) {
    if (tipo !== 'dobras' || entrada[k] === undefined || entrada[k] === '') continue;
    if (k === 'sexo') {
      if (!['masculino', 'feminino'].includes(entrada.sexo)) return { erro: 'Sexo inválido.' };
      medidas.sexo = entrada.sexo;
    } else {
      const idade = Number(entrada.idade);
      if (!Number.isFinite(idade) || idade < 10 || idade > 100) return { erro: 'Idade inválida.' };
      medidas.idade = idade;
    }
  }
  if (!modelo.campos.some((c) => medidas[c.key] !== undefined)) return { erro: 'Preencha pelo menos uma medida.' };
  return { medidas };
}

// ---------- modelos personalizados do personal ----------
const TIPOS_CAMPO = ['numero', 'foto', 'escala', 'sim_nao', 'texto'];

// Valida a lista de campos de um modelo. Devolve { campos } (limpos) ou { erro }.
function validarModelo(brutos) {
  if (!Array.isArray(brutos) || brutos.length < 1 || brutos.length > 40) return { erro: 'Escolha de 1 a 40 itens para o modelo.' };
  const vistos = new Set();
  const campos = [];
  for (const c of brutos) {
    const tipo = c && c.tipo === undefined ? 'numero' : c && c.tipo;
    const key = String((c && c.key) || '');
    const label = String((c && c.label) || '').trim();
    if (!TIPOS_CAMPO.includes(tipo) || !/^[a-z0-9_]{1,40}$/.test(key) || !label || label.length > 60) return { erro: 'Item do modelo inválido.' };
    if (vistos.has(key)) return { erro: 'Itens repetidos no modelo.' };
    vistos.add(key);
    if (tipo === 'numero') {
      const min = Number(c.min);
      const max = Number(c.max);
      const unit = String(c.unit || '').slice(0, 12);
      if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max || Math.abs(min) > 1e6 || Math.abs(max) > 1e6) return { erro: `Faixa inválida em ${label}.` };
      campos.push({ key, label, tipo, unit, min, max, ...(c.dica ? { dica: String(c.dica).slice(0, 120) } : {}) });
    } else {
      campos.push({ key, label, tipo });
    }
  }
  return { campos };
}

// Medidas de um modelo personalizado (esquema = campos do modelo). Fotos não entram aqui.
function validarMedidasCampos(esquema, bruto) {
  const entrada = bruto && typeof bruto === 'object' ? bruto : {};
  const medidas = {};
  for (const c of esquema) {
    if (c.tipo === 'foto') continue;
    const v = entrada[c.key];
    if (v === undefined || v === null || v === '') {
      if (c.obrigatorio) return { erro: `Informe ${c.label.toLowerCase()}.` };
      continue;
    }
    if (!c.tipo || c.tipo === 'numero') {
      const n = Number(String(v).replace(',', '.'));
      if (!Number.isFinite(n) || n < c.min || n > c.max) return { erro: `${c.label}: use um valor entre ${c.min} e ${c.max} ${c.unit || ''}`.trim() + '.' };
      medidas[c.key] = n;
    } else if (c.tipo === 'escala') {
      const n = Math.round(Number(v));
      if (!Number.isFinite(n) || n < 1 || n > 5) return { erro: `${c.label}: escolha de 1 a 5.` };
      medidas[c.key] = n;
    } else if (c.tipo === 'sim_nao') {
      medidas[c.key] = v === true || v === 'sim';
    } else if (c.tipo === 'texto') {
      const t = String(v).trim().slice(0, 300);
      if (t) medidas[c.key] = t;
    }
  }
  return { medidas };
}

function classificarImc(imc) {
  if (imc < 18.5) return 'Abaixo do peso';
  if (imc < 25) return 'Peso adequado';
  if (imc < 30) return 'Sobrepeso';
  return 'Obesidade';
}

// Jackson e Pollock (3 dobras) + equação de Siri. Homens: peitoral, abdominal, coxa. Mulheres: tríceps, supra-ilíaca, coxa.
function gorduraJP3(m, sexo, idade) {
  const chaves = sexo === 'masculino' ? ['peitoral', 'abdominal', 'coxa'] : ['triceps', 'suprailiaca', 'coxa'];
  if (!chaves.every((k) => m[k] !== undefined)) return null;
  const s = chaves.reduce((t, k) => t + m[k], 0);
  const densidade =
    sexo === 'masculino'
      ? 1.10938 - 0.0008267 * s + 0.0000016 * s * s - 0.0002574 * idade
      : 1.0994921 - 0.0009929 * s + 0.0000023 * s * s - 0.0001392 * idade;
  const pct = 495 / densidade - 450;
  return pct > 1 && pct < 70 ? arred(pct) : null;
}

// Resultados derivados das medidas. `aluno` traz { genero, idade, altura? } do cadastro.
function calcular(tipo, m, aluno = {}) {
  const r = {};
  const altura = m.altura;
  const livre = !porId[tipo]; // modelo personalizado: calcula o que os itens permitirem
  if (tipo === 'basica' || livre) {
    if (m.peso && altura) {
      r.imc = arred(m.peso / (altura / 100) ** 2);
      r.classificacaoImc = classificarImc(r.imc);
    }
    if (m.cintura && altura) {
      r.relacaoCinturaAltura = arred(m.cintura / altura, 2);
      r.riscoCintura = r.relacaoCinturaAltura >= 0.5 ? 'Atenção: 0,50 ou mais' : 'Dentro do esperado';
    }
    if (m.cintura && m.quadril) r.relacaoCinturaQuadril = arred(m.cintura / m.quadril, 2);
  }
  if (tipo === 'dobras' || livre) {
    const sexo = m.sexo || aluno.genero;
    const idade = m.idade || aluno.idade;
    const temDobras = ['peitoral', 'abdominal', 'triceps', 'suprailiaca'].some((k) => m[k] !== undefined);
    if (livre && !temDobras) {
      /* modelo personalizado sem dobras: nada a calcular */
    } else if (sexo !== 'masculino' && sexo !== 'feminino') r.aviso = 'Informe o sexo para calcular o percentual de gordura.';
    else if (!idade) r.aviso = 'Informe a idade para calcular o percentual de gordura.';
    else {
      const g = gorduraJP3(m, sexo, idade);
      if (g === null) r.aviso = 'Faltam dobras para calcular o percentual de gordura.';
      else {
        r.gordura = g;
        if (m.peso) {
          r.massaGordaKg = arred((m.peso * g) / 100);
          r.massaMagraKg = arred(m.peso - r.massaGordaKg);
        }
      }
    }
  }
  if ((tipo === 'bioimpedancia' || livre) && m.gordura !== undefined) {
    r.gordura = m.gordura;
    if (m.peso) r.massaMagraKg = arred(m.peso - (m.peso * m.gordura) / 100);
  }
  if ((tipo === 'desempenho' || livre) && m.corrida_12min) {
    // Teste de Cooper: VO2 máx (ml/kg/min) = (distância em m − 504,9) / 44,73.
    const vo2 = arred((m.corrida_12min - 504.9) / 44.73);
    if (vo2 > 0) r.vo2max = vo2;
  }
  return r;
}

// O que alimenta a evolução do corpo (tela Evolução e relatórios): peso, cintura e % de gordura.
function paraPeriodo(m, r) {
  const peso = m.peso ?? null;
  const cintura = m.cintura ?? null;
  const gordura = r.gordura ?? null;
  return peso === null && cintura === null && gordura === null ? null : { peso, cintura, gordura };
}

module.exports = { modelos, porId, validarMedidas, validarMedidasCampos, validarModelo, TIPOS_CAMPO, calcular, paraPeriodo, classificarImc, gorduraJP3 };
