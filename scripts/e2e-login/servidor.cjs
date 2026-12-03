// Servidor do teste de login ponta a ponta (ver README.md nesta pasta).
// Servidor de teste ponta a ponta: serve o app (build apontando para o emulador de login) e a
// rota REAL /api/me, com o Firebase Admin de verdade (emulador) e um banco de mentira.
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
process.env.GCLOUD_PROJECT = "demo-foco";
const F = require("path").join(__dirname, "..", "..", "functions") + "/";
const amb = require(F + "test/_ambiente.js");
amb.restaurarModulos();
const banco = amb.criarBanco({ treinadores: [], alunos: [], anamneses: [] });
const supa = F + "lib/supabase-admin.js";
require.cache[require.resolve(supa)] = { id: supa, filename: supa, loaded: true, exports: { getSupabaseAdmin: () => banco } };
const express = require(F + "node_modules/express");
const admin = require(F + "lib/firebase-admin.js");
const fs = require("fs");
const path = require("path");
const pasta = process.argv[2];
const app = express();
app.use(express.json());
const meH = require(F + "api/me.js");
app.all("/api/cadastro-treinador", require(F + "api/cadastro-treinador.js"));
let falhasRestantes = 0;
app.post("/__falhar", (req, res) => { falhasRestantes = Number(req.body.n) || 0; res.json({ falhasRestantes }); });
app.all("/api/me", (req, res) => {
  if (falhasRestantes > 0) { falhasRestantes -= 1; console.log("me (falha simulada)"); res.status(503).json({ error: "indisponível" }); return; } res.on("finish", () => console.log("me", req.originalUrl, res.statusCode)); const j = res.json.bind(res); res.json = (c) => { if (res.statusCode >= 400) console.log("  erro:", JSON.stringify(c)); return j(c); }; meH(req, res); });
// Cria usuário no emulador e (opcional) a linha de aluno no banco de mentira.
let n = 0;
app.post("/__criar", async (req, res) => {
  try {
  const { email, senha, aluno } = req.body;
  const u = await admin.auth().createUser({ email, ...(senha ? { password: senha } : {}), emailVerified: true });
  if (aluno) {
    const id = "a" + ++n;
    if (!banco.tabelas.treinadores.length) banco.tabelas.treinadores.push({ id: "t1", nome: "Treinador", marca: "Marca", plano: "ativo", trial_termina_em: null, marca_cor: null, firebase_uid: "uid-treinador" });
    banco.tabelas.alunos.push({ id, treinador_id: "t1", nome: "Ana Teste", email, tipo: "consultoria", status: "convite_enviado", push_token: null, meta_semanal: 3, foto_url: null, firebase_uid: u.uid });
    banco.tabelas.anamneses.push({ aluno_id: id, termo_aceito: true, termo_versao: 1 });
  }
  res.json({ uid: u.uid });
  } catch (e) { res.status(409).json({ erro: String(e.message) }); }
});
app.get("/__treinador", (req, res) => res.json(banco.tabelas.treinadores.find((t) => t.email === req.query.email) || {}));
app.get("/__claims", async (req, res) => res.json((await admin.auth().getUserByEmail(req.query.email)).customClaims || {}));
app.use("/api", (req, res) => res.status(404).json({ error: "sem rota no teste" }));
app.use((req, res) => {
  let arq = path.join(pasta, decodeURIComponent(req.path));
  if (!fs.existsSync(arq) || fs.statSync(arq).isDirectory()) arq = path.join(pasta, "index.html");
  res.sendFile(arq);
});
app.listen(5199, () => console.log("e2e na 5199"));
