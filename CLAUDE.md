# Foco Personal: regras do projeto

App PWA de treino (aluno + personal + admin). React 18 + Vite 5 + Tailwind 3.4 no front; Firebase Hosting + Functions (`api`, `agendaPush`, `lembretesDiarios`, nodejs22, southamerica-east1); Supabase **só no servidor**. Fale e escreva em português.

## Comandos

- `npm run dev` (com `VITE_ENABLE_DEMO=true` abre o modo demonstração: `?demo=aluno|treinador|admin&tema=escuro|claro&ir=/rota`)
- `npx vite build` confere se compila.
- Testes do servidor: `cd functions && node --test test/` (todos devem passar).
- Fluxos de ponta a ponta (Edge headless, modo demonstração): `node scripts/fluxos-*.mjs <pasta-de-fotos>`; regressão geral: `scripts/regressao-demo.mjs`; auditoria visual e de gráficos de todas as telas: `scripts/auditoria-telas.mjs`.
- Publicar: `FUNCTIONS_DISCOVERY_TIMEOUT=60 npm run deploy`. **Só commitar, enviar, aplicar migração ou publicar quando o dono pedir.** Nunca commitar `.firebase/` nem `functions/.env`.

## Endereço único e hospedagem (decidido em 23/12/2026)

- **Endereço canônico: `https://sistemafocopersonal.web.app` (Firebase Hosting + Functions).** Todo link que o app gera (convite, link mágico, redefinição de senha, página pública do personal, compartilhar) usa `origemDoApp()` de `src/lib/endereco.js` (no servidor, `APP_URL`). `window.location.origin` e `vercel.app` em `src/` reprovam em `npm run travas`.
- Vercel: `foco-personal-completo` redireciona (308, preservando a rota) para o endereço canônico; `foco-personal-app` e `foco-personal-live` estão pausados. Não existe `vercel.json` nem preview na Vercel; ninguém publica lá.

## Regra 1: arquitetura (onde cada coisa mora)

1. **Fluxo único de dados**: `pages/` (tela) → `hooks/useData.js` (leitura/escrita) → `lib/api.js` → `functions/api/*.js` (endpoint fino) → `functions/lib/*.js` (regra de negócio e cálculo). O front nunca fala com o Supabase.
2. **Cálculo e regra ficam no servidor** (`functions/lib`), com teste em `functions/test`. O front só formata e mostra. Lógica pura do front (projeções, agrupamentos) vai em `src/lib` e é testável sem tela.
3. **Componentes**: uma peça visual que se repete vira componente compartilhado (`components/ui.jsx`, `BotaoVoltar`, `Interruptor`, `Campo`…). Proibido copiar e colar o mesmo botão/cartão com classes diferentes. Antes de criar, procure o que já existe.
4. **Tudo que é regra ou contrato é escolha do personal**: o personal liga/desliga (padrão dele + exceção por aluno, ver `functions/lib/regras.js` e `src/lib/regras.js`). Nada de comportamento novo que o personal não possa desativar.
5. **Mudança só aditiva no banco**: tabelas antigas não mudam; migração só com pedido explícito do dono.
6. **Toda função nova precisa de**: rota alcançável (menu, atalho ou link) e achável em "Buscar função" (`src/lib/navegacao.js`), dado de exemplo no modo demonstração, teste no servidor quando houver regra, e um fluxo em `scripts/` quando houver tela. **Tutorial = novidades** (decisão do dono, 24/12/2026): ele conta o que mudou e o que ajuda a começar; **não** ganha uma entrada por função nova e não vira o menu inflado. Só entra nele o que muda a rotina de quem usa, em uma frase.
7. **Sem código morto**: ao tirar o uso de algo, apague a função/arquivo no mesmo trabalho. Sem duas telas para o mesmo assunto; a mesma entrada não aparece em dois menus.
8. Arquivos do repositório usam CRLF; mantenha ao editar.
9. `hooks/useData.js` é grande (mais de mil linhas) e **não se reescreve**: ao mexer em um domínio, extraia esse domínio para um arquivo próprio mantendo a API dos hooks exatamente igual, e rode os fluxos antes de seguir. "Hoje" no front é sempre `hojeLocal()` (`src/lib/format.js`), nunca `toISOString().slice(0,10)`; polling só com `aCadaComAbaVisivel` (`src/lib/relogioVisivel.js`).

