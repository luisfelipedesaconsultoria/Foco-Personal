// Memória das listas (src/lib/cacheDados.js + useResource): a segunda visita abre sem "carregando" e confirma ao fundo;
// uma gravação apaga o que estava guardado; uma leitura que saiu antes da gravação não volta a ser guardada; falha de
// rede com o guardado na tela não vira tela de erro. Usa a página scripts/cache-harness (servidor simulado), não o demo.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-cache.mjs
import { sessao, dormir } from "./edge.mjs";

const url = "http://localhost:5199/scripts/cache-harness/index.html";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|auth\/|firebase/i.test(e);

const { erros } = await sessao(url, async ({ ev }) => {
  const estado = () => ev(`document.getElementById('estado').innerText`);
  const esperar = async (alvo, ms = 3000) => {
    const fim = Date.now() + ms;
    while (Date.now() < fim) {
      if ((await estado()) === alvo) return true;
      await dormir(50);
    }
    return false;
  };
  const mostrar = (v) => ev(`window.__mostrar(${v})`);
  // A primeira abertura da página pelo servidor de desenvolvimento compila tudo: espera a página ficar pronta.
  for (let i = 0; i < 60 && !(await ev("typeof window.__mostrar === 'function'")); i++) await dormir(500);

  console.log("Primeira visita");
  await mostrar(true);
  await dormir(80);
  confere((await estado()) === "carregando", "sem nada guardado, mostra o carregando de sempre");
  confere(await esperar("lista:Ana"), "a lista chega do servidor");

  console.log("Segunda visita: mostra o guardado e confirma ao fundo");
  await mostrar(false);
  await ev(`window.__rede.alunos = [{ id: 'a', nome: 'Ana' }, { id: 'b', nome: 'Bia' }]`);
  await mostrar(true);
  await dormir(80);
  confere((await estado()) === "lista:Ana", "abre na hora com a lista que já viu, sem carregando");
  confere(await esperar("lista:Ana,Bia"), "e troca pela lista nova quando o servidor responde");

  console.log("Gravação apaga o guardado");
  await mostrar(false);
  await ev(`window.__gravar()`);
  await dormir(300);
  await mostrar(true);
  await dormir(80);
  confere((await estado()) === "carregando", "depois de uma gravação a tela volta a carregar (não mostra dado de antes dela)");
  await esperar("lista:Ana,Bia");

  console.log("Leitura que saiu antes da gravação não é guardada");
  await mostrar(false);
  await ev(`window.__gravar()`);
  await dormir(300);
  await ev(`window.__rede.atraso = 700; window.__rede.alunos = [{ id: 'a', nome: 'Velho' }]`);
  await mostrar(true); // a leitura sai com a lista "Velho"...
  await dormir(150);
  await ev(`window.__gravar()`); // ...uma gravação acontece enquanto ela está a caminho...
  await esperar("lista:Velho", 3000); // ...e a leitura antiga ainda chega à tela (é a que estava a caminho)
  await mostrar(false);
  await ev(`window.__rede.atraso = 400; window.__rede.alunos = [{ id: 'a', nome: 'Novo' }]`);
  await mostrar(true);
  await dormir(80);
  confere((await estado()) === "carregando", "o dado velho não ficou guardado: a visita seguinte carrega de novo");
  confere(await esperar("lista:Novo"), "e traz a lista nova");

  console.log("Falha de rede com o guardado na tela");
  await mostrar(false);
  await ev(`window.__rede.falha = true`);
  await mostrar(true);
  await dormir(80);
  confere((await estado()) === "lista:Novo", "abre com o guardado");
  await dormir(900);
  confere((await estado()) === "lista:Novo", "a falha do servidor não troca a lista por erro");

  console.log("Sem guardado, a falha aparece");
  await mostrar(false);
  await ev(`window.__gravar()`);
  await dormir(300);
  await mostrar(true);
  await dormir(900);
  confere(/^erro:/.test(await estado()), "sem nada guardado, o erro aparece como antes");
});

const reais = (erros || []).filter(ruido);
confere(reais.length === 0, `sem erros de console${reais.length ? `: ${reais[0]}` : ""}`);
console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
