// Telão no celular (em pé e deitado), com 1, 6 e 12 alunos: tudo na tela, sem rolagem, sem texto cortado e com a meta em destaque.
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-telao-compacto.mjs [pasta-de-fotos] [turmas separadas por vírgula; o sufixo liga a meta da aula: m = calorias, i = intensidade, p = esforço; ex.: 1,6m,6i,12p]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const METAS = { m: ["Calorias", "400 kcal"], i: ["Zona intensa", "10 min"], p: ["Esforço", "80 pts"] };
const turmas = (process.argv[3] || "1,6m,12i").split(",").map((x) => ({ n: parseInt(x, 10), meta: METAS[x.slice(-1)] || null, tag: /[mip]$/.test(x) ? x.slice(-1) : "" }));

// Mede o telão: rolagem, elementos fora da tela e cartões com conteúdo cortado.
const medir = `(() => {
  const t = document.querySelector('[data-testid="telao"]');
  if (!t) return null;
  const W = innerWidth, H = innerHeight;
  const fora = [...t.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.right > W + 1 || r.bottom > H + 1 || r.left < -1 || r.top < -1) && !e.closest('[data-testid="celebracoes"]'); });
  const cartoes = [...t.querySelectorAll('[data-testid="card-aluno"]')];
  const cortados = cartoes.filter((c) => { const f = c.firstElementChild; return f && f.scrollHeight > c.clientHeight + 2; });
  const reticencias = [...t.querySelectorAll('*')].filter((e) => getComputedStyle(e).textOverflow === 'ellipsis').length;
  const textoCortado = [...t.querySelectorAll('*')].filter((e) => e.children.length === 0 && !e.classList.contains('sr-only') && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0).map((e) => e.textContent.trim());
  const menor = cartoes.length ? Math.min(...cartoes.map((c) => c.getBoundingClientRect().height)) : 0;
  const fontes = [...t.querySelectorAll('[data-testid="card-aluno"] *')].filter((e) => e.children.length === 0 && e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize));
  return {
    formato: t.dataset.formato,
    reticencias,
    textoCortado: textoCortado.slice(0, 3),
    rolagemV: t.scrollHeight > t.clientHeight + 1,
    rolagemH: t.scrollWidth > t.clientWidth + 1,
    foraDaTela: fora.length,
    exemploFora: fora[0] ? (fora[0].getAttribute('data-testid') || fora[0].tagName + '.' + String(fora[0].className).slice(0, 40)) : null,
    cartoes: cartoes.length,
    cortados: cortados.length,
    menorAltura: Math.round(menor),
    menorFonte: fontes.length ? Math.round(Math.min(...fontes) * 10) / 10 : null,
  };
})()`;

const formatos = [
  { nome: "em pe", largura: 390, altura: 650 },
  { nome: "em pe alto", largura: 390, altura: 844 },
  { nome: "deitado", largura: 844, altura: 340 },
];

for (const f of formatos) {
  for (const { n, meta, tag } of turmas) {
    console.log(`Telão ${f.nome} (${f.largura}x${f.altura}) com ${n} aluno(s)${meta ? " e meta da aula" : ""}`);
    const { erros } = await sessao(
      `${base}?demo=treinador&ir=/treinador/cardio&tema=escuro`,
      async ({ ev, clicarTexto, esperarTexto, foto }) => {
        await ev(`sessionStorage.setItem('foco:demo-turma', '${n}'); 0`);
        await esperarTexto("Abrir sala da aula", 12000);
        if (meta) {
          await clicarTexto(meta[0], { seletor: "button" });
          await dormir(300);
          await clicarTexto(meta[1], { seletor: "button" });
        }
        await clicarTexto("Abrir sala da aula");
        await esperarTexto("Iniciar aula agora", 8000);
        await clicarTexto("Iniciar aula agora");
        await dormir(2500);
        await clicarTexto("Telão");
        await dormir(900);
        // SEM_FAIXAS=1 esconde as faixas de comemoração, para as fotos de apresentação saírem limpas.
        if (process.env.SEM_FAIXAS) await ev(`document.head.insertAdjacentHTML('beforeend', '<style>[data-testid="celebracoes"]{display:none}</style>')`);
        const m = await ev(medir);
        confere(m && m.formato === (f.largura > f.altura ? "deitado" : "em-pe"), "o telão se monta no formato certo");
        confere(m && !m.rolagemV && !m.rolagemH, "sem rolagem");
        confere(m && m.foraDaTela === 0, `nada fora da tela${m && m.foraDaTela ? ` (${m.foraDaTela}, ex.: ${m.exemploFora})` : ""}`);
        confere(m && m.cartoes === n, `${n} aluno(s) na tela (${m && m.cartoes})`);
        confere(m && m.cortados === 0, `nenhum cartão com conteúdo cortado${m && m.cortados ? ` (${m.cortados})` : ""}`);
        confere(m && m.reticencias === 0, "nenhuma reticência (...) na tela");
        confere(m && m.textoCortado.length === 0, `nenhum texto cortado${m && m.textoCortado.length ? `: ${m.textoCortado.join(" | ")}` : ""}`);
        confere(m && m.menorFonte >= 8.5, `letras legíveis (menor ${m && m.menorFonte}px, menor cartão ${m && m.menorAltura}px)`);
        if (meta) {
          confere(await ev(`document.querySelectorAll('[data-testid="telao"] [data-testid="card-aluno"] [data-testid="meta-destaque"], [data-testid="telao"] [data-testid="card-aluno"][data-tamanho="micro"]').length >= ${n}`), "cada aluno mostra a meta em número grande");
        }
        await foto(`telao-${f.nome.replace(" ", "-")}-${f.largura}x${f.altura}-${n}al${tag}`);
      },
      { largura: f.largura, altura: f.altura, pastaFotos: process.argv[2] }
    );
    confere(erros.filter(ruido).length === 0, `sem erros de console${erros.filter(ruido).length ? ": " + erros.filter(ruido)[0] : ""}`);
  }
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
