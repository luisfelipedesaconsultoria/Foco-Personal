> **Documento histórico, de 10/12/2026.** Descreve o app naquele dia e **não** o estado atual: muita coisa aqui já foi feita, mudada ou descartada. Para o que vale hoje, veja o `CLAUDE.md`, o `SEGURANCA.md` e o `docs/design-system.md`. Não use como fonte de fato.

# Relatório da varredura noturna (10/12/2026)

**Estado:** tudo está só no seu computador. Nada foi commitado, enviado ao GitHub nem publicado: só você decide. Servidor: 275 testes passando (eram 266). Compilação ok.
Fluxos de navegador (30 roteiros + o teste de fumaça de todas as telas, claro e escuro): ok. Dois roteiros oscilaram uma vez enquanto eu compilava ao mesmo tempo
(card de agenda e biblioteca do admin) e passaram sozinhos em seguida; o da agenda foi reforçado para esperar em vez de contar tempo fixo.
**Limite honesto:** a leitura por páginas foi validada com um banco de mentira que imita o corte de 1000 linhas; não tenho a chave do banco real aqui para
testar contra ele. Depois de publicar, vale abrir Progressão, Financeiro > exportar e uma aula e conferir.


Regra seguida: nada sensível foi mexido (autenticação, regras de acesso, banco, deploy). Cada correção tem teste ou fluxo
no navegador e a suíte inteira roda antes de fechar. Nada foi publicado nem commitado sem estar verde; o deploy só acontece quando você pedir.

## Corrigido

1. **Fuso horário no Financeiro (bug real).** O resumo do Financeiro (recebido no mês, a receber, atrasado) usava a data do
   servidor (UTC). Entre 21h e meia-noite em Brasília o servidor já estava no dia seguinte: cobrança que vence "hoje" aparecia como
   atrasada e, na última noite do mês, o mês virava antes da hora. Agora usa o dia de Brasília (`functions/lib/tempo.js`, com testes).
2. **Rótulo do check-in mensal** (`checkin.js`) usava o mês do servidor; agora fixa America/Sao_Paulo.
3. **Cálculo de "hoje/semana" duplicado em 4 arquivos** (aulas, hr-sessions, avaliações, agenda) consolidado em `functions/lib/tempo.js`.
4. **Preço do plano (R$ 29,90) espalhado em 3 telas** agora vem de um ponto só no front (`src/lib/plataforma.js`), usando o valor real
   da assinatura quando existe; a fonte da verdade segue sendo `functions/lib/planos.js`.
5. **Leitura cortada em 1000 linhas (risco de dados errados com mais alunos).** O Supabase devolve no máximo 1000 linhas por
   consulta e não avisa. As leituras por lote (`emLotes`: atividade do aluno, agenda, radar de atenção, resumo semanal e lembrete de treino)
   e os 3 avisos/contatos do radar agora são lidos por páginas até acabar (`lerPaginas`, com id como desempate). Efeito: o aviso de aluno
   "sumido", o "sem contato" e o lembrete/resumo de treino não erram mais quando o personal passa de umas dezenas de alunos. Teste novo com 2.500 linhas.
   **O caso mais visível: a Progressão do aluno.** A tela lia as séries dos últimos 400 dias com `limit(8000)`, mas o banco corta em 1000. Quem treina 3x/semana passa disso em ~4 meses e, depois, a "primeira sessão", o recorde e a variação % passavam a contar só os últimos meses (reproduzi no teste: a primeira carga saía 40 kg em vez de 10 kg). O mesmo vale para o Resumo da semana, a Prova de progresso, o XP total do aluno no cardio e a posição dele nas últimas 30 aulas. Todos agora leem por páginas.
   **Lembretes automáticos (roda a cada 15 min para todos os personais):** buscava todos os atendimentos da plataforma de uma vez (corte de 1000 = lembrete que não sai quando a plataforma cresce), com listas de ids longas, e o resumo das 7h consultava as cobranças da plataforma inteira uma vez por personal e filtrava no código. Agora lê em lotes/páginas e filtra a cobrança por personal no próprio banco. Também a biblioteca de exercícios e de treinos (cresce com as cópias dos personais).
   **Exportação para o contador** também estava limitada a 1000 linhas (o `limit(5000)` do código era cortado pelo banco): um ano de cobranças de uma carteira de ~100 alunos já passa disso e a planilha sairia incompleta, sem aviso. Corrigido com a mesma leitura por páginas; teste com 2.300 linhas.
