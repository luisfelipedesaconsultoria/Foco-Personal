// Gera todos os ícones e imagens da marca a partir de design/logo-original.png.
//   node scripts/gerar-icones.mjs
// A logo original é um PNG transparente (só os cantos fora do círculo). Para ícone de app o fundo
// precisa ser opaco, então tudo que é ícone sai sobre fundo BRANCO. Só usa o pngjs (já vem com o qrcode).
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs");
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const publico = (nome) => join(raiz, "public", nome);

const original = PNG.sync.read(readFileSync(join(raiz, "design", "logo-original.png")));

// Redução por média de área (com alfa pré-multiplicado): nítida e sem serrilhado.
function reduzir(img, largura, altura) {
  const saida = new PNG({ width: largura, height: altura });
  const sx = img.width / largura;
  const sy = img.height / altura;
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const x0 = x * sx, x1 = (x + 1) * sx, y0 = y * sy, y1 = (y + 1) * sy;
      let r = 0, g = 0, b = 0, a = 0, peso = 0;
      for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) {
        const wy = Math.min(yy + 1, y1) - Math.max(yy, y0);
        for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) {
          const w = wy * (Math.min(xx + 1, x1) - Math.max(xx, x0));
          const i = (yy * img.width + xx) * 4;
          const al = img.data[i + 3] / 255;
          r += img.data[i] * al * w;
          g += img.data[i + 1] * al * w;
          b += img.data[i + 2] * al * w;
          a += al * w;
          peso += w;
        }
      }
      const o = (y * largura + x) * 4;
      const alfa = a / peso;
      saida.data[o] = alfa ? Math.round(r / peso / alfa) : 0;
      saida.data[o + 1] = alfa ? Math.round(g / peso / alfa) : 0;
      saida.data[o + 2] = alfa ? Math.round(b / peso / alfa) : 0;
      saida.data[o + 3] = Math.round(alfa * 255);
    }
  }
  return saida;
}

// Coloca a logo (já reduzida) no centro de uma tela branca.
function sobreBranco(largura, altura, logo) {
  const tela = new PNG({ width: largura, height: altura });
  tela.data.fill(255);
  const ox = Math.round((largura - logo.width) / 2);
  const oy = Math.round((altura - logo.height) / 2);
  for (let y = 0; y < logo.height; y++) {
    for (let x = 0; x < logo.width; x++) {
      const i = (y * logo.width + x) * 4;
      const o = ((y + oy) * largura + (x + ox)) * 4;
      const a = logo.data[i + 3] / 255;
      for (let c = 0; c < 3; c++) tela.data[o + c] = Math.round(logo.data[i + c] * a + 255 * (1 - a));
      tela.data[o + 3] = 255;
    }
  }
  return tela;
}

const icone = (tamanho, fracao) => sobreBranco(tamanho, tamanho, reduzir(original, Math.round(tamanho * fracao), Math.round(tamanho * fracao)));
const codificar = (png, opaco = false) => PNG.sync.write(png, opaco ? { colorType: 2, inputColorType: 6, inputHasAlpha: true } : { colorType: 6 });
const gravar = (nome, png, opaco) => {
  const dados = codificar(png, opaco);
  writeFileSync(publico(nome), dados);
  console.log(`${nome.padEnd(24)} ${png.width}x${png.height}  ${(dados.length / 1024).toFixed(1)} KB`);
  return dados;
};

// Logo da tela (transparente fora do círculo).
gravar("logo.png", reduzir(original, 256, 256));
// Ícones do app: fundo branco, logo ocupando 88% (ícone comum).
gravar("icon-512.png", icone(512, 0.88), true);
gravar("icon-192.png", icone(192, 0.88), true);
gravar("icon-180.png", icone(180, 0.84), true); // iOS arredonda os cantos sozinho
gravar("icon-72.png", icone(72, 0.88), true);
// Ícone "maskable" (Android recorta em círculo/quadrado arredondado): a logo fica na zona segura de 66%.
gravar("icon-maskable-512.png", icone(512, 0.66), true);

// Ícone pequeno de notificação (Android usa só o formato, em branco sobre transparente): o disco branco
// da logo vira silhueta e as figuras viram "buracos".
{
  const base = reduzir(original, 96, 96);
  const badge = new PNG({ width: 96, height: 96 });
  for (let i = 0; i < base.data.length; i += 4) {
    const claro = base.data[i] > 140 && base.data[i + 3] > 128;
    badge.data[i] = badge.data[i + 1] = badge.data[i + 2] = 255;
    badge.data[i + 3] = claro ? 255 : 0;
  }
  gravar("badge-96.png", badge);
}

// Favicon: PNGs de 16, 32 e 48 px dentro de um .ico (os navegadores aceitam PNG no ICO).
{
  const tamanhos = [16, 32, 48];
  const imagens = tamanhos.map((t) => codificar(icone(t, 0.92), true));
  writeFileSync(publico("favicon-32.png"), imagens[1]);
  const cab = Buffer.alloc(6 + 16 * tamanhos.length);
  cab.writeUInt16LE(0, 0);
  cab.writeUInt16LE(1, 2);
  cab.writeUInt16LE(tamanhos.length, 4);
  let deslocamento = cab.length;
  tamanhos.forEach((t, k) => {
    const e = 6 + 16 * k;
    cab[e] = t;
    cab[e + 1] = t;
    cab.writeUInt16LE(1, e + 4);
    cab.writeUInt16LE(32, e + 6);
    cab.writeUInt32LE(imagens[k].length, e + 8);
    cab.writeUInt32LE(deslocamento, e + 12);
    deslocamento += imagens[k].length;
  });
  writeFileSync(publico("favicon.ico"), Buffer.concat([cab, ...imagens]));
  console.log("favicon.ico              16/32/48 px");
}

// Imagem de pré-visualização do link (WhatsApp, redes): 1200x630, logo no centro sobre branco.
gravar("og-image.png", sobreBranco(1200, 630, reduzir(original, 480, 480)), true);
