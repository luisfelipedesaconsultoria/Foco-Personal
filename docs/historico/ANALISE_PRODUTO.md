> **Documento histórico, de dezembro de 2026 (antes dos lotes A a E de janeiro).** Descreve o app naquele dia e **não** o estado atual: muita coisa aqui já foi feita, mudada ou descartada. Para o que vale hoje, veja o `CLAUDE.md`, o `SEGURANCA.md` e o `docs/design-system.md`. Não use como fonte de fato.

# Análise do produto: o que está bom, o que está errado e o que fazer

Escrita depois de olhar o app como um treinador novo e como um aluno novo. Inclui críticas ao que foi pedido e ao que eu mesmo construí.

## 1. O que um usuário novo encontrava

- **Conta vazia:** o banco tinha 0 exercícios, 0 modelos de treino e 0 treinos atribuídos. Um personal abria o app, via só telas vazias e precisava de uns 30 minutos de digitação antes de sentir qualquer valor. É assim que se perde um cliente no primeiro dia.
- **Corrigido agora:** 58 exercícios com instrução de execução e 10 modelos prontos (full body A/B, ABC, glúteos, em casa, HIIT, corrida do 1º mês, mobilidade). O treinador abre **Treinos**, escolhe um modelo, escolhe um aluno e atribui, em 3 toques. Um guia "Comece por aqui" leva da conta vazia até a primeira cobrança.

## 2. Críticas ao que foi pedido (e como decidi)

**"Estilo Netflix."** Netflix funciona porque tem muito conteúdo com imagem e vídeo. O Foco não tem nenhuma mídia: sem foto nem vídeo, um visual "Netflix" vira cartões vazios. Peguei só a parte que tem função aqui: o destaque "continue de onde parou" no início do aluno e as **fileiras que rolam de lado** na biblioteca de modelos. Para ser Netflix de verdade falta conteúdo: **vídeo curto de cada exercício**, gravado pelo próprio treinador. Isso é o ativo que o concorrente não copia, e é a recomendação nº 2 abaixo.

**"Estilo Duolingo."** O Duolingo prende porque o laço é diário e dura 5 minutos. Treino de musculação é 3 a 5 vezes por semana e dura uma hora. Uma sequência **diária** puniria o descanso (e incentivaria treinar machucado). Por isso a sequência é **semanal** e a meta (1 a 7 dias) é definida pelo treinador para cada aluno. Mantive o que transfere bem: botões grandes com profundidade, progresso visível, comemoração ao terminar, nível e conquistas. Riscos que ficam abertos:
- A gamificação pode soar infantil para parte do público adulto. Hoje não há como desligar; deveria haver uma opção por treinador.
- O XP é calculado de contagens simples e dá para "forjar" marcando séries sem treinar. Não use ranking entre alunos antes de ter confiança nesses dados.

**Sala de cardio ao vivo.** Impressiona numa demonstração, mas é nicho: exige cinta ou bracelete, Chrome no Android ou computador, e o iPhone fica de fora. A maioria dos personais autônomos não dá aula em grupo com sensores. Recomendo **não investir mais nisso** até validar com 3 estúdios que pagariam por ela. O diferencial que escala é o laço treino → retorno do treinador → cobrança.

## 3. Críticas ao que eu construí

