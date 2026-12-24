> **Documento histórico, de dezembro de 2026 (antes dos lotes A a E de janeiro).** Descreve o app naquele dia e **não** o estado atual: muita coisa aqui já foi feita, mudada ou descartada. Para o que vale hoje, veja o `CLAUDE.md`, o `SEGURANCA.md` e o `docs/design-system.md`. Não use como fonte de fato.

# Avaliação executiva do Foco Personal

Visão de UX, de investidor e de CEO. Base: leitura do código das telas e da API, mais as telas que percorri em demonstração nos dois temas.
**Limite honesto:** o app não mede nada e não tem usuário real ainda, então não há dado de uso. Todo número de preço, conversão e mercado abaixo é **hipótese a validar**, marcada como tal. Não pesquisei preço de concorrente.

---

## O que já foi aplicado (dezembro de 2026)

Publicado no site e na API, com migração `0016` no banco e 33 testes automáticos passando.

| Mudança | Onde |
|---|---|
| Menu do aluno: `Início · Treino · Evolução · Perfil` (Pagamentos saiu da barra e virou atalho no Início e no Perfil) | `AlunoLayout` |
| Menu do treinador: `Início · Alunos · Treinos · Financeiro · Perfil`; Cardio, Recados e Correções ficam em "Ferramentas" | `TreinadorLayout` |
| **Layout de computador** do treinador: menu lateral com tudo, conteúdo mais largo, listas em duas colunas | `TreinadorLayout`, `Inicio`, `Alunos` |
| Renomes: Comunidade → Alunos, Feed → Avisos, Avaliação → Evolução, Vídeos → Correções, Notificação → Avisar alunos, "Funções" → "Ferramentas" (o endereço antigo `/treinador/comunidade` redireciona) | várias telas |
| Início do aluno: sem atalho duplicado de Treino, Cardio escondido no iPhone, subtítulo "Treinando com <treinador>", chip "Treino 2 de 3", um só cartão de nível, curtir só em conquista, botão com nº de exercícios e tempo estimado | `Feed`, `HojeCard` |
| Início do treinador: receita do mês, % que treinou na semana, alunos em risco, fila **Fazer agora**, "Quem chamar hoje", "Atividade dos alunos" | `Inicio`, `/api/pagamentos` (resumo) |
| Lista de **Alunos**: busca, filtros (em risco, sem treino, convite pendente, inativos), "treinou há X dias", ordenada por quem precisa de atenção | `Comunidade.jsx`, `/api/alunos` |
| Financeiro: recebido no mês, a receber, atrasado, marca "Em atraso" e botão "Cobrar no WhatsApp" | `Financeiro` |
| **Tolerância de atraso** escolhida pelo treinador (0, 3, 7 ou 15 dias antes de bloquear o aluno) | Perfil do treinador, `AlunoLayout` |
| **Níveis, XP e conquistas opcionais** por treinador | Perfil do treinador, `HojeCard` |
| Primeiro acesso do aluno: depois de criar a senha vai direto ao app; instalar e ativar avisos viraram um convite dispensável no Início (a partir da 2ª visita) | `DefinirSenha`, `ConviteInstalar` |
| Estados vazios que ensinam (Evolução, Alunos, Início sem treino) | telas |
| **Cartão de compartilhar** "minha semana" (imagem na cor da marca do treinador) | `cartaoCompartilhar.js` |
| **Eventos do funil** (convite, 1º acesso, treino atribuído, 1º treino, cobrança criada e paga) e tabela de funil no painel do admin | `lib/eventos.js`, `AdminOverview` |
| **Cadastro do treinador sem convite** em `/comecar`: escolhe o plano (Essencial ou Completo), cria a conta com e-mail e senha e começa o **teste grátis de 7 dias**, sem cartão. O link está na tela de entrada (para personal trainer) e pode ser divulgado (`/comecar?plano=completo` já vem com o plano marcado). O admin vê quem se cadastrou sozinho e qual plano quer | `Comecar`, `/api/cadastro-treinador`, `lib/planos.js`, migração `0017` |
| **LGPD**: política de privacidade pública (`/privacidade`), "Baixar meus dados" e "Excluir minha conta" para o aluno | `Privacidade`, `/api/conta` |

**Segunda rodada (biblioteca, avaliações e progressão):** biblioteca com busca e filtros (músculo, equipamento, categoria, vídeo, origem, nível e dias) para treinador e admin; "Meus exercícios" e "minha versão" de um exercício da plataforma (o treinador não apaga os da plataforma); admin edita exercícios e modelos de treino; aluno registra a própria avaliação com 5 modelos prontos (básica, medidas corporais, dobras cutâneas, bioimpedância e testes de desempenho), com IMC, % de gordura e VO2 calculados; tela Evolução com Corpo, Treinos (carga por exercício, recordes, volume semanal) e Avaliações; o treinador vê tudo isso na ficha do aluno, comenta, registra e pede avaliações; caixa "Novidades dos alunos" no início do treinador; push também para o treinador (check-in, pagamento, vídeo, avaliação) e aviso quando a notificação abre em outra conta.

**Terceira rodada (redesenho):** marca FOCO PERSONAL em todas as telas, barra do aluno com a foto e o nome do personal, um menu por assunto com botão central de ações rápidas (personal: Hoje, Alunos, +, Comunicar, Financeiro; aluno: Início, Treino, +, Evolução, Conta), Início enxuto nos dois lados (a gamificação saiu do Início e vive em Evolução), caixa de entrada do personal com resposta no app ou WhatsApp, mensagens prontas do aluno ("vou faltar", "estou com dor", "tenho uma dúvida"), cobrança recorrente (valor e vencimento por aluno, criada 5 dias antes) com lembretes automáticos, recibos em PDF e exportação para o contador, Automações editáveis, modelos de avaliação do próprio personal (inclusive só fotos), fotos de progresso com comparador antes e depois, laudo em PDF, avaliação periódica automática, ficha do aluno em abas e cardio com zonas, resumo da sessão, minutos ativos da semana e FC máxima ajustável. **Em espera:** provedor de pagamento (baixa automática do Pix).

### O que ficou de fora, e por quê

| Item | Motivo |
|---|---|
| **Checkout recorrente do plano** (cobrar o treinador quando o teste acaba) | Precisa de uma conta no provedor de pagamento. Hoje o teste vence, a conta passa a só consulta e o treinador pede a assinatura; você ativa o plano e o valor no painel do admin |
| **Preços dos planos** e liberação de recursos por plano | Os preços não foram definidos: a tela diz "valor informado antes do fim do teste". Quando definir, preencha `preco` (em centavos) em `functions/lib/planos.js`. Hoje todos os recursos ficam liberados nos dois planos; a escolha só registra o interesse |
| **Cobrança Pix automática** com baixa e lembretes, e taxa por cobrança | Precisa da sua conta no provedor (Asaas, Efí ou Mercado Pago) e de validação jurídica |
| **Mensagens no app** (com resposta ao recado e à correção) | Construção grande (conversas, anexos, avisos); é o próximo passo recomendado |
| Prévia do treino antes de criar a senha | O login precisa existir antes de o app ler o treino; o ganho foi obtido tirando a tela de boas-vindas do caminho |
| Fotos de progresso, página pública do treinador, app com a marca do treinador (`/t/nome`), programa que avança pelo calendário, segmentos de aviso, assistente com IA | Construções próprias, cada uma com sua rodada |
| Política de privacidade com e-mail oficial e revisão jurídica | O texto é de partida; falta o contato oficial e a revisão de um advogado antes de divulgar |
| Painel do admin: troca do funil por dados reais | O funil só passa a ter números a partir de agora (não há histórico) |

---

## 1. Veredito em 1 minuto

**O que o produto é hoje:** uma ferramenta de gestão de aluno para personal trainer (treino com vários dias, cobrança por Pix, avaliação física, recado em vídeo, correção de vídeo, push), instalável no celular. Por dentro está sólido: seguro, testado, com conteúdo de partida (131 exercícios com vídeo, 37 modelos).

**O problema não está dentro do app. Está em chegar nele e em pagar por ele.** Três buracos impedem de vender hoje:

1. **Não existe jeito de um treinador se cadastrar sozinho nem de pagar.** O admin convida (`admin/invite-treinador`) e ativa o plano à mão; o botão "quero assinar" só grava um pedido (`assinatura.js`). Não há página de venda, cadastro, checkout nem cobrança recorrente. Hoje o crescimento depende de você digitar cada cliente.
2. **Nenhuma medição.** Sem saber quantos convidados fazem o 1º treino e quantos seguem na 4ª semana, você não sabe se o produto funciona.
3. **O diferencial (vídeo) é de mão única.** O treinador fala, o aluno assiste. A resposta do aluno hoje só existe como "vídeo para avaliar" (correção de execução), escondida em outra tela.

**Onde está o dinheiro (em ordem):**
1. **Tirar do personal a dor de cobrar** (Pix automático com baixa e lembrete). É o motivo número 1 de ele pagar, e a plataforma pode ficar com uma taxa por cobrança.
2. **Correção de execução por vídeo + recado em vídeo** (o que o aluno online mais valoriza e o treinador não consegue fazer bem no WhatsApp).
3. **App com a marca dele** (nome e ícone do treinador, não "Foco Personal").
4. **Vender programa digital** (o treinador vende o plano de 8 semanas para quem ainda não é aluno).
5. **Pacote para estúdio** (vários treinadores, relatório de retenção).

**Tese em uma frase:** *o personal cobra, entrega e retém aluno sem sair do celular, com a marca dele.*

### Notas (minha opinião, 0 a 10)

| Dimensão | Nota | Por quê |
|---|---|---|
| Núcleo do produto (treino, programa, vídeo) | 7 | Completo para o uso básico; falta o programa andar sozinho pelo calendário e progressão de carga |
| Primeiro acesso e ativação | 4 | Muitas telas antes do 1º treino; treinador novo não consegue entrar sozinho |
| Monetização própria (cobrar o treinador) | 2 | Tudo manual |
| Distribuição / aquisição | 1 | Não há página pública, indicação nem cartão para compartilhar |
| Retenção do aluno | 6 | Boa base (semana, meta, nível, lembretes), sem conversa de volta |
| Confiança e segurança | 8 | Varredura feita, testes, RLS, limites |
| Visual e consistência | 7 | Coerente e agradável; telas antigas e desktop fracos |

---

## 2. Para quem vender (e para quem não)

- **Alvo principal:** personal autônomo, online ou híbrido, com algumas dezenas de alunos, que hoje vive de WhatsApp + planilha ou PDF + Pix manual. Dor clara: montar treino rápido, cobrar sem constrangimento, saber quem sumiu.
- **Segundo alvo:** estúdio pequeno (2 a 6 treinadores). Compra por relatório e padronização, paga mais.
- **Não perseguir agora:** academia grande (exige catraca, ERP, contrato, ciclo de venda longo) nem o aluno final direto (aquisição cara, concorre com apps gratuitos).
- **Concorrência:** existem apps de treino para personal no Brasil e fora (por exemplo MFIT Personal, Tecnofit, Trainerize, TrueCoach). **Pesquise preço e recursos deles antes de fixar o seu.** O que você pode defender: Pix nativo e automático, recado e correção em vídeo, marca do treinador, conteúdo em português já pronto.

