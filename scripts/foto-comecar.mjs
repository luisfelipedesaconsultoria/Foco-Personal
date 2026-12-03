// Foto da página pública de cadastro (/comecar) para conferência. Uso: node scripts/foto-comecar.mjs <pasta> [url-base]
import { sessao, dormir } from "./edge.mjs";
const base = process.argv[3] || "http://localhost:5199";
await sessao(`${base}/comecar`, async ({ foto }) => { await dormir(3500); await foto("comecar"); return []; }, { altura: 1500 });
process.exit(0);
