// Gera os cartões de resultado (aula, cardio e treino com bracelete) em PNG para conferir o desenho.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/cartoes-previa.mjs <pasta-de-saida>
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { sessao } from "./edge.mjs";

const pasta = process.argv[2] || ".";
mkdirSync(pasta, { recursive: true });
const nomes = ["Rebeca Vaz", "João Pedro", "Marina Costa", "Bruno Lima", "Ana Souza", "Carla Dias", "Diego Alves", "Eduarda Reis", "Fábio Nunes", "Gabi Rocha", "Heitor Melo", "Íris Campos", "Júlio Prado", "Kátia Leal"];
const ranking = (n) => nomes.slice(0, n).map((nome, i) => ({ nome, posicao: i + 1, xp: 180 - i * 11, calorias: 420 - i * 17, mediaBpm: 150 - i, duracaoSeg: 3000, metaAtingida: i % 2 === 0 }));
const zonas = [180, 420, 900, 780, 240];
const base = { identidade: { treinador: "Luis Felipe", marca: "Goon Digital", fotoUrl: null, logoUrl: null } };
const casos = {
  "aula-5": { tipo: "aula", dados: { ...base, titulo: "Funcional das 18h", quando: "qua., 09/12 · 18:00 · 50 min", duracaoSeg: 3000, calorias: 2100, xp: 820, gamificacao: true, meta: "Meta: 300 kcal", ranking: ranking(5) } },
  "aula-14": { tipo: "aula", dados: { ...base, titulo: "Spinning de sábado com a turma toda", quando: "sáb., 12/12 · 09:00 · 45 min", duracaoSeg: 2700, calorias: 6100, xp: 1900, gamificacao: true, ranking: ranking(14) } },
  "aula-2": { tipo: "aula", dados: { ...base, titulo: "Aula experimental", quando: "qui., 10/12", duracaoSeg: 1800, calorias: 700, xp: 220, gamificacao: true, ranking: ranking(2) } },
  "aula-sem-gam": { tipo: "aula", dados: { ...base, titulo: "Alongamento", quando: "sex., 11/12", duracaoSeg: 1800, calorias: 700, xp: 0, gamificacao: false, ranking: ranking(6) } },
  "cardio-aula": { tipo: "cardio", dados: { ...base, titulo: "Funcional das 18h", nome: "Rebeca Vaz", posicao: 1, participantes: 5, xp: 180, calorias: 420, avgBpm: 150, maxBpm: 181, duracaoSeg: 3000, zonasSeg: zonas, meta: "Meta batida: 300 kcal", gamificacao: true } },
  "cardio-individual": { tipo: "cardio", dados: { ...base, titulo: "Cardio individual", nome: "João Pedro", quando: "Treino individual", xp: 64, calorias: 210, avgBpm: 138, maxBpm: 167, duracaoSeg: 1500, zonasSeg: zonas, gamificacao: true } },
  "treino-bracelete": { tipo: "treino", dados: { ...base, titulo: "Treino A · Peito e tríceps", series: 18, previstas: 20, volume: 5400, duracao: "52 min", xp: 120, exercicios: [{ nome: "Supino reto", volume: 1800 }, { nome: "Supino inclinado", volume: 1500 }, { nome: "Crucifixo", volume: 900 }, { nome: "Tríceps testa", volume: 700 }, { nome: "Tríceps corda", volume: 500 }], bracelete: { avgBpm: 118, maxBpm: 152, calorias: 380, duracaoSeg: 3100, zonasSeg: zonas } } },
};

await sessao("http://localhost:5199/?demo=treinador&tema=escuro", async ({ ev }) => {
  for (const [nome, c] of Object.entries(casos)) {
    for (const formato of ["feed", "story", "quadrado"]) {
      const b64 = await ev(`(async () => {
        const m = await import("/src/lib/cartaoImagem.js");
        const { blob } = await m.gerarImagem(${JSON.stringify(c.tipo)}, ${JSON.stringify(c.dados)}, { formato: ${JSON.stringify(formato)} });
        const buf = new Uint8Array(await blob.arrayBuffer());
        let s = ""; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
        return btoa(s);
      })()`);
      if (!b64) { console.log("FALHOU", nome, formato); continue; }
      writeFileSync(join(pasta, `${nome}-${formato}.png`), Buffer.from(b64, "base64"));
    }
    console.log("ok", nome);
  }
});
