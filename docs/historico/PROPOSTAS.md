> **Documento histórico, de dezembro de 2026.** Descreve o app naquele dia e **não** o estado atual: muita coisa aqui já foi feita, mudada ou descartada. Para o que vale hoje, veja o `CLAUDE.md`, o `SEGURANCA.md` e o `docs/design-system.md`. Não use como fonte de fato.

# Propostas: sala de cardio, diferenciais e design

Documento de decisão. O que já está no app e o que depende de escolha do dono do produto estão separados.

## Situação (03/12/2026)

**Aplicado e publicado**
- Sala de cardio: nova sala sobre Firebase Realtime Database com regras por papel (só o treinador dono lê; o aluno só escreve no próprio nó, na sala do próprio treinador, enquanto ela não expirar), consentimento explícito do aluno, expiração em 3 horas, painel com zonas por FC máxima individual, alerta acima de 92%, sinal perdido e **telão**. O canal público antigo foi removido.
- Resumo da semana por aluno (com envio pronto para o WhatsApp), sequência de semanas, conquistas e gráficos de evolução (peso, cintura, gordura).
- Sugestão de carga quando o aluno fecha todas as séries; temporizador de descanso.
- Anamnese (PAR-Q) e termo de consentimento LGPD no primeiro acesso do aluno; o treinador vê a situação e o alerta.
- Relatório do aluno para imprimir ou salvar em PDF.
- Design: barra superior igual nos três papéis com menu da conta, cartão "Hoje" no início do aluno, esqueletos de carregamento, texto mínimo de 12 px, tamanho de letra ajustável (Normal, Grande, Muito grande), primeiro acesso guiado (instalar o app e ativar avisos).

**Ainda não aplicado, e por quê**
- **Banco em tempo real não criado:** o Firebase só cria o primeiro banco por clique no console. Sem ele a sala remota mostra erro ao iniciar. Depois de criado, publicar as regras (`firebase deploy --only database`).
- **Pulsoid (iPhone e aluno remoto):** o token pessoal exige plano pago do Pulsoid; a integração correta pede um aplicativo OAuth registrado em nome do produto.
- **App nativo (iPhone com tela apagada, Apple Watch):** exige conta de desenvolvedor Apple/Google e publicação nas lojas.
- **Cobrança Pix com baixa automática:** exige conta no Asaas, Efí ou Mercado Pago.
- **Tema claro:** as cores estão fixas em muitos pontos do código; exige refatoração dedicada.
- **Marca do personal (cor e logo), desafios entre alunos, QR de presença, uso offline, Strava e Garmin, WhatsApp Business, revisão de vídeo com marcação de tempo e detecção de pose:** cada um é um projeto próprio.

---


## 1. Sala de cardio: o que é possível de verdade

**A função:** o personal acompanha, em tempo real, a frequência cardíaca (FC) do aluno, presencial ou a distância.

### 1.1 Como capturar a FC (cada via tem uma limitação real)

| Via | Funciona com | Tempo real | Limitação |
|---|---|---|---|
| **Bluetooth padrão (perfil Heart Rate) direto no navegador** (o que o app faz hoje) | Cintas (Polar H10, Coospo, Garmin HRM), braceletes ópticos de braço (Polar Verity Sense, Scosche) e relógios que "transmitem FC" | Sim, 1 leitura por segundo | Chrome e Edge no Android e no computador. **iPhone/Safari não tem Web Bluetooth**; só com o navegador Bluefy ou uma extensão de terceiros |
| **Nuvem do Pulsoid** | App Pulsoid (iPhone e Android) lendo cinta ou Apple Watch, e relógios compatíveis | Sim, por WebSocket com login OAuth | Depende de terceiro (preço, regras, compatibilidade: nem todo relógio libera a FC). Resolve iPhone e aluno remoto |
| **App nativo próprio** (Capacitor ou React Native + plugin BLE) | Qualquer cinta BLE, no iPhone também, com a tela apagada | Sim | Publicar na App Store e no Google Play (conta, revisão, custo anual). Apple Watch exige ainda um app de relógio: a sincronização do HealthKit entre Watch e iPhone **não é em tempo real** |
| **APIs dos fabricantes** (Garmin, Polar, Fitbit, Whoop) | Relógios e pulseiras | **Não**: entregam depois do treino | Servem para histórico e relatório, não para a sala ao vivo |
| **Computador da sala com receptor ANT+** (app de desktop) | Dezenas de sensores ao mesmo tempo (aula em grupo) | Sim | Navegador não acessa ANT+; precisa de um app de desktop pequeno |

Relógios Garmin transmitem a FC por ANT+ e, em alguns modelos, por Bluetooth (modo "transmitir frequência cardíaca"). Apple Watch, Galaxy Watch e a maioria das pulseiras baratas **não** transmitem por padrão, e é por isso que o Pulsoid ou um app nativo entram.

### 1.2 Como transmitir com segurança (hoje é o ponto fraco)
Hoje a sala usa um canal público do Supabase: quem souber o código entra e vê dados de saúde. Três caminhos:

