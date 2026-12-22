// Gera src/lib/demoContabilidade.json (as contas do modo demonstração) a partir das regras do servidor.
// Rode de novo quando mudar functions/lib/contabilidade.js ou contabilidade-tabelas.json: o teste do servidor avisa se ficar desatualizado.
//   node scripts/gerar-demo-contabilidade.cjs
const fs = require('node:fs');
const path = require('node:path');
const { montarContabilidade } = require('../functions/lib/contabilidade');
const { RENDA_DEMO } = require('../functions/lib/contabilidade-demo');

const { rendaReal, ...pacote } = montarContabilidade({}, RENDA_DEMO);
fs.writeFileSync(path.join(__dirname, '../src/lib/demoContabilidade.json'), `${JSON.stringify(pacote, null, 2)}\r\n`);
console.log('demoContabilidade.json gerado com', pacote.pontos.length, 'rendas.');
