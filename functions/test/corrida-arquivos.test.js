// Importação de corridas (GPX, TCX, FIT) e treino estruturado para o relógio, com arquivos sintéticos.
const test = require('node:test');
const assert = require('node:assert/strict');
const { lerAtividade, treinoEmTcx } = require('../lib/corrida-arquivos');
const { gerarPlano, lerParametros } = require('../lib/corrida-plano');

// 5 km a 6:00/km (1 m a cada 1,2 s... 3 m/s => 1000 pontos de 5 s = 5000 m em ~1667 s), com FC 150 e subida leve.
function gpx({ tipo = 'running', pontos = 340, hr = true } = {}) {
  const ini = Date.parse('2026-12-14T09:00:00Z');
  const linhas = [];
  for (let i = 0; i < pontos; i += 1) {
    const lat = -23.5 + (i * 15) / 111320; // 15 m por ponto
    const t = new Date(ini + i * 5000).toISOString();
    linhas.push(`<trkpt lat="${lat}" lon="-46.6"><ele>${760 + (i % 40 < 20 ? i % 20 : 20 - (i % 20)) }</ele><time>${t}</time>${hr ? '<extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>150</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions>' : ''}</trkpt>`);
  }
  return `<?xml version="1.0"?><gpx version="1.1"><trk><type>${tipo}</type><trkseg>${linhas.join('')}</trkseg></trk></gpx>`;
}

function tcx(sport = 'Running') {
  return `<?xml version="1.0"?><TrainingCenterDatabase><Activities><Activity Sport="${sport}"><Id>2026-12-14T09:00:00Z</Id>
<Lap StartTime="2026-12-14T09:00:00Z"><TotalTimeSeconds>1800</TotalTimeSeconds><DistanceMeters>5000</DistanceMeters><AverageHeartRateBpm><Value>152</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>171</Value></MaximumHeartRateBpm><Track><Trackpoint><AltitudeMeters>760</AltitudeMeters></Trackpoint><Trackpoint><AltitudeMeters>770</AltitudeMeters></Trackpoint></Track></Lap>
<Lap StartTime="2026-12-14T09:30:00Z"><TotalTimeSeconds>600</TotalTimeSeconds><DistanceMeters>2000</DistanceMeters><AverageHeartRateBpm><Value>160</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>175</Value></MaximumHeartRateBpm></Lap>
</Activity></Activities></TrainingCenterDatabase>`;
}

// FIT mínimo: cabeçalho de 14 bytes, definição + dados da mensagem 18 (sessão) e de uma volta (19).
function fit({ esporte = 1, distCm = 1000000, tempoMs = 3000000 } = {}) {
  const partes = [];
  const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return [...b]; };
  // definição: local 0, little endian, global 18, 6 campos: 253 ts(4), 2 start(4), 5 sport(1), 7 tempo total(4), 9 distância(4), 16 fc média(1)
  partes.push(Buffer.from([0x40, 0, 0, 18, 0, 6, 253, 4, 0x86, 2, 4, 0x86, 5, 1, 0x00, 7, 4, 0x86, 9, 4, 0x86, 16, 1, 0x02]));
  const inicioFit = Math.floor(Date.parse('2026-12-14T09:00:00Z') / 1000) - 631065600;
  partes.push(Buffer.from([0x00, ...u32(inicioFit + 3000), ...u32(inicioFit), esporte, ...u32(tempoMs), ...u32(distCm), 148]));
  const dados = Buffer.concat(partes);
  const cab = Buffer.alloc(14);
  cab[0] = 14;
  cab[1] = 0x20;
  cab.writeUInt16LE(2100, 2);
  cab.writeUInt32LE(dados.length, 4);
  cab.write('.FIT', 8, 'ascii');
  return Buffer.concat([cab, dados, Buffer.alloc(2)]);
}