1. **Firebase Realtime Database com regras por papel** (recomendado). O servidor grava no login do usuário a identificação dele (treinador ou aluno) e as regras do banco só deixam o aluno escrever na própria pasta e o treinador ler as dos alunos dele. É do mesmo ecossistema do app, latência baixa e custo mínimo. Os dados ao vivo não são guardados: só o resumo da sessão vai para o Supabase, como hoje.
2. **Supabase Realtime com canais privados.** Funciona com login do Firebase como provedor externo, mas exige configuração extra (papel dentro do token, regras na tabela de mensagens do Realtime).
3. **Servidor de WebSocket próprio** (Cloud Run): mais controle, mais custo e manutenção.

### 1.3 O que a sala deve ter para virar diferencial
- Painel com vários alunos ao mesmo tempo, cada um com zona (Z1 a Z5) calculada pela FC máxima **dele**.
- Alertas: FC acima do limite, aluno sem sinal por mais de 10 segundos.
- **Modo telão** para o estúdio (grade grande, legível de longe) e **modo remoto** (o personal acompanha vários alunos de casa).
- Comparação por esforço relativo (% da FC máxima), nunca por bpm absoluto, para ser justa entre alunos.
- Resumo automático depois da aula (gráfico, tempo por zona, calorias) enviado ao aluno.
- Consentimento explícito do aluno antes de compartilhar a FC (é dado de saúde, LGPD) e sala que expira.

### 1.4 Ordem sugerida
- **A (rápida):** proteger a sala (opção 1.2.1), painel multi-aluno com zonas e alertas, modo telão.
- **B:** Pulsoid para iPhone, Apple Watch e aluno remoto.
- **C:** app nativo, se o iPhone virar prioridade comercial.

## 2. Como diferenciar o sistema

**Ligados ao que já existe**
1. **Progressão de carga sugerida:** usa o histórico de cargas que já gravamos. Se o aluno fechou todas as séries por duas sessões seguidas, o app sugere subir a carga.
2. **Resumo semanal pronto para o WhatsApp:** adesão, cargas, peso, FC, em uma mensagem que o personal só confirma.
3. **Cobrança Pix automática:** hoje o Pix é manual (aluno avisa, personal dá baixa). A evolução é um provedor (Asaas, Efí ou Mercado Pago) que dá a baixa sozinho por webhook, com recorrência e lembrete de vencimento.
4. **App com a marca do personal:** logo e cor do treinador no app instalado. O personal vende "o meu app".

**Treino e técnica**
5. **Revisão de vídeo com marcação de tempo e comentário em áudio.** Para contar repetições e medir ângulos há detecção de pose que roda no próprio celular, sem custo de API e sem enviar imagem do aluno para terceiros.
6. **Temporizador de descanso entre séries** e modo foco em tela cheia durante o exercício.
7. **Check-in rápido de prontidão** (sono, energia, dor) que ajusta o treino do dia.
8. **Uso offline** na academia sem sinal, com sincronização depois.

**Retenção e negócio**
9. Sequências, conquistas e desafios opcionais entre alunos.
10. **Presença no presencial:** QR code na porta, pacote de aulas com saldo.
11. **Anamnese digital (PAR-Q) e termo LGPD com aceite:** segurança jurídica para o personal.
12. Relatório mensal em PDF com a marca do personal.
13. Importar corridas do Strava e do Garmin para quem treina corrida (histórico, não ao vivo).

## 3. Design e experiência

**O que hoje atrapalha**
- O botão de sair fica solto no canto e disputa espaço com o título da tela.
- Muito texto em 10 a 11 px e áreas de toque menores que 44 px.
- Todos os cartões têm o mesmo peso visual: o aluno não sabe o que é prioridade.
- Carregamento mostra só um spinner; não há esqueleto da tela.
- Só existe tema escuro (bom na academia, ruim sob sol forte).

**Propostas**
1. **Barra superior fixa e igual em todos os papéis** (título, ação principal e menu da conta). O botão de sair vai para dentro do menu.
2. **Início do aluno = "Hoje":** próximo treino, check-in pendente e cobrança a vencer na mesma tela, em vez de um feed genérico.
3. **Uma ação principal por tela** (botão fixo: Nova cobrança, Novo aluno, Novo treino).
4. **Tamanho mínimo de texto 12 px e alvo de toque 44 px.** Esqueletos de carregamento no lugar dos spinners.
5. **Primeiro acesso guiado em 3 passos:** criar senha, instalar o app na tela inicial, ativar avisos. No iPhone o push só funciona com o app instalado.
6. **Gráficos de evolução** (peso, cintura, carga) com linhas simples, e números grandes nas métricas.
7. **Tema claro e automático**, mais tamanho de letra ajustável.
8. **Sistema de design documentado** (cores, espaçamentos, componentes) para novas telas nascerem consistentes.

**Sobre o zoom:** por pedido, o zoom por gesto foi bloqueado. Isso melhora o aspecto de app, mas prejudica quem tem baixa visão. A compensação é o item 7 (tamanho de letra ajustável). O iPhone pode continuar permitindo zoom no navegador comum; instalado na tela inicial o comportamento fica estável.
