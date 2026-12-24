# Padrão Foco v3: a lei visual do app

Fonte única: tokens em `src/index.css`, nomes no `tailwind.config.js`, componentes fechados em `src/components/ui.jsx` (+ `Campo.jsx`, `BottomNav.jsx`, `Toast.jsx`, `icons/`). Cores em estilo em linha: `src/lib/cores.js`. Esta página manda; o `CLAUDE.md` tem o resumo. As travas automáticas rodam em `npm run travas` e no CI.

## Princípios

1. Uma cor de marca (a do personal), neutro quente em volta. O resto é semântica (sucesso, alerta, erro, info) e sempre vem com palavra ou ícone, nunca só cor.
2. O número é o herói. Um numeral grande por tela; o que muda, compara ou alinha é tabular, em pt-BR.
3. Uma tela = uma decisão. O essencial no topo, o raro atrás de um toque.
4. Elevação é tom e filete. Sem degradê, sem sombra colorida, sem emoji. Única sombra: `shadow-flutuante` (menu, toast).
5. Alvo de toque ≥ 44 px; texto que importa ≥ 13,5 px; contraste ≥ 4,5:1 (marca: texto sobre o preenchimento ≥ 4,8:1).

## Cor (tema escuro / claro; a sessão de aula é lida nos dois temas)

| Token (variável) | Classe Tailwind | Papel |
|---|---|---|
| `--cor-fundo` | `bg-fundo` | Folha/página (grafite ou papel quente, nunca preto/branco puro) |
| `--cor-superficie` | `bg-superficie` / `bg-superficie` | Cartão, lista, folha modal |
| `--cor-superficie-2` | `bg-superficie-2` / `bg-superficie-2` | Campo, tile interno, trilho, botão secundário |
| `--cor-superficie-elevada` | `bg-elevada` | Só o que flutua: menu, etiqueta, toast |
| `--cor-linha` / `--cor-linha-forte` | `border-linha` / `border-linha-forte` | Filete / borda de controle |
| `--cor-texto` | `text-texto` / `text-texto` | Primário |
| `--cor-texto-2` | `text-texto-2` / `text-texto-2` | Secundário |
| `--cor-texto-3` | `text-texto-3` | Terciário (placeholder, unidade); nunca informação essencial sozinha |
| `--cor-marca`, `--cor-on-marca`, `--cor-marca-texto`, `--cor-marca-suave` | `bg-marca`, `text-sobre-marca`, `text-marca-texto`, … | Calculados por `calcularMarca` (`src/lib/tema.js`); preset sempre em AA (teste em `src/lib/tema.test.js`) |
| `--cor-sucesso` / `--cor-alerta` / `--cor-erro` / `--cor-erro-fill` / `--cor-info` | `text-sucesso` … `bg-erro-fill` | Semânticas fixas nos dois temas. `erro-fill` só em selo de contagem e destrutivo confirmado, com texto claro |

`coral` foi aposentado: risco, contagem e falha são `erro`; "precisa olhar" é `alerta`. Em estilo em linha use `CORES.alerta`, `CORES.erro`… (`src/lib/cores.js`), nunca hex.

Zonas de frequência cardíaca (`HR_ZONES` em `src/lib/calorieCalc.js`): Z1 `#4C9AFF` · Z2 `#2FBF8F` · Z3 `#B6E63C` · Z4 `#FF9F1C` · Z5 `#FF5A4E`, texto sobre a cor `#181002`, sempre com o rótulo `Z1…Z5` e o nome. Zona nunca é só cor.

Exceções de hex (e só estas): zonas, tile branco da logo, véu, texto sobre a marca/zona, cores categóricas das modalidades (`LinhaModelo`) e a página de vendas do personal. Ficam nomeadas em `scripts/travas-design.mjs`.

## Tipografia: Archivo variável (títulos e numerais) + Figtree (texto), hospedadas em `public/fonts`

| Classe | Tamanho | Uso |
|---|---|---|
| `texto-display` / `text-display` | 34 | Título de tela no campo (Archivo, caixa-alta) |
| `texto-titulo` / `text-titulo` | 24 | Título de folha |
| `texto-secao` / `text-secao` | 17 | Título de seção |
| `texto-corpo` / `text-corpo` | 15 | Texto padrão, título de linha |
| `texto-apoio` / `text-apoio` | 13,5 | Apoio de linha; piso do texto que importa |
| `texto-legenda` / `text-legenda` | 12,5 | Metadado, horário, unidade (cor texto-2 ou mais forte) |
| `texto-rotulo`, `texto-selo` / `text-selo` | 11 | Rótulo de bloco (caixa-alta, ≤ 3 palavras) e selo |
| `numeral-heroi` (56) · `numeral-grande` (32) · `numeral-medio` (20) · `numeral-lista` (15) | | Números, sempre tabulares |

Nenhum `text-[…]` abaixo de 2,5 rem fora de `ui.jsx`/`index.css` (acima disso só o telão da aula).

## Forma

- Raios fechados: `rounded-folha` 24 · `rounded-cartao` 16 · `rounded-controle` 12 · `rounded-selo` 8 · `rounded-segmento` 4 · `rounded-full` só interruptor, ponto ao vivo, anel e alça da folha. Nenhum `rounded-[…]`.
- Espaço na grade de 4 px (`--esp-1…12`). Margem lateral 20 px no celular. Larguras: aluno coluna máx. 480 px; treinador máx. 1180 px; folha máx. 480 px.
- Cartão = superfície + borda 1 px, sem sombra; interno = superfície-2 sem borda; flutuante = elevada + borda + `shadow-flutuante`.

## Movimento (teto 450 ms; `--mov-*`, `--curva-*` no `index.css`)

