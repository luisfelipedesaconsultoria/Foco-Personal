# Cadastro do aluno pela tela de login (desenho)

Status: **desenho, nada implementado**. Decisões adotadas (as recomendadas, não contestadas): os dois tipos de código, aprovação ligada por padrão, senha criada na hora.

## Objetivo
O aluno se cadastra sozinho na tela de login e se vincula a um personal por um código. O personal decide se aprova antes (padrão) ou se o aluno entra direto.

## Como é hoje
- Só o personal cadastra o aluno (`/api/invite-student`): cria a ficha `convite_enviado` e devolve um link de e-mail.
- `alunos.email` é único e `alunos.firebase_uid` é único: **um aluno pertence a um só personal**.
- `alunos.status` aceita `ativo`, `convite_enviado`, `inativo`. Automações, alertas, cobranças e aulas já filtram `status = 'ativo'`, então um status novo fica de fora sem mexer neles.
- O cadastro do personal (`/comecar`, `/api/cadastro-treinador`) já tem o padrão a copiar: rota pública, limite por IP, campo-isca, conta criada no servidor, desfaz se o banco falhar.

## Fluxo do aluno
1. Login: botão **"Sou aluno, quero me cadastrar"** → `/cadastro-aluno` (aceita `?codigo=XXXX` do link/QR, já preenchido).
2. Código → o servidor diz de quem é (nome/marca do personal) antes de pedir o resto, para o aluno confirmar que é o personal certo.
3. Nome, WhatsApp, e-mail, senha, aceite da política de privacidade (data gravada).
4. Resultado:
   - **Aprovação ligada (padrão):** ficha `aguardando`. O aluno entra no app e vê só a tela "Aguardando aprovação de <personal>", com o WhatsApp dele.
   - **Aprovação desligada:** ficha `ativo`, entra direto.
5. **E-mail que já tem conta ou ficha (inclusive a que o próprio personal criou como "convite enviado") NUNCA é vinculado por aqui.** Resposta neutra: "já existe uma conta com este e-mail: entre, use 'Esqueci minha senha' ou 'Receber um link por e-mail'". Motivo de segurança: vincular deixaria quem sabe o código e o e-mail de outra pessoa definir a senha da conta dela e tomar o convite. Quem foi cadastrado pelo personal continua entrando pelo link do e-mail, que prova que o e-mail é dele. (Isso substitui a ideia inicial de "vincular à ficha existente".)
6. Troca de personal fica fora desta etapa.

## Dois tipos de código
- **Geral** (`treinadores.codigo_aluno`, ex.: `ANA7K4Q`): 7 caracteres sem 0/O/1/I. O personal vê em **Mais → Convidar alunos**, com link e QR, pode **gerar outro** (o antigo deixa de valer) e **pausar**.
- **Individual** (`convites_aluno`): uso único, validade escolhida (7 dias por padrão), com nome e WhatsApp já preenchidos. Quem usa pula a aprovação (o próprio personal convidou).
- Ligação com a página de vendas: ao **aprovar um pré-cadastro**, o app cria o convite individual e abre o WhatsApp do interessado com o link pronto.

## Regras do personal (grupo `cadastro` em Combinados, sem migração)
- `aprovacao` (padrão **ligado**): aluno novo espera a aprovação.
- `codigoAtivo` (padrão **ligado**): o código geral aceita cadastros.
- São padrões do personal; não existe exceção por aluno (o aluno ainda não existe).

## Lado do personal
- **Convidar alunos** (em Mais): código geral (copiar, WhatsApp, QR, gerar outro, pausar) e convites individuais (criar, ver usados/pendentes/vencidos, revogar).
- **Aprovações**: aparecem em Atenção e no Hoje ("fulano se cadastrou com o seu código") e no sininho (regra de aviso própria, que ele pode desligar). Ações: **Aprovar** (escolhe presencial/consultoria, opcionalmente a mensalidade) e **Recusar** (vira `inativo`).
- Lista de Alunos ganha o filtro "Aguardando aprovação"; o resumo do aluno mostra o selo e o botão Aprovar.

## Servidor
- `POST /api/cadastro-aluno` (público): `{ codigo, nome, telefone, email, senha, aceito, site }`.
  - `GET ?codigo=` devolve só `{ personal: { nome, marca, fotoUrl } }` (sem e-mail, sem id) para a tela confirmar.
  - Valida tudo; cria o usuário no Firebase Auth e a ficha; desfaz o usuário se o banco falhar.
  - Limite por IP (tentativas de código errado bloqueiam por uma hora, tabela `tentativas_codigo`) + campo-isca. Resposta igual para código inexistente, pausado ou vencido.
- `GET/POST /api/convites-aluno` (personal): lista, cria, revoga; gerar/pausar o código geral.
- `POST /api/alunos?acao=aprovar|recusar` (personal): muda o status e avisa o aluno (push/sino).
- `auth-server.js`: ficha `aguardando` autentica como aluno **com `aguardando: true`**; todas as rotas recusam (403 com `aguardando`), exceto `/api/me`, que devolve o estado para a tela de espera. Aluno `inativo` continua barrado como hoje.
- Notificações: aviso ao personal (`t_aluno_cadastrou`) e ao aluno quando aprovado/recusado, dentro das regras de aviso existentes.