6. **Rede fraca no celular.** As chamadas da API não tinham limite de tempo (spinner infinito) e a queda de rede aparecia como
   "Failed to fetch". Agora a leitura desiste em 30 s, a gravação em 90 s, e a mensagem é "Sem conexão com a internet…" / "A conexão demorou demais…".
7. **Aba aberta depois de uma atualização do app.** Quem estava com o app aberto e tocava numa tela ainda não carregada via "Algo deu errado… avise seu treinador". Agora a tela diz "O app foi atualizado — toque em recarregar" (não recarrega sozinha, para não derrubar uma aula ao vivo com bracelete).
8. **Placeholders com dados reais.** O cadastro do personal sugeria "Luis Felipe" e "GO ON Digital Fit" como exemplo para qualquer personal; agora usa nomes genéricos.

## Verificado e sem problema
- Nenhum segredo no código versionado (a chave `apiKey` do `firebase-messaging-sw.js` é a chave pública do app web; não é segredo).
- `functions/.env` fora do git; URLs do app têm variável de ambiente com padrão.
- Gravações (update/delete) revisadas à mão: todas as que recebem id vindo do usuário conferem a posse (treinador/aluno) antes de gravar.
- Sem `console.log` solto, sem `innerHTML`/`eval`, links externos com `noopener`.
- Banco (somente leitura): os avisos do Supabase são todos de nível INFO/WARN sem urgência — RLS ligado sem política (intencional: só o servidor com chave de serviço acessa),
  um índice duplicado em `exercicios` e 4 chaves estrangeiras sem índice em tabelas em uso (ver "Para decidir").
- Ainda ficam alguns endpoints que listam sem paginar (lista de pendências do Financeiro, histórico de aulas): hoje o volume é pequeno, ver "Para decidir".

## Também feito (infraestrutura)
- **CI no GitHub** (`.github/workflows/ci.yml`): a cada envio roda os testes do servidor e compila o app. Não publica nada.
- **Testes sem horário escondido:** o teste "treino de hoje já feito" falhava entre 00:00 e 00:30 (e falharia em horário diferente no servidor do CI); agora independe da hora.
  O fluxo do card de agenda no navegador esperava um tempo fixo e oscilava; agora espera até 12 s.

## Decisões (resolvidas em 10/12, depois do relatório)
1. **Retenção:** criado `functions/jobs/retencao.js` (roda no job diário das 9h, isolado: se falhar, o resto do dia já saiu). Apaga só avisos **lidos** com mais de 180 dias e registros de envio de automação com mais de 500 dias, em lotes. Não toca em séries, cardio, avaliações nem pagamentos. 4 testes. **Entra em vigor só quando publicar.**
2. **Índices:** aplicada a migração `indices_chaves_estrangeiras`: 4 índices novos (avaliacoes.periodo_id, treino_sessoes.treino_id, revisoes_video.sessao_id, agenda_faltas.reposicao_agenda_id) e removido o índice duplicado de exercicios.
3. **Tabelas antigas: NÃO mexi, e corrijo o relatório.** Eu havia dito "0 linhas", mas era leitura da estatística do banco (que não estava atualizada). Contagem real: tenants 1, students 4, users 4, workout_templates 5, workout_feedback 2, chat_messages 2, financial_entries 3, exercises 3, assigned_workouts 1, video_review_queue 1; o esquema `pt_consultoria` tem 40 linhas e registrou gravações recentes. Nada no código do app usa essas tabelas e nenhuma chave aponta para elas, mas o banco pode ser compartilhado com outro sistema. Arquivar sem confirmar quem as usa é risco sem ganho.
4. **Dois lockfiles:** removido `pnpm-lock.yaml`; README passou a mandar `npm ci && npm run build`. Build e testes ok.
5. **Avisos de aula:** os 13 eram todos de teste, enviados à própria conta do Luis Felipe (personal e aluno). Apagados (e suas curtidas, em cascata). Restam 44 avisos no banco.

