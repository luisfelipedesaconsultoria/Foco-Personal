# Pendências e aprovações do Foco Personal

**Posição em 24/12/2026.** Lote A, D e E estão publicados. O Lote F está pronto no disco e em verificação (fluxos de ponta a ponta rodando); ainda não foi ao ar. Nada foi commitado desde `fb7ba73`.

Este documento junta tudo que **só você pode autorizar ou decidir**, o que **depende de coisa externa** (console, foto, contrato) e o que **eu deixei incompleto de propósito**, com o motivo. Cada item diz: o que é, por que está parado, o que acontece se esperar, o que eu preciso de você e o que eu faço depois.

Legenda de quem destrava: **[Você]** decisão ou autorização sua · **[Console]** só no painel do serviço · **[Foto]** material que não existe no repositório · **[Eu]** trabalho meu que só depende de ordem.

---

## 1. Autorizações que travam o que já está pronto

### 1.1 Commit — RESOLVIDO (24/12/2026)

- Commit único `02d220a` (lotes A, D, E e F, corpo dividido por lote), enviado ao GitHub. Daqui para frente, um commit ao fim de cada lote, sempre compilando, com push.

### 1.2 Migração 0064: tabela de erros do sistema — RESOLVIDA (24/12/2026)

- Backup conferido (`C:\Users\rcard\backups-foco\backup-foco-20261224-1502`, 62 tabelas e 2557 linhas, bate com o banco) e migração aplicada. Conferido no banco real: 13 colunas, RLS ligado, nenhum privilégio para `anon`/`authenticated`, nenhuma policy. O painel de erros do administrador agora guarda os erros de cliente e de job.

### 1.3 Expurgo das 12 tabelas do sistema antigo (GO-ON) — [Você] + [Console] + backup

- **Arquivo:** `supabase/aguardando-autorizacao/expurgo_tabelas_legadas.sql` (`drop` sem CASCADE, dentro de transação: se algo ainda depender de uma tabela, nada é apagado).
- **Por que existe:** as 12 tabelas guardam dado pessoal e financeiro sem finalidade no app atual. O acesso público foi fechado (migração 0029), mas o dado continua lá, o que é passivo de LGPD.
- **O que eu preciso:** (1) você conferir no console do Supabase que nenhuma está em uso; (2) a **cópia fria** feita antes (decisão já tomada: exportar antes de apagar); (3) autorização escrita; (4) backup conferido na hora.
- **Irreversível:** sim, depois do `drop` só a cópia fria recupera.

### 1.4 Medição do `trust proxy` — [Você] (login de administrador) + [Eu]

- **O que é:** o servidor confia em qualquer salto de proxy (`trust proxy = true`), o que deixa o limite de requisições por IP contornável. Para fixar o número certo de saltos eu deixei no ar uma rota temporária, `GET /api/diagnostico-rede`, só para o administrador logado.
- **O que eu preciso de você:** logado como administrador, abrir a rota **pelo endereço do app** e **pela URL direta da função**, e me passar o campo `saltos` de cada uma (não precisa de senha nem chave, só o número).
- **O que eu faço depois:** fixo `app.set('trust proxy', N)`, **apago** a rota, o arquivo e o teste, atualizo o `SEGURANCA.md`, publico.
- **Risco de esperar:** a rota temporária continua exposta (só ao administrador) e o limite por IP continua frouxo.

### 1.5 Deploy do Lote F — [Eu] (já autorizado no fim de cada lote)

- Falta só terminar a verificação (fluxos, regressão, auditoria, 360 px com letra ampliada), publicar e fazer o smoke de 4 itens. Não precisa de nada seu, a menos que algum fluxo falhe por causa de algo que exija decisão.

---

## 2. Decisões suas que ainda estão abertas

Já decididas (não reabro): A1 corte de 4 blocos no Hoje · A3 endereço único no Firebase · A4 demo público visível com aviso · A6 endpoint próprio de erros · exclusão de `avaliados` e `convites_aluno` com a conta · cópia fria antes do `drop` · D3 teto de 5 abas · E5 confete domesticado.

### 2.1 Dinheiro: gateway Pix com webhook — [Você]

