> **Documento histórico, de 01/12/2026.** Descreve o app naquele dia e **não** o estado atual: muita coisa aqui já foi feita, mudada ou descartada. Para o que vale hoje, veja o `CLAUDE.md`, o `SEGURANCA.md` e o `docs/design-system.md`. Não use como fonte de fato.

# Auditoria do Foco Personal — fluxos, telas, API e UX

Data: 2026-12-01. Método: leitura completa do código (`src/` e `functions/`, cerca de 5.700 linhas) mais os logs do deploy. Não foi feito teste manual de todas as telas com dados reais, porque a API ainda recusa a chave do Supabase (ver item 0).

## 0. Bloqueio atual (afeta tudo)

O Supabase devolve **401** para a `SUPABASE_SERVICE_ROLE_KEY` guardada no Secret Manager. Enquanto isso, toda tela do admin e do treinador carrega vazia. Regravar o secret com a chave legacy `service_role` (começa com `eyJ`) e republicar as Functions.

## 1. Segurança (corrigir antes de convidar usuários reais)

| # | Problema | Onde | Efeito |
|---|---|---|---|
| S1 | Um treinador gera link de login para **qualquer e-mail** | `functions/api/invite-student.js:45,55` | Se o e-mail já existe no Firebase, o código usa `getUserByEmail` e devolve um link de acesso dessa conta. Digitando o e-mail do admin em "Cadastrar aluno", o treinador entra como admin. |
| S2 | Aluno de outro treinador é "roubado" | `invite-student.js:69` | O upsert usa `onConflict: 'email'`. Se o e-mail já é aluno do treinador A, o treinador B sobrescreve `treinador_id`. |
| S3 | Falha aberta sem Supabase | `invite-student.js:18`, `send-notification.js:44` | Se `SUPABASE_URL` ou a chave faltar, as duas rotas **pulam a autenticação**. |
| S4 | Treinador manda push para tokens arbitrários | `send-notification.js:31,39` | A rota aceita `tokens` vindos do cliente. |
| S5 | Duplicar template sem checar dono | `treinos-templates.js:43` | O treinador duplica o template de outro treinador se souber o ID. |
| S6 | Admin definido só pelo e-mail do token | `lib/auth-server.js:21` | Não verifica `email_verified`. |
| S7 | Sala de frequência cardíaca sem autenticação | `src/lib/liveHRSession.js` | O canal Realtime é `hr-room-{treinadorId}-{código de 4 caracteres}` com a chave anon. Quem souber os dois entra e vê dados de saúde ao vivo. |

Correções sugeridas:
- **S1/S2:** recusar com 409 se o e-mail já pertence a admin, a treinador ou a aluno de outro treinador. Só devolver link para e-mail novo ou para aluno do próprio treinador.
- **S3/S4:** falhar fechado (500 se não houver Supabase) e ignorar `tokens` do cliente.
- **S5:** filtrar por `treinador_id = auth.treinadorId OR compartilhado`.
- **S6:** exigir `decoded.email_verified === true`.
- **S7:** Realtime privado com autorização, ou sala com código mais longo e expiração.

## 2. Fluxos que não fecham

1. **Erros viram "lista vazia" ou voltam para o login.** `useAuth.jsx:25` engole qualquer falha de `/api/me` (403 de e-mail não cadastrado, 500) e a pessoa só vê o login de novo. `useResource` devolve `error`, mas nenhuma tela usa. Um 500 aparece como "Nenhum treinador ainda" e "Biblioteca vazia".
2. **Treinador não cria template nem exercício.** Só o admin tem formulário (Biblioteca). Em Treinos só dá para duplicar. O template nasce com `exercicios: []`, então "Atribuir" gera treino vazio e o aluno vê "Nenhum treino atribuído".
3. **Não há tela para registrar medidas.** A API `POST /api/periodos` existe, mas nenhuma tela chama. Avaliação e Relatório do aluno ficam vazios ou mostram "NaNkg". O campo `engajamento` nunca é calculado. "Publicar relatório" só manda um push; nada é publicado.
4. **Pagamentos não existem na prática.** A API só lê. Ninguém cria cobrança nem dá baixa, o aluno não tem como pagar (sem Pix ou link) e qualquer pendência bloqueia Treino e Check-in, sem vencimento nem carência.
5. **Aluno nunca vira "ativo".** O convite grava `convite_enviado` e nada atualiza no primeiro login. Em Início, o "EM DIA" fica em 0% e o admin conta 0 ativos.
6. **Revisão de vídeo é de mentira.** O aluno envia só o nome do exercício. Não há upload, nem coluna de vídeo, e "Análise em processamento…" é texto fixo para sempre.
7. **Gerar plano não gera nada.** "Aprovar plano" só muda um status. "Editar manualmente" só volta uma tela. O esqueleto de 800 ms é só efeito visual. Em AlunoDetalhe, atribuir sempre cria 10 semanas, na semana 1.
8. **Notificação por nome.** `send-notification.js:18,58` casa o aluno pelo nome. Nome repetido ou sem correspondência vira `aluno_id = null`, e o aviso aparece para todos os alunos do treinador. Tokens inválidos nunca são limpos, e há só um aparelho por aluno.
9. **Admin sem controle de plano.** Não dá para mudar trial para ativo, editar mensalidade, reenviar convite ou desativar. Faturamento só lista "ativo", então fica vazio para sempre. "Configurações: 14 dias" é só texto.
10. **Convite manual.** O link é copiado e enviado à mão. No celular do aluno abre `window.prompt` pedindo o e-mail (`useAuth.jsx:45`). O link demo `/?convite=` não é tratado por ninguém.