## Acessibilidade (corrigido)
- Três telas (aviso manual, cadastro de aluno, relatório) tinham os rótulos dos campos como texto solto: leitor de tela não ligava o rótulo ao campo e tocar no rótulo não focava. Agora são `<label>` de verdade. Check-in do aluno: caixa de texto ganhou nome acessível.
- Conferi: nenhum botão só de ícone sem nome acessível; `prefers-reduced-motion` respeitado.

## Ideias para melhorar (nada disso foi feito)

### Design
1. **Financeiro em abas** (Cobranças · Planos · Pix). Com planos e Pix agora na mesma tela, ela ficou longa; abas ou um menu de seções com a lista de pendências sempre no topo resolvem.
2. **Cartões de resultado com a cor da marca do personal** (hoje seguem o tema fixo) e um quarto formato "story animado" (MP4 curto de 5 s com o pódio subindo) para a turma postar.
3. **Telão** com QR code para entrar na aula, fonte maior a partir de 8 alunos e modo "só pódio" nos últimos 2 minutos para criar tensão.
4. **Zoom e acessibilidade no celular:** o app bloqueia o zoom (`user-scalable=no`) porque os campos têm 13 px e o iPhone dá zoom sozinho ao focar. Subir os campos para 16 px e liberar o zoom atende leitores com baixa visão sem quebrar nada.
5. **Estados vazios ilustrados** e um tour de 3 passos para o aluno novo (conectar bracelete, ver treino, ver o sino).
6. **Gráficos de evolução** com a linha da meta e as zonas de frequência coloridas (hoje só números e barras).