- **Hoje:** o aluno avisa que pagou, o personal dá a baixa com um toque. Existe desbloqueio provisório por prazo (lote A, teste `desbloqueio-provisorio`). A coluna `pagamentos.origem_asaas_id` está pronta para um provedor, mas nenhum está ligado.
- **Decisão:** lançar assim e contratar o gateway depois, ou contratar antes? Qual o prazo do provisório (sugestão: 48 h) e se vale para aluno bloqueado há dias.
- **Fora do meu alcance:** pesquisa de opções e custo por transação, abertura de conta, chaves e webhook são com você (e a Muse, se for ajudar). Depois da escolha, a integração é minha. Eu **não** peço chave nem senha em conversa; segredo entra pelo Secret Manager do Firebase.
- **Risco de esperar:** sem gateway, a cobrança depende de o personal confirmar manualmente. Serve para poucos personais; não escala.

### 2.2 Preço e período de teste — [Você]

- Hoje: **R$ 29,90/mês e 7 dias de teste.** Preciso só da confirmação de que seguem assim no lançamento. Está no servidor (`functions/lib/planos.js`) e no front (`precoDoPlano`).

### 2.3 Tema padrão — [Você]

- **Opção recomendada:** manter automático (escuro como identidade, claro como tema de trabalho, sessão sempre escura).
- **Alternativa:** forçar escuro na primeira abertura para a identidade aparecer de cara, principalmente na página de venda.
- **Custo:** pequeno. É uma linha de configuração mais conferência das telas.

### 2.4 Presets de marca — [Você]

- Hoje há **14 presets** de cor, todos corrigidos para contraste AA. A dúvida é manter os 14 (recomendado, menos trabalho e já testado) ou enxugar para ~8 mais curados. Enxugar exige decidir quais saem e o que fazer com personal que já usa um deles.

### 2.5 Backup pago e restauração (PITR) — [Você] + [Console]

- **O que é:** backup do Supabase com restauração por ponto no tempo, e cópia periódica do bucket de Storage (as fotos de avaliação são insubstituíveis).
- **Por que importa:** é o **risco nº 1** assim que houver aluno real. O `SEGURANCA.md` já lista como pendência.
- **O que eu preciso:** sua autorização para o upgrade de plano (se for pago) e você (ou a Muse) conferir/ligar no console e **testar uma restauração** em projeto separado. Eu registro data e decisão no `SEGURANCA.md`.

### 2.6 Deploy automático — [Você] + [Console]

- **Opções:** (a) GitHub Actions publicando a cada CI verde na `main`; (b) manter deploy manual com checklist até a primeira venda.
- **Se (a):** criar service account com escopo mínimo (ou Workload Identity) e cadastrar os segredos no GitHub. Eu escrevo o workflow; **você cadastra os segredos** (eu não toco em credencial).
- **Minha recomendação:** (b) até a primeira venda; hoje o deploy já tem trava de migração, orçamento do pacote e smoke.

### 2.7 Revisão jurídica e dados do controlador — [Você]

- A política de privacidade e o aceite do aluno precisam de revisão jurídica e do **e-mail oficial do controlador/encarregado**. Hoje o texto é meu, escrito a partir do que o sistema faz, e não substitui advogado. Depois da revisão eu só alinho o texto no app.

### 2.8 Teste em aparelho real — [Você]

Eu não tenho aparelho. Precisa ser feito por você ou por alguém de confiança:
- pareamento do bracelete (Coospo HW9) e uso do Bluefy no iPhone;
- aviso push real em Android e em iPhone (PWA instalado);
- Pix real lido pelo banco e baixa;
- jobs diários (9 h) e de 15 minutos rodando em produção.

### 2.9 Alertas de orçamento — [Console]

- Alertas de custo com limiar baixo nos consoles do Firebase e do Supabase, para um abuso não virar conta alta. Só você tem o acesso.

---

## 3. Checklist de segurança nos consoles — [Console] (uma mudança por vez, conferindo o app depois de cada uma)

Estado em 24/12/2026: todos **pendentes**.