## 3. Fluidez e performance

- **Refetch apaga a lista.** `useData.js:31` faz `setLoading(true)`, então curtir, duplicar ou resolver vídeo troca a lista por spinner e perde a posição de rolagem.
- **Sem cache.** Cada tela refaz as mesmas chamadas. `/api/admin/treinadores` é chamada duas vezes em Faturamento e em Início.
- **`AlunoLayout`** trava o app inteiro até carregar pagamentos.
- **Região.** A função está em São Paulo e o Supabase em `ca-central-1` (Canadá). Cada rota faz 2–4 consultas em sequência, com cerca de 130 ms de ida e volta cada. Além disso, há cold start (mínimo de 0 instâncias).
- **Bundle único de 712 kB.** Usar `React.lazy` por papel.
- **Falhas silenciosas.** Biblioteca, Treinadores, Treinos, Vídeos, série e check-in usam `try/finally` sem `catch`: o botão volta e nada acontece. Cardio usa `.catch(() => {})` e `alert()`.
- **Check-in:** `Checkin.jsx:24` avança com `setTimeout`, e dois toques seguidos pulam uma pergunta. Não há botão voltar. Reenviar sobrescreve o último período, inclusive um criado pelo treinador (`api/checkin.js`).
- **Push:** o status "Ativadas" fica só em memória e volta a "Ainda não ativadas" ao recarregar. A permissão nunca é pedida no momento certo. No iPhone, push exige o app instalado na tela inicial.

## 4. UI e acessibilidade

- Botões só com ícone (sair, "+", fechar) sem `aria-label`. Cards clicáveis são `<div onClick>` sem teclado.
- Modais sem `role="dialog"`, sem Escape, sem fechar ao clicar fora e sem foco preso.
- Texto de 9–10,5 px. Sem estado de foco visível e sem `prefers-reduced-motion`.
- Ícones trocados: "Novo exercício" usa `IconUserPlus`; "Biblioteca" usa `IconVideo`.
- Os botões "Continuar como … (demo)" aparecem em produção, inclusive o de admin.
- Coluna fixa de 420 px também no desktop (admin e treinador).
- Gráfico do relatório com barras começando no zero: 106 kg e 100 kg parecem iguais.
- Textos desatualizados: Perfil do treinador diz "Fase 1 — ferramenta interna de um único treinador"; Início diz "{total} alunos ativos" usando o total.
- Sem tela de erro global (`ErrorBoundary`) nem página 404; rota inválida redireciona ao login sem aviso.
- PWA: manifest sem ícone 512 px/maskable e sem `apple-touch-icon`; não há service worker de cache.

## 5. Novas funções (por valor para um personal)

