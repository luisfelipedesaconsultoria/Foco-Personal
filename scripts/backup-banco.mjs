// Backup do banco de produção (Supabase GO-ON), salvo FORA do repositório em ~/backups-foco/backup-foco-AAAAMMDD-HHMM/.
// O conteúdo tem dado pessoal de alunos: nunca vai para o git (a pasta fica no perfil do usuário, fora do projeto).
//
// Como a chave é obtida (nada para colar, nada impresso):
//   1) variável SUPABASE_SERVICE_ROLE_KEY, se já estiver definida no seu terminal; senão
//   2) o segredo SUPABASE_SERVICE_ROLE_KEY do Firebase (o mesmo que a função `api` usa), lido com a sua sessão do Firebase CLI.
//   A chave só vive na memória deste processo.
//
// O que copia:
//   - dados.json: TODAS as linhas de TODAS as tabelas do schema public (lista vinda do próprio banco), em páginas de 1000 com ordem fixa;
//   - schema.json: tabelas e colunas conforme o banco as descreve (tipos, obrigatoriedade);
//   - auth.json: usuários do Auth do Supabase (o app usa Firebase Auth; esperado: vazio) e storage.json: buckets (esperado: vazio);
//   - se SUPABASE_DB_URL estiver definida e houver pg_dump no PATH: dump-completo.sql (schema + índices + RLS + permissões + dados).
//   NÃO copia por este caminho: hashes de senha do Auth (a API não entrega) nem arquivos de Storage.
// Para sem salvar nada se: alguma tabela falhar, a contagem lida não bater com a contagem do banco, o número de tabelas/colunas não for o
// esperado (64/686, medido no catálogo em 24/12/2026, depois da 0065; use --aceitar-schema-novo se o schema mudou de propósito) ou o resultado vier vazio.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ESPERADO = { tabelas: 64, colunas: 686 };
const aceitarSchemaNovo = process.argv.includes("--aceitar-schema-novo");
const falha = (m) => {
  console.error(`FALHOU: ${m}\nNada foi salvo.`);
  process.exit(1);
};

const url = process.env.SUPABASE_URL || (fs.readFileSync(path.join(raiz, "functions", ".env"), "utf8").match(/^SUPABASE_URL=(.+)$/m) || [])[1]?.trim();
if (!url) falha("SUPABASE_URL não encontrada (functions/.env).");

function obterChave() {
  let k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!k) {
    try {
      k = execFileSync("firebase", ["functions:secrets:access", "SUPABASE_SERVICE_ROLE_KEY", "--project", "foco-personal-app"], { encoding: "utf8", shell: true, stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      falha("não consegui ler o segredo no Firebase (rode `firebase login` ou defina SUPABASE_SERVICE_ROLE_KEY).");
    }
  }
  k = String(k || "").trim().split(/\s+/).pop();
  let papel = "?";
  try {
    papel = JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()).role;
  } catch {
    if (/^sb_secret_/.test(k)) papel = "service_role";
  }
  if (papel !== "service_role") falha("a chave lida não é a service_role.");
  return k;
}
const chave = obterChave();
const cab = { apikey: chave, Authorization: `Bearer ${chave}` };

const destinoRaiz = path.join(os.homedir(), "backups-foco");
if (path.resolve(destinoRaiz).startsWith(raiz)) falha("a pasta de backup não pode ficar dentro do repositório.");

const openapi = await (await fetch(`${url}/rest/v1/`, { headers: cab })).json();
const tabelas = Object.keys(openapi.paths || {}).filter((p) => p !== "/" && !p.startsWith("/rpc/")).map((p) => p.slice(1)).sort();
const colunas = tabelas.reduce((s, t) => s + Object.keys(openapi.definitions?.[t]?.properties || {}).length, 0);
if (!tabelas.length) falha("não consegui listar as tabelas.");
if (!aceitarSchemaNovo && (tabelas.length !== ESPERADO.tabelas || colunas !== ESPERADO.colunas)) {
  falha(`o banco tem ${tabelas.length} tabelas e ${colunas} colunas; esperado ${ESPERADO.tabelas}/${ESPERADO.colunas}. Se o schema mudou de propósito, rode com --aceitar-schema-novo.`);
}

