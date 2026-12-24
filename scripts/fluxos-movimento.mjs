// Movimento e resposta ao toque (modo demonstração): folha que sai animada, volta ao lugar e fecha ao arrastar; foco que entra e volta;
// entrada em sequência dentro do limite de 400 ms; campos de 16px no celular com o zoom liberado; aviso (Toast) legível nos dois temas;
// chat que mostra a mensagem na hora.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-movimento.mjs [pasta-de-fotos]
import { readFileSync } from "node:fs";
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg/i.test(e);

// Contraste (WCAG) entre duas cores "R G B" das variáveis do tema.
const lum = (rgb) => {
  const [r, g, b] = rgb.split(/\s+/).map(Number).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// ---------- Arquivos ----------
{
  console.log("Zoom liberado");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const viewport = (html.match(/<meta name="viewport"[^>]*>/) || [""])[0];
  confere(viewport !== "" && !/user-scalable\s*=\s*no|maximum-scale/i.test(viewport), "a meta viewport não bloqueia o zoom por pinça");
}

// ---------- Personal: folha, foco e entrada em sequência ----------
{
  console.log("Personal: folha de ações rápidas");
  const { erros } = await sessao(`${base}?demo=treinador&ir=/treinador&tema=escuro`, async ({ ev, cmd, esperarTexto, foto }) => {
    await esperarTexto("Hoje", 12000);
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "pointer", value: "coarse" }] });
    const abrir = async () => {
      await ev(`document.querySelector('button[aria-label="Ações rápidas"]').focus(); document.querySelector('button[aria-label="Ações rápidas"]').click()`);
      await dormir(700);
    };
    const existe = () => ev(`!!document.querySelector('[role=dialog]')`);

    await abrir();
    confere(await existe(), "a folha abre");
    confere(await ev(`(() => { const d = document.querySelector('[role=dialog]'); return d === document.activeElement || d.contains(document.activeElement); })()`), "o foco entra na folha");
    confere(await ev(`!!document.querySelector('[data-testid="alca-da-folha"]')`), "a alça de arrastar existe");

    // Entrada em sequência: tudo termina antes de 400 ms.
    const tempos = await ev(`(() => { const f = [...document.querySelector('[data-testid="acoes-treinador"]').children]; const e = getComputedStyle(f[f.length - 1]); const t = (s) => parseFloat(s) * 1000; return { atraso: t(e.animationDelay), dur: t(e.animationDuration) }; })()`);
    confere(tempos.atraso + tempos.dur <= 400, `a entrada em sequência termina em ${tempos.atraso + tempos.dur} ms (limite 400)`);

    // Tab não escapa da folha.
    const ficouDentro = await ev(`(() => { const d = document.querySelector('[role=dialog]'); const n = [...d.querySelectorAll('button, input, a[href]')].filter((x) => x.offsetParent !== null).length; for (let i = 0; i < n + 3; i++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); } return d.contains(document.activeElement) || d === document.activeElement; })()`);
    confere(ficouDentro, "o foco fica preso dentro da folha");

    // Escape: sai animada (ainda existe logo depois do toque) e depois some; o foco volta ao botão +.
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await dormir(60);
    const durante = await ev(`(() => { const d = document.querySelector('[role=dialog]'); return d ? getComputedStyle(d).transform : null; })()`);
    confere(durante !== null && durante !== "none", "a folha ainda está na tela e descendo logo após o Escape (saída animada)");
    await dormir(500);
    confere(!(await existe()), "a folha some depois da saída");
    confere(await ev(`document.activeElement?.getAttribute('aria-label') === 'Ações rápidas'`), "o foco volta ao botão +");

    // Arrastar a alça um pouco e soltar: volta ao lugar.
    await abrir();
    const alca = await ev(`(() => { const r = document.querySelector('[data-testid="alca-da-folha"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    const mouse = (type, y, extra = {}) => cmd("Input.dispatchMouseEvent", { type, x: alca.x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1, ...extra });
    await mouse("mousePressed", alca.y);
    await dormir(120);
    await mouse("mouseMoved", alca.y + 20);
    await dormir(120);
    await mouse("mouseMoved", alca.y + 40);
    await dormir(120);
    const seguiu = await ev(`new DOMMatrix(getComputedStyle(document.querySelector('[role=dialog]')).transform).m42`);
    confere(seguiu > 20, `a folha acompanha o dedo (${Math.round(seguiu)} px)`);
    await mouse("mouseReleased", alca.y + 40);
    await dormir(700);
    confere(await existe(), "arrasto curto: a folha volta e continua aberta");
    confere(await ev(`new DOMMatrix(getComputedStyle(document.querySelector('[role=dialog]')).transform).m42 === 0`), "depois de voltar, a folha está no lugar");
    await foto("movimento-folha");

    // Arrastar bastante: fecha.
    const alca2 = await ev(`(() => { const r = document.querySelector('[data-testid="alca-da-folha"]').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    const m2 = (type, y) => cmd("Input.dispatchMouseEvent", { type, x: alca2.x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
    await m2("mousePressed", alca2.y);
    for (const d of [30, 70, 120, 180]) await m2("mouseMoved", alca2.y + d);
    await m2("mouseReleased", alca2.y + 180);
    await dormir(600);
    confere(!(await existe()), "arrasto longo: a folha fecha");
    confere(await ev(`document.body.style.overflow === ''`), "a rolagem da página é liberada ao fechar");

    // Fechar pelo fundo.
    await abrir();
    await ev(`document.querySelector('[role=dialog]').parentElement.click()`);
    await dormir(600);
    confere(!(await existe()), "tocar no fundo fecha");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console ${erros.filter(ruido).join(" | ")}`);
}

// ---------- Campos de 16px no celular ----------
{
  console.log("Aluno: campos com 16px no celular e chat que responde na hora");
  const { erros } = await sessao(`${base}?demo=aluno&ir=/aluno/mensagens&tema=claro`, async ({ ev, cmd, esperarTexto, foto }) => {
    await esperarTexto("Mensagem", 12000).catch(() => {});
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "pointer", value: "coarse" }] });
    await dormir(400);
    const menores = await ev(`[...document.querySelectorAll('input, textarea, select')].filter((e) => e.offsetParent !== null && !['checkbox', 'radio', 'range', 'color', 'file', 'button', 'submit', 'hidden'].includes(e.type) && !e.classList.contains('font-num') && parseFloat(getComputedStyle(e).fontSize) < 16).length`);
    confere(menores === 0, `nenhum campo de texto abaixo de 16px na tela do chat (${menores})`);

    // Aviso legível no tema claro: as cores do erro e do aviso de sucesso contra o fundo do aviso.
    const v = await ev(`(() => { const s = getComputedStyle(document.documentElement); return { f: s.getPropertyValue('--cor-superficie-2').trim(), erro: s.getPropertyValue('--cor-vermelho-texto').trim(), ok: s.getPropertyValue('--cor-marca-texto').trim() }; })()`);
    confere(contraste(v.erro, v.f) >= 4.5, `aviso de erro no tema claro: contraste ${contraste(v.erro, v.f).toFixed(2)} (mínimo 4,5)`);
    confere(contraste(v.ok, v.f) >= 4.5, `aviso de sucesso no tema claro: contraste ${contraste(v.ok, v.f).toFixed(2)} (mínimo 4,5)`);

    // Chat: o campo esvazia e a bolha aparece na hora; no fim, uma só (sem duplicar).
    const frase = "Teste do movimento " + Date.now();
    await ev(`(() => { const t = document.querySelector('textarea[aria-label="Mensagem"]'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(t, ${JSON.stringify(frase)}); t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await dormir(150);
    await ev(`document.querySelector('button[aria-label="Enviar mensagem"]').click()`);
    await dormir(40);
    confere(await ev(`document.querySelector('textarea[aria-label="Mensagem"]').value === ''`), "o campo esvazia ao enviar");
    confere(await ev(`document.body.innerText.includes(${JSON.stringify(frase)})`), "a mensagem aparece na conversa na hora");
    await dormir(1500);
    const quantas = await ev(`(document.body.innerText.split(${JSON.stringify(frase)}).length - 1)`);
    confere(quantas === 1, `depois de confirmada, a mensagem aparece uma vez só (${quantas})`);
    confere((await ev(`document.querySelectorAll('[data-testid="mensagem-enviando"]').length`)) === 0, "nenhuma bolha ficou presa em \"enviando\"");
    await foto("movimento-chat");
  });
  confere(erros.filter(ruido).length === 0, `sem erros de console ${erros.filter(ruido).join(" | ")}`);
}

console.log(falhas === 0 ? "\nTudo certo." : `\n${falhas} verificação(ões) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
