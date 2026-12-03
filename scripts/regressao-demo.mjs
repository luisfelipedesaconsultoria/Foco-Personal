// Teste de fumaça em modo demonstração: abre cada papel (aluno, treinador, admin), passa por
// todo o menu e por telas internas, nos dois temas, e acusa "Algo deu errado" ou erro de console.
//
// Como rodar (precisa do Edge ou Chrome instalado; no Windows o caminho padrão do Edge já está no arquivo):
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/regressao-demo.mjs        (use EDGE_PATH=... para outro navegador)
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const EDGE = process.env.EDGE_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function sessao(url, roteiro) {
  const porta = 9700 + Math.floor(Math.random() * 200);
  const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${porta}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "edge-"))}`, "about:blank"], { stdio: "ignore" });
  let ws;
  for (let i = 0; i < 50; i++) {
    try {
      const l = await (await fetch(`http://127.0.0.1:${porta}/json/list`)).json();
      const a = l.find((t) => t.type === "page");
      if (a) {
        ws = new WebSocket(a.webSocketDebuggerUrl);
        break;
      }
    } catch {}
    await dormir(200);
  }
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
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") erros.push(d.params.args.map((a) => a.value || a.description).join(" ").slice(0, 160));
  };
  const cmd = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pend.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  await cmd("Runtime.enable");
  await cmd("Page.enable");
  await cmd("Emulation.setDeviceMetricsOverride", { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
  await cmd("Page.navigate", { url });
  await dormir(9000);
  const ev = async (js) => (await cmd("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const saida = await roteiro(ev);
  ws.close();
  edge.kill();
  return { saida, erros };
}

const roteiroMenu = (rotas) => async (ev) => {
  const out = [];
  const n = await ev(`document.querySelectorAll("nav a").length`);
  for (let i = 0; i < n; i++) {
    await ev(`document.querySelectorAll("nav a")[${i}].click()`);
    await dormir(2500);
    out.push(await ev(`location.pathname + " -> " + (document.body.innerText.includes("Algo deu errado") ? "ERRO" : "ok")`));
  }
  for (const r of rotas) {
    await ev(`history.pushState({}, "", ${JSON.stringify(r)}); window.dispatchEvent(new PopStateEvent("popstate"))`);
    await dormir(2500);
    out.push(await ev(`location.pathname + " -> " + (document.body.innerText.includes("Algo deu errado") ? "ERRO" : "ok")`));
  }
  return out;
};

let falhou = false;
const planos = [
  ["aluno", ["/aluno/treino", "/aluno/pagamentos", "/aluno/perfil", "/sessao"]],
  ["treinador", ["/treinador/treinos", "/treinador/videos", "/treinador/financeiro", "/treinador/cardio", "/treinador/perfil", "/treinador/alunos/demo-1", "/treinador/alunos/demo-1/relatorio"]],
  ["admin", ["/admin/treinadores", "/admin/configuracoes"]],
];
for (const [papel, rotas] of planos) {
  for (const tema of ["escuro", "claro"]) {
    const { saida, erros } = await sessao(`http://localhost:5199/?demo=${papel}&tema=${tema}`, roteiroMenu(rotas));
    const ruins = saida.filter((s) => s.includes("ERRO"));
    const errosReais = erros.filter((e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic/i.test(e));
    console.log(`${papel}/${tema}: ${saida.length} telas, ${ruins.length} com erro, ${errosReais.length} erros de console`);
    ruins.forEach((r) => console.log("   TELA COM ERRO:", r));
    errosReais.slice(0, 4).forEach((e) => console.log("   console:", e));
    if (ruins.length || errosReais.length) falhou = true;
  }
}
console.log(falhou ? "RESULTADO: FALHOU" : "RESULTADO: tudo ok");
process.exit(0);
