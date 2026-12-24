// Gera os cards compartilháveis (todos os tipos) em PNG para conferir o desenho.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/cartoes-previa.mjs <pasta-de-saida> [tipos separados por vírgula] [escuro|claro]
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { sessao } from "./edge.mjs";

const pasta = process.argv[2] || ".";
const filtro = process.argv[3] && process.argv[3] !== "todos" ? process.argv[3].split(",") : null;
const tema = process.argv[4] || "escuro";
mkdirSync(pasta, { recursive: true });
const nomes = ["Rebeca Vaz", "João Pedro", "Marina Costa", "Bruno Lima", "Ana Souza", "Carla Dias", "Diego Alves", "Eduarda Reis", "Fábio Nunes", "Gabi Rocha", "Heitor Melo", "Íris Campos", "Júlio Prado", "Kátia Leal"];
const FOTO = "/icon-512.png"; // uma imagem local faz o papel da foto do aluno
const ranking = (n) => nomes.slice(0, n).map((nome, i) => ({ nome, posicao: i + 1, xp: 180 - i * 11, calorias: 420 - i * 17, mediaBpm: 150 - i, duracaoSeg: 3000, metaAtingida: i % 2 === 0 }));
const zonas = [180, 420, 900, 780, 240];
const personal = { treinador: "Marcos Teixeira", marca: "Studio Vértice", fotoUrl: FOTO, logoUrl: null };
const base = { identidade: { ...personal, aluno: { nome: "Rebeca Vaz", fotoUrl: FOTO } } };
const casos = {
  atleta: { tipo: "atleta", dados: { ...base, nome: "Rebeca Vaz", ovr: 78, tier: "ouro", tag: "ATL", nivelNumero: 7, nivelNome: "Consistente", xp: 3420, stats: [{ sigla: "CON", valor: 88 }, { sigla: "FOR", valor: 72 }, { sigla: "RES", valor: 65 }, { sigla: "INT", valor: 70 }, { sigla: "DIS", valor: 91 }, { sigla: "EVO", valor: 58 }], fotos: [FOTO] } },
  treino: { tipo: "treino", dados: { ...base, titulo: "Treino A · Peito e tríceps", series: 18, previstas: 20, volume: 5400, duracao: "52 min", xp: 120, exercicios: [{ nome: "Supino reto", volume: 1800 }, { nome: "Supino inclinado", volume: 1500 }, { nome: "Crucifixo", volume: 900 }, { nome: "Tríceps testa", volume: 700 }, { nome: "Tríceps corda", volume: 500 }] } },
  "treino-bracelete": { tipo: "treino", dados: { ...base, titulo: "Treino A · Peito e tríceps", series: 18, previstas: 20, volume: 5400, duracao: "52 min", xp: 120, exercicios: [{ nome: "Supino reto", volume: 1800 }, { nome: "Supino inclinado", volume: 1500 }, { nome: "Crucifixo", volume: 900 }], bracelete: { avgBpm: 118, maxBpm: 152, calorias: 380, duracaoSeg: 3100, zonasSeg: zonas } } },
  semana: { tipo: "semana", dados: { ...base, titulo: "Rebeca, minha semana", semanasSeguidas: 6, diasSemana: 3, meta: 4, totalSessoes: 52, dias: ["S", "T", "Q", "Q", "S", "S", "D"].map((r, i) => ({ rotulo: r, treinou: [0, 2, 4].includes(i), hoje: i === 5 })) } },
  recorde: { tipo: "recorde", dados: { ...base, titulo: "Bati meu recorde", exercicio: "Agachamento livre", valor: "92,5", unidade: "kg", detalhe: "5 repetições", delta: "+5 kg" } },
  comparativo: { tipo: "comparativo", dados: { ...base, titulo: "12 semanas de evolução", antes: { data: "set/2026" }, depois: { data: "dez/2026" }, posicao: "De frente", variacoes: [{ rotulo: "Peso", valor: "-4,2 kg" }, { rotulo: "Cintura", valor: "-6 cm" }, { rotulo: "Gordura", valor: "-3,1%" }], fotos: [FOTO, FOTO] } },
  avaliacao: { tipo: "avaliacao", dados: { ...base, titulo: "Avaliação de dezembro", subtitulo: "Comparada à de setembro", destaque: { rotulo: "Gordura corporal", valor: "21,4%" }, linhas: [{ rotulo: "Peso", valor: "68,2 kg", delta: -1.8, bom: true }, { rotulo: "Cintura", valor: "74 cm", delta: -3, bom: true }, { rotulo: "Quadril", valor: "99 cm", delta: 1, bom: false }, { rotulo: "Braço", valor: "29 cm", delta: 0.5, bom: true }, { rotulo: "Coxa", valor: "57 cm", delta: 1, bom: true }, { rotulo: "Massa magra", valor: "53,6 kg", delta: 1.1, bom: true }] } },
  relatorio: { tipo: "relatorio", dados: { ...base, titulo: "Minha semana", subtitulo: "7 a 13 de dezembro", grande: "4 treinos", legenda: "Meta da semana batida", numeros: [{ valor: "12,4 t", rotulo: "volume" }, { valor: "3h40", rotulo: "de treino" }, { valor: "2", rotulo: "recordes" }], barras: [{ valor: 1, rotulo: "S", destaque: true }, { valor: 0, rotulo: "T" }, { valor: 1, rotulo: "Q", destaque: true }, { valor: 0, rotulo: "Q" }, { valor: 1, rotulo: "S", destaque: true }, { valor: 1, rotulo: "S", destaque: true }, { valor: 0, rotulo: "D" }], blocos: [{ titulo: "Cargas que subiram", itens: [{ rotulo: "Agachamento", valor: "+5 kg", bom: true }, { rotulo: "Supino reto", valor: "+2,5 kg", bom: true }] }], linhas: ["Você treinou 4 de 5 dias previstos", "Volume 6% acima da semana anterior"] } },
  "cardio-aula": { tipo: "cardio", dados: { ...base, titulo: "Funcional das 18h", nome: "Rebeca Vaz", posicao: 1, participantes: 5, xp: 180, calorias: 420, avgBpm: 150, maxBpm: 181, duracaoSeg: 3000, zonasSeg: zonas, meta: "Meta batida: 300 kcal", gamificacao: true, fotos: [FOTO] } },
  "cardio-individual": { tipo: "cardio", dados: { ...base, titulo: "Cardio individual", nome: "João Pedro", quando: "Treino individual", xp: 64, calorias: 210, avgBpm: 138, maxBpm: 167, duracaoSeg: 1500, zonasSeg: zonas, gamificacao: true } },
  "aula-5": { tipo: "aula", dados: { ...base, titulo: "Funcional das 18h", quando: "qua., 09/12 · 18:00 · 50 min", duracaoSeg: 3000, calorias: 2100, xp: 820, gamificacao: true, meta: "Meta: 300 kcal", ranking: ranking(5), fotos: [FOTO, FOTO, FOTO, FOTO, FOTO] } },
  "aula-14": { tipo: "aula", dados: { ...base, titulo: "Spinning de sábado com a turma toda", quando: "sáb., 12/12 · 09:00 · 45 min", duracaoSeg: 2700, calorias: 6100, xp: 1900, gamificacao: true, ranking: ranking(14) } },
  agenda: { tipo: "agenda", dados: { dia: "2026-12-16", alunos: nomes.slice(0, 7).map((nome) => ({ nome })), fotos: nomes.slice(0, 7).map((_, i) => (i % 2 ? FOTO : null)), identidade: personal } },
};