---

## 3. Avaliação tela por tela

### Aluno

| Tela | O que está bom | Problema | Mudança direta |
|---|---|---|---|
| **Login** | Resolvido (autopreenchimento e sessão mantida). Texto curto. | Treinador, aluno e admin entram pelo mesmo formulário sem contexto; "Primeiro acesso?" ocupa o fim da tela. | Manter. Trocar o rodapé por "Recebeu um convite? Abra o link do seu treinador." Mostrar a marca do treinador quando o aluno chega por um link dele. |
| **Primeiro acesso** (link → senha → termo → boas-vindas) | Termo é obrigatório por lei (dado de saúde). | São **5 telas antes do primeiro exercício**: link, criar senha, questionário e termo, instalar app e push, só então o início. Cada uma perde gente. | Mostrar o **1º treino primeiro** (prévia) e pedir senha/termo ao tocar em "Começar". Instalar e push viram um convite no 2º acesso, não uma barreira. Questionário em passos curtos, uma pergunta por vez. |
| **Início** | O destaque "Hoje" com um botão grande é a decisão certa. Semana em bolinhas e sequência semanal funcionam. | (a) O subtítulo mostra `aluno.tipo` ("consultoria"), que não diz nada ao aluno. (b) **Três caminhos para a mesma ação**: botão "Começar sessão", atalho "Treino" e aba "Treino". (c) O nível aparece duas vezes (chip no topo e cartão). (d) O atalho "Cardio · Conectar" leva a um beco no iPhone (sem Bluetooth no Safari). (e) O feed tem "curtir" em aviso do treinador, que é vaidade sem função. | Subtítulo: "Treino 2 de 3 · 4 semanas seguidas". Remover o atalho Treino (já é o botão do herói e a aba). Esconder Cardio no iOS. Um só cartão de nível. Curtir só em conquista. Mudar o nome "Feed" para "Avisos". |
| **Início sem treino** | Mensagem acolhedora. | Beco sem saída: o aluno só espera. | Botão **"Avisar meu treinador"** (manda um push e deixa o treinador ver "aluno esperando treino"). |
| **Treino / sessão / exercício** | Sessão imersiva, uma série por vez, descanso em tela cheia, vídeo sob demanda. É a melhor parte do app. | O botão não diz quanto vai durar nem o que é. | "Começar Treino A · Peito (6 exercícios, ~50 min)". Mostrar o vídeo do exercício dentro da série, não só na lista. Na volta, mostrar a carga da última vez como sugestão (já existe o histórico, falta o destaque). |
| **Check-in** | Rápido ("2 min"). | Não fica claro por que fazer nem o que o treinador faz com isso. | Fechar com "Seu treinador viu" e responder com um recado curto. Sem retorno, o aluno para de preencher. |
| **Avaliação** | Índice, comparação por período, delta de peso. | Aba permanente que, no começo, está vazia ("Sem avaliações ainda"). Ocupa um dos 5 lugares do menu. | Renomear para **Evolução** e juntar medidas, **fotos de progresso** e conquistas. Enquanto vazia, mostrar o que vai aparecer ali, não só "em breve". |
| **Pagamentos** (aba) | Pix com QR e copia e cola. | Uma coisa que o aluno faz 1 vez por mês ocupa 1 de 5 lugares do menu. | Tirar da barra. Fica como faixa no Início quando há cobrança, e como item no Perfil. A vaga vira **Mensagens**. |
| **Bloqueio por atraso** | Faz o aluno pagar (é o desejo do treinador). | Bloqueio total e imediato no dia seguinte ao vencimento pode queimar o relacionamento e o treinador perde o controle. | O treinador define a **tolerância** (0, 3, 7 dias). Antes do bloqueio: faixa, depois lembrete, depois bloqueio. |
| **Perfil** | Foto, push, senha, texto de privacidade. | Sem exclusão de conta, sem política pública, sem exportar dados. | Botões "Baixar meus dados" e "Excluir minha conta" (LGPD). |

### Treinador

| Tela | O que está bom | Problema | Mudança direta |
|---|---|---|---|
| **Início** | Números do dia, alertas de quem sumiu com botão de WhatsApp pronto, guia "Comece por aqui". | (a) **8 atalhos iguais** sem prioridade. (b) Não responde "como está meu negócio hoje?": falta receita do mês, % de alunos que treinaram na semana, quem está em risco de sair. (c) "Últimos envios" é histórico, não ação. (d) Não há uma ação principal. | Topo: **3 números que importam** (receita do mês, % que treinou na semana, alunos em risco). Depois a fila "Fazer agora" (responder vídeo, cobrar atrasado, montar treino de quem espera). Os atalhos descem para "Mais". Trocar "Últimos envios" por "Atividade dos alunos" (quem treinou hoje, recordes). |
| **Navegação inferior** | Simples. | **Treinos**, a ferramenta principal do personal, não está na barra (só como atalho do Início). **Cardio**, que é nicho e não roda no iPhone, ocupa um lugar. | `Início · Alunos · Treinos · Financeiro · Mais`. Cardio e Recados vão para "Mais" (ou dentro de Alunos). |
| **"Comunidade"** (lista de alunos) | Cartão por aluno com foto. | O nome engana: é a **lista de alunos**. Sem busca, sem filtro, sem ordenar por risco, sem "último treino" nem adesão. Com centenas de alunos vira uma lista infinita. | Renomear **Alunos**. Busca, filtros (em risco, atrasados, sem treino, convite parado), coluna "treinou há X dias" e adesão da semana. |
| **Aluno (detalhe)** | É o centro do trabalho: medidas, treino, convite, anamnese. | 480 linhas de tela única, tudo empilhado. Falta uma **linha do tempo** (treinou, pagou, enviou vídeo, respondeu check-in). | Abas ou seções fixas: Resumo · Treino · Evolução · Conversa · Financeiro. Botão principal sempre visível: "Ajustar treino". |
| **Treinos / programa** | Editor de programa A/B/C, modelos, edição ao atribuir. | Montar do zero ainda é trabalhoso no celular. | Sugestão de ajuste de carga ("fez 12 reps nas 3 séries, subir 5%"), duplicar programa de um aluno para outro com um toque, importar de planilha. |
| **Recado em vídeo** | Diferencial real, rápido de gravar. | Não há resposta do aluno nem modelos prontos ("boas-vindas", "volta de férias"). O treinador não sabe quem terminou de assistir. | Modelos de roteiro, "assistiu até o fim", e **responder com vídeo ou texto**. |
| **Vídeos (fila de revisão)** | É a função mais valiosa para consultoria online. | Nome e lugar fracos: "Vídeos / Fila de revisão" não diz "corrigir a execução do aluno". | Renomear **Correções**. Gravar a resposta em vídeo/áudio e marcar pontos do vídeo. Vira um item pago à parte (custo de armazenamento). |
| **Financeiro** | Cobrança por aluno, QR Pix, baixa manual. | Tudo manual. O botão "+" tem uma margem extra (`mr-8`) que parece ser um remendo de layout; vale conferir no celular se ele fica deslocado. Não mostra receita, inadimplência nem previsão. | **Cobrança recorrente automática** com baixa, lembrete (véspera, dia, +3 dias) e painel: recebido, a receber, atrasado, taxa de inadimplência. |
| **Notificação / Relatório** | Útil para avisar a base. | Texto livre e sem segmentação: não dá para avisar "só quem não treinou esta semana". | Segmentos prontos e modelos de mensagem. |
| **Cardio ao vivo** | Impressiona em demonstração. | Nicho: exige cinta, não roda no iPhone, e ocupa a barra principal. | Tirar da barra. Manter como recurso **do plano Estúdio**. |
| **Perfil** | Cor da marca, Pix, lembretes automáticos. | A marca é só a cor. O app do aluno continua se chamando "Foco Personal" e com o ícone do Foco. | Nome e logo do treinador (ver seção 6, "marca própria"). |

### Administração (você)

| Tela | Problema | Mudança |
|---|---|---|
| Visão geral | Só mostra totais. | Funil: convidados → entraram → 1º aluno → 1º treino → pagou. Treinadores em risco de cancelar. |
| Treinadores | Convite manual, plano ativado à mão. | Passa a ser exceção (suporte), não o caminho normal. |
| Faturamento | Lê o plano que você digitou. | Conectar à cobrança recorrente real; MRR, churn, receita por origem. |
| Biblioteca / Configurações | Ok. | Fila de moderação quando os treinadores subirem exercícios próprios. |

---

## 4. Fluxos críticos: onde perde gente e como encurtar

### 4.1 Treinador novo (hoje: depende de você)
Hoje: você convida → ele recebe e-mail → cria senha → boas-vindas → checklist de 5 passos.
**Alvo:** página pública → "Começar grátis" → conta em uma tela (nome, e-mail, senha) → cadastra 1 aluno (só nome e WhatsApp) → escolhe um modelo → **link pronto para colar no WhatsApp**. Meta: **o primeiro aluno recebendo treino em menos de 10 minutos**. A função de "link por WhatsApp" já existe; falta tirar tudo que vem antes.

### 4.2 Aluno novo
Hoje são 5 telas até o 1º exercício (seção 3). Alvo: **prévia do treino → senha → termo curto → treino**. Instalar o app e ativar push no 2º acesso, no contexto ("quer ser lembrado do treino de amanhã?").

### 4.3 Cobrança (a dor que paga o software)
Hoje: treinador cria a cobrança, o aluno paga por QR, o treinador confere e dá baixa. Alvo: cobrança **recorrente**, baixa automática, lembretes automáticos, bloqueio com tolerância configurável e um painel de caixa. Quem automatizar isso não larga o app.

### 4.4 Aluno some (retenção)
Hoje: alerta + WhatsApp pronto + push automático de 3 a 14 dias sem treinar. Está certo, mas só o treinador age. Alvo: o app tenta primeiro ("sentimos sua falta, o treino de hoje leva 30 min") e só depois chama o treinador; mostra ao treinador o **motivo provável** (parou depois de falta de carga? depois de atraso? depois de 2 treinos?).

### 4.5 Conversa treinador ↔ aluno
Hoje não existe: tudo vai para o WhatsApp, onde o app não enxerga nada. Esse é o buraco que mais limita o valor. **Mensagens no app** (texto, áudio, vídeo curto, resposta ao recado e à correção) fecham o laço, geram dado e prendem o treinador ao app. Ocupa a vaga da aba "Pagamentos".

