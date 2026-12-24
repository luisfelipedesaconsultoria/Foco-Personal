// Abas visíveis e sem sobreposição no celular: Alunos/Treinos/Avaliações, ficha do aluno e Evolução do aluno (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-abas.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const alvos = [
  ["treinador", "/treinador/alunos", "Alunos / Treinos / Avaliações"],
  ["treinador", "/treinador/alunos/demo-1", "Ficha do aluno"],
  ["aluno", "/aluno/avaliacao", "Evolução do aluno"],
];
// Cada aba precisa ter largura própria (não espremida), não encostar na vizinha e ser tocável (≥ 44 px de altura).
const medir = `(() => {
  const nav = document.querySelector('.f-abas-folha, .abas-campo');
  if (!nav) return null;
  const itens = [...nav.querySelectorAll('button, a')].map((b) => { const r = b.getBoundingClientRect(); const t = document.createRange(); t.selectNodeContents(b); const tr = t.getBoundingClientRect(); return { esq: r.left, dir: r.right, alt: r.height, texto: tr.width, larg: r.width }; });
  let sobrepoe = 0, espremida = 0, baixa = 0;
  itens.forEach((it, i) => { if (i && it.esq < itens[i - 1].dir - 0.5) sobrepoe += 1; if (it.larg + 0.5 < it.texto) espremida += 1; if (it.alt < 44) baixa += 1; });
  return { n: itens.length, sobrepoe, espremida, baixa, rola: nav.scrollWidth > nav.clientWidth };
})()`;

for (const tema of ["escuro", "claro"]) {
  for (const [papel, rota, nome] of alvos) {
    console.log(`${nome} (${tema})`);
    await sessao(`${base}?demo=${papel}&ir=${rota}&tema=${tema}`, async ({ ev, foto }) => {
      // Espera as abas aparecerem (o servidor de desenvolvimento compila a tela na primeira visita; sem isso o teste dependia da velocidade da máquina).
      for (let i = 0; i < 40 && !(await ev(`!!document.querySelector('.f-abas-folha, .abas-campo')`)); i++) await dormir(250);
      await dormir(300);
      const m = await ev(medir);
      confere(!!m && m.n >= 3, `${m?.n ?? 0} abas encontradas`);
      if (m) {
        confere(m.sobrepoe === 0, "nenhuma aba sobre a vizinha");
        confere(m.espremida === 0, "nenhum rótulo espremido ou cortado dentro da aba");
        confere(m.baixa === 0, "todas com 44 px ou mais de altura");
      }
      await foto(`abas-${papel}-${rota.split("/").pop()}-${tema}`);
    });
  }
}
console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
