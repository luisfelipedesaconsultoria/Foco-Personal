// Cartão de "minha semana" para o aluno postar (Instagram, WhatsApp): imagem 1080x1350 desenhada no
// próprio aparelho, na cor da marca do treinador, com a logo. Nada sai do aparelho além do que a
// pessoa escolher compartilhar.

function corDaMarca() {
  const bruto = getComputedStyle(document.documentElement).getPropertyValue("--c-marca").trim();
  const [r, g, b] = bruto.split(/\s+/).map(Number);
  return [r, g, b].every(Number.isFinite) ? [r, g, b] : [49, 225, 122];
}

function carregarImagem(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function textoQuebrado(ctx, texto, x, y, largura, altura) {
  const palavras = String(texto).split(" ");
  let linha = "";
  for (const p of palavras) {
    const teste = linha ? `${linha} ${p}` : p;
    if (ctx.measureText(teste).width > largura && linha) {
      ctx.fillText(linha, x, y);
      y += altura;
      linha = p;
    } else linha = teste;
  }
  if (linha) ctx.fillText(linha, x, y);
  return y;
}

async function desenhar({ nome, marca, treinador, semanasSeguidas, diasSemana, meta, totalSessoes }) {
  const L = 1080;
  const A = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext("2d");
  const [r, g, b] = corDaMarca();

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, L, A);
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.38)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, L, 720);

  const logo = await carregarImagem("/logo.png");
  if (logo) ctx.drawImage(logo, L / 2 - 90, 90, 180, 180);

  ctx.textAlign = "center";
  ctx.fillStyle = "#14201A";
  ctx.font = "700 44px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(`${String(nome || "").split(" ")[0]}, minha semana`, L / 2, 370);

  const destaque = semanasSeguidas > 0 ? semanasSeguidas : diasSemana;
  ctx.fillStyle = `rgb(${Math.round(r * 0.72)},${Math.round(g * 0.72)},${Math.round(b * 0.72)})`;
  ctx.font = "800 360px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(String(destaque), L / 2, 700);

  ctx.fillStyle = "#14201A";
  ctx.font = "700 54px system-ui, -apple-system, 'Segoe UI', sans-serif";
  const legenda = semanasSeguidas > 0 ? (semanasSeguidas === 1 ? "semana seguida treinando" : "semanas seguidas treinando") : destaque === 1 ? "dia de treino esta semana" : "dias de treino esta semana";
  ctx.fillText(legenda, L / 2, 790);

  ctx.fillStyle = "#4C5B52";
  ctx.font = "500 40px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(`${diasSemana} de ${meta} dias na semana  ·  ${totalSessoes} treinos no total`, L / 2, 880);

  // Rodapé: com quem treina.
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(120, 1050, L - 240, 170, 40) : ctx.rect(120, 1050, L - 240, 170);
  ctx.fill();
  ctx.fillStyle = "#0B1410";
  ctx.font = "700 42px system-ui, -apple-system, 'Segoe UI', sans-serif";
  const com = treinador ? `Treino com ${treinador}` : marca ? `Treino com ${marca}` : "Treino com foco";
  textoQuebrado(ctx, com, L / 2, 1130, L - 320, 50);
  ctx.font = "500 32px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(marca && treinador ? marca : "Foco Personal", L / 2, 1186);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Imagem não gerada"))), "image/png"));
}

// Abre o menu de compartilhar do aparelho; sem ele, baixa a imagem. Devolve "compartilhado", "baixado" ou "cancelado".
export async function compartilharSemana(dados) {
  const blob = await desenhar(dados);
  const arquivo = new File([blob], "minha-semana.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: "Minha semana de treino" });
      return "compartilhado";
    } catch (err) {
      if (err && err.name === "AbortError") return "cancelado";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "minha-semana.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "baixado";
}