## Regra 2: aproveitamento máximo da tela (padrão visual)

1. **O essencial primeiro, na ordem de uso**: o que orienta a decisão (contexto, plano, estado) no topo; a ação do dia logo abaixo; o secundário depois; o raro dentro de `Recolhe` ou `Sheet`. Um botão principal por tela.
2. **Meta de rolagem**: cada aba principal cabe em até ~1,7 tela de celular (390×844). Passou disso, agrupe, resuma em uma linha ou esconda o detalhe atrás de um toque. Não repita a mesma informação em dois blocos (ex.: resumo no campo e de novo na lista).
3. **Agrupe o que é do mesmo assunto** num cartão só (lista de treinos + ciclo, por exemplo) e prefira linhas compactas (≈52 px) a cartões grandes; atalhos secundários em grade de 2 ou 3 colunas.
4. **Padrão estético**: topo colorido "campo" (`Titulo`, `NoCampo`, contornos) + "folha" de conteúdo; cores só pelas variáveis do tema (`--cor-*`, `suave()`), nunca hex solto para texto/superfície (as cores de zona de cardio são a exceção); tema escuro e claro sempre conferidos.
5. **Acessibilidade mínima**: alvo de toque ≥ 44 px (≥ 40 px em faixas compactas de sessão), fonte ≥ 11 px, contraste ≥ 4,5:1 (3:1 para texto grande), todo botão com nome, toda imagem com `alt`, voltar sempre com `BotaoVoltar`.
5. **Verificação antes de dizer "feito"**: compare a tela real com a projeção aprovada lado a lado (screenshot), rode a auditoria (`auditoria-telas.mjs`: rolagem lateral, alvos pequenos, contraste, fonte, gráficos com NaN/vazios) e os fluxos relacionados. Build passando não basta.

## Padrão Foco v3 (resumo; a lei completa está em `docs/design-system.md`)

- Uma cor de marca + neutro quente. Semântica só com palavra/ícone: `text-sucesso|alerta|erro|info` (em estilo em linha, `CORES.*` de `src/lib/cores.js`). `coral` não existe mais.
- Hex solto em JSX é proibido (exceções nomeadas em `scripts/travas-design.mjs`: zonas de FC, logo, véu, modalidades, página de vendas).
- Texto só na escala fechada: `text-selo|legenda|apoio|corpo|secao|titulo|numero-medio|numero-grande|display|heroi` (ou as classes `texto-*`/`numeral-*`). Raios só `rounded-folha|cartao|controle|selo|segmento` (+ `rounded-full` em interruptor/ponto/anel). Nada de `text-[…]` ou `rounded-[…]`.
- Sem degradê, sem sombra grande (só `shadow-flutuante`), sem emoji. Fontes em `public/fonts` (nada de Google Fonts).
- Preset de marca sempre em AA (`npm run test:front`); zonas de FC com rótulo Z1…Z5.
- Venda e marca (resumo; lei em `docs/design-system.md`): página de venda é pôster, app é instrumento. Um elemento vibrante por tela, um numeral gigante por seção, um CTA; futurista = precisão (linha fina, número tabular, microdado real), não neon. Foto só real, tratamento por código; sem imagem gerada. Marca: personal dourado (a cor do treinador, por token) + aluno branco quente, anel com ECG; abaixo de 24 px só o símbolo simplificado.
- Antes de dizer "feito": `npm run travas`, `npm run test:front`, auditoria e fluxos. Receita de tela nova e checklist de 10 itens: `docs/design-system.md`.

## Gráficos

Todo gráfico tem `role="img"` com `aria-label` que descreve o valor, trata dado vazio/único (mostra estado vazio, não um desenho quebrado), escala pelo maior valor real e nunca recebe `NaN`. A auditoria acusa gráfico vazio ou inválido.
