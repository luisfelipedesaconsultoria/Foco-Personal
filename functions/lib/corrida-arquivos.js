// Corridas que vêm de fora: arquivos de relógio e de aplicativo (GPX, TCX e FIT) e o treino estruturado que vai para o relógio (TCX).
// Tudo vira o mesmo formato neutro, igual ao de uma corrida digitada, sem depender de nenhum fornecedor. Quando o Strava, o Garmin ou o Coros
// forem ligados por API, as atividades entram por `lerAtividade`/`registrar` do mesmo jeito (origem 'strava'), sem refazer nada.
//
//   lerAtividade(buffer, { nome, fusoMin }) -> { erro } | { formato, esporte, inicio, data, distanciaM, duracaoSeg, fcMedia, fcMax, desnivelM, voltas, externoId }
//   treinoEmTcx(sessao, zonas) -> texto XML de um treino estruturado (TCX "Workout") para importar no relógio.
//
// O FIT é o formato binário da Garmin (decodificado aqui: cabeçalho, mensagens de definição e de dados, sessão, voltas e registros);
// o GPX e o TCX são XML. Os três são lidos no servidor, nunca no aparelho do aluno.

const crypto = require('node:crypto');

const LIMITE_BYTES = 6 * 1024 * 1024;
const FIT_EPOCA = 631065600; // 31/12/1989, em segundos desde 1970
const ESPORTES_FIT_OK = new Set([0, 1, 10, 11, 17]); // genérico, corrida, treino, caminhada e trilha
const NAO_E_CORRIDA = /bik|cycl|ride|swim|row|ski|skat|golf|climb|surf/i;
const arred = (n, c = 0) => Math.round(n * 10 ** c) / 10 ** c;