1. ~~Só existe um "treino atual" por aluno.~~ **Resolvido:** o treinador atribui um programa com vários dias (A, B, C... até 7), o aluno escolhe o dia ou avança para o próximo, e a semana do programa passa a ser contada de verdade. Falta ainda o programa "avançar sozinho" por calendário (hoje o aluno escolhe).
2. **Nenhum teste automático antes de hoje.** Um erro meu (um componente que faltava) derrubou todo o menu depois do login e só apareceu porque você testou. Passei a ter um teste de fumaça (`scripts/regressao-demo.mjs`) que percorre as telas dos três papéis nos dois temas. Falta ainda um **ambiente de homologação** separado: hoje tudo vai direto para produção.
3. **O primeiro acesso do aluno tem etapas demais:** criar senha, questionário de saúde com termo, instalar o app e ativar avisos, só depois o primeiro treino. Cada etapa perde gente. O termo é obrigatório por lei (dado de saúde), mas o resto deve ser opcional e adiável, e o primeiro treino deveria vir antes.
4. **Telas que não redesenhei à mão** (Avaliação, Relatório, widgets de cardio, formulários) herdaram o novo sistema de cores e botões, mas ainda têm o desenho antigo. Estão consistentes e legíveis nos dois temas, não "no estilo novo".
5. **Contraste do tema claro** foi escolhido por cálculo e conferido a olho, não com uma auditoria de acessibilidade. Faça uma antes do lançamento.
6. **Vídeo de execução sem prazo de guarda.** Cada vídeo ocupa até 60 MB e hoje fica para sempre. Defina retenção (por exemplo, apagar 30 dias depois da avaliação), senão o custo cresce sem controle.

## 4. O que faltaria para lançar de verdade

- **Jurídico/LGPD:** o termo existe, mas faltam política de privacidade pública, canal do encarregado de dados, exclusão de conta e dados pelo próprio usuário, e regra de retenção. Fotos e vídeos do corpo são dado sensível.
- **Métricas:** não há medição nenhuma. Sem saber quantos convidados fazem o primeiro treino e quantos continuam na 4ª semana, não dá para melhorar. Cinco eventos bastam: convite enviado, primeiro acesso, primeiro treino, semana 4 ativa, cobrança paga.
- **Cobrança:** hoje o Pix é manual (o aluno avisa, o personal confere). Inadimplência é a maior dor do personal; **baixa automática com lembretes** (Asaas, Efí ou Mercado Pago) é a função de maior valor financeiro e precisa da sua conta no provedor.
- **Segurança operacional:** proteção contra abuso no login (App Check), backup com restauração por ponto no tempo do banco, mais de um administrador.
- **Quem é o cliente?** Personal autônomo e estúdio compram de jeito diferente. Antes de construir mais, converse com 5 personais reais e mostre este app a eles.

## 5. Preço e modelo

Sem limite de alunos por treinador (decisão sua) ajuda na adoção, mas o custo cresce com o uso, e o vídeo é o que mais pesa. Cobrar **por treinador, com planos por recurso** (vídeo, sala ao vivo, marca própria), e não por aluno, acompanha melhor o custo e é mais simples de explicar.

## 6. Ordem recomendada

| # | O quê | Por quê |
|---|---|---|
| 1 | ~~Programas semanais (A/B/C)~~ **feito** | Treinos com vários dias, editáveis na hora de atribuir e depois |
| 2 | ~~Vídeo por exercício~~ **feito (por link do YouTube)** | Os 131 exercícios da biblioteca têm vídeo; o treinador troca por um link seu. Gravar o próprio vídeo continua como evolução |
| 3 | Cobrança Pix automática e lembretes | Resolve a maior dor financeira |
| 4 | Mensagens dentro do app (treinador e aluno) | Fecha o laço de retorno e reduz a dependência do WhatsApp |
| 5 | Fotos de progresso com comparação lado a lado | Alto valor percebido, forte para retenção |
| 6 | Ambiente de homologação e métricas | Para parar de descobrir erro em produção |
| 7 | Política de privacidade, exclusão de dados, retenção | Necessário antes de divulgar |

## 7. O que mudou no design (resumo)

- **Tema claro, escuro ou automático**, escolhido em *Minha conta*. Todo o app usa variáveis de cor.
- **Cor da marca do treinador** (7 opções com contraste garantido): vale para o app dele e para o app de todos os alunos dele.
- **Aluno:** início com destaque "Hoje", semana em bolinhas, meta semanal definida pelo treinador, nível e conquistas. **Sessão de treino imersiva**: uma série por vez, contadores grandes de repetições e carga, descanso em tela cheia, comemoração com confete e resumo ao terminar.
- **Treinador:** início com números do dia, guia de primeiros passos e fileiras de modelos prontos; a prévia do modelo permite atribuir direto a um aluno.
- **Base:** botões com profundidade, cartões, menu inferior em pílula, esqueletos de carregamento, avatar com iniciais, texto mínimo de 12 px e tamanho de letra ajustável.

