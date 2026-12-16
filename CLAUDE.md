# Foco Personal: regras do projeto

App PWA de treino (aluno + personal + admin). React 18 + Vite 5 + Tailwind 3.4 no front; Firebase Hosting + Functions (`api`, `agendaPush`, `lembretesDiarios`, nodejs22, southamerica-east1); Supabase **só no servidor**. Fale e escreva em português.

## Comandos

- `npm run dev` (com `VITE_ENABLE_DEMO=true` abre o modo demonstração: `?demo=aluno|treinador|admin&tema=escuro|claro&ir=/rota`)
- `npx vite build` confere se compila.
- Testes do servidor: `cd functions && node --test test/` (todos devem passar).
- Fluxos de ponta a ponta (Edge headless, modo demonstração): `node scripts/fluxos-*.mjs <pasta-de-fotos>`; regressão geral: `scripts/regressao-demo.mjs`; auditoria visual e de gráficos de todas as telas: `scripts/auditoria-telas.mjs`.
- Publicar: `FUNCTIONS_DISCOVERY_TIMEOUT=60 npm run deploy`. **Só commitar, enviar, aplicar migração ou publicar quando o dono pedir.** Nunca commitar `.firebase/` nem `functions/.env`.

## Regra 1: arquitetura (onde cada coisa mora)

1. **Fluxo único de dados**: `pages/` (tela) → `hooks/useData.js` (leitura/escrita) → `lib/api.js` → `functions/api/*.js` (endpoint fino) → `functions/lib/*.js` (regra de negócio e cálculo). O front nunca fala com o Supabase.
2. **Cálculo e regra ficam no servidor** (`functions/lib`), com teste em `functions/test`. O front só formata e mostra. Lógica pura do front (projeções, agrupamentos) vai em `src/lib` e é testável sem tela.
3. **Componentes**: uma peça visual que se repete vira componente compartilhado (`components/ui.jsx`, `BotaoVoltar`, `Interruptor`, `Campo`…). Proibido copiar e colar o mesmo botão/cartão com classes diferentes. Antes de criar, procure o que já existe.
4. **Tudo que é regra ou contrato é escolha do personal**: o personal liga/desliga (padrão dele + exceção por aluno, ver `functions/lib/regras.js` e `src/lib/regras.js`). Nada de comportamento novo que o personal não possa desativar.
5. **Mudança só aditiva no banco**: tabelas antigas não mudam; migração só com pedido explícito do dono.
6. **Toda função nova precisa de**: rota alcançável (menu, atalho ou link), entrada no Tutorial (`src/lib/tutorial.js`), dado de exemplo no modo demonstração, teste no servidor quando houver regra, e um fluxo em `scripts/` quando houver tela.
7. **Sem código morto**: ao tirar o uso de algo, apague a função/arquivo no mesmo trabalho. Sem duas telas para o mesmo assunto; a mesma entrada não aparece em dois menus.
8. Arquivos do repositório usam CRLF; mantenha ao editar.

## Regra 2: aproveitamento máximo da tela (padrão visual)

1. **O essencial primeiro, na ordem de uso**: o que orienta a decisão (contexto, plano, estado) no topo; a ação do dia logo abaixo; o secundário depois; o raro dentro de `Recolhe` ou `Sheet`. Um botão principal por tela.
2. **Meta de rolagem**: cada aba principal cabe em até ~1,7 tela de celular (390×844). Passou disso, agrupe, resuma em uma linha ou esconda o detalhe atrás de um toque. Não repita a mesma informação em dois blocos (ex.: resumo no campo e de novo na lista).
3. **Agrupe o que é do mesmo assunto** num cartão só (lista de treinos + ciclo, por exemplo) e prefira linhas compactas (≈52 px) a cartões grandes; atalhos secundários em grade de 2 ou 3 colunas.
4. **Padrão estético**: topo colorido "campo" (`Titulo`, `NoCampo`, contornos) + "folha" de conteúdo; cores só pelas variáveis do tema (`--c-*`, `suave()`), nunca hex solto para texto/superfície (as cores de zona de cardio são a exceção); tema escuro e claro sempre conferidos.
5. **Acessibilidade mínima**: alvo de toque ≥ 44 px (≥ 40 px em faixas compactas de sessão), fonte ≥ 11 px, contraste ≥ 4,5:1 (3:1 para texto grande), todo botão com nome, toda imagem com `alt`, voltar sempre com `BotaoVoltar`.
5. **Verificação antes de dizer "feito"**: compare a tela real com a projeção aprovada lado a lado (screenshot), rode a auditoria (`auditoria-telas.mjs`: rolagem lateral, alvos pequenos, contraste, fonte, gráficos com NaN/vazios) e os fluxos relacionados. Build passando não basta.

## Gráficos

Todo gráfico tem `role="img"` com `aria-label` que descreve o valor, trata dado vazio/único (mostra estado vazio, não um desenho quebrado), escala pelo maior valor real e nunca recebe `NaN`. A auditoria acusa gráfico vazio ou inválido.