await sessao(`http://localhost:5199/?demo=treinador&tema=${tema}`, async ({ ev }) => {
  for (const [nome, c] of Object.entries(casos)) {
    if (filtro && !filtro.some((f) => nome.startsWith(f))) continue;
    for (const formato of ["feed", "story", "quadrado"]) {
      const r = await ev(`(async () => {
        const m = await import("/src/lib/cartaoImagem.js");
        const { blob, fotosOmitidas } = await m.gerarImagem(${JSON.stringify(c.tipo)}, ${JSON.stringify(c.dados)}, { formato: ${JSON.stringify(formato)}, tema: ${JSON.stringify(tema)} });
        const buf = new Uint8Array(await blob.arrayBuffer());
        let s = ""; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
        return JSON.stringify({ b64: btoa(s), fotosOmitidas });
      })().catch((e) => JSON.stringify({ erro: String(e && e.message) }))`);
      const o = JSON.parse(r || "{}");
      if (!o.b64) { console.log("FALHOU", nome, formato, o.erro || ""); continue; }
      if (o.fotosOmitidas) console.log("foto omitida em", nome, formato);
      writeFileSync(join(pasta, `${nome}-${formato}.png`), Buffer.from(o.b64, "base64"));
    }
    console.log("ok", nome);
  }
});