## App
- `Login.jsx`: botão novo; `CadastroAluno.jsx` (rota pública `/cadastro-aluno`); `AguardandoAprovacao.jsx` (tela do aluno pendente, com sair e atualizar); `ConvidarAlunos.jsx` (personal); ajustes em `Comunidade.jsx` (filtro e selo), `ResumoAluno.jsx` (aprovar), `Atencao.jsx`/`Inicio.jsx` (fila de aprovações), `Combinados.jsx` (duas chaves), `ListaInteressados.jsx` ("Aprovar e cadastrar" passa a gerar o convite individual).

## Banco (rascunho em `supabase/migrations/0039_cadastro_aluno_codigo.sql`, não aplicado)
- `treinadores.codigo_aluno` (único), tabela `convites_aluno`, `alunos.status` + `'aguardando'`, `alunos.cadastro_origem`, `alunos.cadastro_consentimento_em`, tabela `tentativas_codigo`.
- Tabelas antigas e a restrição de modalidade intactas.

## Segurança e privacidade
- Código geral com 7 caracteres (32^7 ≈ 3,4 bilhões) + limite por IP: adivinhar não é viável.
- O código só vincula ao personal; ninguém vê dados de ninguém antes da aprovação.
- Aceite da política de privacidade com data. `aguardando` sem aprovação em 30 dias pode ser apagado por tarefa diária (a combinar).

## Testes previstos
- Servidor: código válido/errado/pausado/vencido/usado, limite por IP, e-mail duplicado, vínculo a ficha `convite_enviado` do mesmo personal, aprovar/recusar só do próprio personal, `aguardando` barrado nas rotas, convite individual de uso único.
- Navegador: cadastro com código na URL, tela de espera, aprovação pelo personal e entrada do aluno.

## Andamento
**Servidor: feito, testado e publicado.**
- `functions/lib/cadastro-aluno.js`, `functions/api/cadastro-aluno.js`, `functions/api/convites-aluno.js` (rotas registradas em `functions/index.js`).
- `alunos.js`: `acao=aprovar` e `acao=recusar`. `auth-server.js`: `acessoDoAluno` (aguardando barrado em tudo; `/api/me` passa com `permitirAguardando`). `me.js`: resposta mínima para a tela de espera e o token do aguardando sai com `papel: 'aguardando'` (não entra na sala de aula).
- Regras `cadastro.aprovacao` e `cadastro.codigoAtivo` (padrão ligado), aviso `t_aluno_cadastrou`, destino `aluno_cadastrou`, evento `aluno_cadastrado_sozinho`.
- Quatro filtros "diferente de inativo" (`ajustes`, `alertas`, `recados`, `send-notification`) agora também excluem `aguardando`.
- Testes: `functions/test/cadastro-aluno.test.js` (19) e `functions/test/schema-pendente.json` (colunas da migração ainda não aplicada, lidas só pelos testes).
- `eventos.tipo` e `notificacoes.tipo` não têm restrição no banco: não precisam de migração.

**Telas: feitas, testadas no navegador (modo demonstração) e publicadas.**
- Aluno: `/cadastro-aluno` (código digitado ou vindo do link/QR; convite individual já vem com nome e e-mail), botão "Criar minha conta de aluno" na tela de entrada, tela de espera `AguardandoAprovacao` (confere sozinha a cada 30 s e ao voltar ao app, chama o personal no WhatsApp, sair, ou apagar o cadastro — LGPD, `/api/conta` aceita quem está aguardando). O app trava quem está aguardando em `RequireRole`.
- Personal: `/treinador/convidar` (código, QR, copiar, WhatsApp, gerar outro com confirmação, as duas chaves — pausar o código e aprovar cada aluno —, convite individual com validade de 3/7/15/30 dias e lista com cancelar), card em Mais e atalho em Regras e combinados.
- Aprovações: seção "Esperando sua aprovação" em Atenção (conta no selo e no resumo de Hoje), filtro "Aguardando aprovação" em Alunos, folha de situação e ficha do aluno com Aprovar/Recusar (escolhe consultoria ou presencial; recusar pede confirmação).
- Página de vendas: "Convidar para o app" no contato/pré-cadastro gera o convite individual (7 dias, entra sem aprovação), abre o WhatsApp com o link e, quando o aluno se cadastra, o contato vira "Virou aluno".
- Seletores do app (agenda, aula ao vivo, aviso da aula, programa, financeiro, recados, ações rápidas) usam `alunoAtivo` e não listam quem espera.
- Fluxo de navegador: `scripts/fluxos-cadastro-aluno.mjs`. Rota `/demo-aguardando` existe só no modo demonstração.

**Banco: migração 0039 aplicada em 2026-12-11 (projeto GO-ON); `schema-real.json` atualizado e `schema-pendente.json` removido. Publicado junto com as telas.**

## Ordem de construção sugerida
1. Migração (aprovação do dono) → 2. Servidor + testes → 3. Telas de cadastro e de espera → 4. Convidar alunos e aprovações do personal → 5. Ligação com a página de vendas → 6. Fluxos de navegador.

