// Teste rápido depois de publicar (sem login, sem navegador): confere que o que está no ar é o que foi compilado e que o servidor responde.
//   node scripts/smoke-pos-deploy.mjs [commit-esperado] [endereço] [--exigir-versao]
// Sem commit-esperado, só confere que /versao.json existe. Endereço padrão: o oficial.
// Falha (código 1) se: /versao.json não bate, "/" não é a página do app, ou /api/me sem login não devolve 401 em JSON.
// Até o primeiro deploy COM carimbo, a ausência do /versao.json é só AVISO. Depois dele, passe --exigir-versao (ou SMOKE_EXIGIR_VERSAO=1,
// ou informe o commit esperado): aí a ausência é falha de verdade. O deploy automático já informa o commit.
const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith("--"));
const [esperadoBruto = "", enderecoBruto = ""] = args.filter((a) => !a.startsWith("--"));
const esperado = esperadoBruto.trim();
const exigirVersao = !!esperado || flags.includes("--exigir-versao") || process.env.SMOKE_EXIGIR_VERSAO === "1";
const base = (enderecoBruto || "https://sistemafocopersonal.web.app").replace(/\/$/, "");
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};

async function pegar(caminho) {
  const r = await fetch(`${base}${caminho}`, { headers: { "cache-control": "no-cache" } });
  return { r, texto: await r.text() };
}

try {
  const v = await pegar("/versao.json");
  let versao = null;
  try {
    versao = JSON.parse(v.texto);
  } catch {
    /* fica nulo */
  }
  const temCarimbo = v.r.status === 200 && !!versao?.commit;
  if (temCarimbo || exigirVersao) confere(temCarimbo, `/versao.json responde (${versao ? `${versao.commit}, ${versao.data}` : v.r.status})`);
  else console.log("  aviso /versao.json ainda não existe no ar (normal até o primeiro deploy com carimbo; depois use --exigir-versao)");
  if (esperado) confere(versao?.commit === esperado, `a versão no ar (${versao?.commit}) é a esperada (${esperado})`);

  const raiz = await pegar("/");
  confere(raiz.r.status === 200 && /<div id="root"/.test(raiz.texto), "a página inicial é o app");

  const rota = await pegar("/treinador/hoje");
  confere(rota.r.status === 200 && /<div id="root"/.test(rota.texto), "recarregar uma rota interna abre o app (sem 404)");

  const api = await pegar("/api/me");
  let corpo = null;
  try {
    corpo = JSON.parse(api.texto);
  } catch {
    /* fica nulo */
  }
  confere(api.r.status === 401 && !!corpo?.error, `/api/me sem login responde 401 em JSON (${api.r.status})`);
} catch (err) {
  confere(false, `não consegui falar com ${base}: ${err.message}`);
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