toque 90 · rápido 120 · página 180 · lista 220 · folha 360 · saída 200 · pop 450. Nunca animar layout que empurra conteúdo, dinheiro/bpm contando a cada leitura, fundo/sombra/brilho. `prefers-reduced-motion` desliga tudo.

## Receita de tela nova

1. A decisão da tela em uma frase, no comentário do arquivo.
2. Campo + folha; seções com `texto-secao`; listas em linhas; no máximo um cartão-herói e um alerta; um botão principal.
3. Só componentes do sistema (`ui.jsx`). Peça nova nasce em `ui.jsx`, com todos os estados, e entra neste documento.
4. Carregando, vazio e erro presentes.
5. Conferida em tema escuro e claro, com marca dourada e com marca azul, em 360 px.
6. Escala de texto e raios fechados; número tabular.

## Checklist visual (10 itens, antes de dizer "feito")

1. Um botão principal. 2. Essencial acima da dobra. 3. Sem hex, sem `[…]` de texto ou raio. 4. Sem degradê, sombra grande ou emoji. 5. Alvos ≥ 44 px. 6. Texto que importa ≥ 13,5 px e contraste ≥ 4,5:1. 7. Escuro e claro. 8. Marca azul e dourada. 9. 360 px sem rolagem lateral. 10. `npm run travas`, `scripts/auditoria-telas.mjs` e os fluxos da tela passando.

## Adendo: linguagem de venda e futurismo contido (decisão do dono, 23/12/2026)

**Princípio:** contraste com disciplina. Um elemento vibrante por tela; o resto, neutro quente. Futurista aqui é **precisão** (linha fina, número tabular, microdado técnico real, movimento curto), não neon. Página de venda é pôster; o app é instrumento; a sessão ao vivo é os dois.

- **Página de venda do sistema (para personais):** hero em camadas (grafite quente, contornos animados devagar, foto em ângulo baixo com duotone dourado e grafite, título gigante em Archivo condensada, um microdado real, **um** CTA). Celular em perspectiva leve mostrando a tela Hoje real. **Um** numeral gigante por seção (o preço é título). Depoimentos com foto, nome e cidade reais; antes e depois honesto (planilha e WhatsApp × Hoje com 4 blocos).
- **Página do personal (para alunos):** mesma estrutura com a marca dele (cor, foto, promessa em título gigante, microdados reais). Prova viva com número gigante só com autorização do aluno registrada. CTA único "Falar com o [nome]", com a conversa registrada no sistema. O Foco assina pequeno no rodapé.
- **App:** sessão ao vivo em grafite, BPM gigante pulsando no ritmo real, anel de luz na cor da zona, microdados nas bordas. Conquista e recorde são tela-pôster momentânea. Textura só em campos de destaque; tipografia integrada só em venda e conquista. Movimento do v3 (toque 90 ms, página 180 ms, folha 360 ms, teto 450 ms); o número conta até o valor.
- **Proibido:** logo 3D, vetor sobre foto, contorno em tudo, saturação máxima como padrão, microtexto falso, foto dramática atrás de tela de trabalho, neon fora da sessão ao vivo, emoji como ícone.
- **Imagens:** não se geram. Usa-se foto real (existente ou enviada pelo personal); o tratamento é por código (duotone em CSS ou SVG, máscara, contornos SVG, grão SVG), sem imagem pesada nova. Sem foto: placeholder no padrão (grafite, contorno e numeral) e lista do que falta (ângulo baixo, vertical, fundo limpo, resolução mínima).
- **Aceite:** 360 px com texto ampliado sem quebra; contraste AA sobre foto (véu grafite); 1 CTA primário por tela; 1 numeral gigante por seção; nenhum hex fora dos tokens; antes e depois e depoimentos só com dado real e autorização.

## Capítulo de marca (aprovado pelo dono, 23/12/2026)

- **Conceito (não distorcer):** o aluno comemora e valoriza o personal. Personal à frente, braços cruzados, **dourado** (autoridade). Aluno em **branco quente**, um braço erguido e o outro apoiado no ombro do personal (energia). O nome FOCO (dourado, itálico condensado forte) com PERSONAL (branco quente, espaçado) fica à frente do aluno, integrado ao símbolo, nunca como legenda solta. Círculo fino de luz atrás, com a linha de batimento (ECG) integrada ao anel (sai pela direita, embaixo); as figuras emergem do círculo com profundidade sutil. O ECG é a assinatura e pode atravessar login, sessão ao vivo, conquista e venda.
- **Cor:** dourado no personal e em FOCO; branco quente no aluno e em PERSONAL; grafite profundo de campo; um único acento de luz. Proibido: degradê metálico, brilho 3D, contorno duplo, neon fora da sessão ao vivo. White-label: o dourado vira a cor do treinador por token; o aluno e o grafite ficam.
- **Seis variantes (um desenho, SVG leve):** 1 principal (símbolo e nome integrado; login, venda, materiais) · 2 só símbolo (ícone do app, favicon, avatar, PWA) · 3 horizontal (cabeçalho, rodapé, documentos) · 4 fundo papel claro (personal na cor da marca, aluno grafite, AA) · 5 monocromática (carimbo, impressão, marca d'água) · 6 pôster vertical (título gigante e microdado real; venda e conquista).
- **Regras:** abaixo de 24 px só o símbolo simplificado (cabeças, ombros, anel), sem nome e sem ECG detalhado. Grade e área de respiro ficam documentadas quando o desenho final entrar. Nenhum hex fora dos tokens. A marca antiga (degradê metálico) é aposentada em todo o sistema, na demo e nos materiais.
- **Estado em 24/12/2026:** conceito e regras registrados aqui; o desenho vetorial das poses **depende de rascunho aprovado pelo dono antes de entrar no app** (ver o relatório do lote F).