### 4.6 Aquisição de novos alunos pelo treinador
Hoje: nada. O treinador precisa de uma **página pública** (`/t/nome`) com foto, serviços, programas e botão "quero treinar" que cria um contato dentro do app. É o que faz o treinador sentir que o app **traz dinheiro**, não só organiza.

---

## 5. Estrutura e visual

1. **Uma ação principal por tela.** Hoje o Início do treinador tem 8 atalhos iguais e o do aluno tem três caminhos para o treino. A regra: cada tela responde uma pergunta ("o que treino hoje?", "o que preciso fazer agora?") e tem um botão grande.
2. **O treinador precisa de versão para computador.** `TreinadorLayout` e `AlunoLayout` limitam tudo a 420 px de largura, no celular e no computador. Quem gerencia 40 alunos, monta programa e confere cobrança trabalha em tela grande. É estrutural: lista de alunos em tabela, editor de programa em duas colunas, painel financeiro com gráfico. Sem isso o app é "bonito", mas o treinador sério volta à planilha.
3. **Vocabulário.** Troque o que não é claro para o usuário:

| Hoje | Passa a ser |
|---|---|
| Comunidade | Alunos |
| Feed | Avisos |
| Avaliação | Evolução |
| Vídeos / Fila de revisão | Correções |
| Funções | (remover o título; o menu fala por si) |
| Notificação | Avisar alunos |
| Cardio ao vivo | Sala de cardio (plano Estúdio) |

4. **Gamificação opcional por treinador.** O nível/XP agrada parte do público e soa infantil para outra. Um interruptor no perfil do treinador ("mostrar níveis e conquistas") evita perder o aluno adulto.
5. **Cartão de compartilhar** (a melhor aposta de crescimento barato): ao bater recorde, completar um mês ou fechar o relatório, o aluno gera uma imagem com a marca do treinador e um link. O aluno posta; o treinador aparece. Hoje não existe nada para compartilhar.
6. **Telas antigas** (Avaliação, Relatório, formulários, widgets de cardio) ainda têm o desenho anterior. Redesenhar depois das mudanças de fluxo, não antes.
7. **Acessibilidade:** fazer uma auditoria real de contraste antes do lançamento (já registrado em `ANALISE_PRODUTO.md`).
8. **Estados vazios que ensinam:** em toda tela vazia, uma única ação que resolve (ex.: "Nenhum aluno cadastrado" já traz o botão; "Sem avaliações ainda" não traz nada).

---

## 6. O que dá para vender (portfólio)

| # | Oferta | Quem compra | Como cobra | Esforço | Prioridade |
|---|---|---|---|---|---|
| 1 | **Plano do treinador** (gestão de alunos, treino, cobrança, push) | Personal autônomo | Mensal (hipótese: faixas por nº de alunos ativos, com plano gratuito pequeno para entrar) | Médio (checkout recorrente) | **Agora** |
| 2 | **Cobrança automática por Pix** (baixa, lembrete, inadimplência) | Todo treinador | **Taxa por cobrança paga**, além do plano (hipótese: poucos % ou valor fixo por transação) | Médio/alto (conta no provedor, regras de repasse e jurídico) | **Agora** |
| 3 | **Correção de execução em vídeo** + recado | Consultoria online | Plano Pro ou pacote de armazenamento | Baixo (já existe a base) | Agora |
| 4 | **App com a marca do treinador** (nome e ícone dele) | Treinador que quer "meu app" | Adicional mensal | Médio: página de instalação própria por treinador (`/t/nome`) com manifesto e ícone dinâmicos; o nome que o iPhone mostra vem do atalho instalado | Depois da 1 e 2 |
| 5 | **Venda de programa digital** (link de compra do plano de 8 semanas) | Treinador com audiência | **% da venda** | Médio | Depois |
| 6 | **Página pública do treinador + captação de contatos** | Treinador | Incluído no plano (é argumento de venda) | Baixo/médio | Depois da 1 |
| 7 | **Plano Estúdio** (vários treinadores, relatório de retenção, Sala de cardio) | Estúdio | Por treinador ou por unidade | Médio | Quando houver 3 estúdios pedindo |
| 8 | **Assistente do treinador (IA)**: resumo semanal por aluno, sugestão de ajuste de carga, rascunho de resposta | Todo treinador | Plano Pro | Médio, com custo por uso; começar com resumo, que dá o maior valor | Depois |
| 9 | **Conteúdo e modelos premium** (programas assinados por treinadores conhecidos) | Treinador iniciante | Compra única ou assinatura | Baixo (a biblioteca já existe) | Oportunista |
| 10 | **Vertical vizinha** (nutrição, fisioterapia) reaproveitando o motor de plano + check-in + vídeo | Outros profissionais de saúde | Mesmo modelo | Alto (regulação, linguagem) | Só depois de validar o núcleo |

**Não recomendo no início:** afiliado de suplemento e equipamento (desgasta a confiança do treinador), aplicativo nativo antes de provar retenção (veja "riscos"), e mais recursos de cardio.

### Exemplo de conta (ilustrativo, **suposições suas para validar**)
Se um treinador tem 30 alunos pagando R$ 200 por mês, ele movimenta R$ 6.000 pela plataforma. Mesmo uma taxa pequena por cobrança paga rende, por treinador, bem mais do que um plano de software barato, e cresce com o negócio dele. Por isso a ordem é **cobrança primeiro, software depois**. Troque os números pelos de 5 treinadores reais.

---

## 7. O que medir (comece em uma semana)

**Métrica principal:** *alunos que treinaram pelo menos 2 vezes na semana, por treinador pagante.* Se isso sobe, retenção e receita sobem.

**Funil do treinador:** visitou a página → criou conta → cadastrou 1º aluno → atribuiu 1º treino → aluno fez o 1º treino → ativou cobrança → pagou o plano.
**Funil do aluno:** abriu o convite → criou senha → aceitou termo → fez 1º treino → treinou na semana 2 → semana 4 ativo.
**Negócio:** receita por treinador, inadimplência dos alunos dele, cancelamento mensal, custo de armazenamento de vídeo por treinador.

Ferramenta simples basta (Firebase Analytics ou PostHog). O importante é registrar esses eventos **antes** de convidar os primeiros 10 treinadores.

---

## 8. Roadmap de 90 dias

**Semanas 1 a 2: parar de vazar e começar a medir**
- Eventos do funil (seção 7) e painel simples no admin.
- Tirar Cardio da barra, renomear telas (seção 5), esconder Cardio no iPhone, remover duplicidades do Início do aluno.
- Primeiro acesso do aluno: prévia do treino antes da senha e do termo.
- Tolerância de atraso configurável pelo treinador.

**Semanas 3 a 6: conseguir vender sem você**
- Página de venda, cadastro do treinador com trial e checkout recorrente do plano.
- Início do treinador com receita, adesão e "Fazer agora".
- Lista de alunos com busca, filtros e "treinou há X dias".
- Layout de computador para o treinador (alunos, programas, financeiro).

**Semanas 7 a 12: o motivo de ficar**
- Cobrança Pix recorrente com baixa e lembretes (precisa da sua conta no provedor).
- Mensagens no app com resposta ao recado e à correção.
- Fotos de progresso e cartão de compartilhar.
- Página pública do treinador.

**Em paralelo e não negociável antes de divulgar:** política de privacidade pública, exclusão de conta e de dados pelo usuário, prazo de guarda dos vídeos.

---

## 9. O que cortar, adiar ou assumir de propósito

- **Cortar da navegação principal:** Cardio ao vivo.
- **Adiar:** automação de relógios, app nas lojas (ver riscos), mais telas de cardio.
- **Assumir:** o app é PWA. Push no iPhone só funciona com o app instalado na tela inicial; isso derruba a taxa de aluno com push. Se os testes mostrarem que sem push a retenção cai, o aplicativo nativo (Capacitor) passa a ser o investimento certo, e não antes.
- **Gamificação:** manter, com interruptor, e **sem ranking entre alunos** enquanto os dados puderem ser inflados.

---

## 10. Riscos

| Risco | Gravidade | Mitigação |
|---|---|---|
| Nenhum treinador pago ainda; tudo aqui é hipótese | Alta | Mostrar o app a 5 personais reais **antes** de construir mais (esta é a ação mais barata e mais valiosa) |
| Cobrança com taxa pode exigir regras de instituição de pagamento | Alta | Usar provedor com subcontas (ex.: Asaas, Mercado Pago) e validar o desenho com o jurídico do provedor |
| Dado de saúde e vídeo do corpo (LGPD) | Alta | Política pública, exclusão, retenção, acesso restrito (já há RLS e links temporários) |
| Custo de vídeo cresce sem controle | Média | Prazo de guarda, limite por plano, compressão no envio |
| iPhone sem push sem instalar | Média | Convite de instalação no momento certo; medir; decidir nativo com dado |
| Dependência de vídeos de terceiros no YouTube | Baixa/média | Trocar por vídeo próprio do treinador; o app já aceita o link dele |
| Uma pessoa só construindo e dando suporte | Média | Automatizar o cadastro e a cobrança; documentação curta para o treinador |

---

## 11. O que só você responde (e a ordem para descobrir)

1. Quanto os 5 primeiros personais hoje cobram por aluno e quantos alunos têm? (define plano e taxa)
2. Eles pagariam pelo app para **não cobrar aluno no braço**? Em que preço desiste?
3. Se o app sumisse amanhã, o que mais fariam falta? (separa o que é diferencial do que é conveniência)
4. Querem o aluno no app deles com a marca deles ou aceitam "Foco Personal"?
5. Quem vai dar suporte, e quanto tempo por semana existe para isso?

**Próximo passo mais barato:** pedir 20 minutos a 5 personais, abrir a demonstração e anotar onde hesitam. Cada hesitação é uma prioridade melhor do que qualquer item desta lista.

## Plano do treinador: R$ 29,90 por mês (quarta rodada)

- **Plano único e fixo** (`functions/lib/planos.js`): R$ 29,90/mês com tudo liberado. Teste grátis de 7 dias no cadastro.
- **Situação da assinatura** (`situacaoAssinatura`): teste, ativo, em atraso (5 dias de carência, tudo liberado, com aviso) e vencido (painel só para consulta). Os alunos nunca perdem acesso por causa da assinatura do treinador.
- **Baixa manual** (provedor de pagamento em espera): o admin registra o pagamento em Treinadores (+1, +3 ou +12 meses). O mês é somado ao fim do período já pago e o pagamento vai para o histórico (`assinatura_pagamentos`).
- **Tela "Plano e assinatura"** do treinador: valor, situação, até quando está pago, o que inclui, histórico e a chave Pix da plataforma com botão de copiar. A chave é cadastrada pelo admin em Configurações (tabela `plataforma_config`).
- **Avisos automáticos** ao treinador (job diário das 9h): teste acabando (2 dias), teste terminou, mês vencendo (3 dias), em atraso, vencido. Um por período, na caixa de entrada e por push.
- **Teste de contrato com o banco real**: os testes da API conferem cada tabela e coluna usada contra `functions/test/schema-real.json` (cópia do esquema de produção). Ao aplicar uma migração, atualize esse arquivo.
- Quando o provedor de Pix entrar, a baixa passa a ser automática (`assinatura_pagamentos.origem = provedor`); o resto da regra não muda.