test('GPX de corrida: distância, tempo, FC e data no fuso do aluno', () => {
  const r = lerAtividade(gpx(), { nome: 'corrida.gpx' });
  assert.equal(r.erro, undefined);
  assert.equal(r.formato, 'gpx');
  assert.ok(r.distanciaM > 5000 && r.distanciaM < 5200, `distância ${r.distanciaM}`);
  assert.ok(r.duracaoSeg > 1650 && r.duracaoSeg < 1720);
  assert.equal(r.fcMedia, 150);
  assert.equal(r.data, '2026-12-14');
  assert.ok(r.voltas.length >= 5 && r.voltas[0].fc === 150);
  assert.ok(r.externoId.length >= 20);
});

test('GPX de bicicleta e arquivo curto são recusados', () => {
  assert.match(lerAtividade(gpx({ tipo: 'cycling' })).erro, /não é de uma corrida/);
  assert.match(lerAtividade(gpx({ pontos: 8 })).erro, /curta demais/);
});

test('o mesmo arquivo gera o mesmo identificador (não duplica)', () => {
  assert.equal(lerAtividade(gpx()).externoId, lerAtividade(gpx()).externoId);
});

test('TCX: soma as voltas e pondera a FC pelo tempo', () => {
  const r = lerAtividade(tcx());
  assert.equal(r.formato, 'tcx');
  assert.equal(r.distanciaM, 7000);
  assert.equal(r.duracaoSeg, 2400);
  assert.equal(r.fcMedia, Math.round((152 * 1800 + 160 * 600) / 2400));
  assert.equal(r.fcMax, 175);
  assert.equal(r.desnivelM, 10);
  assert.match(lerAtividade(tcx('Biking')).erro, /não é de uma corrida/);
});

test('FIT: lê a sessão (distância, tempo, FC) e recusa ciclismo', () => {
  const r = lerAtividade(fit());
  assert.equal(r.erro, undefined, r.erro);
  assert.equal(r.formato, 'fit');
  assert.equal(r.distanciaM, 10000);
  assert.equal(r.duracaoSeg, 3000);
  assert.equal(r.fcMedia, 148);
  assert.equal(r.data, '2026-12-14');
  assert.match(lerAtividade(fit({ esporte: 2 })).erro, /não é de uma corrida/);
});

test('arquivos inválidos: vazio, texto qualquer, FIT corrompido e velocidade impossível', () => {
  assert.match(lerAtividade('').erro, /vazio/i);
  assert.match(lerAtividade('olá, mundo').erro, /Formato não reconhecido/);
  const quebrado = fit();
  quebrado[14] = 0x01; // mensagem de dados sem definição
  assert.ok(lerAtividade(quebrado).erro);
  assert.match(lerAtividade(fit({ distCm: 5000000, tempoMs: 600000 })).erro, /alta demais/);
});

test('treino estruturado: blocos viram passos com alvo de ritmo da zona do aluno', () => {
  const par = lerParametros({ prova: '10k', nivel: 'intermediario', dias: [2, 4, 6, 7], kmAtuais: 25, semanas: 12 }, { hoje: '2026-12-21', vamKmh: 15 });
  const plano = gerarPlano(par.valor || par);
  const intervalado = plano.semanas.flatMap((s) => s.sessoes).find((s) => s.tipo === 'intervalado');
  assert.ok(intervalado, 'plano tem um intervalado');
  const zonas = [1, 2, 3, 4, 5].map((z) => ({ zona: z, ritmo: { maisRapido: 420 - z * 40, maisLento: 480 - z * 40 } }));
  const xmlTreino = treinoEmTcx(intervalado, zonas);
  assert.match(xmlTreino, /<Workout Sport="Running">/);
  assert.match(xmlTreino, /<Repetitions>\d+<\/Repetitions>/);
  assert.match(xmlTreino, /SpeedZone/);
  assert.ok((xmlTreino.match(/<Step /g) || []).length >= 4);
  assert.doesNotMatch(xmlTreino, /NaN|undefined/);
});
