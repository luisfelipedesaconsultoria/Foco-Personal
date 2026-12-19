# Varredura de segurança e conferência do banco

Feita em 03/12/2026, depois do recado em vídeo. Cobre a API (36 arquivos), o banco, as regras de Storage e do banco em tempo real e os cabeçalhos do site.

## O que foi conferido

| Área | Como foi conferido | Resultado |
|---|---|---|
| Banco (Supabase) | Todas as 16 tabelas do Foco têm RLS ligado e nenhuma policy (só a API, com a chave de serviço, acessa). O front não usa Supabase (nenhuma chave no navegador). | Certo |
| Colunas usadas pelo código | `scripts/colunas-usadas.mjs` extrai tabela.coluna do código e foi comparado com o `information_schema` | 0 colunas faltando |
| Comportamento do SQL | Cenário completo dentro de uma transação desfeita: aluno, recado (todos e individual), "visto" sem duplicar, regra "sem vídeo é recusado", programa com 2 dias, séries, cardio, notificação, cobrança, consulta por vínculo e exclusão em cascata | Tudo certo, nada ficou gravado |
| Regras de acesso entre contas | 17 testes automáticos da API (`cd functions && npm test`): treinador de outro tenant, aluno que tenta publicar, link de arquivo de outro aluno, caminho de arquivo adulterado, vídeo que não é vídeo, link que não é do YouTube | 17 de 17 |
| Telas | 3 roteiros em demonstração: 56 telas nos dois temas, programas/vídeo/foto, recado em vídeo | Sem erro |
| Storage | `videos/` (aluno), `recados/` (treinador, só vídeo até 100 MB, leitura só por link temporário da API), `avatars/` (própria pasta, imagem até 3 MB) | Certo |
| Banco em tempo real (sala de cardio) | Regras por papel e vínculo, validação de cada campo | Certo |
| Segredos | Nenhuma chave de serviço, token ou senha em arquivo versionado. `.env` e `functions/.env` fora do git. A chave web do Firebase é pública por natureza | Certo |

## O que foi corrigido nesta varredura

1. **Privilégios do banco:** o Supabase dá, por padrão, todos os privilégios aos papéis `anon` e `authenticated`; só o RLS segurava. Agora os privilégios foram retirados das 16 tabelas (migração `0015`). Mesmo com um RLS desligado por engano, nada vaza.
2. **Mensagens de erro internas:** erro 5xx devolvia o texto do banco ao navegador (nome de tabela, detalhes). Agora o cliente recebe uma frase genérica e o detalhe fica só no log.
3. **Sessão vencida virava erro 500:** token vencido ou falso agora responde 401 com "Sua sessão expirou".
4. **Limite de requisições:** 300 por minuto por sessão, 3000 por IP logado (um estúdio inteiro no mesmo Wi-Fi), 40 por minuto sem login. Resposta 429 com tempo de espera. Mais `maxInstances: 20` na função para limitar custo em caso de abuso.
5. **Listas muito grandes de alunos:** cobranças, painel de pendências, checklist, alertas e lembretes montavam uma lista de ids na URL da consulta, que estoura com algumas centenas de alunos (e não há limite de alunos por treinador). Agora o filtro vai pelo vínculo com o aluno ou roda em lotes.
6. **Convites:** o endereço do link de acesso não depende mais do cabeçalho `Host` (que vem do cliente). Modalidade e telefone do aluno validados (antes davam erro interno). Reenviar o convite de um treinador que já existe não rebaixa mais o plano nem reinicia o trial. Dias de trial e mensalidade validados.
7. **Entradas sem validação:** rótulo e status de período, motivo de proposta, push em lotes de 500 (o limite do FCM; antes quebrava com mais de 500 alunos com push), notificação não vai mais a aluno inativo.
8. **Cabeçalhos do site:** HSTS e `Cross-Origin-Opener-Policy`. Política de conteúdo (CSP) publicada em modo **somente relatório**: testada nas telas principais sem nenhuma violação, mas não bloqueia nada até você confirmar com uso real.
9. **Índice** que faltava em `notificacao_curtidas`.

## O que não consegui testar daqui (precisa de login real)

- Gravar, enviar e assistir o vídeo do recado com a conta de um treinador de verdade (upload ao Storage e link temporário).
- Troca de foto, programa atribuído a aluno real e push em lote.
- A regra do Storage para `recados/` exige a permissão de treinador no token de login. Ela é gravada no primeiro acesso depois da atualização; se um treinador receber "sem permissão" ao enviar o primeiro vídeo, basta sair e entrar de novo.

## Ações suas no console (eu não tenho como fazer)