1. **Chave web do Firebase (Google Cloud → Credenciais):** restringir aos domínios do app (`sistemafocopersonal.web.app` e o domínio próprio, se houver).
2. **Firebase Authentication:** ligar a proteção contra enumeração de e-mails e subir o tamanho mínimo da senha.
3. **App Check:** ativar para a API, o Storage e o banco em tempo real. Hoje o cadastro de treinador não tem CAPTCHA; um ataque distribuído ainda consegue criar contas de teste (custo baixo, o teste vence sozinho).
4. **CSP:** o cabeçalho está em modo "somente relatório". Usar o app uns dias com o console do navegador aberto; se não aparecer nenhuma violação, trocar para o modo que bloqueia. **Eu troco o cabeçalho quando você confirmar.**
5. **Chave de serviço do Supabase (`service_role`):** girar (rotacionar), porque ela passou por terminais durante a instalação. Quando for girar, eu não preciso ver a nova: ela vai direto para o Secret Manager (`firebase functions:secrets:set`).
6. **Vercel:** `foco-personal-completo` já redireciona para o endereço canônico; `foco-personal-app` e `foco-personal-live` estão pausados. O plano Hobby não permite uso comercial: se for manter algo na Vercel depois do lançamento, será plano pago; senão, o ideal é remover os projetos de vez. Decisão e execução suas (ou da Muse).

---

## 4. A fila que você aprovou (situação em 24/12/2026, depois dos Blocos 2 a 5)

| Bloco | Situação |
|---|---|
| 2. Decisões fechadas | **Feito.** Uma só ocorrência de "Iniciar aula" no monitor ao vivo; tema automático no app com a página de venda sempre escura. |
| 3. Tipos de aluno (presencial, consultoria, avulso) | **Feito no código e na demonstração**, com a migração `0065` **aplicada em 24/12/2026** (backup conferido antes, 63 tabelas e 678 colunas; conferida no banco real depois: checks, RLS, sem privilégio para anon/authenticated, 8 linhas iniciais). |
| 4. Jornada visível e Relatório de resultados | **Feito** (sem migração: o que o personal aprovou fica registrado como aviso ao aluno). **Proposta, Manual do aluno e Termos ficaram para depois do lançamento**, como combinado. |
| 5. Logo | **Decidido pelo dono em 24/12/2026: mantém a logo original** (`public/logo.png` e ícones). O rascunho em SVG foi descartado e nada mudou no app. Conferido: não há resquício de marca antiga ("GO ON", marcas de terceiros) na tela pública nem na demonstração. |
| 6. Descobribilidade | **Já entregue no Lote E**; só conferida. |

Sobre o que sobra do texto abaixo: 4.1 está encerrado (logo original mantida); 4.2 segue dependendo de foto e depoimento reais (sem foto, a página mostra o selo com as iniciais do personal, e depoimento só aparece com a autorização registrada); 4.3 tem as peças 1 e 2 feitas e as peças 3, 4 e 5 registradas como pós-lançamento.

**Detalhe de cada peça (texto de antes dos blocos):**

O Lote F só trouxe para o código o que é barato e seguro. Estes três blocos entram pela sua ordem e pelo critério de proteção de janeiro: **se uma peça ameaçar o lançamento, eu paro antes de começar, aviso com custo e ela vira pós-lançamento por escrito.** O que já entrou é só a **documentação** (regras no `docs/design-system.md` e resumo no `CLAUDE.md`).

### 4.1 Capítulo de marca (logo nova) — [Você] aprova o rascunho antes de qualquer aplicação

- **O que é:** o logo aprovado (personal dourado de braços cruzados, aluno branco com braço erguido, anel com batimento, nome FOCO PERSONAL integrado à frente do aluno), em **6 variantes SVG**: principal, só símbolo, horizontal, fundo papel, monocromática e pôster vertical. Aposentar o logo antigo em todo o sistema, na demo e nos materiais.
- **Por que parou:** desenhar duas figuras humanas em pose, fiéis à imagem, em vetor limpo é trabalho de ilustração. Sua regra é: **se uma pose não fechar limpa, mostrar rascunho antes de aplicar.** Eu prevejo que vou precisar mostrar. Não vou gerar imagem nova (você vetou).
- **O que eu preciso:** (1) ok para eu produzir o **rascunho em SVG** de símbolo e variante principal e te mostrar; (2) você aprovar ou pedir ajuste; só então aplico no ícone/favicon/PWA, login, demo, cabeçalho, e-mails e relatórios, e removo todas as ocorrências do logo antigo (eu mapeio por busca antes).
- **Custo estimado:** rascunho + 1 rodada de ajuste: ~1 dia de trabalho. Aplicação nas 6 variantes e em todos os pontos, com conferência escuro/claro, 24 px e AA: ~2 dias. Total ~3 dias, dependendo de quantas rodadas você pedir.
- **Risco:** se a pose não ficar boa, a alternativa é aplicar só o **símbolo simplificado** (cabeças, ombros, anel com batimento) e a tipografia, e deixar as figuras completas para depois.

