// O personal decide se o aluno vê o pódio da turma no fim da aula: padrão no Combinados e exceção na ficha do aluno (modo demonstração).
//   1) VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort
//   2) node scripts/fluxos-podio.mjs [pasta-de-fotos]
import { sessao, dormir } from "./edge.mjs";

const base = "http://localhost:5199/";
let falhas = 0;
const confere = (ok, msg) => {
  console.log(`${ok ? "  ok " : "  FALHOU"} ${msg}`);
  if (!ok) falhas += 1;
};
const ruido = (e) => !/favicon|Failed to load resource|net::ERR|googleapis|gstatic|ytimg|youtube/i.test(e);
const interruptor = (ev, rotulo) => ev(`document.querySelector('button[role="switch"][aria-label=${JSON.stringify(rotulo)}]')?.getAttribute('aria-checked')`);

console.log("Personal: pódio da turma no Combinados");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/combinados")}&tema=escuro`, async ({ ev, clicarTexto, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("Pódio da turma para o aluno", 12000), "a opção aparece, na seção Aula ao vivo");
    confere((await interruptor(ev, "Pódio da turma para o aluno")) === "false", "vem desligada: o aluno só vê a própria posição");
    await foto("podio-combinados");
    await ev(`document.querySelector('button[role="switch"][aria-label="Pódio da turma para o aluno"]').click()`);
    await dormir(700);
    confere((await interruptor(ev, "Pódio da turma para o aluno")) === "true", "o personal liga o pódio");
    confere(await temTexto("o aluno vê o pódio da turma"), "avisa o que mudou");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log("Personal: exceção na ficha do aluno");
{
  const { erros } = await sessao(`${base}?demo=treinador&ir=${encodeURIComponent("/treinador/alunos/demo-1?aba=combinados")}&tema=escuro`, async ({ ev, esperarTexto, temTexto, foto }) => {
    confere(await esperarTexto("O que", 12000) && (await temTexto("no fim da aula")), "a ficha tem o pódio da turma, por aluno");
    confere(await temTexto("Pódio da turma"), "com o nome da regra");
    await foto("podio-ficha-aluno");
  });
  confere(!erros.some(ruido), "sem erros de console");
}

console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