1. **Google Cloud → Credenciais:** restringir a chave web do Firebase aos domínios do app (`sistemafocopersonal.web.app` e o domínio próprio).
2. **Firebase → Authentication → Configurações:** ligar a proteção contra enumeração de e-mails e subir o tamanho mínimo da senha.
3. **Firebase → App Check:** ativar para a API, o Storage e o banco em tempo real (reduz abuso de quem não usa o app).
4. **Supabase:** ligar backup com restauração por ponto no tempo (plano pago) antes de ter clientes pagantes.
5. **CSP:** usar o app de verdade por alguns dias com o console do navegador aberto; se não aparecer nenhum "[Report Only]", trocar o cabeçalho para o modo que bloqueia.
6. Quando o app for divulgado, trocar a chave de serviço do Supabase (ela passou por terminais durante a instalação).

## Acréscimos da avaliação executiva (dezembro de 2026)

- Tabela `eventos` (funil): RLS ligado, privilégios retirados de `anon` e `authenticated`, conferido no banco depois da migração `0016`. Só guarda tipo, treinador, aluno e data, sem conteúdo.
- `/api/conta`: o aluno baixa os próprios dados (sem token de push nem uid) ou exclui a conta (exige digitar EXCLUIR, apaga as tabelas ligadas em cascata, os arquivos `videos/<uid>` e `avatars/<uid>` e o login). Treinador e administrador não excluem por aqui. Cobertos por testes.
- Tabela `avaliacoes` (avaliações físicas, dado de saúde): RLS ligado e privilégios retirados de `anon` e `authenticated`; só a API lê e escreve. O aluno só vê e apaga as dele; o treinador só as de alunos dele (e só apaga o que ele mesmo registrou). Medidas validadas por faixa no servidor; o resultado (IMC, gordura, VO2) é sempre calculado no servidor. `/api/conta` inclui as avaliações no "Baixar meus dados" e na exclusão da conta (cascata pelo aluno).
- Fotos de progresso (dado sensível): bucket `fotos/<uid>/` só aceita imagem de até 10 MB, gravada na pasta de quem envia; **ninguém lê direto** (regra `read: false`): aluno e treinador recebem link temporário de 30 minutos da API, que confere o vínculo. Exigem consentimento específico (do aluno no app, ou confirmado pelo treinador, com a origem registrada), ficam fora de qualquer cartão de compartilhar e são apagadas junto com a avaliação ou a conta (`/api/conta` apaga pelos caminhos guardados e pela pasta). Modelos de avaliação (`avaliacao_modelos`), `automacao_envios` e `avaliacoes` têm RLS ligado e privilégios retirados de `anon`/`authenticated`.
- Automações: o job diário só roda para treinador com plano ou teste válido; cada envio fica registrado (regra + chave única por aluno), então nada sai duas vezes; lembrete do treino respeita meta, domingo e o limite de 3 por semana. Mensagens prontas do aluno (`/api/mensagem-aluno`): no máximo 10 por hora por aluno, só o aluno envia.
- Pagamentos: o provedor de pagamento automático segue em espera (a coluna `pagamentos.origem_asaas_id` está pronta). Hoje o aluno avisa que pagou e o personal dá a baixa com 1 toque; a baixa grava a data do pagamento (recibos e exportação). Recibo só existe para cobrança paga e só o personal dono ou o próprio aluno abrem.
- Push: cada aparelho serve a uma conta só (`/api/save-push-token` tira o token de quem usava antes, aluno ou treinador); o admin não recebe push. Toda notificação leva `?para=aluno|treinador` e o app avisa quando o aparelho está em outra conta.
- Biblioteca de exercícios: o treinador nunca apaga nem altera um exercício da plataforma (editar cria a versão dele, ligada ao original); só o admin mantém os da plataforma. Conferido por teste automatizado, inclusive contra exercício de outro treinador.
- `/api/cadastro-treinador` (pública, só o cadastro e a lista de planos): valida todos os campos, exige o aceite da política, recusa e-mail de admin, aluno, treinador ou conta existente, limita 8 tentativas por hora por endereço (além do limite geral de 40 por minuto sem login), tem campo escondido contra robô e remove o login criado se o cadastro no banco falhar. A senha vai direto ao Firebase Auth e nunca é gravada por nós. Um e-mail de confirmação é enviado depois do cadastro, mas ainda não é obrigatório para usar o painel. Limite conhecido: sem App Check nem CAPTCHA, um ataque distribuído ainda consegue criar contas de teste (custo baixo: o teste vence sozinho).
- A tolerância de atraso e o interruptor de níveis são validados no servidor (0 a 30 dias; booleano).

## As 14 tentativas de ataque (revisão de dezembro de 2026)