## Aula ao vivo com gamificação (quinta rodada)

- **Aula de verdade, com início e fim**: o personal abre a aula (`aulas`, `/api/aulas`) e finaliza quando acabar. A aula fica ligada em segundo plano (braceletes, sala e cronômetro) em qualquer tela, com faixa flutuante e ponto vermelho no botão +. Ao recarregar a página, a aula volta e os braceletes pedem só um toque em Conectar. Aula esquecida aberta fecha sozinha em 8 horas.
- **O aluno vê a aula aberta** no app dele e entra com um toque (com consentimento). O treino dele segue ligado ao trocar de aba ou abrir o treino de musculação, e é gravado sozinho quando o personal finaliza a aula.
- **Gamificação**: pontos de esforço (minutos × zona) + 20 de presença numa aula de 5 min ou mais + 15 por 5 min nas zonas 4 e 5 = XP, que entra no nível do aluno. Ranking ao vivo, energia da turma com marcos coletivos, pódio e resultado no fim da aula.
- **Registro para os dois lados**: o personal tem o histórico de aulas com pódio e ranking completo; o aluno tem as aulas que fez com a posição, o XP e as conquistas (primeira aula, 5 aulas, pódio, campeão). A sessão de cada aluno guarda `aula_id`, `xp` e as zonas.
- **Bracelete que cai** volta sozinho (8 tentativas de 3 s) sem perder a medição; se não voltar, a medição fica guardada e o aluno retoma ou finaliza.
- Ranking só para o personal; o aluno vê a posição dele depois que a aula fecha, nunca o nome nem o XP dos colegas.

## Treino de musculação redesenhado, catálogo e programas (sexta rodada)

- **Sessão de treino de verdade** (`treino_sessoes`, `/api/treino-sessoes`): o aluno começa, treina e finaliza. Cada série, o feedback de cada exercício (sensação de 1 a 5, dor e onde, comentário) e o esforço do treino (1 a 10) ficam gravados. O servidor calcula séries, volume, duração, XP e "completo/parcial" das séries gravadas, nunca dos números do app.
- **Exercício encerrado pela metade**: o aluno pode parar quando quiser, informa o motivo (cansaço, dor, aparelho ocupado, pouco tempo, técnica, outro) e o que fez fica salvo. O treino todo também pode ser encerrado antes do fim.
- **Tela da sessão**: vídeo de execução já rodando na tela (curto, sem som, em repetição; vertical quando o vídeo é vertical), séries com o que já foi, meta, carga e repetições (ou minutos, segundos e metros, conforme o exercício), descanso, **método com a explicação pronta**, roteiro para trocar a ordem (aparelho ocupado), botão principal fixo no rodapé e **gravação do vídeo de técnica** (câmera ou galeria) ligada à sessão.
- **Métodos de treino** (25): drop set, rest-pause, bi-set, super-set, pirâmide, cluster, pré-exaustão, negativa, unilateral, isometria, explosivo, circuito, EMOM, AMRAP, tabata, intervalado, tiros e outros. O treinador escolhe o método por exercício; a explicação (como fazer, quando usar, descanso) é única e fica em `src/lib/metodos.js` (um teste confere que servidor e app têm as mesmas chaves).
- **Estatísticas e evolução**: treinos em 30 dias, volume (com variação), duração e esforço médios, conclusão, treinos por semana, exercícios que pesam e os que ele costuma parar antes do fim, histórico com detalhe de cada sessão. O treinador vê tudo na ficha do aluno; **dor relatada** vira aviso na caixa de entrada e push para o treinador.
- **Catálogo da plataforma no código** (`functions/lib/catalogo`): cerca de 150 exercícios novos (máquinas modernas, futebol, corrida, potência, agilidade, mobilidade), **204 programas** prontos (12 de musculação para cada nível e objetivo: hipertrofia, força, emagrecimento, condicionamento e saúde; 12 de futebol e 12 de corrida, 4 por nível) e os vídeos curtos. Sincroniza sozinho com o banco na primeira abertura da biblioteca depois de uma versão nova (`CATALOGO_VERSAO`), sem SQL à mão e sem duplicar. Vídeo trocado à mão pelo admin nunca é sobrescrito.
- **Vídeos**: troca dos vídeos longos e explicados por demonstrações curtas e diretas, escolhidos por script (`scripts/buscar-videos.mjs`) por duração, título, data e se podem ser incorporados. **Não foram assistidos um a um**: revise os principais em Admin → Biblioteca. Treinos já atribuídos passam a mostrar o vídeo novo no lugar do antigo.
- Limites conhecidos: vídeos do YouTube podem sair do ar a qualquer momento; a câmera só se confirma num celular real; o catálogo novo aparece quando um treinador abre Treinos ou Exercícios pela primeira vez após o deploy.

## Avaliações, fotos e comparativos reorganizados (sétima rodada)

- **Defeito corrigido: foto salva não aparecia para ninguém.** O link da foto só era gerado por URL assinada, que exige uma permissão da conta de serviço; sem ela o link vinha vazio e a foto era escondida. Agora, se a assinatura falhar, usa o link com token do Firebase Storage (criado uma vez por foto e reaproveitado, então o mesmo link serve ao aluno e ao treinador). Foto salva nunca mais some: sem link, mostra "foto salva, sem pré-visualização". Há teste que reproduz o defeito.
- **Cada coisa em um lugar só.** Evolução (ficha do aluno, aba Evolução; app do aluno, aba Corpo): peso e medidas, **linha do tempo de fotos** (rodadas, foto em tela cheia), **comparar antes e depois** e novas fotos. Avaliações: registrar, pedir e o histórico das avaliações; as fotos entram como uma avaliação ("Fotos de acompanhamento", o primeiro item da escolha). O "Histórico de avaliações" por período, que repetia o nome da aba, virou "Medidas registradas" dentro da Evolução.
- **Removido o que se repetia:** cartões de avaliação na lista de alunos, botão de fotos no Resumo, cartão de fotos dentro de Avaliações, dois "Comparar" e dois "Registrar".
- O modelo "Fotos de acompanhamento" (frente, lado e costas) é criado sozinho na primeira vez que o treinador registra ou pede fotos; o aluno usa o que o treinador criou. A autorização das fotos não é pedida de novo na foto seguinte.
- Limite conhecido: o link com token de uma foto não expira (só chega a quem a API autoriza). Para links que expiram em 30 minutos, basta dar à conta de serviço das funções o papel "Criador de token da conta de serviço"; o código usa a assinatura sozinho quando ela passar a funcionar.

## Redesenho visual, avisos com destino e vitrine do personal (oitava rodada)

- **Versão anterior guardada**: tag `pre-redesign-2026-12-05` e branch `backup/pre-redesign` (commit `d8b3b76`). Para voltar: `git checkout pre-redesign-2026-12-05` e publicar de novo; no Firebase Hosting também dá para reverter a versão pelo histórico de releases. As duas colunas novas do banco (`notificacoes.destino`, `treinadores.vitrine`) são opcionais e a versão antiga as ignora.
- **Sino em painel flutuante**, igual para aluno e treinador: abre sobre a tela atual, agrupa por dia, filtra por não lidos e cada aviso tem ícone do assunto e o botão do que fazer. Tocar marca como lido e leva ao destino. O treinador vê no mesmo painel check-in, avaliação, pagamento informado, mensagem, dor e **vídeo para corrigir** (antes o vídeo só chegava por push).
- **Destino de cada aviso** (`notificacoes.destino`): o mesmo caminho vai no push e fica gravado no histórico. Avisos antigos ganham o destino pelo tipo. O servidor só aceita caminho interno da área certa (nada de endereço externo) e há teste disso. Corrigido: avisos do treinador (dor, vídeo) apareciam no feed do aluno.
- **Push**: tocar abre o assunto direto. App aberto: a janela é focada e o app navega sem recarregar. App fechado: abre no destino. Com o app em uso (o celular não mostra push nesse caso): aviso na tela com botão "Abrir". Login vencido: o app volta ao destino depois de entrar (`?ir=`).
- **Início do aluno = vitrine do personal**: foto, nome, frase, CREF e botão "Falar com" (WhatsApp) no topo, na cor dele; a semana do aluno e o que o personal fixou (recado em vídeo, aviso fixado, link https). O card de treino saiu do Início e fica em Treino. A barra de cima do aluno passou a mostrar só a marca do app.
- **Meu painel (Perfil do personal)**: edita frase, CREF, WhatsApp, até 5 destaques (ligar, ordenar, remover), escolhe quais blocos aparecem no início dele e vê como o aluno vê. Salvo em `treinadores.vitrine`, validado no servidor.
- **Imagens para compartilhar (PNG)**: gerador único (`src/lib/cartaoImagem.js`) para semana, treino concluído, avaliação, antes e depois, relatório e recorde, em feed, story e quadrado, com a marca e a foto do personal no rodapé. O aluno vê a prévia e pode esconder peso e medidas. Só o aluno compartilha as próprias fotos.
- **Visual**: fontes Archivo e Figtree, superfícies neutras quentes, botões planos (sem o efeito 3D), menu inferior flutuante com item ativo destacado, painéis com mola e entrada em sequência (desligam com "reduzir movimento").
- Limites conhecidos: as fotos do antes e depois só entram no PNG se o bucket do Storage permitir leitura pelo navegador (CORS); sem isso a imagem sai com os dados e sem as fotos, e o app avisa. Foto do personal no PNG tem a mesma regra. Não há "desafio do mês" automático (o destaque é manual).

## Entrada, avisos, identidade dourada, atendimento presencial e blocos de treino (nona rodada)