## Pontos em aberto
- Aluno que quer trocar de personal (e-mail único): fora desta etapa.
- Confirmar o e-mail com link? Não no começo (o personal é o filtro); fácil de ligar depois.
- Validade padrão do convite individual (proposta: 7 dias).

## Pré-cadastro, link de acesso e exclusão (dezembro/2026)
- **Cadastrar aluno** (`/treinador/alunos/novo`): **Concluir cadastro** só cria a ficha `convite_enviado` (`/api/invite-student` com `gerarLink: false`); o personal manda o acesso depois, na própria tela de sucesso ou na ficha ("Reenviar convite"). "Concluir e gerar link" faz as duas coisas de uma vez.
- **Aluno pré-cadastrado conclui sozinho** em `/cadastro-aluno` com o código do **mesmo** personal e o **mesmo e-mail**: o servidor não cria outra ficha, define a senha na conta de login que já existia e ativa a ficha dele (`cadastro_origem = 'personal'`, sem aprovação). Para ninguém tomar a ficha de outra pessoa sabendo só o código e o e-mail: a conta de login nunca pode ter tido senha, a ficha tem de ser `convite_enviado` do mesmo personal e, quando o personal anotou o WhatsApp, os 8 últimos dígitos têm de bater. Quem já tem senha continua recebendo "já existe uma conta" (entrar, esqueci a senha ou link por e-mail).
- **Link de acesso** (`functions/lib/link-acesso.js`): sai no endereço do app (`APP_URL/confirmando?apiKey=…&oobCode=…&mode=signIn&lang=pt-BR`), não mais em `foco-personal-app.firebaseapp.com/__/auth/links?...`. O app conclui o acesso sozinho em `/confirmando`. Usado em aluno, convite de treinador e reenvio do admin.
- **Excluir aluno** (`POST /api/alunos?acao=excluir`, `{ alunoId, confirmar: 'EXCLUIR' }`): apaga arquivos, ficha (as tabelas ligadas saem em cascata) e o login, o que libera o e-mail para novo cadastro. Mesma rotina do "excluir minha conta" do aluno (`functions/lib/excluir-aluno.js`). Nunca apaga o login de um personal. Quem só quer pausar usa Inativar.
- **Primeiro acesso pelo site, sem código** (`POST /api/cadastro-aluno?acao=pre`, depois `POST /api/cadastro-aluno` com `porEmail: true`): na tela de entrada o aluno digita o e-mail e toca em "Primeiro acesso" (também confere ao tocar em Entrar só com o e-mail, ou depois de um login que falhou). Se há pré-cadastro, aparece "Encontramos seu cadastro" com o personal, e ele conclui em `/cadastro-aluno` (o e-mail vai no estado da navegação, não na URL): confirma o WhatsApp, cria a senha e aceita a política. A ficha do personal vira ativa. A resposta de "não achei" é a mesma para e-mail inexistente, já com senha ou de outro tipo de conta, e tentativas erradas (e-mail ou WhatsApp) contam no limite de 10 por hora por endereço. Limite conhecido: quando o personal não anotou o WhatsApp, só o e-mail protege a ficha até o aluno concluir; o personal é avisado quando ele conclui.

## Cadastro em um passo, com senha provisória (dezembro/2026)
- **Uma tela, um botão**: `/treinador/alunos/novo` tem só **Cadastrar aluno**. O servidor (`POST /api/invite-student` com `acesso: 'senha'`) cria a ficha e o login do aluno com uma **senha provisória** (`functions/lib/senha-provisoria.js`: `XXXX-XXXX`, sem letras e números que se confundem) e devolve a senha **uma única vez**, na resposta. A senha nunca é gravada em tabela nem em log; só vai para o login (Firebase Auth).
- **Entrega**: tela de sucesso mostra endereço do app, e-mail e senha com botão de copiar e **Enviar pelo WhatsApp** (mensagem pronta). Na ficha, **Reenviar acesso** gera outra senha provisória (a anterior deixa de valer). O link por e-mail continua disponível como alternativa ("Prefere mandar um link em vez da senha?").
- **Primeiro acesso do aluno**: entra com e-mail e senha provisória; `/api/me` devolve `temSenha: false, senhaProvisoria: true` e o app leva para `/definir-senha` ("Crie sua senha"). Enquanto a senha não for trocada (`tokensValidAfterTime` da conta depois de `senhaProvisoriaEm`), o servidor não marca a senha como definitiva. A ficha passa a `ativo` no primeiro `/api/me`.
- **Aluno que já tem senha própria** nunca é sobrescrito: `jaTemSenha: true` e nada é alterado.
- **Cadastro direto pelo site continua válido** com a conta provisória: código do personal ou "Primeiro acesso" pelo e-mail concluem o cadastro e trocam a senha, sem mais telas.
- **Trade-off de segurança**: a senha provisória trafega por WhatsApp. Por isso é aleatória (crypto.randomInt), de uso até a primeira troca e substituída a cada reenvio. O aluno é obrigado a criar a própria no primeiro acesso.