Cada linha foi conferida no código e, onde cabe, no banco de produção. O teste `functions/test/seguranca.test.js` guarda as garantias estruturais para que uma rota ou tabela nova não nasça aberta.

| # | Tentativa | Como o sistema segura | Situação |
|---|-----------|-----------------------|----------|
| 1 | Digitar /admin | A tela exige papel admin e a API do admin chama `requireRole(auth, 'admin')` em todas as rotas. Admin só é quem tem o e-mail do admin verificado. | Seguro (teste) |
| 2 | Trocar o ID na URL | Todo acesso a dado de aluno passa por `assertAlunoDoTreinador` ou filtra por `treinador_id` do token; o aluno só enxerga o próprio id. | Seguro |
| 3 | Chave de API no navegador | O front só tem a chave pública do Firebase. Nenhuma chave do Supabase no código do front, no build ou no `.env.example` (removidas as duas variáveis `VITE_SUPABASE_*`, que não eram usadas e induziam ao erro). | Seguro (teste) |
| 4 | Mudar o preço | Valor de cobrança é definido só pelo personal, validado (0 a 100 milhões, finito) e gravado no servidor. | Seguro |
| 5 | Comprar -1 item | Não há carrinho. Valores e quantidades numéricas são validados (≥ 0, teto, número finito) em todos os campos. | Seguro |
| 6 | Fingir o Pix pago | O aluno só "avisa que pagou"; quem baixa a cobrança é o personal e o aviso não libera nada. | Seguro |
| 7 | Cupom 100 vezes | Não há cupom. Convites individuais são de uso único (gravação atômica) e as vagas de aula usam restrição única no banco. | Seguro |
| 8 | Premium sem pagar | Plano e teste só mudam por rotas do admin; teste ou plano vencido deixa a conta só de leitura no servidor (402). | Seguro |
| 9 | Admin no cadastro | O papel vem do banco; o cadastro recusa e-mail de admin e nenhuma rota grava o corpo da requisição direto (teste). | Seguro (teste) |
| 10 | Adivinhar o código | Códigos de 32 símbolos sorteados com `crypto`, limite de erros por IP (10 por hora) e resposta genérica. | Seguro |
| 11 | Mandar a IA ignorar | O assistente é por regras, sem modelo de linguagem nem chamada externa: não há o que enganar. Se um dia entrar IA, tratar o texto do usuário como dado. | Não se aplica |
| 12 | Script no usuário | Nenhum HTML de usuário é injetado (`dangerouslySetInnerHTML` só nos ícones internos, teste), links só http(s) e a CSP bloqueia script de fora. | Seguro (teste) |
| 13 | Senhas no GitHub | Nenhum segredo nos arquivos versionados nem no histórico (varredura de padrões de chave em todos os commits); `.env` e `functions/.env` ficam fora do git. | Seguro |
| 14 | Abrir o banco | As 49 tabelas têm RLS ligado e nenhum privilégio para `anon` ou `authenticated`; não existe função pública. Conferido no Supabase de produção. | Seguro (teste nas migrações) |

### O que foi endurecido nesta revisão

- **Cardio (XP inflado):** o aluno podia mandar zonas de frequência maiores que a duração (até 24 h por zona) e ganhar XP à vontade. Agora o servidor recusa zonas que não cabem na duração e limita a 24 sessões por aluno por dia.
- **Chat (spam):** o aluno não tinha limite de mensagens e cada uma gera aviso no celular do personal. Agora são no máximo 20 mensagens a cada 10 minutos por aluno.
- **Banco:** a tabela `mensagens` já estava fechada, mas a migração que a criou não trazia o `revoke` como as outras. A migração `0052_fechar_acesso_mensagens.sql` deixa isso registrado (só tira permissão; precisa ser aplicada pelo dono).

### Limites que continuam (aceitos)

- Dados do cardio (calorias, batimentos) vêm do aparelho do aluno e não podem ser provados; o personal vê tudo e pode descartar a sessão.
- Testes grátis: quem criar várias contas com e-mails diferentes ganha vários testes (há limite de 8 cadastros por hora por IP). Para barrar de vez, exigir confirmação do e-mail ou App Check.

## Pontos conhecidos e aceitos

- A foto de perfil e o vídeo do YouTube são acessíveis por quem tiver o endereço (como em redes sociais). Recado em arquivo e vídeo de revisão só abrem por link temporário.
- O zoom por gesto está desligado de propósito (pedido para o app se comportar como app). Isso reduz a acessibilidade para quem precisa ampliar; vale oferecer o tamanho de letra ajustável como alternativa (já existe em Minha conta).
- O limite de requisições é em memória por instância: barra o abuso comum, não um ataque distribuído (para isso, o App Check).