- **Login que segura**: o app guarda o último perfil no aparelho e abre direto na área da pessoa (sem esperar a API acordar e sem mostrar o formulário de login por alguns segundos). O formulário só aparece de verdade para quem não tem sessão. Falha passageira de rede não derruba a sessão; só 401 ou 403 do servidor (depois de tentar renovar o token) encerram.
- **Tela de "primeiro acesso" que piscava** no início do personal e do admin: eram os blocos "Comece por aqui" e "sem dados" aparecendo antes de os números chegarem. Agora o início mostra um esqueleto até os dados chegarem.
- **Push e sino, de ponta a ponta**: todo aviso carrega o destino (push, histórico e sino). Corrigidos os que abriam só o início: avisos manuais (o personal escolhe para onde o toque leva) e lembretes automáticos. Novos avisos que faltavam: treino novo ou ajustado, aula ao vivo aberta e pagamento confirmado. O service worker agora funciona mesmo quando o aparelho não deixa focar a janela (iPhone).
- **Card do personal** horizontal e baixo (foto ou logo de 76 px, nome, marca, frase em até 2 linhas e botão de contato em ícone).
- **Identidade dourada e preta** (a da logo nova) como padrão, no escuro e no claro. A paleta do personal passou de 7 para 14 cores (dourado, âmbar, laranja, vermelho, rosa, magenta, roxo, índigo, azul, ciano, turquesa, verde, lima e prata); quem já tinha escolhido uma cor mantém.
- **Imagens para compartilhar redesenhadas**: card de atleta no estilo dos cards de jogo (nota geral, seis atributos, bronze, prata, ouro e lenda conforme o nível), treino no estilo dos apps de corrida (volume em destaque e parciais), semana com chama e sete dias, recorde com medalha, antes e depois com divisão diagonal, avaliação em placar e relatório. Os atributos do card vêm dos números reais do aluno (constância, força, resistência, intensidade, disciplina e evolução), sem nada guardado.
- **Blocos de treino**: exercícios seguidos com bi-set, super-set, tri-set, circuito, EMOM, AMRAP ou tabata formam um bloco e aparecem juntos numa tela só, na ordem de execução, com vídeo, o que fazer na rodada e a última carga de cada um. O aluno marca um por vez e a tela avança; descanso só ao fechar a rodada; um feedback para o bloco todo (aplicado a cada exercício). Rodadas = séries. O programa mostra o bloco e o construtor explica como montar.
- **Última carga em cada exercício**, junto do exercício na tela de treino: carga e repetições da mesma série no treino anterior, quando foi, a melhor carga e a sugestão do dia. Corrigido: no meio do treino a "última vez" mostrava as séries de hoje; agora ignora a sessão aberta.
- **Atendimento presencial** (Ações rápidas → "Atender aluno agora", ou botão na ficha): o personal faz o check-in de chegada (energia, sono, dor), lança o treino do aluno no próprio celular (mesma tela do aluno, com blocos e última carga) e liga o cardio. A sessão fica no histórico do aluno marcada como lançada pelo personal, com o check-in. O servidor só aceita isso para aluno do próprio personal (cabeçalho \`X-Aluno-Id\`), com testes.
- **Cardio individual no atendimento**: a mesma tela do aluno (anel de batimentos, zonas, calorias, pontos e XP) no celular do personal, com o bracelete do aluno atendido pronto para conectar e botão para ligar mais braceletes de outros alunos. Cada um é finalizado e gravado no histórico do aluno como sessão individual.
- Limites: o Bluetooth só conecta no Chrome (Android ou computador) ou no Bluefy (iPhone); o check-in de chegada é opcional; o feedback do bloco vale para todos os exercícios dele.

## Agenda, presença do dia, botões flutuantes e blocos em cards (décima rodada)

- **Calendário de tudo** (`/treinador/agenda`, `/aluno/agenda`): treinos, cardio, aulas ao vivo, avaliações, cobranças, relatórios, correções, recados, presenças e atendimentos marcados, por dia, com ponto colorido por tipo. O personal vê todos os alunos (ou um só, filtro por aluno e por tipo); o aluno vê só o dele. Cada item leva à tela do assunto. O personal marca atendimentos (aluno ou livre, dia, hora, duração, repetir toda semana); o aluno é avisado por push e o atendimento marcado abre o "Atender agora". Novas tabelas `agenda` e `presencas` (migração `0031`, só o servidor acessa), rotas `/api/agenda` e `/api/presenca`, com testes (isolamento entre personais, período de até 93 dias, destinos seguros).
- **Menu do personal**: Hoje · Alunos · + · Comunicar · **Agenda**. O Financeiro saiu do menu de baixo e ficou fixo no início (cartão com a receber e atrasos) e nas ações rápidas (junto de Agenda e Presença de hoje). O início também mostra a agenda de hoje e quantos treinaram. No aluno, a agenda fica no ícone do topo e nas ações rápidas.
- **Presença do dia na lista de alunos**: um círculo em cada aluno; um toque marca (na hora, sem esperar o servidor) e outro desmarca. Quem treinou pelo app (treino, cardio, aula ao vivo) ou no atendimento do personal entra sozinho, com o motivo embaixo ("treino", "atendimento"); a marca manual não apaga a automática. O check-in mensal (questionário) não conta como presença. Dá para voltar a dias anteriores. **Card da agenda presencial**: PNG com a foto ou logo do personal, dia da semana grande, data completa e a miniatura da foto de cada aluno que treinou (grade que se ajusta à quantidade, até 24 e "+N"), em feed, story ou quadrado.
- **Botões flutuantes**: relevo e sombra suave, sobem 1 px e afundam ao toque, valendo para todo botão de marca e para os secundários. A resposta ao toque é imediata (sem transição na descida) e o iPhone passou a aplicar o efeito (faltava o ouvinte de toque). "Série feita" e "Feito" avançam a tela na hora e salvam em segundo plano, em fila e com nova tentativa; se o servidor recusar, a série volta a ficar aberta com aviso. Telas principais são pré-carregadas e a entrada de tela ficou mais curta.
- **Blocos**: o menu "Exercícios do treino" agrupa por bloco (método, quantidade de exercícios e rodadas). A tela do bloco vira cards com vídeo (miniatura que toca no próprio card, um por vez): 2 = metade e metade, 3 = três faixas, 4 ou mais = grade 2 por 2; contadores e última carga ficam no card da vez.
- **Atendimento**: resumo antes de começar (último treino, dor relatada, cobrança em aberto com "Recebi" e confirmação) e, ao terminar, "Enviar resumo" ao aluno (push) e o PNG do treino com a marca do personal.
- Limites: não há lembrete automático de atendimento por push antes do horário (só o aviso ao marcar); trocar um exercício só naquela sessão não existe (o programa se edita pelo atalho "Editar o programa"); a fila de salvamento recomeça se o app for fechado no meio (o que não salvou volta a ficar aberto).
- **Finalizar sem registrar** (para quem clica sem querer): no treino de musculação, "Sair sem registrar nada" e "Descartar sem registrar" (antes de salvar) e "Desfazer o registro" (até 24 h depois, só do último treino): apagam a sessão, as séries, as cargas e os feedbacks e o dia volta ao começo (as séries saem junto de propósito: só apagar a sessão as deixaria soltas no histórico de cargas). No cardio do aluno e no cardio individual do personal: "Finalizar sem registrar" descarta a medição. Na aula ao vivo: "Finalizar sem registrar" (com segundo toque) apaga a aula e as sessões dela; quem ainda estava na aula e tentar gravar recebe o aviso e nada é salvo (nem como treino individual). Funciona também no atendimento presencial. Com testes (`descartar.test.js`, `descartar-aula.test.js`).

## Avisos escolhidos pelo personal, "Cheguei" e troca de exercício (décima primeira rodada)

- **Avisos e automações** (Comunicar → "Avisos e automações"): o personal liga e desliga cada push, em três grupos: *chegam para você* (aluno chegou, dor relatada, aluno avisou que pagou, mensagem, vídeo para corrigir, check-in, avaliação, resumo da manhã, aluno terminou um treino), *avisos na hora para o aluno* (atendimento marcado, treino novo ou ajustado, aula ao vivo, pagamento confirmado, avaliação, recado em vídeo, correção respondida) e *o app manda sozinho* (lembrete do atendimento, pagamento, treino, bem-estar, resumo da semana, avaliação, quem sumiu). **Tudo já vem pré-programado**: ligado o que mais faz sentido; desligado só o "aluno terminou um treino" (muito aviso), o lembrete de treino, o bem-estar e o resumo da semana. O toque vale na hora e há "voltar tudo ao padrão recomendado". Desligar um aviso corta só o push: o aviso continua no sino (do aluno) e na caixa de entrada. Os avisos manuais do personal sempre saem. Sem coluna nova: usa `treinadores.automacoes`, e todo envio passa por um filtro único (`regra` em `lib/notificar.js`).
- **Lembrete do atendimento**: job a cada 15 minutos (`agendaPush`); o aluno recebe o aviso 30 min, 1 h (padrão) ou 2 h antes, uma vez por atendimento (inclusive nos repetidos toda semana). **Resumo da manhã** do personal às 7h (atendimentos do dia e cobranças que vencem hoje), só se houver o que dizer.
- **"Cheguei"** (agenda do aluno e ações rápidas): marca a presença de hoje, avisa o personal (se ele deixou ligado) e o aviso leva direto ao "Atender agora". Se o aluno tocar sem querer, o personal desmarca na lista. Migração `0032` (`presencas.origem`).
- **Trocar exercício no atendimento**: o personal troca o exercício da vez por outro da biblioteca, só no dia de hoje (o programa não muda) e só antes de o exercício ser começado. O aluno comum não troca a própria prescrição.
- Banco: migrações `0031` (agenda e presença) e `0032` aplicadas em produção; as duas tabelas ficam fechadas a acesso público (conferido). Servidor: 143 testes.
- Não feito: atender vários alunos ao mesmo tempo, vídeo de técnica gravado pelo personal, pacotes de aulas (precisam de decisão de produto).

## Treinos livres, fila e periodização científica (décima segunda rodada)

- **Treinos livres e fila**: o treino não depende do dia da semana. Na tela de treino, "Seus treinos" lista cada treino do programa com play, "Feito ontem / há 3 dias" e a marca de **Sugerido** (o próximo depois do último feito). Tocar em qualquer um já abre a sessão; com treino pela metade, o app pergunta antes de trocar e avisa que o feito fica salvo. No dia seguinte a um treino completo, o app já começa o próximo da fila. Se o carregamento falhar na sessão, aparece "Tentar de novo" em vez de "Ainda não há treino".
- **Periodização** (sem tabela nova; vive em `programa.periodizacao` do treino atribuído): o personal escolhe (ou o app sugere pelo perfil: objetivo, nível, treinos por semana, local, cuidados e se ficou parado) uma de oito periodizações: progressão simples, volume progressivo com semana leve, ondulatória diária, linear clássica, força em ondas, retorno após pausa, condicionamento em circuito e saúde e longevidade. Cada uma traz explicação para o personal: como funciona, para quem serve, quando evitar e **o quanto a ciência sustenta** (forte, moderada ou limitada, com referências gerais). Os treinos da biblioteca que combinam vêm ordenados (objetivo, nível, número de dias, local e cuidados como joelho, lombar e ombro). O assistente (`/treinador/alunos/:id/gerar-plano`) leva a três passos; tudo é editável: semana a semana o personal muda séries, faixa de repetições, esforço (repetições na reserva) e recado, e pode variar por treino (pesado, médio, leve).
- **Para o aluno**: só o resultado. Cartão "Semana 3 de 8 · Pico" com a meta ("8 a 10 repetições · deixe 1 na reserva"), "Como funciona" em linguagem simples, faixa de repetições na lista e na sessão, e **versão curta** de ~20 minutos para dias corridos. A semana do ciclo avança **por treinos feitos**, não pelo calendário: quem falta fica na mesma semana, e quem passa 14 dias parado volta com séries a menos e esforço longe da falha (retorno).
- **Cargas pelo feedback**: a sugestão do dia sobe quando todas as séries chegam ao topo da faixa e o aluno não achou pesado; mantém quando ficou no limite; reduz quando ficou pesado ou parou antes duas vezes; e com dor sugere carga menor e **troca de exercício**. Cada sugestão mostra o motivo. O personal escolhe o modo: **automático** (o aluno já vê) ou **aprovar** (aumentos só aparecem depois da aprovação; reduzir e trocar por dor aparecem sempre).
- **Ajustes da semana** (`/treinador/ajustes`, também no início e nas ações rápidas): aumentos para aprovar (um a um ou "aprovar todos"), dor com troca do exercício por equivalentes do mesmo grupo muscular (vale no programa inteiro e avisa o aluno), voltas de pausa, treino parado e fim de ciclo. Na ficha do aluno, a periodização atual (semana, progresso, ajustar, renovar) e os ajustes daquele aluno.
- Servidor: 170 testes (novos: `periodizacao.test.js`); sem migração. Rotas novas: `/api/periodizacoes` e `/api/ajustes`; em `treinos-atribuidos`: `sincronizar` e `versao-curta`.
- Limites: as periodizações são referências gerais de treino de força, não substituem a avaliação do aluno nem orientação médica; a semana só avança com treino fechado; a prescrição usa os dois primeiros exercícios de cada treino como principais; ainda falta testar em aparelho real.

## Menu curto e tela Atenção (décima terceira rodada, Bloco 0 do backlog priorizado)

- **Três superfícies**: o menu do personal virou Hoje, Atenção, Alunos e Mais (com o botão + no meio), no celular e no computador. O que não pede o personal todo dia (automações, biblioteca de treinos, modelos de avaliação, recados, correções, relatório, aula ao vivo, financeiro, agenda, caixa e perfil) fica em Mais.
- **Hoje** ficou com o dia: uma faixa "N assuntos precisam de você" (leva a Atenção), agenda e presença de hoje, os três números do mês e o primeiro passo para contas novas. Saíram daqui a lista "Precisa de você", o card de Financeiro e o card de Ajustes da semana.
- **Atenção** (`/treinador/atencao`): um cartão por aluno, com o motivo em uma frase (mensalidade atrasada, sem atividade, convite parado, sem treino) e "Enviar aviso" com a mensagem pronta no WhatsApp. Abaixo, o que espera resposta (vídeos e novidades) e os ajustes de treino que pedem decisão (dor, aumentos para aprovar). O que o app resolveu sozinho aparece no rodapé. O selo do menu e a faixa de Hoje usam a mesma contagem.
- **Check-in da semana** passou a vir **ligado por padrão** (segunda-feira, 3 toques). Quem já tinha escolhido desligar continua desligado.
- Sem migração. Servidor: 171 testes. Telas: fluxos atualizados e novo `scripts/fluxos-atencao.mjs`; a regressão em modo demonstração inclui as três telas novas.
- Não feito (próximos blocos): bloqueio por atraso no servidor e Pix automático (precisa de provedor), regra de falta e reposição, sinais de falta e de check-in na Atenção, modelos de aviso de cuidado, tela de progresso na reavaliação.

## Regras e combinados: o personal decide, por aluno (décima quarta rodada, Bloco 1 do backlog priorizado)

Princípio: **o app dá a função; quem decide o que vale, e para quem, é o personal.** Toda regra tem um padrão do personal (para todos os alunos) e uma exceção por aluno (ligar só para ele, desligar só para ele, ou mudar um número). Sem escolha, vale o padrão do app. O aluno lê só o que está valendo para ele.

- **Regras e combinados** (`/treinador/combinados`, em Mais): três blocos com liga/desliga e opções: *Mensalidade em atraso* (liga/desliga + tolerância de 0 a 30 dias), *Faltas e reposição* (liga/desliga, quanto antes o aluno precisa avisar, prazo de reposição e o que acontece se avisar tarde) e *Níveis, XP e conquistas*. O card de tolerância e o de níveis saíram do Perfil e foram para cá.
- **Combinados por aluno**: aba nova na ficha (`?aba=combinados`). Cada regra segue o geral, fica ligada só para ele ou desligada só para ele, com os números próprios (tolerância, aviso, prazo). Os seis avisos automáticos (lembrete de pagamento, do treino, check-in da semana, resumo, avaliação e lembrete do atendimento) também podem ser ligados ou desligados aluno por aluno. A aba mostra o texto exato que o aluno lê e tem "Voltar tudo ao geral".
- **Para o aluno**: seção "Combinados com seu personal" no perfil, em português simples e só com as regras que valem para ele.
- **Bloqueio por atraso agora vale no servidor**: antes só o app do aluno escondia o treino. Agora treino atribuído, sessões, cardio e check-in respondem "pausado" (leitura vazia, gravação 402) quando há mensalidade vencida além da tolerância **e** o personal usa o bloqueio para aquele aluno. O personal agindo em nome do aluno (atendimento presencial) nunca é barrado. Padrão: continua ligado (é o que o app já fazia).
- **Falta e reposição** (padrão: desligada): o aluno toca na aula e em "Não vou poder ir"; o app mostra antes o que vai acontecer. Avisando com a antecedência combinada, a aula vira **reposição com prazo**; avisando tarde (ou faltando sem avisar), a aula é considerada dada, ou o personal ainda deixa repor, conforme escolheu. O personal é avisado (push, se quiser) e vê a aula marcada no calendário. Ele pode registrar a falta, **dar ou tirar o direito à reposição** de uma aula, **marcar o novo horário** (fora do prazo só com confirmação) ou desfazer. Funciona também para as ocorrências de uma série semanal, sem apagar a série. Reposição em aberto aparece em **Atenção** com o prazo e o botão "Marcar reposição"; o lembrete do atendimento não avisa aula desmarcada.
- Migração `0033_regras_combinados.sql`: colunas `regras` em `treinadores` e `alunos` e a tabela `agenda_faltas`. Rotas: `/api/faltas`, `/api/alunos?acao=regras` e `regras` em `/api/config-treinador`. Servidor: 189 testes (novos: `regras.test.js`, 18). Telas: novo `scripts/fluxos-regras.mjs`.
- Não feito: Pix automático (precisa de conta num provedor de pagamento), aceite formal dos combinados pelo aluno, sinal de "sem check-in" em Atenção e a tela de progresso na reavaliação.
- Atualização (décima quinta rodada): sinal de "sem check-in", aceite dos combinados e a prova de progresso passaram a feitos (abaixo). Pix automático segue fora, por decisão do dono.

## Atenção completa, avisos de cuidado, aceite e prova de progresso (décima quinta rodada, Blocos 2 e 3)

Mesmo princípio: **tudo é opcional e o personal decide, no padrão e por aluno.** Sem escolha, vale o padrão do app.

- **Radar em Atenção** (`/api/alertas`, regras em `Regras e combinados` → "Quem aparece em Atenção"): quatro sinais novos, cada um com liga/desliga e número próprio. *Faltas seguidas* (2, 3 ou 4 faltas em 3 semanas), *queda de frequência* (treinou bem menos que nas duas semanas anteriores), *parou o check-in* (7, 14, 21 ou 30 dias; só vale se o aviso de check-in está ligado para o aluno) e *sem contato* (opcional, desligado de início, para não encher a lista). Cada card mostra há quantos dias foi o último contato (mensagem pelo app, aviso automático ou contato registrado). Abrir o WhatsApp a partir de Atenção registra o contato.
- **Avisos de cuidado** (seção "Cuidar dos alunos"): sugestões de aniversário, volta depois de uma pausa e parabéns por evolução na reavaliação. Para cada uma: *Enviar pelo app*, *WhatsApp* ou *Dispensar*. O texto vem do servidor (o app não aceita mensagem montada no celular) e cada sugestão aparece uma vez. Liga/desliga por tipo, no geral e por aluno. Data de nascimento passou a ser um campo da ficha do aluno.
- **Prova de progresso** (`/api/progresso`): no aluno, a primeira aba de Evolução ("Progresso"); no personal, o topo da aba Evolução da ficha. Compara "desde o início" ou "desde a última avaliação": medidas com melhorou/piorou (cintura, gordura e massa magra têm sentido; peso e braço são neutros), maiores ganhos de carga, treinos feitos, fotos lado a lado na mesma posição e **uma frase de destaque** pronta para mostrar. O personal tem o botão "Avisar o aluno que a evolução está pronta".
- **Aceite dos combinados** (padrão: desligado): o personal liga em Regras e combinados (ou por aluno). O aluno vê uma faixa discreta no início e, em Conta, o botão "Li e concordo"; fica gravado quando e **qual versão** dos combinados ele confirmou. Se o personal muda as regras, o pedido volta. Não trava o uso do app. O personal vê quem confirmou e pode usar "Lembrar de confirmar".
- Migração `0034_atencao_cuidado_progresso.sql` (data de nascimento, aceite e tabela de contatos). Rotas novas: `/api/cuidados`, `/api/contatos`, `/api/combinados`, `/api/progresso`. Servidor: 214 testes (novos: `atencao-progresso.test.js`, 25). Telas: novo `scripts/fluxos-atencao-progresso.mjs`; a aba Corpo deixou de ser a primeira (`?aba=corpo`).
- Não feito: Pix automático (precisa de conta num provedor de pagamento). "Faltas seguidas" é medido em faltas dentro de 3 semanas, não em aulas consecutivas, porque o app só registra a falta quando o aluno avisa ou o personal marca.

### Compartilhar a evolução e prazo de guarda dos vídeos (décima quinta rodada, complemento)

- **Compartilhar minha evolução**: na aba Progresso do aluno, botão que gera a imagem (feed, story ou quadrado) com o maior destaque em número grande ("Cintura −4 cm em 3 meses") e as medidas e cargas em linhas. O aluno escolhe se peso, medidas e valores aparecem; ocultos, a imagem só diz quantos indicadores melhoraram.
- **Guarda dos vídeos de correção**: o personal escolhe em Regras e combinados por quantos dias os vídeos que os alunos enviam ficam guardados (30, 60, 90 ou 180; padrão 90). Todo dia, junto dos lembretes das 9h, o servidor apaga o arquivo vencido do armazenamento. A correção, o comentário e o tamanho continuam; a tela do personal avisa "o vídeo foi apagado depois do prazo de guarda". Recados em vídeo do personal não entram (são dele). Se um arquivo não apagar, o registro fica e tenta de novo no dia seguinte. A política de privacidade passou a informar o prazo. Sem migração: "caminho vazio com tamanho preenchido" indica vídeo apagado.
- Servidor: 219 testes (novos: `guarda-videos.test.js`, 5).
- Segue fora: página pública do personal (depende de decisões de endereço e do que mostrar) e o Pix automático.

## Aula ao vivo: várias braceletes, reconexão e cartão legível (décima quinta rodada, revisão)

- **Várias braceletes ao mesmo tempo**: a aula e o cardio individual usam a mesma conexão (cada bracelete é um item separado) e medem juntos com braceletes diferentes. O que derrubava as outras era escolher na lista **a mesma bracelete duas vezes**: dois itens passavam a dividir uma só conexão, e tirar ou reconectar um desligava o outro. Agora o app recusa essa escolha ("Este bracelete já está ligado a outra pessoa. Escolha outro na lista") sem tocar na conexão que já funciona.
- **Reconectar**: quem caiu mostra **Reconectar** (ou **Reconectar agora**, durante as tentativas automáticas) na aula, no cardio individual e no treino do aluno. Volta ao mesmo bracelete **sem abrir a lista do Bluetooth**; se não voltar, segue tentando sozinho (12 tentativas, de 3 em 3 segundos, antes eram 8). **Trocar bracelete** abre a lista para escolher outro, mantendo o que já foi medido. O relógio volta a contar ao reconectar depois de uma desistência.
- **Cartão de gamificação**: o fundo cinza (zona 1 e "aguardando leitura/sem sinal") passou a azul vivo e azul-violeta; o fundo do cartão ficou mais forte e o número de BPM e a zona ganharam contraste no tema claro.
- Telas: novo `scripts/fluxos-bracelete.mjs` (Bluetooth de mentira no navegador: três braceletes juntas, bracelete repetida recusada, queda e volta sem abrir a lista, na aula e no individual).
- Não testado com bracelete de verdade: Bluetooth real depende do aparelho e do navegador.

## Metas do cardio e bracelete dentro do treino (décima sexta rodada)

**Metas (gamificação).** Três tipos: calorias, esforço (minutos x zona) e minutos em zona intensa (zonas 4 e 5), com quatro valores prontos cada. Bater a meta rende +25 XP na sessão.
- **Antes da aula**: o personal escolhe a meta ao iniciar (vale para todos). Cada aluno vê a meta no app (faixa da aula) e o progresso no próprio card, e o personal vê o progresso de cada um no ranking ao vivo e no telão. No pós, o card de cada aluno mostra "Meta batida · +25" ou "% da meta", e o resultado resume quantos bateram.
- **Antes do play no cardio individual**: o personal escolhe a meta de cada aluno antes de tocar em Conectar; o aluno escolhe a dele na tela de Cardio. A meta aparece no histórico de cardio de cada sessão.
- **Quem decide é o personal**: metas fazem parte da gamificação. Com a gamificação desligada para um aluno (ou para todos), a meta nem aparece nem é avaliada. O servidor refaz a conta com os números gravados e usa a meta gravada na aula (o aplicativo não decide se bateu).
- Banco (migração 0035, **ainda não aplicada**): `aulas.meta`, `foco_hr_sessions.meta`, `meta_atingida` e `treino_sessao_id`.

**Cardio dentro do treino.** Na tela do treino de musculação do aluno há uma linha opcional "Bracelete neste treino" (Conectar e Meta). Ligado, vira um cartão com bpm, zona, kcal, tempo, bateria e meta, com Reconectar se cair; o menu Cardio continua como era. Ao salvar o treino, a medição fica **ligada àquele treino** (calorias, bpm, zonas, XP): aparece no resumo do fim do treino, no histórico de treinos do aluno e do personal (lista e detalhe) e no histórico de cardio. Medição de 10 min ou mais ligada a um treino rende +15 XP ("treino medido"). Descartar o treino descarta também a medição. Dentro de uma aula ao vivo o bracelete é da aula: finalizar o treino de musculação não encerra a aula.
- O XP do cardio já entrava no nível (cardioXp), então calorias e esforço medidos agora somam ao nível e ao histórico do treino.
- **Sequência (strike)**: a sequência de semanas continua contando o treino de musculação; o bracelete a deixa mais fiel por verificação (XP de treino medido e o treino marcado como medido), mas não a altera. Fazer o dia de cardio ou aula contar para a sequência é uma regra nova e deve ser opção do personal; ficou como decisão pendente.
- Limites: o atendimento presencial do personal (`/atendimento/.../treino`) não mostra o cartão (lá o bracelete é o do menu Cardio do personal). Bluetooth real depende do aparelho e do navegador (testado com Bluetooth de mentira).
- Testes: 6 novos no servidor (225 no total) e `scripts/fluxos-metas.mjs` (aula com meta do início ao resultado, meta no individual do personal, meta do aluno antes do play e resultado, cartão no treino e medição no fim do treino).
- **Ordem de publicação**: aplicar a migração 0035 antes de publicar o servidor (as colunas novas são gravadas pela API).

## Página pública do personal (décima sétima rodada)

**O que é.** Um endereço (`/t/nome`) que o personal coloca no Instagram. Quem abre, sem login, vê o título, a apresentação, o CREF, os serviços e pode pedir para treinar (formulário "Quero treinar") ou chamar no WhatsApp. Em Mais > "Sua página pública" o personal monta tudo, liga e desliga.

**Quem decide é o personal.** A página nasce **desligada** (endereço inexistente enquanto estiver desligada). Ele escolhe: mostrar ou não os **preços** (vem desligado: sem isso o visitante vê só o nome do serviço), o botão do WhatsApp, o formulário, e os textos. Aviso de "novo contato" também é uma regra em Avisos e automações (vem ligada).

**Contatos (LGPD).** O formulário exige que o visitante aceite que o personal fale com ele; guarda nome, WhatsApp, e-mail opcional, serviço e mensagem; só o personal dono enxerga; apagados em **90 dias** (rotina diária). A política de privacidade ganhou o parágrafo. A página não expõe e-mail, Pix nem id do personal (só foto, nome, marca, CREF e o que ele escreveu).
- Os contatos novos aparecem na **Atenção** ("Quem pediu para treinar") e geram aviso no sino/push. Cada um tem: WhatsApp com mensagem pronta (marca "já chamado"), **Cadastrar como aluno** (abre o cadastro já preenchido e marca "virou aluno") e Descartar.

**Proteções.** Campo-isca contra robô, limite de 3 pedidos por hora por pessoa e 20 por hora por página, endereço único e sem palavras reservadas (admin, api, login...), tudo validado no servidor.

**Limites e riscos.**
- É uma página do próprio app (single-page): o Google tende a **não indexar** o conteúdo e o link no WhatsApp/Instagram não mostra pré-visualização com foto e título. O endereço serve para ser compartilhado; para aparecer em busca é preciso gerar uma versão estática ou com pré-renderização (trabalho à parte).
- Endereço próprio do personal (domínio dele) fica fora; o formato é `sistemafocopersonal.web.app/t/nome`.
- O limite por pessoa usa o IP (hash); quem está num Wi-Fi compartilhado divide o limite.
- Migração **0036** (colunas `pagina` e `pagina_slug` em treinadores e a tabela `interessados`, com acesso só pelo servidor). Aplicar **antes** de publicar o servidor.
- Testes: 6 novos no servidor (231 no total) e `scripts/fluxos-pagina.mjs` (personal monta e salva, contatos, Atenção, cadastro de aluno, visitante envia o pedido).

## Biblioteca ampliada e periodização remodelada (décima oitava rodada)

**Biblioteca.** +94 exercícios, todos com explicação em português e **vídeo**: mobilidade (20), alongamentos (17), **6 sequências** (aquecimento dinâmico, mobilidade de quadril, de ombros e coluna, alongamento do corpo todo, de pernas, de costas e ombros), core (25), aeróbios (16) e **ergométricos** (11 novos). Surgiu a classe de equipamento **Ergômetro** (os 12 ergométricos que já existiam foram reclassificados) e a categoria **Alongamento**; os dois aparecem como filtros da Biblioteca. O catálogo sincroniza sozinho na próxima abertura da Biblioteca (versão 5); vídeos que o personal trocou à mão não são tocados.

**Vídeos.** Busca preferindo canais de fora do Brasil (busca como usuário dos EUA, títulos em inglês, penalidade para títulos em português). Sequências preferem vídeos de 45 s a 4 min. Para os ergométricos, o critério foi "equipamento funcionando, sem aula": título de dica, técnica ou treino guiado é rejeitado e vídeo sem legenda automática ganha nota. Cinco ergométricos foram escolhidos à mão, porque a busca só achou propaganda ou conversa.

**Periodização, 16 tipos em 5 famílias** (Linear, Ondulatória, Blocos e fases, Esforço e tempo, Momentos da vida). Novos: linear reversa, ondulatória semanal, conjugada, blocos (acumulação, transformação, realização), dois blocos, preparação esportiva, autorregulada e dose mínima. Cada um tem "como funciona", para quem serve, quando evitar, nível de evidência e uma explicação em linguagem de aluno.

**Tela do personal (4 passos).** 1) **Automática ou Manual**. 2) **Filtros em botões**: nível, objetivo, dias, local, cuidados, **tipo de periodização** (lista por família; tocar mostra a explicação e se combina com o aluno) e **variáveis** (volume, esforço, foco das repetições, semana leve). No automático o app escolhe o tipo, mas o personal pode fixar um; no manual ele escolhe. 3) **Sugestão** de periodização e treinos, com duração, outros tipos e os textos para o aluno. 4) **Ajustes** semana a semana, sessões, aumento de carga. Nada é definitivo: tudo pode ser editado antes de atribuir.

**Tela do aluno: o ciclo.** Cartão com a semana, a meta e a **orientação fixada** pelo personal (à vista, não escondida). Ao tocar: **onde você está** (a fase), **por que o treino é assim** (texto do personal, já vem preenchido com uma sugestão editável), a orientação fixada e o **ciclo inteiro** (feitas, a atual marcada "Você está aqui", as próximas). Sem os textos do personal, o aluno lê só a explicação do tipo.

**Quem decide é o personal.** "Por que assim" e "Orientação fixada" são opcionais (até 600 caracteres cada); vazios, nada aparece. As variáveis ficam salvas na periodização para a próxima edição.

**Sem migração.** Tudo mora dentro do programa já existente (`programa.periodizacao`); publicar servidor + app basta.

**Limites e riscos.**
- Não ouço os vídeos: "sem fala" é inferido pela ausência de legenda automática, que não é prova. Os ergométricos escolhidos à mão e os de "fala desconhecido" merecem uma olhada do administrador; trocar um vídeo na Biblioteca vale para sempre.
- O YouTube limita requisições; a busca foi feita devagar, com cache local. Vídeos de terceiros podem sair do ar.
- O foco de repetições não vale para os tipos que já variam a intensidade por treino (ondulatória diária e conjugada): o app avisa em vez de ignorar em silêncio.
- A evidência de linear reversa, conjugada e preparação esportiva é "limitada" e está dita como tal na tela.
- Testes: 8 novos no servidor (239 no total) e o fluxo `scripts/fluxos-periodizacao.mjs` reescrito (modo, filtros, tipos, variáveis, recado, ciclo do aluno).

## Marca do personal, planos de pagamento e aula só com comando de iniciar (décima nona rodada)

**Planos de pagamento e valores quebrados.** O personal monta um catálogo em Perfil (nome, valor com centavos e periodicidade: mensal, bimestral, trimestral, quadrimestral, semestral, anual). Na ficha do aluno, em Cobrança, escolhe o plano e o app copia valor e periodicidade. A cobrança automática gera uma cobrança por período (último pagamento + N meses, referência "Trimestral · Dezembro/2026"). Bug corrigido: digitar "149.90" virava R$ 14.990; agora "149,90", "149.90" e "1.234,56" valem, no Financeiro também.

**Nome, empresa e logo.** O personal edita o nome que aparece, o nome da empresa/marca e envia a logo (PNG transparente de até 512 px) em Perfil. A logo usa as regras de armazenamento que já existiam (`avatars/<uid>/`).

**Marca em todo cartão.** Todo cartão de compartilhar (treino, evolução, conquistas, agenda, atleta, comunidade) traz no topo e no rodapé a logo, a foto, o nome e a empresa do personal vinculado ao aluno, em destaque; o crédito do Foco Personal ficou pequeno. O cartão estilo "carta de jogador" foi removido: o card de atleta agora é um quadro limpo com foto, nível, XP e seis barras com nome por extenso.

**Aula ao vivo: o relógio só corre depois do comando.** Abrir a aula agora abre uma **sala de preparação**: sem tempo, sem pontos, sem calorias. Personal e alunos conferem se estão logados e se a pulseira está lendo o batimento (aparece o BPM, a bateria e o nome do aparelho). O personal toca em **Iniciar aula agora**; o relógio começa para todos e a medição de cada um parte do zero. Aluno que já estava na sala começa sozinho em até 4 s; quem entra depois toca em **Entrar na aula agora**. No treino individual do aluno: **Conectar bracelete** (preparação) e depois **Começar treino**. Não mudou: o cardio de atendimento do personal e o bracelete dentro do treino de musculação continuam contando na hora.

**Aula ao vivo: cards lado a lado.** Com 2 ou mais alunos, os cards ficam em grade e se adaptam ao tamanho da turma (versão compacta com BPM, zona, % da FC máxima, tempo, pontos, kcal, XP, bateria), sem fila comprida para rolar. O telão segue a mesma lógica.

**Finalizar.** Cada aluno com bracelete aqui tem **Finalizar e salvar**. A aula toda tem **Finalizar e salvar a aula completa** (no topo e no fim da tela): grava os dados de todos de uma vez e abre o resultado com **ranking animado**: "Apurando o ranking…", revelação do último ao primeiro com XP contando, pódio subindo, confete e o destaque da aula. Tocar pula a animação; quem pede menos movimento no aparelho vê tudo de uma vez. O aluno vê a própria posição com a medalha animada (a lista com os nomes dos colegas continua só com o personal).

**Duas pulseiras ao mesmo tempo.** O conector recusa escolher de novo um bracelete já ligado a outra pessoa (os dois dividiriam a conexão e um derrubaria o outro), e cada slot reconecta sozinho sem abrir a lista. Há fluxo automatizado com dois braceletes simulados (`scripts/fluxos-bracelete.mjs`).

**Migrações.** 0037 (planos, logo, plano e periodicidade do aluno) e 0038 (`aulas.comecou_em`) precisam ser aplicadas **antes** de publicar as funções, porque o código lê as colunas novas.

**Testes.** 251 no servidor (12 novos: planos e comando de iniciar) e fluxos de tela para marca/planos, aula, bracelete, metas e descarte.

**Pódio da turma para o aluno (opção do personal).** Em Combinados, "Aula ao vivo" → "Pódio da turma para o aluno" (desligado por padrão), com exceção por aluno na ficha dele. Ligado, o aluno vê no fim da aula os três primeiros (primeiro nome, foto e XP) além da própria posição; desligado, só a posição dele. Aluno que não participou da aula não vê nada. Fica dentro de `treinadores.regras` e `alunos.regras`: sem migração; basta publicar as funções e o app. +5 testes no servidor (256 no total).

## Rolagem no Android, cardio que não conta e bracelete em todo treino (vigésima rodada)

**Rolagem.** Dois suspeitos de a página não subir nem descer no Android foram corrigidos (não tenho um Android para confirmar o toque; o navegador de teste só simula): (1) `html` e `body` com `overflow-x: hidden` juntos, mais `overscroll-behavior-y: contain` no `body`, podem prender o gesto de rolagem no Android; agora o corte lateral é `overflow-x: clip` (não cria área de rolagem) e a regra do `overscroll` saiu; (2) a trava de rolagem das folhas (`Sheet`) guardava e devolvia o valor anterior, e duas folhas abrindo e fechando fora de ordem podiam deixar o `body` preso em `overflow: hidden`; agora é um contador, e a última folha a fechar destrava.

**Cardio não conta na sequência.** A sequência de semanas já contava só treino registrado (séries), então cardio e aula ao vivo não entram. Confirmado e mantido.

**Bracelete em todo treino, contando uma coisa só.** Na tela do treino, junto do botão de play (qualquer prescrição, inclusive corrida), aparece "Bracelete neste treino (opcional)". Conectar antes coloca o bracelete em preparação (mostra o batimento, mede nada); ao tocar em Começar/Continuar sessão a medição começa e as calorias, a frequência e as zonas entram no card do treino, com o resumo no fim. O bracelete ligado a um treino não aparece mais como "cardio" separado no calendário nem conta como presença de cardio: é parte do treino. Testes: 257 no servidor.

**Endereço do sistema.** O app passou a ser servido em `https://sistemafocopersonal.web.app` (novo site de Hosting `sistemafocopersonal` no mesmo projeto Firebase). O endereço antigo (`foco-personal-app.web.app`) continua no ar com a versão anterior até ser trocado por um redirecionamento. Links de convite, avisos push e a imagem de compartilhamento já apontam para o novo. Pendências fora do código: domínio novo em Authentication → Configurações → Domínios autorizados e, se a chave web do Firebase tiver restrição por site, incluir o novo endereço.

**Redirecionamento e atendimento.** O endereço antigo (`foco-personal-app.web.app`) agora redireciona (301) para o novo, mantendo caminho e parâmetros; só `/api` segue respondendo nele. No atendimento presencial, o aluno atendido passou a ir também na URL (`?atendendo=`) além do cabeçalho `X-Aluno-Id`: a aba Treino mostrava "alunoId é obrigatório" quando o cabeçalho não chegava ao servidor. O servidor aceita os dois caminhos e continua só aceitando aluno do próprio personal.

**21ª rodada — escolha do treino, bracelete antes de começar e incluir alunos na aula.**
- *Escolher o treino.* Ao sair do treino sem registrar (ou com "Continuar depois"), o aluno agora cai no **menu de treinos** (`/aluno/treino`, ou a aba Treino no atendimento), e não na tela inicial, que o deixava preso ao mesmo dia. Dentro da sessão, "Sair" ganhou **Escolher outro treino** (lista do programa; o que já foi marcado fica salvo) e a tela "treino de hoje já feito" também. Na aba Treino do atendimento o personal vê a lista de treinos com nome, quantidade de exercícios e quando foi feito, em vez de só letras. O servidor foi conferido por teste (`escolha-do-dia.test.js`: trocar, abandonar, descartar e trocar de novo mantém o dia escolhido). Leituras da API passaram a ir sempre ao servidor (`cache: no-store`) e uma gravação invalida leituras em andamento (um GET disparado antes da troca devolvia o dia velho).
- *Bracelete.* O cartão "Bracelete neste treino" não some mais em navegador sem Web Bluetooth (iPhone no Safari/Chrome): aparece explicando o que fazer (Chrome no Android, ou o app Bluefy no iPhone). No cardio individual do personal, "Conectar" agora **conecta em preparação** (mostra o batimento; só mede quando tocar em Começar), e sem Bluetooth explica em vez de ficar desabilitado.
- *Aula ao vivo.* Novo menu **Incluir alunos na aula**, disponível na sala de preparação (antes do play) e durante a aula: marca vários alunos de uma vez; cada um entra **no celular do personal** (bracelete conectado ali) ou **pelo app dele** (recebe o aviso e entra com o próprio bracelete). Sem Bluetooth no aparelho do personal, só a segunda opção. Quem foi chamado e ainda não entrou aparece em "Chamados, ainda não entraram". Servidor: `POST /api/aulas?acao=convidar` (só alunos ativos do próprio personal; aviso diferente antes e depois de a aula começar). O componente `Chip` passou a aceitar `className` sem perder o estilo.
- *Limite de plataforma.* O bracelete depende de Web Bluetooth: funciona no Chrome/Edge (Android e computador). No iPhone só pelo app Bluefy. Isso não tem como ser contornado pelo site.

**22ª rodada — aviso da aula opcional, cards de resultado e financeiro reunido.**
- *Aviso no sininho é escolha do personal.* Abrir a sala não notifica ninguém (antes, até uma aula de teste enchia o sininho dos alunos). Ao criar a aula há a opção "Avisar os alunos no sininho": texto livre (até 240 caracteres, aparece na notificação) e destinatários (todos os ativos ou alunos escolhidos). Na sala de preparação, o aviso de que a aula começou também é opcional. Servidor: `aviso { ativo, texto?, alunoIds? }` em `POST /api/aulas?acao=iniciar` e `?acao=comecar`; só alunos ativos do próprio personal.
- *Cardio individual lado a lado.* Com dois ou mais braceletes no atendimento, os cards ficam em grade (como na aula ao vivo), sem rolar a tela para acompanhar cada aluno; com um só, segue o painel grande.
- *Cards de resultado para compartilhar.* Novos cartões `cardio` (um aluno: título, foto, XP/kcal, bpm, zonas, posição na aula) e `aula` (todos os participantes com foto, pódio, totais e meta), sempre com a marca do personal; o cartão de treino ganhou o bloco "Com bracelete". Aparecem no resultado da aula (personal), no cardio individual salvo, no resultado do aluno (inclusive o pódio, se o personal liberou) e no treino com bracelete.
- *Financeiro concentra o dinheiro.* "Planos de pagamento" e "Recebimento por Pix" saíram do perfil e estão no Financeiro (atalhos do início e da chave Pix atualizados). "Plano e assinatura" do próprio app continua no perfil.
- *Correção.* Interruptor e `Chip` dentro de formulários não enviam mais o formulário sem querer.