### Produto
1. **"Aluno sumido" configurável.** Os sinais de atenção já são escolhidos pelo personal, mas "sem atividade há 7 dias" e "convite parado há 3 dias" são fixos (\`alertas.js\`). Seguindo o seu princípio, entram em Regras e combinados com liga/desliga e prazo.
2. **Pesos da gamificação pelo personal** (XP por presença, por esforço, por meta; hoje 20/15/15/25 fixos em \`lib/aulas.js\` e \`lib/metas.js\`), com opção de ranking por esforço relativo à idade/frequência máxima para a turma competir de forma justa.
3. **Recolher aviso enviado.** Se o personal mandou o aviso errado (ou de teste), poder apagar do sino de todos os alunos.
4. **Aula ao vivo recorrente:** criar "Spinning terça e quinta 18h", com lembrete opcional ao aluno 1 hora antes e histórico por turma (média de kcal, frequência, quem sumiu da turma).
5. **Ranking mensal e temporadas** (zera todo mês, medalha de campeão): reforça retenção sem custo.
6. **Relatório mensal automático do aluno** (imagem pronta para o WhatsApp) com a marca do personal, gerado no dia 1.
7. **Link da página pública do personal (/t/slug) no rodapé dos cartões do aluno:** cada cartão compartilhado vira captação (já foi oferecido antes e ficou sem resposta).
8. **Cobrança:** baixa automática do Pix (via provedor), 2ª via do recibo em PDF e mensagem pronta de cobrança pelo WhatsApp com o valor e a chave.
9. **Avaliação com comparação lado a lado de fotos** e linha do tempo com o peso/medidas.

### Soluções técnicas
1. **Separar o modo demonstração do pacote de produção** (~20% do arquivo principal do app são dados de demo; carregar sob demanda deixa a primeira abertura mais rápida em 4G).
2. **Fila offline no treino:** registrar série sem sinal e sincronizar depois (academia de subsolo é comum).
3. **Monitor de erros do app** (Sentry ou similar, ou um endpoint próprio): hoje erro de cliente só aparece se o aluno avisar. Incluir o contador "bracelete caiu/travou" por aula para diagnosticar o problema do bracelete com dados reais.
4. **iPhone + bracelete:** o Safari não tem Web Bluetooth. Um aplicativo "casca" (Capacitor) só para o iPhone libera o bracelete sem o Bluefy.
5. **Limite de requisições compartilhado:** hoje é em memória por instância; com mais de uma instância o limite vira por instância. Mover para um contador central quando crescer. Ativar o App Check do Firebase.
6. **Lint e checagem de tipos** (ESLint + JSDoc/TypeScript gradual) para pegar erro antes do navegador.
7. **Testes automáticos de navegador no CI** (os fluxos de `scripts/` hoje rodam só na sua máquina).
8. **Listas com paginação** no Financeiro (pendências/pagos), histórico de aulas e feed de avisos quando passarem de algumas centenas.
9. **Backup e exportação por personal** (CSV/JSON de alunos, treinos e sessões) para portabilidade e LGPD.

## Periodização, popups e biblioteca (10/12, ainda não publicado)

- **Popups**: todos os campos agora têm rótulo visível (componente `Campo`) e o mesmo estilo; campo de data/hora ajustado para o iPhone (`index.css`). Só dá para confirmar o iPhone depois de publicar.
- **Periodização**: a tela de filtros virou 5 seções recolhíveis (modalidade, perfil, tipo, mobilidade/alongamento/cardio, variáveis), uma aberta por vez. Os tipos aparecem em um botão por família, que abre o submenu.
- **Modalidade**: o personal escolhe (musculação, funcional, calistenia, corrida, ciclismo, natação, lutas, futebol, musculação+corrida). Ela pesa na sugestão do tipo e dos treinos. O cadastro do aluno continua só com musculação/corrida/ambos (há restrição no banco; mudar exige migração).
- **Mobilidade, alongamento e cardio**: o personal escolhe se entram (antes/depois, minutos do cardio) e o app sugere pelo objetivo, nível, idade, cuidados marcados e dor relatada nos treinos. Entram em todos os treinos, com vídeo; ficam fora da prescrição da semana e do treino curto.
- **Nomes**: o personal renomeia o programa e cada treino ao atribuir e ao editar.
- **Biblioteca (versão 6)**: +82 exercícios (calistenia, ciclismo, natação, lutas) e +54 programas (12 por modalidade nova e 6 de musculação+corrida). **Todos os 446 exercícios têm vídeo** (210 buscados agora, 32 trazidos do banco). Há teste que impede exercício sem vídeo.

## Sessão de treino, substitutos, circuito e propostas de layout (10/12, ainda não publicado)

- **Vídeo do Empurrar trenó** trocado (o anterior era um jogo de pedra, não um trenó). Novo: `JjiJXkZNwz8`. Chega ao banco com o catálogo versão 7 (a primeira abertura da biblioteca depois do deploy).
- **Troca do exercício só hoje** (atendimento): sem busca, mostra "Substitutos diretos" (mesmo movimento, mesma unidade de série, outro equipamento primeiro) e "Mesmo músculo, outro movimento"; some o que já está no treino. Lógica em `src/lib/substitutos.js`, testada em `functions/test/substitutos.test.js`. A busca por nome continua para qualquer exercício.
- **Carga vale para as próximas séries**: se o aluno muda a carga numa série (a prescrita ou a da última vez), as séries seguintes já começam com ela e aparecem nas fichas S2, S3... Se a carga feita é igual à prescrita, a progressão prescrita (pirâmide) é respeitada. Vale também dentro dos blocos (bi-set, circuito).
- **Tempo em vez de repetições**: alongamentos, postura da criança, cobra, cachorro olhando para baixo, ponte de coluna, agachamento isométrico e agachamento profundo (mobilidade) agora mostram segundos (`unidadeDoExercicio` no app e `functions/lib/unidades.js` no servidor; um teste confere que as duas listas são iguais). Isso também corrigiu um defeito: os alongamentos que o sistema acrescenta nos complementos eram gravados com 30 "repetições" e eram mostrados assim; e a prescrição da semana não sobrescreve mais o tempo deles. Dois itens ficam de fora por serem repetições: Superman e Bird dog.
- **Circuito de mobilidade e alongamento**: sequências de 2 ou mais seguidas viram circuito (uma volta = um de cada, descanso de 15 s só no fim da volta), nos 258 programas prontos (152 dias) e nos complementos da periodização (`functions/lib/circuito.js`). Os programas que já estavam no banco são atualizados na sincronização do catálogo, só nos dias em que os exercícios são os mesmos do catálogo.
- **Propostas de layout**: `docs/propostas-layout/layouts.html` (arquivo único, abre em qualquer navegador): 4 direções (Estúdio, Painel, Atleta, Suave) × 4 telas (sessão de treino, Hoje, menu Mais, submenu aberto), botões e controles de cada uma e um conjunto de 24 ícones novos em 4 estilos (linha, duotone, sólido, em bloco). Fonte em `docs/propostas-layout/fonte/` (`node docs/propostas-layout/fonte/montar.mjs` regera). Nada disso mexe no app: é só para escolher.
- Testes: 307 passando; build, regressão do demo e fluxos de tela ok.

## Tela do exercício sem rolagem, estilo Atleta (10/12, ainda não publicado)

- Nova tela em `src/components/treino/TelaExercicio.jsx` (usada em `Sessao.jsx`, para exercício único e para blocos): altura fixa da tela do celular, nenhuma rolagem. Topo (sair, progresso em segmentos que abre a lista, tempo), nome em caixa-alta condensada, meta, **vídeo flexível** (ocupa o que sobra; se sobra pouco vira o cartão "Ver como se faz", que abre o vídeo grande), última vez e sugestão de carga numa linha, recado do treinador numa linha, séries em fichas, contadores grandes (− e + de 52 px) e o botão "Série feita" de 64 px; embaixo, Trocar (só no atendimento), Detalhes e Pular/Encerrar.
- "Detalhes" (painel de baixo) reúne o que se usa pouco: histórico completo com o motivo da sugestão, recado completo, como executar, método, gravar técnica e o cartão do bracelete. A frequência cardíaca e as kcal do bracelete ficam à vista na linha de cima.
- Blocos (bi-set, circuito): o exercício da vez ocupa a tela e os outros viram abas A · B · C no topo, com ✓ nos já feitos da rodada.
- Fonte Archivo agora com o eixo de largura 62–125 (antes 100–125) para a caixa-alta condensada (`index.html`).
- Medição: `node scripts/medir-sessao.mjs [pasta]` confere que a tela cabe sem rolagem em 360x640, 375x667, 390x844 e 412x915, para exercício único, bi-set e circuito. Tudo cabe. Fluxos ajustados ao novo texto/posição dos botões: fluxos-treino, fluxos-push, fluxos-programas, fluxos-metas, fluxos-atendimento, fluxos-sessao-troca.

## Redesenho "Atleta" em todo o sistema (sem publicar ainda)
- Tela do exercício: cartões de repetições e carga menores; Exercícios, Trocar, Detalhes e Pular/Encerrar viraram botões logo abaixo dos cartões, e "Série feita" fica por último, na zona do polegar. O botão **Exercícios** (lista do treino, para escolher outro) agora existe também embaixo, não só no topo.
- Base: títulos de tela (h1) em condensado caixa-alta; números grandes condensados; rótulos pequenos espaçados; botões de ação da cor da marca em caixa-alta; cartões com borda `border-line` e canto 24 px; folhas (Sheet) com título condensado.
- Ícones: conjunto novo (`src/icons/glifos.js` + componente `Glifo`) em todo o app.
- Barra inferior: item ativo vira bloco amarelo com ícone e nome; os demais mantêm ícone e nome. "Mais" do personal usa o ícone de grade.
- Mais (personal): lista virou grade de blocos 2 colunas. Hoje (personal): bloco amarelo "Próximo atendimento" quando há atendimento no dia; números maiores.
- Verificação: 307 testes, build, regressão em demo (aluno/personal/admin, claro e escuro), medição sem rolagem em 4 tamanhos e todos os fluxos `scripts/fluxos-*.mjs` passando. Os testes foram ajustados onde liam texto em caixa-alta (o CSS devolve maiúsculas em `innerText`) e para as abas de bi-set/circuito.
- Nada foi commitado nem publicado.

## Ajustes após o redesenho (Mais compacto e troca de exercício pelo aluno)
- Mais (personal): blocos retangulares de 52 px, ícone pequeno e suave ao lado do nome; a tela inteira cabe sem rolar em 390x844.
- Troca do exercício do dia pelo aluno: nova regra `treino.trocaExercicio` (padrão do personal em Regras e combinados > Treino; exceção por aluno na ficha dele). Vem DESLIGADA. Ligada, aparece o botão Trocar na tela do exercício (antes de fazer a primeira série) com substitutos diretos, mesmo músculo e busca. O servidor só aceita escolha da biblioteca do próprio personal (nome, vídeo e dica vêm de lá) e vale só para o dia. Sem migração: a regra fica no JSON `regras` existente.
- 312 testes; regressão e fluxos passando. Nada publicado.

## Blocos sempre à vista e mobilidade em circuito
- Tela de bi-set, super-série, circuito etc.: todos os exercícios do bloco aparecem juntos (grade de 2 colunas; 3 colunas para 3, 5 ou mais), o ativo em amarelo, os feitos com ✓; toque troca o exercício da rodada. O nome grande do exercício sai do topo nesses blocos (o ativo já está destacado na grade) para caber sem rolagem.
- Mobilidade e alongamento seguidos agora viram circuito também quando o personal os inclui à mão (antes só valia para os complementos automáticos e programas prontos). Servidor: ao atribuir/atualizar o programa (categoria da biblioteca pelo id, senão o nome). App: treinos já atribuídos antes são agrupados na leitura. Quem já tem método próprio é respeitado.
- 317 testes; fluxos e regressão passando.

---

# Relatório da noite (11/12/2026) — nada foi commitado, publicado nem migrado

Tudo abaixo está só na sua pasta. Testes: 322 passando; build ok; fluxos de navegador (regressão geral, páginas, vendas, atenção, agenda, regras, treino, bracelete, medição sem rolagem) ok.

## Feito
1. **Menu de baixo**: sem a "pílula" amarela; o item ativo ganha só cor + uma barra fina no topo, e muda no instante do toque (antes esperava a navegação). **Agenda no lugar de Atenção.** O selo de Atenção foi para o ícone Hoje; Atenção segue na faixa do Hoje e num bloco novo em Mais.
2. **Bracelete na tela do treino** (voltou): faixa de uma linha entre as metas e o vídeo. Sem bracelete: "Bracelete (opcional) · Conectar". Conectado: batimento ao vivo, zona, kcal; se cair, "Reconectar" no mesmo lugar. Cabe sem rolagem em 360×640. (Tinha ido para dentro de "Detalhes" no redesenho.)
3. **Alunos → toque na linha abre a situação do aluno**: treino atribuído ou não, frequência, mensalidade (em dia / vence em N dias / atrasada há N dias / aluno avisou que pagou), avaliação (feita há N dias, hora de refazer, nunca feita), aceite dos combinados, app/avisos; botão do próximo passo (cobrar, lembrar do convite, atribuir treino, chamar, marcar avaliação), WhatsApp, Atender agora e ficha completa. A linha da lista mostra selos "Atrasada", "Sem avaliação", "Aceite pendente". Dados em 2 consultas em lote (sem N+1).
4. **3 páginas de vendas** (`/t/seu-endereço`): **Energia** (escuro, condensado, números em destaque), **Elite** (serifa e dourado, autoridade) e **Acolher** (claro, humano, para iniciantes). Estrutura que converte: promessa → "você se reconhece?" → sua história → o que recebe → 3 passos → depoimentos → planos (com "mais escolhido", preço riscado, itens) → garantia → FAQ → chamada final + barra fixa. Nada de prova social inventada: números, depoimentos, garantia, urgência e bônus só aparecem se você preencher. O personal edita: modelo, 2 cores, foto de capa e galeria (até 4), todos os textos, planos, e se mostra o Pix depois do pré-cadastro.
   - **Plano → subpágina → pré-cadastro** (`/t/endereço/plano/ID`), sem você mandar link. O personal recebe aviso "fulano escolheu o plano X e fez o pré-cadastro, aguardando a sua aprovação"; na lista de interessados aparece como "Aguardando aprovação" com botão **Aprovar e cadastrar**. Sem migração: o plano vai no campo de serviço/mensagem do pedido que já existia.
5. **Financeiro — "Saúde do caixa"**: receita recorrente e ticket médio, comparação com o mês passado, vence nos próximos 7 dias, "aluno avisou que pagou, falta dar baixa", inadimplência %, alunos ativos sem mensalidade.
6. **Painel do admin**: "Precisa da sua atenção" (pedido de assinatura, plano vencido/em atraso, teste acabando em ≤3 dias, teste vencido, cadastrado há 5+ dias sem aluno) e "Saúde da carteira" (pagantes, conversão teste→plano, novos em 7 dias, sem aluno ativo).

## Varredura de controle (somente leitura, projeto GO-ON)
- **Segurança**: 42 tabelas com RLS ligado e sem política = acesso só pelo servidor (service role). É o desenho certo. Nenhum alerta de risco.
- **Desempenho**: 15 chaves estrangeiras sem índice, todas em tabelas antigas (`students`, `tenants`, `chat_messages`…); 14 índices ainda sem uso. Só aviso, nada urgente.
- **Dados reais**: o personal **não tem push ativado** (1 de 1) — avisos como "pré-cadastro novo" chegam só dentro do app. Vale ativar no celular dele. 1 de 2 alunos sem push; os 2 alunos ativos **sem nenhuma avaliação**; 1 cobrança vencida.
- **Destino das notificações**: o aviso do pré-cadastro usa a regra existente `t_interessado` (o personal pode desligar nas regras), grava no feed e tenta push.

## Ideias que NÃO implementei (para você escolher)
- **Financeiro**: cobrança automática com lembrete (3 dias antes, no dia, +2 dias) e botão "enviar cobrança pelo WhatsApp" em lote para os atrasados; gráfico de recebido por mês; relatório do contador em 1 toque.
- **Hoje**: virar uma fila única "o sistema já fez / falta você decidir" (reativação automática de quem sumiu, aniversários, avaliações vencidas), para o personal só atender.
- **Alunos**: filtro "mensalidade atrasada" e "avaliação vencida" na lista; ação em lote (mandar recado para todos em risco).
- **Página de vendas**: pixel/Instagram, vídeo de apresentação, contador de vagas real (conta alunos ativos), página por serviço e QR code para imprimir.
- **Admin**: alerta de treinador sem push, de queda de uso (menos treinos em 14 dias) e e-mail/WhatsApp de boas-vindas para quem se cadastra sozinho.

## Pontos de atenção
- A página de vendas só liga se houver pelo menos um plano e o preço passa a ser público (a página de vendas mostra preços).
- O Pix só vai ao visitante **depois** do pré-cadastro e se o personal ligar a opção.
- Imagens da página sobem para a pasta do próprio personal (limite do Storage já existente: 3 MB; reduzimos para ~1280 px).
- Aprovar o pré-cadastro usa o fluxo "Cadastrar como aluno" que já existia; a cobrança/aprovação do pagamento continua manual.