## 8. Programas, vídeos e fotos (atualização)

- **Programas com vários dias:** o treinador cria, edita e duplica programas; ao atribuir, abre o editor (trocar exercícios, séries, repetições, carga, descanso, vídeo e observação) antes de enviar. Depois de atribuído, ainda dá para editar o treino daquele aluno.
- **Biblioteca:** 131 exercícios (todos com vídeo de execução do YouTube e explicação) e 37 modelos, sendo 17 programas de vários dias (full body, ABC, ABCD, ABCDE, superiores/inferiores, PPL, glúteos, em casa, emagrecimento, funcional, calistenia, 50+, corrida 5 km em 4 fases, mobilidade).
- **Vídeos:** o link é do YouTube e toca dentro do treino (player incorporado, só carrega quando o aluno toca). Os links foram buscados e conferidos um a um (existem e permitem incorporação). A fonte e o gerador estão em `supabase/seed/`.
- **Foto de perfil** para aluno, treinador e administrador: a imagem é reduzida no aparelho (512 px), vai para o Storage na pasta da própria pessoa e o endereço é conferido pelo servidor.
- **Limites conhecidos:** os vídeos são de canais de terceiros; um vídeo pode sair do ar e o treinador precisa trocar o link (o app mostra a miniatura e o link abre mesmo assim). A foto é acessível por quem tiver o endereço (como qualquer foto de perfil de rede social).

## 9. Recado em vídeo, segurança e próximos passos

- **Recado em vídeo do treinador** (card "Do seu treinador" na tela inicial do aluno): o treinador grava na hora com a câmera do celular, envia da galeria (até 100 MB) ou cola um link do YouTube. Vale para todos os alunos ou só para um. O aluno é avisado (feed e push), vê um selo "Novo" e o treinador vê quantos já assistiram. Detalhes de segurança em `SEGURANCA.md`.
- **Varredura de segurança e conferência do SQL:** feita e documentada em `SEGURANCA.md`, com 17 testes automáticos da API (`cd functions && npm test`).

### Sugestões (em ordem do que eu faria)

| # | O quê | Por que |
|---|---|---|
| 1 | **Mensagens dentro do app** (treinador ↔ aluno, com resposta em vídeo) | O recado em vídeo é de mão única. A resposta do aluno (dúvida, vídeo de execução) fecha o laço e tira o app do WhatsApp |
| 2 | **Programa que avança sozinho** por calendário (segunda = A, terça = B...) e semanas de progressão (cargas e repetições que mudam) | Hoje o aluno escolhe o dia. Treinador sério prescreve a semana inteira |
| 3 | **Cobrança Pix automática com baixa e lembretes** (Asaas, Efí ou Mercado Pago) | Maior dor financeira do personal. Precisa da sua conta no provedor |
| 4 | **Fotos de progresso** com comparação lado a lado (guardadas com a mesma proteção do recado) | Alto valor percebido e retenção |
| 5 | **Recado em vídeo com resposta de "assistiu até o fim"** e modelos prontos (boas-vindas, 1ª semana, volta de férias) | Aumenta o uso do diferencial e dá dado ao treinador |
| 6 | **Painel de resultado do treinador:** quantos alunos treinaram na semana, quem está em risco de sair, quanto recebeu | Responde "o app está valendo a mensalidade?" |
| 7 | **Ambiente de teste separado + métricas** (convite, 1º treino, semana 4 ativa) | Parar de descobrir problema em produção |
| 8 | **Política de privacidade pública, exclusão de conta pelo próprio usuário e prazo de guarda dos vídeos** | LGPD: obrigatório antes de divulgar |
| 9 | **App instalável nas lojas** (Capacitor) | Push no iPhone e presença na loja; hoje é PWA |
| 10 | **Integração com relógios** (Apple Saúde / Health Connect) via app nativo | Sala de cardio e acompanhamento sem cinta; só depois da loja |
