# Redesign: instrumento do atendimento presencial

Pedido do dono em 25/12/2026. Direção aprovada no mesmo dia, com correções. **Estado: protótipo ajustado aguardando aprovação. Nenhum código do app foi alterado.**

- Protótipo clicável: https://claude.ai/artifact/Rq4B1u6fiQonQh5V2w5GqD
- Telas numeradas, mapa das funções e fases: `docs/prototipo-redesign.pdf`

## Regras aprovadas na direção (com as correções)

- **Menu de 5:** Hoje, Alunos, Ação (com o nome), Agenda, Negócio. Atenção morre como aba e vira fila, um a um, na Hoje. Hoje executa e não indexa as abas. Nenhuma aba nova.
- **Buscar função** a 1 toque na Hoje e também dentro de Ação.
- **Tipos de aluno** (presencial, consultoria, avulso): fila, Sessão e ações respeitam o tipo, com regras gerais e por tipo, sem cruzar estratégias. Presença só para presencial e avulso com aula contratada.
- **Foco:** o personal usando no presencial, pouca fricção e cliques rápidos.
- **Cor em três papéis, sem exceção:** (1) base neutra quente, cerca de 80% ou mais da tela, sem preto nem branco puro; (2) cor do personal como tinta, até 10%: botão primário, numeral gigante, ícone ativo e filete; nunca fundo; (3) cor de significado fixa, pequena e sempre com palavra: verde feito/presença, âmbar atenção, vermelho atraso/erro. As 8 cores precisam passar AA como tinta nas duas bases.
- **Gramática:** chanfro (cartão 16, botão 12, campo e ícone 9, selo 5); Archivo só para nome e numeral gigante, corpo em peso normal; botão primário com sombra dura que assenta ao pressionar.
- **Aceitação:** Hoje inteira sem rolar em 360 px com letra ampliada (conferido no protótipo em 360 × 640 a 125%).
- **Treino e sessão (correção do dono):** a engenharia atual fica como está (telas de atendimento e de treino, passos, botões, vídeo na própria tela). Só muda o design e a estética. Nada de deslize, tela nova ou botão novo ali.
- **Todo o resto** segue a lógica de mudanças proposta.
- **Nenhuma função some:** vídeo do exercício, vídeo para o aluno, avaliação e treino a no máximo 2 toques ou 1 busca.

## Fases (nova ordem)

Cada fase: testes, lint, travas, build, fluxos, auditoria, CI verde, um commit por fase, deploy e smoke. Uma fase só começa com a anterior verde; cada uma se desfaz com `git revert`; nenhuma pede migração.

| Fase | O que entra | Risco | Tempo estimado |
|---|---|---|---|
| 1. Navegação e fila | menu de 5, Ação, Negócio, Atenção vira fila na Hoje (ordem em `src/lib/fila.js`, com teste: é agrupamento de tela, o servidor segue dizendo quem aparece e por quê), tipos de aluno na fila e na Ação, rotas antigas redirecionam, catálogo/tutorial/fluxos; visual mínimo: chanfro e tinta na Hoje, no menu e nas folhas | alto: muda a tela principal | 2 a 3 h |
| 2. Visual do treino e do atendimento | chanfro, cor e letra nas telas que já existem; nenhum passo, botão ou fluxo muda (conferir por posição dos elementos) | baixo | 0,5 a 1 h |
| 3. Resto do visual | demais telas, app do aluno e admin, 8 presets, `design-system.md`, `CLAUDE.md`, travas, teste da área pintada | médio-baixo | 1,5 a 2 h |

**Lançamento de janeiro:** a fase 1 entra inteira ou não entra (nada de cara nova com navegação duplicada). Só vai ao ar antes do lançamento com o dono testando no celular e aprovando; senão lança o app atual. Até as fases 2 e 3, as telas fora da Hoje mantêm o canto arredondado.

## Para o dono conferir ao aprovar

1. No claro, a tinta escurece para ler sobre o papel; o dourado vira mostarda.
2. O âmbar de atenção fica perto de Dourado e Laranja (e o vermelho perto da cor Vermelho): o sinal vem sempre com palavra e nunca é botão.
3. Quem usa uma das seis cores retiradas continua com ela até trocar.
4. Para um aluno que não está em contexto, Ação pede 3 toques; a busca resolve em 1.
5. "Depois" joga a decisão para o fim da fila e vale só no aparelho, no dia.
6. A busca de hoje não acha "vídeo do exercício" por causa do "do": corrigir na fase 1.