### 4.2 Linguagem de venda e futurismo contido — [Foto] + [Você]

- **O que é:** página de venda do sistema (para personais) e página pública do personal (para alunos) no padrão de pôster: título gigante, um numeral por seção, um só CTA, microdados reais, duotone por código. Sessão ao vivo com BPM gigante e anel na cor da zona. Tela-pôster de conquista.
- **Por que parou:** sua regra é **não gerar imagem e só usar foto real**, e **depoimento e antes/depois só com dado real e autorização do aluno**. Hoje não há esses materiais no repositório.
- **O que eu preciso de você:**
  - **Fotos reais** (do seu trabalho ou enviadas pelos personais): ângulo baixo, vertical, fundo limpo, resolução mínima de 1600 px no lado menor. Sem foto eu coloco **placeholder no padrão** (grafite + contorno + numeral) e listo exatamente o que falta.
  - **Depoimentos reais** com nome, cidade, foto e **autorização registrada**. Sem isso a seção não entra (eu não invento).
  - Confirmação de que posso remover da tela pública e da demo qualquer resquício de marca antiga ("GO ON", marcas de terceiros).
- **Custo estimado:** página de venda ~2 dias; página do personal ~1,5 dia; sessão ao vivo e conquista ~1,5 dia. Total ~5 dias, **com** as fotos em mãos.

### 4.3 Valor percebido (cinco peças, nesta ordem)

Regra inegociável sua: **sem módulo, aba ou tela nova de documentos.** Cada peça nasce no fluxo onde o personal já está, a partir de dado que o sistema já tem; o sistema monta e o personal aprova com um toque.

| # | Peça | Onde mora | Precisa de migração? | Custo estimado | Observação |
|---|---|---|---|---|---|
| 1 | **Jornada visível** | Dentro da Evolução do aluno: periodização em linha do tempo, fases com nome humano, onde está, o que vem | Não | ~2 dias | Só visualização |
| 2 | **Relatório de resultados** | Ficha do aluno: 1 página tipo pôster (avaliação, evolução, fotos, cargas, frequência, próximo foco), personal revisa e envia em 1 toque | Provavelmente **sim**, para guardar o que foi enviado | ~3 dias | Fotos de progresso exigem o consentimento que já existe |
| 3 | **Proposta** | Do prospect/diagnóstico + página do personal: 1 clique gera link público sem login | **Sim** (link público e versão) | ~3 dias | Coleta nova: zero |
| 4 | **Manual do aluno** | Gerado das regras já configuradas, aparece no primeiro acesso, aceite com data e versão | **Sim** (aceite e versão) | ~2 dias | Só quando a regra de falta estiver fechada |
| 5 | **Termos** (aceite eletrônico) | Quem, quando, versão do texto | **Sim** | ~2 dias | A única que pode cair para pós-lançamento. Sem prometer validade jurídica na tela |

- **Total:** ~12 dias de trabalho, e **três migrações** que precisam da sua autorização e de backup antes de cada uma.
- **Minha recomendação:** fazer **1 e 2** antes do lançamento (são as que o aluno vê como "alguém cuida de mim"), e deixar **3, 4 e 5** para logo depois, a menos que o prazo de janeiro comporte. Preciso da sua decisão, porque pela sua regra eu não atraso em silêncio.

---

## 5. O que eu deixei incompleto ou diferente do pedido (e por quê)

Tudo isto é **meu**; está registrado para você poder discordar.

