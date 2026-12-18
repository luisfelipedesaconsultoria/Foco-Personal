// Toda entrada de FOTO do app deve aceitar a galeria: `capture` num input de imagem força só a câmera no celular.
// Vídeo pode ter `capture` desde que exista, ao lado, uma entrada sem ele (botão da galeria).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function arquivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivos(path.join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));
}

test('entradas de foto não usam capture (a galeria precisa funcionar)', () => {
  const raiz = path.join(__dirname, '..', '..', 'src');
  const achados = [];
  for (const f of arquivos(raiz)) {
    const texto = fs.readFileSync(f, 'utf8');
    for (const m of texto.matchAll(/<input\b[^>]*type="file"[^>]*>/g)) {
      if (/accept="image\/\*"/.test(m[0]) && /capture/.test(m[0])) achados.push(path.relative(raiz, f));
    }
  }
  assert.deepEqual(achados, [], `foto só pela câmera em: ${achados.join(', ')}`);
});

test('entrada de vídeo com capture tem a da galeria ao lado', () => {
  const raiz = path.join(__dirname, '..', '..', 'src');
  for (const f of arquivos(raiz)) {
    const texto = fs.readFileSync(f, 'utf8');
    const entradas = [...texto.matchAll(/<input\b[^>]*type="file"[^>]*>/g)].map((m) => m[0]).filter((t) => /accept="video\/\*"/.test(t));
    if (entradas.some((t) => /capture/.test(t))) assert.ok(entradas.some((t) => !/capture/.test(t)), `${path.relative(raiz, f)}: vídeo só pela câmera`);
  }
});