const dados = {};
const contagens = {};
let linhas = 0;
for (const t of tabelas) {
  const todas = [];
  let total = null;
  // Páginas de 1000 só são estáveis com ordem fixa: usa a coluna id quando a tabela tem.
  const ordem = openapi.definitions?.[t]?.properties?.id ? "&order=id" : "";
  let paginas = 0;
  for (let de = 0; ; de += 1000) {
    const r = await fetch(`${url}/rest/v1/${encodeURIComponent(t)}?select=*${ordem}`, { headers: { ...cab, Prefer: "count=exact", Range: `${de}-${de + 999}`, "Range-Unit": "items" } });
    if (!r.ok && r.status !== 206) falha(`tabela ${t}: HTTP ${r.status}`);
    const lote = await r.json();
    paginas += 1;
    if (total === null) total = Number((r.headers.get("content-range") || "").split("/")[1]);
    todas.push(...lote);
    if (lote.length < 1000) break;
  }
  if (!Number.isFinite(total) || total !== todas.length) falha(`tabela ${t}: o banco diz ${total} linhas e li ${todas.length}.`);
  if (paginas > 1 && new Set(todas.map((x) => JSON.stringify(x))).size !== todas.length) falha(`tabela ${t}: linhas repetidas entre páginas.`);
  dados[t] = todas;
  contagens[t] = todas.length;
  linhas += todas.length;
  console.log(`  ${t}: ${todas.length}${paginas > 1 ? ` (${paginas} páginas)` : ""}`);
}
if (!linhas) falha("nenhuma linha lida.");

// Auth e Storage do Supabase (esperados vazios: o app usa Firebase Auth e Firebase Storage).
const auth = await (await fetch(`${url}/auth/v1/admin/users?per_page=1000`, { headers: cab })).json().catch(() => ({}));
const usuariosAuth = Array.isArray(auth.users) ? auth.users : null;
const buckets = await (await fetch(`${url}/storage/v1/bucket`, { headers: cab })).json().catch(() => null);
if (usuariosAuth === null) console.warn("AVISO: não consegui listar os usuários do Auth.");
if (Array.isArray(buckets) && buckets.length) console.warn(`AVISO: há ${buckets.length} bucket(s) no Storage do Supabase; os ARQUIVOS não são copiados por este script.`);

const d = new Date();
const p = (n) => String(n).padStart(2, "0");
const pasta = path.join(destinoRaiz, `backup-foco-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`);
fs.mkdirSync(pasta, { recursive: true });
const salvar = (nome, conteudo) => fs.writeFileSync(path.join(pasta, nome), typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo));
salvar("dados.json", { geradoEm: d.toISOString(), contagens, dados });
salvar("schema.json", { geradoEm: d.toISOString(), tabelas: tabelas.length, colunas, definicoes: openapi.definitions || {} });
salvar("auth.json", { usuarios: usuariosAuth });
salvar("storage.json", { buckets });

// Releitura do que foi gravado: a contagem de linhas do arquivo tem de bater com a do banco.
const lido = JSON.parse(fs.readFileSync(path.join(pasta, "dados.json"), "utf8"));
const relidas = Object.values(lido.dados).reduce((s, l) => s + l.length, 0);
if (relidas !== linhas || Object.keys(lido.dados).length !== tabelas.length) falha(`releitura do arquivo não bate (${relidas} linhas, esperado ${linhas}).`);

let dumpCompleto = false;
if (process.env.SUPABASE_DB_URL) {
  try {
    execFileSync("pg_dump", ["--no-owner", "--schema=public", "--file", path.join(pasta, "dump-completo.sql"), process.env.SUPABASE_DB_URL], { stdio: "inherit" });
    dumpCompleto = fs.statSync(path.join(pasta, "dump-completo.sql")).size > 1000;
  } catch {
    console.warn("AVISO: pg_dump não rodou (instale o cliente do Postgres e confira SUPABASE_DB_URL).");
  }
}

const arquivos = fs.readdirSync(pasta).map((f) => {
  const caminho = path.join(pasta, f);
  return { arquivo: f, bytes: fs.statSync(caminho).size, sha256: crypto.createHash("sha256").update(fs.readFileSync(caminho)).digest("hex") };
});
salvar("MANIFESTO.json", { geradoEm: d.toISOString(), tabelas: tabelas.length, colunas, linhas, contagens, dumpCompleto, arquivos });
const total = arquivos.reduce((s, a) => s + a.bytes, 0);
if (arquivos.find((a) => a.arquivo === "dados.json").bytes < 1000) falha("dados.json veio vazio.");
console.log(`\nOK: ${pasta}`);
for (const a of arquivos) console.log(`  ${a.arquivo}  ${(a.bytes / 1048576).toFixed(3)} MB  sha256 ${a.sha256.slice(0, 12)}…`);
console.log(`${tabelas.length} tabelas, ${colunas} colunas, ${linhas} linhas, total ${(total / 1048576).toFixed(2)} MB. Dump SQL completo: ${dumpCompleto ? "sim" : "não (só dados + schema por API)"}`);