| Item | O que ficou | Por que |
|---|---|---|
| **Tutorial encolher para "novidades"** (F3) | O Tutorial **não encolheu**. Confirmei que o menu inferior não some na tela dele. | A regra 6 do `CLAUDE.md` exige uma entrada no Tutorial para cada função nova. Encolher entra em conflito com essa regra. Se quiser mesmo reduzir, preciso que você escolha qual das duas regras vale. |
| **Periodização em 3 passos** (F2) | A barra mostra Objetivo → Plano sugerido → Ajustes; por dentro continuam 4 telas (modo e filtros formam o "Objetivo"). | Unir as telas mexe em muita lógica de montagem e quebraria fluxos. O ganho visual de nomes claros já está. Unir de verdade fica para pós-lançamento, se você quiser. |
| **Monitor ao vivo** (F2) | "Finalizar" só vira o botão grande **depois** de a aula começar; antes disso é discreto. Antes e depois de iniciar, "Iniciar aula" tem duas ocorrências (cabeçalho e aviso). | Mexi só no que não arrisca o fluxo da aula. As duas ocorrências levam à mesma ação. |
| **Perfil guardado no aparelho** (F5) | Peso, gênero e idade deixaram de ser guardados no aparelho. Offline, o cálculo de calorias do cardio usa o padrão até a próxima leitura de `/api/me`. | Eram dado pessoal sem necessidade de ficar guardado. Se preferir o cálculo exato offline, posso guardar só o peso por 7 dias. |
| **Vagas: sem `advisory lock`** (F7) | Só documentei a decisão no `SEGURANCA.md`. | Vaga hoje é organização de turma, não produto vendido. Quando virar produto pago, entra a função SQL (exige migração e sua autorização). |
| **Foto de perfil por link permanente e push de um aparelho só** (F9) | Decisão registrada no `SEGURANCA.md` com o gatilho de cada mudança. | Mudar exige migração (tabela de aparelhos) e não há demanda ainda. |
| **App nativo (Capacitor)** (F15) | Só as costuras: `apiBase()`, interface do sensor de batimento, `plataforma` aceita no registro do aparelho. CORS desenhado em `docs/capacitor.md`, **não aplicado**. | Sua ordem é web primeiro. A plataforma enviada ainda **não é gravada** (precisaria de coluna nova). |
| **Homologação** (F16) | Só o plano em `docs/homologacao.md`. | Você condicionou a ter personal pagante. Criar os projetos de homologação é seu (consoles). |
| **Telas altas** (meta 1,7 tela) | Medidas na revisão do Lote E: Atenção (lista), Biblioteca de treinos (~1725 px), Hoje do aluno (~1674 px), Evolução do aluno (~1508 px) ficam acima da meta quando se mede o documento inteiro. | A medição conta lista inteira e rodapé; a primeira dobra está dentro da meta. Posso rever cada uma se você quiser perseguir o número à risca. |
| **CSS possivelmente morto** | `.f-kpis` talvez não seja mais usado. | Preciso confirmar com busca e remover (regra "sem código morto"). Pequeno, faço no próximo lote. |
| **Densidade de linha** | 56 px de linha em vez dos 60 px do documento. | Ajuste de projeto aceito para caber mais por tela; me diga se quer 60. |

---

## 6. Verificações de ar que dependem de gente

- A cada lote entregue o documento pede "Muse, verifica ao vivo": percorrer demo e conta real tela por tela, em escuro e claro, no endereço oficial. Eu faço o smoke automático (página inicial, login, `/versao.json` com carimbo novo, rota interna recarregada sem 404, demo visível, `/api/me` sem login devolvendo 401), mas **a conferência com conta real e com dado real é de vocês**.
- Monitoramento contínuo de CI, deploy e dos alertas de erro/job: só falta você definir os limiares (a migração 0064 já está aplicada).

---

## 7. Resumo: o que eu preciso de você, em ordem de urgência

1. **Medir `trust proxy`** (1.4). Dois números.
2. **Decidir a ordem da fila** (4.1, 4.2, 4.3), principalmente se o logo entra antes do lançamento e se as peças 1 e 2 do valor percebido entram em janeiro.
3. **Mandar as fotos e depoimentos reais** (4.2), ou autorizar o placeholder.
4. **Gateway Pix e prazo do provisório** (2.1); **preço/trial** (2.2); **tema** (2.3); **presets** (2.4).
5. **PITR e restauração testada** (2.5), antes de qualquer personal pagante.
6. **Consoles de segurança** (seção 3) e **alertas de orçamento** (2.9).
7. **Revisão jurídica** (2.7) e **teste em aparelho** (2.8).
8. **Expurgo do GO-ON** (1.3), depois de cópia fria e conferência.