1. **Convite por WhatsApp** (`wa.me` com texto e link prontos) e e-mail automático; reenviar convite.
2. **Construtor de treino:** criar template e exercício, séries, repetições, carga, descanso e vídeo de demonstração.
3. **Registro de treino real:** finalizar treino, histórico, "última vez: 60 kg", recordes, timer de descanso e sequência de dias. Isso também alimenta o engajamento calculado.
4. **Avaliação completa:** formulário de medidas, fotos antes/depois (Firebase Storage), gráfico de linha e relatório em PDF compartilhável, com publicação de verdade.
5. **Cobrança Pix** (Asaas, já previsto): gerar Pix, baixa automática por webhook, lembretes automáticos, carência antes do bloqueio e tela de receita do treinador.
6. **Revisão de vídeo real:** upload, player e comentário do treinador.
7. **Alertas de retenção para o treinador:** aluno sem treino há 7 dias, pendência de pagamento e check-in atrasado, com mensagem pronta.
8. **Notificações automáticas:** treino do dia, check-in mensal, aniversário, sumiço de 3 dias.
9. **Painel do admin:** trocar plano e trial, MRR, churn e reenviar convite.
10. **Chat treinador–aluno** (hoje fora do escopo), o maior motor de retenção.
11. **Agenda de aulas presenciais** com confirmação de presença.
12. **Modo offline/PWA instalável**, para o treino funcionar na academia sem sinal.
13. **LGPD:** aceite no primeiro acesso e botões de exportar e excluir meus dados. O Perfil já promete isso.
14. Busca e filtro de alunos, tags e notas privadas do treinador.

## 6. Ordem sugerida

- **Fase 0 (1 dia):** item 0, S1–S6 e erros visíveis (itens 2.1 e 3 de falhas silenciosas).
- **Fase 1 (fecha o ciclo básico):** construtor de treino, formulário de medidas, status "ativo", controle de plano do admin, convite por WhatsApp, refetch sem piscar.
- **Fase 2 (receita e retenção):** Pix/Asaas, registro de treino, alertas de retenção, notificações automáticas.
- **Fase 3:** vídeo real, PDF, chat, agenda, offline.

---

## Andamento (02/12/2026)

- **Fase 0:** concluída e publicada (S1–S6, erros visíveis; S7 parcial: sala com código de 6 caracteres).
- **Fase 1:** concluída e publicada.
  - Construtor de treino (criar, editar, excluir template; criar exercício) em `Treinos`.
  - Formulário "Registrar medidas" em `AlunoDetalhe` (valida faixas; atualiza o peso do aluno).
  - Aluno vira "Ativo" no primeiro acesso (`/api/me`); treinador pode inativar/reativar.
  - Admin gerencia plano: ativar plano pago, mensalidade, estender trial, novo link de acesso.
  - Convite por WhatsApp (`wa.me`) para aluno e treinador; reenvio de convite pendente.
  - Refetch sem piscar; bundle principal de 738 kB para 357 kB (telas carregadas por papel).
- **Fase 2:** concluída, exceto pagamentos.
  - Alertas de retenção no painel (`/api/alertas`), com botão de WhatsApp e mensagem pronta.
  - Histórico de carga: o aluno informa reps e carga ao marcar a série; a tela mostra "Última vez" (tabela `treino_registros`, migração 0006).
  - Lembretes automáticos por push, todo dia às 9h, só para quem ligou a opção no perfil (migração 0007; função `lembretesDiarios`).
  - Pendente: Pix/Asaas (precisa de conta e chave Asaas).
- **Fase 3:** não iniciada (vídeo real, PDF, chat, agenda, offline).

---

## Revisão de 03/12/2026 (login com senha e varredura de fluxos)

Corrigido e publicado:
- **Senha:** o app decidia "já tem senha" pelo navegador, que para quem entra por link responde errado; a tela de criar senha nunca aparecia. Agora `/api/me` informa `temSenha` lendo o hash no servidor.
- **Aluno inativo** perdia só o rótulo; agora perde o acesso (403 na API).
- **Pagamentos** não tinham como ser criados nem baixados. Agora o treinador registra a cobrança e dá baixa; o aluno só é bloqueado depois do vencimento.
- **Treino** não podia ser refeito depois de concluído: botão "Iniciar nova sessão".
- **Dados do aluno** (modalidade, nível, idade, gênero) não tinham tela, e o gerador de plano e o cálculo de calorias usavam valores padrão. Agora há "Editar dados do aluno".
- **Push:** o token agora é único por aparelho e é removido ao sair (celular compartilhado recebia avisos da conta anterior).
- **Validações** em check-in, sessões de cardio, proposta de periodização; feed limitado a 100 itens.
- **Datas:** vencimentos apareciam um dia antes (fuso); "última vez" agrupava treino noturno pelo dia UTC.
- **Site:** cabeçalhos de segurança (anti-clickjacking, nosniff, referrer, permissions), `index.html` e service worker sem cache longo, assets com cache imutável; API com `no-store`.

Decisões em aberto: bloquear treinador com trial vencido; sala de cardio ao vivo ainda sem autenticação (S7); limite de cadastros por treinador.