// ---------- utilitários ----------
function dataLocal(inicioMs, fusoMin) {
  return new Date(inicioMs + fusoMin * 60000).toISOString().slice(0, 10);
}
const haversine = (a, b) => {
  const R = 6371000;
  const r = (g) => (g * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLon = r(b.lon - a.lon);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

// Resume uma lista de pontos { t (ms), lat, lon, alt, hr, dist? }: distância, tempo em movimento, subida, FC e parciais de 1 km.
function resumirPontos(pontos) {
  if (pontos.length < 2) return null;
  let dist = 0;
  let movimento = 0;
  let subida = 0;
  let base = pontos[0].alt;
  const voltas = [];
  let kmIni = { dist: 0, mov: 0, hrSoma: 0, hrN: 0 };
  const hrs = [];
  for (let i = 1; i < pontos.length; i += 1) {
    const a = pontos[i - 1];
    const b = pontos[i];
    const dt = (b.t - a.t) / 1000;
    const d = b.dist != null && a.dist != null ? b.dist - a.dist : a.lat != null && b.lat != null ? haversine(a, b) : 0;
    if (!(dt > 0) || d < 0) continue;
    const vel = d / dt;
    if (vel > 12) continue; // salto de GPS: nenhum corredor faz mais de 43 km/h
    dist += d;
    if (dt <= 30 && vel >= 0.3) movimento += dt; // parado ou pausado não conta como corrida
    if (b.alt != null && base != null) {
      if (b.alt - base >= 3) { subida += b.alt - base; base = b.alt; } else if (base - b.alt >= 3) base = b.alt; // só sobe de 3 m em 3 m: o GPS oscila
    } else if (b.alt != null) base = b.alt;
    if (b.hr) { hrs.push(b.hr); kmIni.hrSoma += b.hr; kmIni.hrN += 1; }
    while (dist - kmIni.dist >= 1000) {
      voltas.push({ km: voltas.length + 1, seg: Math.round(movimento - kmIni.mov), fc: kmIni.hrN ? Math.round(kmIni.hrSoma / kmIni.hrN) : null });
      kmIni = { dist: kmIni.dist + 1000, mov: movimento, hrSoma: 0, hrN: 0 };
    }
  }
  return {
    distanciaM: Math.round(dist),
    duracaoSeg: Math.round(movimento),
    fcMedia: hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null,
    fcMax: hrs.length ? Math.max(...hrs) : null,
    desnivelM: Math.round(subida),
    voltas: voltas.slice(0, 120),
  };
}

// ---------- GPX ----------
const attr = (tag, nome) => { const m = new RegExp(`${nome}="([^"]+)"`).exec(tag); return m ? m[1] : null; };
const valorTag = (trecho, re) => { const m = re.exec(trecho); return m ? m[1] : null; };

function lerGpx(texto) {
  const tipo = valorTag(texto, /<type>([^<]+)<\/type>/i);
  if (tipo && NAO_E_CORRIDA.test(tipo)) return { erro: 'Esse arquivo não é de uma corrida.' };
  const pontos = [];
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/gi;
  let m;
  while ((m = re.exec(texto))) {
    const lat = Number(attr(m[1], 'lat'));
    const lon = Number(attr(m[1], 'lon'));
    const t = Date.parse(valorTag(m[2], /<time>([^<]+)<\/time>/i));
    const alt = valorTag(m[2], /<ele>([^<]+)<\/ele>/i);
    const hr = valorTag(m[2], /<(?:[\w]+:)?hr>([^<]+)<\/(?:[\w]+:)?hr>/i);
    if (Number.isFinite(lat) && Number.isFinite(lon) && Number.isFinite(t)) pontos.push({ t, lat, lon, alt: alt == null ? null : Number(alt), hr: hr ? Number(hr) : null });
  }
  if (pontos.length < 2) return { erro: 'O arquivo GPX não tem percurso com horário.' };
  const r = resumirPontos(pontos);
  return r ? { formato: 'gpx', esporte: tipo || null, inicioMs: pontos[0].t, ...r } : { erro: 'Não consegui ler o percurso do arquivo.' };
}

// ---------- TCX ----------
function lerTcx(texto) {
  const esporte = valorTag(texto, /<Activity\b[^>]*Sport="([^"]+)"/i);
  if (esporte && NAO_E_CORRIDA.test(esporte)) return { erro: 'Esse arquivo não é de uma corrida.' };
  const voltas = [];
  const re = /<Lap\b([^>]*)>([\s\S]*?)<\/Lap>/gi;
  let m;
  let inicioMs = null;
  let dist = 0;
  let seg = 0;
  let hrPeso = 0;
  let hrMax = 0;
  let subida = 0;
  while ((m = re.exec(texto))) {
    const ini = Date.parse(attr(m[1], 'StartTime'));
    if (inicioMs == null && Number.isFinite(ini)) inicioMs = ini;
    const d = Number(valorTag(m[2], /<DistanceMeters>([^<]+)<\/DistanceMeters>/i));
    const s = Number(valorTag(m[2], /<TotalTimeSeconds>([^<]+)<\/TotalTimeSeconds>/i));
    const hr = Number(valorTag(m[2], /<AverageHeartRateBpm>\s*<Value>([^<]+)<\/Value>/i));
    const hm = Number(valorTag(m[2], /<MaximumHeartRateBpm>\s*<Value>([^<]+)<\/Value>/i));
    if (!(d >= 0) || !(s > 0)) continue;
    dist += d;
    seg += s;
    if (hr > 0) hrPeso += hr * s;
    if (hm > hrMax) hrMax = hm;
    voltas.push({ km: arred(dist / 1000, 2), seg: Math.round(s), fc: hr > 0 ? Math.round(hr) : null });
    let base = null;
    const alts = [...m[2].matchAll(/<AltitudeMeters>([^<]+)<\/AltitudeMeters>/gi)].map((x) => Number(x[1]));
    for (const a of alts) {
      if (base == null) base = a;
      else if (a - base >= 3) { subida += a - base; base = a; } else if (base - a >= 3) base = a;
    }
  }
  if (!(dist > 0) || !(seg > 0)) return { erro: 'O arquivo TCX não tem voltas com distância e tempo.' };
  return { formato: 'tcx', esporte, inicioMs: inicioMs || null, distanciaM: Math.round(dist), duracaoSeg: Math.round(seg), fcMedia: hrPeso > 0 ? Math.round(hrPeso / seg) : null, fcMax: hrMax || null, desnivelM: Math.round(subida), voltas: voltas.slice(0, 120) };
}

// ---------- FIT ----------
const TAMANHOS = { 0: 1, 1: 1, 2: 1, 3: 2, 4: 2, 5: 4, 6: 4, 7: 1, 8: 4, 9: 8, 10: 1, 11: 2, 12: 4, 13: 1, 14: 8, 15: 8, 16: 8 };
const INVALIDOS = { 0: 0xff, 2: 0xff, 4: 0xffff, 6: 0xffffffff, 10: 0, 11: 0, 12: 0 };

function lerValorFit(buf, pos, tamanho, tipo, little) {
  const base = tipo & 0x1f;
  if (base === 7 || base === 13) return undefined; // texto e bytes soltos: não usamos
  const t = TAMANHOS[base];
  if (!t || tamanho < t || tamanho > 8) return undefined;
  let v;
  switch (base) {
    case 1: v = buf.readInt8(pos); break;
    case 3: v = little ? buf.readInt16LE(pos) : buf.readInt16BE(pos); break;
    case 4: case 11: v = little ? buf.readUInt16LE(pos) : buf.readUInt16BE(pos); break;
    case 5: v = little ? buf.readInt32LE(pos) : buf.readInt32BE(pos); break;
    case 6: case 12: v = little ? buf.readUInt32LE(pos) : buf.readUInt32BE(pos); break;
    case 0: case 2: case 10: v = buf.readUInt8(pos); break;
    default: return undefined;
  }
  return INVALIDOS[base] !== undefined && v === INVALIDOS[base] ? undefined : v;
}

// Lê as mensagens do FIT que interessam: 18 (sessão), 19 (volta) e 20 (registro). Devolve { sessoes, voltas, registros }.
function decodificarFit(buf) {
  if (buf.length < 14 || buf.toString('ascii', 8, 12) !== '.FIT') return null;
  const tamCab = buf[0];
  const dados = buf.readUInt32LE(4);
  const fim = Math.min(buf.length - 2, tamCab + dados);
  const defs = {};
  const saida = { sessoes: [], voltas: [], registros: [] };
  let pos = tamCab;
  let ultimoTempo = 0;
  while (pos < fim) {
    const cab = buf[pos];
    pos += 1;
    let local;
    let ehDef = false;
    let comDev = false;
    if (cab & 0x80) local = (cab >> 5) & 0x03; // cabeçalho com tempo comprimido: sempre mensagem de dados
    else { local = cab & 0x0f; ehDef = !!(cab & 0x40); comDev = !!(cab & 0x20); }
    if (ehDef) {
      const little = buf[pos + 1] === 0;
      const global = little ? buf.readUInt16LE(pos + 2) : buf.readUInt16BE(pos + 2);
      const n = buf[pos + 4];
      pos += 5;
      const campos = [];
      for (let i = 0; i < n; i += 1) { campos.push({ num: buf[pos], tam: buf[pos + 1], tipo: buf[pos + 2] }); pos += 3; }
      let tamDev = 0;
      if (comDev) { const nd = buf[pos]; pos += 1; for (let i = 0; i < nd; i += 1) { tamDev += buf[pos + 1]; pos += 3; } }
      defs[local] = { global, little, campos, tamDev };
      continue;
    }
    const def = defs[local];
    if (!def) return null; // arquivo corrompido
    const msg = {};
    for (const c of def.campos) {
      const v = lerValorFit(buf, pos, c.tam, c.tipo, def.little);
      if (v !== undefined) msg[c.num] = v;
      pos += c.tam;
    }
    pos += def.tamDev;
    if (cab & 0x80) { const off = cab & 0x1f; ultimoTempo = (ultimoTempo & ~0x1f) + off + (off < (ultimoTempo & 0x1f) ? 0x20 : 0); msg[253] = ultimoTempo; }
    else if (msg[253] != null) ultimoTempo = msg[253];
    if (def.global === 18) saida.sessoes.push(msg);
    else if (def.global === 19) saida.voltas.push(msg);
    else if (def.global === 20) saida.registros.push(msg);
  }
  return saida;
}

function lerFit(buf) {
  const f = decodificarFit(buf);
  if (!f) return { erro: 'Não consegui ler esse arquivo FIT (parece corrompido).' };
  const s = f.sessoes[0];
  if (s && s[5] != null && !ESPORTES_FIT_OK.has(s[5])) return { erro: 'Esse arquivo não é de uma corrida.' };
  const alt = (r) => (r[78] != null ? r[78] / 5 - 500 : r[2] != null ? r[2] / 5 - 500 : null);
  const pontos = f.registros.filter((r) => r[253] != null).map((r) => ({ t: (r[253] + FIT_EPOCA) * 1000, dist: r[5] != null ? r[5] / 100 : null, alt: alt(r), hr: r[3] || null }));
  const voltas = f.voltas.map((v, i) => ({ km: i + 1, seg: Math.round((v[8] ?? v[7] ?? 0) / 1000), fc: v[15] || null, distM: v[9] != null ? Math.round(v[9] / 100) : null })).slice(0, 120);
  if (s && s[9] != null && s[9] > 0) {
    const seg = Math.round((s[8] ?? s[7] ?? 0) / 1000);
    if (!(seg > 0)) return { erro: 'O arquivo FIT não tem o tempo da corrida.' };
    const r = pontos.length >= 2 ? resumirPontos(pontos.filter((p) => p.dist != null)) : null;
    return {
      formato: 'fit',
      esporte: s[5] === 1 ? 'running' : null,
      inicioMs: s[2] != null ? (s[2] + FIT_EPOCA) * 1000 : pontos.length ? pontos[0].t : null,
      distanciaM: Math.round(s[9] / 100),
      duracaoSeg: seg,
      fcMedia: s[16] || null,
      fcMax: s[17] || null,
      desnivelM: s[22] != null ? s[22] : r ? r.desnivelM : 0,
      voltas: r && r.voltas.length ? r.voltas : voltas,
    };
  }
  if (pontos.length >= 2) {
    const r = resumirPontos(pontos);
    if (r && r.distanciaM > 0) return { formato: 'fit', esporte: null, inicioMs: pontos[0].t, ...r };
  }
  return { erro: 'O arquivo FIT não tem uma corrida com distância e tempo.' };
}

// ---------- entrada única ----------
// `arquivo`: Buffer ou texto. `nome`: nome do arquivo (ajuda a reconhecer o formato). `fusoMin`: fuso do aluno em minutos (Brasil: -180).
function lerAtividade(arquivo, { nome = '', fusoMin = -180 } = {}) {
  const buf = Buffer.isBuffer(arquivo) ? arquivo : Buffer.from(String(arquivo || ''), 'utf8');
  if (!buf.length) return { erro: 'Arquivo vazio.' };
  if (buf.length > LIMITE_BYTES) return { erro: 'Arquivo grande demais (até 6 MB).' };
  let r;
  if (buf.length > 14 && buf.toString('ascii', 8, 12) === '.FIT') r = lerFit(buf);
  else {
    const texto = buf.toString('utf8');
    if (/<TrainingCenterDatabase/i.test(texto) || /\.tcx$/i.test(nome)) r = lerTcx(texto);
    else if (/<gpx\b/i.test(texto) || /\.gpx$/i.test(nome)) r = lerGpx(texto);
    else return { erro: 'Formato não reconhecido. Envie um arquivo FIT, GPX ou TCX.' };
  }
  if (r.erro) return r;
  if (!(r.distanciaM >= 200) || !(r.duracaoSeg >= 60)) return { erro: 'A atividade é curta demais para virar uma corrida (mínimo de 200 m e 1 minuto).' };
  const kmh = (r.distanciaM / r.duracaoSeg) * 3.6;
  if (kmh > 30) return { erro: 'A velocidade média desse arquivo é alta demais para uma corrida a pé.' };
  if (!r.inicioMs) return { erro: 'O arquivo não traz a data da atividade.' };
  const inicio = new Date(r.inicioMs).toISOString();
  return {
    formato: r.formato,
    esporte: r.esporte || null,
    inicio,
    data: dataLocal(r.inicioMs, fusoMin),
    distanciaM: r.distanciaM,
    duracaoSeg: r.duracaoSeg,
    fcMedia: r.fcMedia || null,
    fcMax: r.fcMax || null,
    desnivelM: r.desnivelM || 0,
    voltas: r.voltas || [],
    externoId: crypto.createHash('sha1').update(`${inicio}|${r.distanciaM}|${r.duracaoSeg}`).digest('hex').slice(0, 24),
  };
}

// ---------- treino estruturado para o relógio (TCX "Workout") ----------
const xml = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

// Alvo de velocidade da zona (m/s), se o aluno tem ritmo nessa zona.
function alvoDaZona(zonas, z) {
  const zona = (zonas || []).find((x) => x.zona === z);
  const r = zona && zona.ritmo;
  if (!r || !r.maisRapido) return null;
  const lento = r.maisLento || Math.round(r.maisRapido * 1.25);
  return { baixo: arred(1000 / lento, 2), alto: arred(1000 / r.maisRapido, 2) };
}

const INTENSIDADE = { aquecimento: 'Warmup', volta: 'Cooldown' };

// Converte os blocos de uma sessão do plano em passos do relógio. Cada bloco aponta para uma zona; o alvo de ritmo vem das zonas atuais do aluno.
function treinoEmTcx(sessao, zonas = [], ritmoDeZona = () => 330) {
  let id = 0;
  const duracao = (b) => {
    if (b.km != null) return `<Duration xsi:type="Distance_t"><Meters>${Math.round(b.km * 1000)}</Meters></Duration>`;
    if (b.metros) return `<Duration xsi:type="Distance_t"><Meters>${Math.round(b.metros)}</Meters></Duration>`;
    return `<Duration xsi:type="Time_t"><Seconds>${Math.round((b.min != null ? b.min : (b.seg || 60) / 60) * 60)}</Seconds></Duration>`;
  };
  const alvo = (z) => {
    const a = alvoDaZona(zonas, z);
    return a ? `<Target xsi:type="Speed_t"><SpeedZone xsi:type="CustomSpeedZone_t"><LowInMetersPerSecond>${a.baixo}</LowInMetersPerSecond><HighInMetersPerSecond>${a.alto}</HighInMetersPerSecond></SpeedZone></Target>` : '<Target xsi:type="None_t"/>';
  };
  const passo = (nome, intens, dur, z) => { id += 1; return `<Step xsi:type="Step_t"><StepId>${id}</StepId><Name>${xml(String(nome).slice(0, 15))}</Name>${dur}<Intensity>${intens}</Intensity>${alvo(z)}</Step>`; };
  const passos = [];
  for (const b of sessao.blocos || []) {
    const z = b.zona || 2;
    if (b.papel === 'caminhada_corrida') {
      const reps = Math.max(1, Math.round(b.totalMin / (b.correr + b.caminhar)));
      const filhos = [passo('Correr', 'Active', `<Duration xsi:type="Time_t"><Seconds>${b.correr * 60}</Seconds></Duration>`, 2), passo('Caminhar', 'Resting', `<Duration xsi:type="Time_t"><Seconds>${b.caminhar * 60}</Seconds></Duration>`, 1)];
      id += 1;
      passos.push(`<Step xsi:type="Repeat_t"><StepId>${id}</StepId><Repetitions>${reps}</Repetitions>${filhos.join('')}</Step>`);
    } else if (b.reps) {
      const p = b.pausa || {};
      const pausaSeg = p.min != null ? p.min * 60 : p.seg != null ? p.seg : 60;
      const filhos = [passo(`Z${z}`, 'Active', duracao(b), z), passo('Pausa', 'Resting', `<Duration xsi:type="Time_t"><Seconds>${Math.round(pausaSeg)}</Seconds></Duration>`, p.zona || 1)];
      id += 1;
      passos.push(`<Step xsi:type="Repeat_t"><StepId>${id}</StepId><Repetitions>${b.reps}</Repetitions>${filhos.join('')}</Step>`);
    } else passos.push(passo(b.papel === 'principal' || b.papel === 'prova' || b.papel === 'ritmo' || b.papel === 'teste' ? `Z${z}` : b.papel, INTENSIDADE[b.papel] || 'Active', duracao(b), z));
  }
  const nome = String(sessao.nome || 'Treino').slice(0, 15);
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<Folders><Workouts><Running Name="Foco Personal"><WorkoutNameRef><Id>${xml(nome)}</Id></WorkoutNameRef></Running></Workouts></Folders>
<Workouts><Workout Sport="Running"><Name>${xml(nome)}</Name>${passos.join('')}</Workout></Workouts>
</TrainingCenterDatabase>
`;
}

module.exports = { LIMITE_BYTES, lerAtividade, treinoEmTcx, decodificarFit, resumirPontos };
