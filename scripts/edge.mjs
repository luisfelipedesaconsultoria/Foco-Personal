// Ajudante dos testes de tela: abre o Edge sem janela, conecta pelo protocolo de
// depuração e entrega funções para clicar, ler e tirar fotos da tela.
// No Windows o Edge cria vários processos filhos; por isso o encerramento usa
// `taskkill /T` (mata a árvore inteira). Sem isso sobram centenas de processos.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, basename } from "node:path";

export const EDGE = process.env.EDGE_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// O Edge repassa o trabalho a outro processo e o PID que guardamos nem sempre é a raiz
// da árvore. O que identifica com segurança os nossos é a pasta de perfil temporária
// (--user-data-dir): encerramos todo processo que a tenha na linha de comando.
function encerrar(proc, perfil) {
  try {
    if (process.platform === "win32") {
      const filtro = basename(perfil); // ex.: edge-Ab12Cd (só letras e números: seguro em -like)
      spawnSync("powershell", ["-NoProfile", "-Command", `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${filtro}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: "ignore" });
    }
    proc.kill("SIGKILL");
  } catch {
    /* já encerrado */
  }
}

// roteiro recebe { ev, clicarTexto, temTexto, foto, esperarTexto }.
export async function sessao(url, roteiro, { largura = 390, altura = 900, escala = 1, pastaFotos = process.argv[2] } = {}) {
  const porta = 9700 + Math.floor(Math.random() * 200);
  const perfil = mkdtempSync(join(tmpdir(), "edge-"));
  const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, "about:blank"], { stdio: "ignore" });
  let ws;
  try {
    for (let i = 0; i < 60; i++) {
      try {
        const l = await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json();
        const a = l.find((t) => t.type === "page");
        if (a) {
          ws = new WebSocket(a.webSocketDebuggerUrl);
          break;
        }
      } catch {
        /* ainda abrindo */
      }
      await dormir(250);
    }
    if (!ws) throw new Error("Não consegui conectar ao Edge.");
    await new Promise((r) => (ws.onopen = r));
    let id = 0;
    const pend = new Map();
    const erros = [];
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id && pend.has(d.id)) {
        pend.get(d.id)(d);
        pend.delete(d.id);
      }
      if (d.method === "Runtime.exceptionThrown") erros.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
      if (d.method === "Log.entryAdded" && d.params.entry.level === "error") erros.push(String(d.params.entry.text).slice(0, 900));
      if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") erros.push(d.params.args.map((a) => a.value || a.description).join(" ").slice(0, 900));
    };
    const cmd = (method, params = {}) =>
      new Promise((r) => {
        const i = ++id;
        pend.set(i, r);
        ws.send(JSON.stringify({ id: i, method, params }));
      });
    await cmd("Runtime.enable");
    await cmd("Log.enable"); // mensagens do próprio navegador (violações de CSP, recursos bloqueados)
    await cmd("Page.enable");
    // Guarda as violações de CSP (inclusive no modo somente relatório) para o teste ler depois.
    await cmd("Page.addScriptToEvaluateOnNewDocument", { source: "window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' <- ' + e.blockedURI));" });
    await cmd("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: escala, mobile: largura < 768 });
    await cmd("Page.navigate", { url });
    await dormir(7000);

    const ev = async (js) => (await cmd("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true })).result?.result?.value;
    // Blocos que só abrem ao toque (componente Recolhe, Fileira recolhível, "Ajustar..."): botões com aria-expanded="false".
    const SEL_RECOLHIDO = 'button[aria-expanded="false"]:not([aria-haspopup])';
    const clicarDireto = async (texto, seletor, ultimo) =>
      ev(`(() => { const t = ${JSON.stringify(texto)}.toLowerCase(); const els = [...document.querySelectorAll(${JSON.stringify(seletor)})].filter(e => (e.innerText || e.getAttribute('aria-label') || '').toLowerCase().includes(t)); const e = ${ultimo ? "els[els.length-1]" : "els[0]"}; if (!e) return false; e.click(); return true; })()`);
    const temDireto = async (texto) => ev(`document.body.innerText.toLowerCase().includes(${JSON.stringify(texto.toLowerCase())})`);
    // Abre os blocos recolhidos que contêm o texto (ou todos, sem argumento), uma rodada.
    const abrirRecolhidos = async (texto = "") => {
      for (let i = 0; i < 4; i++) {
        const n = await ev(`(() => { const t = ${JSON.stringify(texto)}.toLowerCase(); const bs = [...document.querySelectorAll('${SEL_RECOLHIDO}')].filter((b) => !t || b.innerText.toLowerCase().includes(t)); bs.forEach((b) => b.click()); return bs.length; })()`);
        await dormir(300);
        if (!n) break;
      }
    };
    // Um bloco por vez até o teste achar o que procura (alguns grupos abrem um de cada vez e fecham o anterior).
    const abrirAteAchar = async (achou) => {
      for (let rodada = 0; rodada < 2; rodada++) {
        const n = await ev(`document.querySelectorAll('${SEL_RECOLHIDO}').length`);
        if (!n) return false;
        for (let i = 0; i < n; i++) {
          const clicou = await ev(`(() => { const b = document.querySelector('${SEL_RECOLHIDO}'); if (!b) return false; b.click(); return true; })()`);
          if (!clicou) break;
          await dormir(250);
          if (await achou()) return true;
        }
      }
      return false;
    };
    const clicarTexto = async (texto, { seletor = "button, a, [role=button]", ultimo = false } = {}) =>
      (await clicarDireto(texto, seletor, ultimo)) || abrirAteAchar(() => clicarDireto(texto, seletor, ultimo));
    // Procura o texto também dentro dos blocos recolhidos: o teste não precisa saber o que está aberto ou fechado.
    const temTexto = async (texto) => (await temDireto(texto)) || abrirAteAchar(() => temDireto(texto));
    const esperarTexto = async (texto, ms = 6000) => {
      const fim = Date.now() + ms;
      while (Date.now() < fim) {
        if (await temDireto(texto)) return true;
        await dormir(250);
      }
      return abrirAteAchar(() => temDireto(texto));
    };
    const foto = async (nome) => {
      if (!pastaFotos) return;
      mkdirSync(pastaFotos, { recursive: true });
      const r = await cmd("Page.captureScreenshot", { format: "png" });
      writeFileSync(join(pastaFotos, `${nome}.png`), Buffer.from(r.result.data, "base64"));
    };
    const violacoesCsp = async () => (await ev("window.__csp || []")) || [];
    const saida = await roteiro({ ev, clicarTexto, abrirRecolhidos, temTexto, esperarTexto, foto, cmd, violacoesCsp });
    return { saida, erros };
  } finally {
    try {
      ws?.close();
    } catch {
      /* sem conexão */
    }
    encerrar(edge, perfil);
    await dormir(300);
    try {
      rmSync(perfil, { recursive: true, force: true });
    } catch {
      /* o Windows pode segurar a pasta por um instante */
    }
  }
}

// Fila de decisões da Hoje (?fila=1 ou "Ver fila"): traz para o cartão a decisão cuja linha tem todos os textos pedidos.
export async function trazerDecisao(ev, ...textos) {
  if (!(await ev(`!!document.querySelector('[data-testid="fila-lista"]')`))) {
    await ev(`document.querySelector('[data-testid="ver-fila"]')?.click()`);
    await dormir(600);
  }
  const achou = await ev(`(() => { const l = [...document.querySelectorAll('[data-testid="fila-item"]')].find((b) => ${JSON.stringify(textos)}.every((t) => b.innerText.includes(t))); l?.click(); return !!l; })()`);
  await dormir(600);
  return !!achou;
}
export const textoDoCartao = (ev) => ev(`document.querySelector('[data-testid="decisao"]')?.innerText || ''`);
