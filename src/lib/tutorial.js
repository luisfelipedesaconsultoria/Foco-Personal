// Tutorial do sistema: o que cada menu e submenu faz, para o personal e para o aluno.
// Cada grupo é uma parte do menu; cada item diz para que serve (`para`), como usar (`como`) e, se houver, a tela (`rota`).
// Mantenha este arquivo junto com os menus: se um item de menu mudar de nome ou lugar, o tutorial muda aqui.

export const TUTORIAL_PERSONAL = {
  titulo: "Como usar o Foco Personal",
  intro: "Um passeio pelo menu e pelos submenus. Toque em um assunto para abrir e em Abrir para ir direto à tela.",
  grupos: [
    {
      id: "menu",
      titulo: "O menu principal",
      resumo: "Os botões de baixo e o botão +",
      itens: [
        { nome: "Hoje", para: "Seu dia em uma tela: o que precisa de você, o próximo atendimento, a agenda e a presença de hoje.", como: ["É a primeira tela quando você entra.", "No computador, o menu fica na lateral e inclui também Atenção."], rota: "/treinador" },
        { nome: "Agenda", para: "O calendário de tudo que acontece: treinos, cardio, avaliações, cobranças, atendimentos e eventos.", como: ["Toque em um dia para ver a lista dele.", "Use Marcar para colocar algo novo na agenda."], rota: "/treinador/agenda" },
        { nome: "Alunos", para: "Todos os seus alunos, com busca, filtros e a ficha de cada um.", como: ["Toque no aluno para abrir a ficha.", "Use Atender para fazer o treino com ele no seu celular."], rota: "/treinador/alunos" },
        { nome: "Mais", para: "Tudo o que você não usa todo dia, na ordem em que o negócio acontece: atrair, entregar e reter, receber e sua conta.", como: ["Atrair alunos (sua página pública), Entregar e reter (comunicar, retenção, regras e avisos), Receber (financeiro) e Sua conta (perfil e plano, tutorial, marketing).", "Atenção, Agenda, Treinos, Avaliações e Convidar não se repetem aqui: já têm lugar no menu de baixo ou no botão +."], rota: "/treinador/mais" },
        { nome: "Botão + (ações rápidas)", para: "Só os verbos que você repete todo dia, de qualquer tela: Atender aluno agora em destaque e três grupos de três ações.", como: ["Treino e avaliação: Atribuir treino, Periodizar e Avaliar. Falar e receber: Avisar, Recado em vídeo e Cobrar. Crescer: Novo aluno, Convidar e Aula ao vivo.", "Agenda, Atenção, Presença e Financeiro não estão aqui de propósito: já aparecem no menu de baixo e em Hoje.", "Quando há aula ao vivo rodando, o botão mostra uma marca."] },
      ],
    },
    {
      id: "hoje",
      titulo: "Hoje",
      resumo: "O que aparece na sua tela inicial",
      itens: [
        { nome: "Atenção no topo do Hoje", para: "Mostra quantos assuntos esperam por você: cobranças, vídeos para corrigir, alunos sumindo, cadastros para aprovar, pedidos para treinar.", como: ["O topo do Hoje tem duas linhas: a agenda do dia e, logo abaixo, a Atenção. Toque nela (ou em \"alunos para chamar\") para abrir a lista completa.", "Se preferir, esconda essa linha em Perfil > Meu painel.", "Cada assunto vem com a mensagem pronta para enviar ao aluno.", "Se os check-ins dos últimos 7 dias mostram sono ou energia baixos, queda em relação à semana anterior ou dor repetida, aparece \"Check-in diário\" com o motivo. Você liga ou desliga em Mais > Regras e combinados (padrão dele e exceção por aluno).", "Quando o ciclo de um aluno termina, aparece \"Ciclo terminou\" com a aderência e se o próximo pode progredir. Toque em Renovar ciclo: a montagem do plano mostra o resultado e você decide se recomeça mais leve.", "A aderência mínima para progredir (padrão 70%) você escolhe em Mais > Regras e combinados, em Quem aparece em Atenção.", "Ciclo fechado: ao tocar em Enviar aviso, o aluno vai para Já chamados e espera a resposta por 3 dias (você muda esse prazo ou desliga em Regras e combinados). Se não responder, volta para a frente dizendo há quantos dias você o chamou; se treinar, aparece em Voltaram depois do seu contato."], rota: "/treinador/atencao" },
        { nome: "Próximo atendimento", para: "O atendimento marcado mais perto, em destaque.", como: ["Toque em Iniciar atendimento para abrir o aluno e começar."] },
        { nome: "Agenda e presença de hoje", para: "Os atendimentos do dia e quantos alunos já treinaram.", como: ["Toque em Presença de hoje para marcar com um toque quem treinou.", "A presença também sai sozinha de treino, cardio, aula e atendimento."], rota: "/treinador/alunos?presenca=1" },
        { nome: "Próximos eventos", para: "Os eventos que você marcou para os alunos (corrida, workshop, confraternização).", como: ["Só aparece quando existe evento pela frente.", "Para criar um, vá em Agenda → Marcar → Evento."] },
        { nome: "Números e primeiros passos", para: "Quanto você recebeu no mês, o que está em atraso e quantos alunos estão sumindo. Em conta nova, mostra o próximo passo para configurar.", como: ["Toque em um número para abrir a tela dele.", "Em Perfil → Meu painel você escolhe quais blocos aparecem aqui."], rota: "/treinador/perfil" },
      ],
    },
    {
      id: "agenda",
      titulo: "Agenda",
      resumo: "Marcar atendimentos, aulas, avaliações e eventos",
      itens: [
        { nome: "O calendário", para: "Um mês por vez, com um ponto colorido por tipo de coisa em cada dia.", como: ["Toque no dia para ver a lista.", "Filtre por aluno ou por tipo: Atendimentos, Treinos, Cobranças, Avaliações, Eventos."], rota: "/treinador/agenda" },
        { nome: "Marcar: o que você quer marcar?", para: "O botão Marcar pergunta primeiro o que será marcado e depois pede só o que aquele tipo precisa.", como: ["Atendimento: treino com o personal, com um aluno.", "Aula avulsa: uma aula única, fora da rotina do aluno.", "Aula em grupo: turma, ligada à aula ao vivo.", "Avaliação física: sempre de um aluno; abre a avaliação dele na hora.", "Evento: corrida, workshop, confraternização; vale para todos os alunos ou para um só.", "Compromisso: qualquer outra coisa, do zero, só na sua agenda se quiser."] },
        { nome: "Eventos", para: "Um evento aparece no calendário, na tela inicial de cada aluno e na sua.", como: ["Informe nome, dia, hora, local e uma descrição (o que levar, ponto de encontro).", "Quer limitar a turma? Defina o limite de vagas: o aluno se inscreve pelo app e, lotou, entra na lista de espera. Quem desiste libera a vaga para o próximo, que é avisado. Você vê a lista, remove alguém ou muda o limite tocando no evento. A lista de espera pode ser desligada em Regras e combinados.", "Deixe Avisar os alunos ligado para eles receberem a notificação.", "Toque no evento para ver os detalhes ou apagar."] },
        { nome: "Atendimento marcado", para: "Ao tocar em algo que você marcou, aparecem as ações daquele tipo.", como: ["Atender agora, Fazer a avaliação agora ou Abrir a aula ao vivo, conforme o tipo.", "Marcar como feito ou apagar (em série semanal, apaga a série inteira).", "Repetir toda semana vale para atendimento, aula em grupo e compromisso."] },
        { nome: "Cardio extra do aluno", para: "O aluno treina cardio por conta, com o bracelete, e você recebe o retorno.", como: ["O resultado (tempo, zona, calorias, meta) entra na aba Cardio da ficha dele e conta nos dias seguidos.", "Você recebe um aviso a cada cardio de 10 minutos ou mais: ligue ou desligue em Avisos e automações (Aluno fez cardio por conta).", "Para liberar ou bloquear: Regras e combinados (todos) ou a aba Combinados da ficha (um aluno)."], rota: "/treinador/combinados" },
        { nome: "Movimento do app", para: "Escolha o jeito do app se mexer para os seus alunos: respostas, entradas, mola das conquistas e vibração.", como: ["Em Regras e combinados > Movimento do app: Firme (o de sempre), Suave (sem mola, mais calma) ou Vibrante (mola forte, mais energia).", "Toque em Sentir agora para ver e sentir a escolha no seu aparelho. O seu próprio app também passa a se mexer assim.", "Para um aluno específico, abra a aba Combinados da ficha dele e escolha uma exceção.", "Quem pede menos movimento no aparelho não vê animação, seja qual for a escolha."], rota: "/treinador/combinados" },
        { nome: "Aula ao vivo", para: "Treino e cardio em grupo, com o bracelete de cada aluno.", como: ["Abra a aula (pelo botão + ou pela Agenda), os alunos entram e aparecem na tela.", "Use o telão para mostrar a turma em outra tela. No celular, em pé ou deitado, ele cabe inteiro na tela, sem rolar: cada aluno mostra a frequência cardíaca e a meta da aula em números grandes.", "O bracelete conecta pelo Bluefy (iPhone), Chrome (Android) ou computador."], rota: "/treinador/cardio" },
        { nome: "Falta e reposição", para: "Se o aluno falta ou avisa que não vai, a aula vira reposição com prazo, conforme as suas regras.", como: ["Dentro do atendimento: Aluno faltou, Aluno avisou que não vem, Marcar reposição, Liberar reposição.", "As regras (aviso com antecedência, prazo para repor) ficam em Mais → Regras e combinados."], rota: "/treinador/combinados" },
      ],
    },
    {
      id: "alunos",
      titulo: "Alunos",
      resumo: "Lista, ficha e atendimento presencial",
      itens: [
        { nome: "Lista de alunos", para: "Todos os alunos, com busca e filtros por situação (por exemplo, quem está sumindo).", como: ["Toque no aluno para abrir a ficha.", "Alunos que se cadastraram sozinhos e aguardam aprovação aparecem com selo."], rota: "/treinador/alunos" },
        { nome: "Treinos (aba)", para: "Seus programas e os prontos da plataforma, separados por modalidade e nível, e a biblioteca de exercícios.", como: ["Toque na modalidade (corrida, musculação, ciclismo, lutas...) e escolha o nível: só aparece o que serve ao aluno.", "Abra um programa, veja os treinos um a um e toque em Personalizar e atribuir.", "No editor, ajuste séries, minutos ou metros, descanso e o estímulo de cada exercício (fartlek, longão, intervalos, drop set...).", "Monte um modelo uma vez e atribua a quantos alunos quiser.", "A biblioteca cobre de 1 a 6 treinos por semana, treino em casa (halteres, elástico e peso do corpo), só máquinas, cuidados com joelho, lombar, ombro, quadril, punho, tornozelo e pescoço, gestante, osteoporose, hérnia, pressão alta e diabetes, retorno de pausa e 60 anos ou mais. O assistente de periodização escolhe entre eles pelo diagnóstico do aluno."], rota: "/treinador/treinos" },
        { nome: "Avaliações (aba)", para: "Define o que medir numa avaliação: medidas, fotos e cardio.", como: ["Crie um modelo e use quando for avaliar o aluno."], rota: "/treinador/modelos" },
        { nome: "Novo aluno", para: "Cadastra o aluno em uma tela só e já entrega o acesso pronto, com senha provisória.", como: ["Preencha nome, e-mail, WhatsApp, tipo de atendimento e a data de nascimento (a idade e a FC máxima ficam certas sozinhas). Toque nos dias em que ele treina: no presencial, informe o horário e o sistema coloca os atendimentos toda semana na sua agenda. Depois toque em Cadastrar aluno. O sistema cria o acesso na hora.", "Na tela seguinte, toque em Enviar pelo WhatsApp: a mensagem já vai com o endereço do app, o e-mail e a senha provisória. Se perder, use Reenviar acesso na ficha dele.", "No primeiro acesso o aluno entra com e-mail e senha provisória e o app pede para ele criar a própria senha. Prefere link? Toque em Prefere mandar um link em vez da senha.", "Se o aluno se cadastrar sozinho pelo site (com o seu código ou digitando o e-mail e tocando em Primeiro acesso), o cadastro se completa sozinho, sem você fazer nada."], rota: "/treinador/alunos/novo" },
        { nome: "Ficha do aluno", para: "Tudo de um aluno em abas: Resumo, Treino, Evolução, Avaliações, Cardio, Cobrança e Combinados. O botão Mensagens, no topo, abre a conversa com ele.", como: ["Mensagens: o botão no topo mostra quantas mensagens novas ele mandou. Os avisos de mensagem abrem a conversa direto.", "Editar dados: data de nascimento, FC máxima medida, nível, objetivo e a rotina de treino (dias e horários). Nível e objetivo definem as dicas que o aluno recebe e já vêm escolhidos ao montar a periodização.", "Rotina (no topo do Resumo): os check-ins dos últimos 7 dias, tanto os que o aluno faz no Início do app quanto os que você registra na chegada. Mostra energia, sono e humor, dor, o último check-in e avisos (sono baixo, queda, dor repetida, melhora).", "Saúde e cuidados (no Resumo): o PAR-Q que o aluno respondeu, onde ele tem cuidado (joelho, lombar, ombro…) e a liberação médica. Você marca uma vez e vale na periodização, na mobilidade e no alongamento, nos métodos e nos testes. Se o aluno relatar dor na mesma região nos treinos, o app sugere incluir; você decide.", "Com alerta no PAR-Q e sem liberação registrada, aparece um aviso ao montar a periodização e ao escolher os testes. Em Regras e combinados você pode exigir a liberação antes de periodizar e colocar \"Saúde pendente\" na lista Atenção.", "Treino: atribuir o treino e ver o histórico. Ao personalizar um modelo para o aluno, o bloco \"Antes de atribuir\" confere tudo de uma vez: a saúde (PAR-Q), o programa que ele já tem em andamento, se o programa combina com o que ele contou (nível, modalidade, dias e tempo por treino), as trocas pelos cuidados (joelho, lombar, ombro...) e o atalho para montar o ciclo com o assistente. São só avisos: você decide. No topo da lista de modelos, \"Indicados\" mostra os 3 que mais combinam com o aluno e por quê, e mobilidade, alongamento, cardio e métodos avançados entram com a sugestão do sistema se você quiser.", "Avaliações: registrar medidas e fotos.", "Cobrança: plano e mensalidade do aluno.", "Combinados: as regras que valem para ele."] },
        { nome: "Diagnóstico do aluno e periodização automática", para: "O aluno responde um formulário curto de treino e o sistema já sugere a periodização e os treinos. Você só ajusta e atribui.", como: ["O aluno responde objetivo, experiência, dias e tempo por treino, local, dores e condições de saúde, sono e estresse. Tudo é opcional.", "Quando ele responde, você recebe um aviso. Tocar nele abre a montagem já na sugestão: objetivo, nível, dias, local, cuidados, esforço e semanas até a meta já vêm preenchidos.", "O que o aluno deixou em branco aparece em Diagnóstico do aluno, com o que o sistema assumiu e a alternativa usada. Se algo não serve, toque em Mudar filtros e ajuste.", "Sua ficha manda: objetivo, nível e modalidade que você já definiu valem mais que as respostas do aluno, e o sistema avisa quando divergem.", "Aluno sem treino aparece em Atenção com Montar com o diagnóstico (se já respondeu) ou Pedir diagnóstico. Em Convidar alunos você escolhe se o aluno novo responde logo após o cadastro.", "Adaptar aos cuidados: ao escolher o treino, o sistema confere cada exercício contra as dores do aluno, o que ele pediu para evitar e o equipamento que ele tem em casa. Cada troca sugerida vem com o motivo: toque em Trocar, ou em Trocar os N de uma vez. É uma regra simples de apoio, não um parecer clínico: você decide. Sem alternativa segura no catálogo, o exercício aparece sem troca para você resolver.", "Triagem de saúde: o painel Diagnóstico do aluno mostra verde, amarelo ou vermelho. Vermelho = coração, gestação, cirurgia recente ou PAR-Q com alerta e sem liberação registrada: aparece Pedir a liberação médica, que manda a mensagem pronta ao aluno. Em Regras e combinados, Saúde pendente leva esses alunos à lista Atenção.", "Perfil atualizado: se o aluno mudar algo que muda o treino (dor nova, menos dias, outro local, condição nova), você recebe um aviso que diz o que mudou e abre a periodização dele para adaptar. Mudar só um recado não avisa.", "O porquê do treino já vem escrito com o que o aluno respondeu. Leia, mude o que quiser e atribua."], rota: "/treinador/atencao" },
        { nome: "Fotos de acompanhamento", para: "As fotos de frente, lado e costas do aluno, em ordem, para comparar o antes e o depois.", como: ["Na ficha do aluno, aba Evolução, toque em Registrar fotos para tirar ou escolher da galeria, ou em Pedir ao aluno: ele recebe o aviso e envia pelo celular, da câmera ou da galeria.", "Toque numa foto para ver em tela cheia e use Comparar período para ver o antes e o depois lado a lado.", "As fotos são privadas: só o aluno e você veem, e o app registra a autorização dele."], rota: "/treinador/alunos" },
        { nome: "O que o sistema já preparou (assistente)", para: "O app lê o que o aluno contou e fez e deixa a ação pronta para você: boas-vindas, retomada, marco da meta, horários na agenda, dica e renovação de ciclo. Um toque em cada.", como: ["Abra em Atenção, na linha \"O sistema já preparou N ações\" (ou toque no aviso do assistente).", "Cada cartão traz o aluno, o motivo e o texto já escrito. Toque em Enviar pelo app, chame pelo WhatsApp ou Dispense: a ação some e não volta.", "Acolher aluno novo: plano dos primeiros dias (primeira semana mais leve, check-in depois do 3º treino) e mensagem de boas-vindas.", "Risco de abandono: aluno recente que ainda não começou ou está abaixo do ritmo combinado recebe a mensagem de retomada antes de virar \"sumiu\".", "Marcos da meta: metade do caminho, reta final e última semana da meta que o aluno informou no diagnóstico.", "Encaixar na agenda: propõe horários livres entre os que você já atende; só grava depois do seu toque e o aluno é avisado.", "Dica pelo diagnóstico: uma dica curta (sono curto, estresse alto, cuidado informado, começando agora), no máximo uma por semana por aluno.", "Renovar o ciclo: abre a montagem já pronta, progredindo ou recomeçando mais leve conforme a aderência do ciclo.", "Em Regras e combinados, Assistente, escolha por ação: Perguntar (aparece aqui), Sozinho (só mensagens e dicas: o app envia e avisa você) ou Desligado. Cada aluno pode ter uma exceção na ficha dele. Troca de exercício, carga e saúde nunca saem sozinhas."] },
        { nome: "Inativar ou excluir aluno", para: "Pausar o acesso de um aluno ou apagar o cadastro de vez.", como: ["Inativar: ele perde o acesso, mas o histórico fica guardado e você pode reativar.", "Excluir (no fim da aba Resumo): apaga tudo dele, inclusive o acesso, e não dá para desfazer. Pede para digitar EXCLUIR.", "Quem ainda não entrou no app tem Excluir cadastro, sem perder nada. O e-mail fica livre para um novo cadastro."] },
        { nome: "Atendimento presencial", para: "Você faz o treino com o aluno no seu celular, marcando série, carga e feedback.", como: ["Abas: Check-in (como o aluno chegou), Treino, Cardio e Mais.", "Na aba Treino: o ciclo da semana, o treino de hoje (toque em outro para trocar) e Começar treino (ou Continuar) para a tela cheia.", "Exercícios com a última carga e o histórico do aluno ficam recolhidos; em Testes você registra força, saltos e cardio sem conduzir um treino inteiro.", "Ao registrar os testes, a tela final mostra o resultado do aluno: valor, quanto mudou e, nos testes com tabela oficial (Cooper, flexão, sentar e levantar), a faixa dele com a fonte. Teste sem tabela oficial só compara o aluno com ele mesmo. Em Combinados você decide se o aluno vê a faixa.", "Nos testes, o botão Encerrar (no alto) fecha a rodada sem o aluno ter feito todos: o que tem resultado é registrado; o que ficou pela metade (nota de execução, observação ou tentativa sem fechar) é guardado como parcial; o que não foi feito fica de fora.", "A seta no topo volta para a ficha; o botão + escolhe quem você atende ao mesmo tempo.", "Ao terminar, o resumo pode ser enviado ao aluno."] },
        { nome: "Bracelete no atendimento", para: "Conecte o bracelete do aluno no seu celular para ver batimento, zona e calorias durante o treino.", como: ["Conecte antes de começar, no cartão do bracelete logo abaixo do botão de começar, ou na tela do exercício.", "Toque em Tela cheia para ver o batimento no mesmo modelo do telão da aula, com a tela sempre acesa.", "Funciona no Bluefy (iPhone), no Chrome (Android) e no Chrome ou Edge no computador.", "A medição é gravada no nome do aluno, dentro do treino dele."] },
      ],
    },
    {
      id: "mais-negocio",
      titulo: "Mais: seu negócio",
      resumo: "Financeiro, retenção, convites e página pública",
      itens: [
        { nome: "Financeiro", para: "Cobranças, Pix e recibos.", como: ["Cadastre sua chave Pix e registre cobranças.", "Defina o plano de cobrança do aluno (valor e dia do vencimento) e deixe a cobrança sair sozinha, se quiser.", "Em Pendências, as cobranças vêm em Atrasadas, Vencem em até 7 dias e Mais adiante. Toque em Decidir: marcar como pago, cobrar no WhatsApp (o app anota e mostra cobrado há N dias) ou dar mais 3, 7 ou 15 dias de prazo, que também adia a pausa do treino do aluno.", "Em Falta cobrar este mês, toque em Cobrar R$ X: a cobrança sai com o valor e o dia que você combinou com o aluno, e o aviso oferece Desfazer por 10 minutos (só enquanto o aluno não avisou que pagou). A lista é escolha sua em Regras e combinados.", "A janela do vencendo e a pausa do treino por atraso são escolha sua em Regras e combinados (Mensalidade em atraso)."], rota: "/treinador/financeiro" },
        { nome: "Retenção", para: "Quantos alunos estão treinando e quem está esfriando.", como: ["Em dia, esfriando (7 a 13 dias sem treinar), em risco (14 ou mais) e quem ainda não começou.", "Toque em quem mais precisa de você para abrir a ficha, ou em Ver quem chamar para mandar a mensagem pronta."], rota: "/treinador/retencao" },
        { nome: "Convidar alunos", para: "Seu código e convites para o aluno se cadastrar sozinho.", como: ["Copie o código, envie por WhatsApp ou mostre o QR.", "Você pode pausar o código e escolher se aprova cada aluno antes de ele entrar.", "Convites individuais são de uso único e têm validade."], rota: "/treinador/convidar" },
        { nome: "Sua página pública", para: "Um endereço para colocar no Instagram, onde quem quer treinar pede contato.", como: ["Edite a vitrine (foto, texto, destaques).", "Os pedidos chegam como interessados: chame no WhatsApp, cadastre como aluno ou convide para o app.", "Quem você chamou e não virou aluno volta para a Atenção depois de alguns dias (você escolhe o prazo em Regras e combinados) para retomar ou descartar."], rota: "/treinador/pagina" },
      ],
    },
    {
      id: "comunicar",
      titulo: "Mais: Comunicar",
      resumo: "Tudo que fala com o aluno, ou que o aluno manda, num só lugar",
      itens: [
        { nome: "Caixa de entrada", para: "Check-ins, avaliações e mensagens dos alunos num só lugar.", como: ["Abra o item e responda ou resolva."], rota: "/treinador/caixa" },
        { nome: "Correções de execução", para: "O aluno grava a técnica de um exercício; você responde.", como: ["Abra o vídeo, comente e devolva a correção."], rota: "/treinador/videos" },
        { nome: "Avisar alunos", para: "Envia um aviso para um aluno ou para todos.", como: ["Escolha quem recebe, escreva e envie.", "O aluno recebe a notificação e o aviso fica guardado no app dele."], rota: "/treinador/notificacao" },
        { nome: "Dicas para alunos", para: "Dicas suas, entregues sozinhas nos dias que você escolher, para o nível e o objetivo de cada aluno.", como: ["Escreva a sua dica ou toque em Sugestões prontas: são mais de 100, de treino, alimentação, rotina, comportamento, recuperação, motivação, saúde e cardio. Adicione uma a uma ou use Adicionar todas (do assunto escolhido ou de tudo) e edite à vontade. Marque para quem vale: nível (iniciante, intermediário, avançado) e objetivo (ganhar massa, emagrecer, força, condicionamento, saúde). Sem nada marcado, vale para todos.", "Ligue Enviar dicas aos alunos e escolha os dias da semana. Vem desligado por padrão. Nos dias marcados, às 9h, cada aluno recebe UMA dica: a que ele recebeu há mais tempo, com a feita sob medida para ele na frente. Não há limite de dicas: com muitas, cada aluno passa por todas antes de uma repetir. Acabou o ciclo, recomeça.", "O aluno toca no aviso e abre Conta > Dicas do seu personal, onde lê todas as que combinam com ele.", "Preencha o nível e o objetivo na ficha do aluno (Editar dados): aluno sem esses dados só recebe as dicas para todos. A lista mostra para quantos alunos cada dica chega e tem filtro por assunto.", "Você pode pausar uma dica sem apagar, e ligar ou desligar o envio só para um aluno na aba Combinados da ficha dele (também em Regras e combinados e em Avisos e automações)."], rota: "/treinador/dicas" },
        { nome: "Recado em vídeo", para: "Grave um recado e envie para um aluno ou para todos.", como: ["O recado aparece no início do aluno."], rota: "/treinador/recados" },
        { nome: "Relatório do período", para: "Um resultado pronto para compartilhar (imagem).", como: ["Abra, escolha o resultado e gere a imagem para compartilhar."], rota: "/treinador/publicar-relatorio" },
      ],
    },
    {
      id: "mais-funciona",
      titulo: "Mais: como o app funciona",
      resumo: "As regras e os avisos automáticos",
      itens: [
        { nome: "Regras e combinados", para: "O que vale para cada aluno: atraso, faltas e reposição.", como: ["Cada regra pode ser ligada ou desligada para todos ou só para um aluno.", "O aluno lê e aceita os combinados no app.", "Aumento de carga: escolha quantos treinos o exercício precisa ter antes de o app sugerir subir e um teto para o salto. Vale para o que o aluno vê no treino e para os Ajustes da semana; reduzir e trocar por dor nunca são travados."], rota: "/treinador/combinados" },
        { nome: "Avisos e automações", para: "Lembretes, check-ins e resumos que já saem sozinhos, com o padrão ligado.", como: ["Desligue ou ajuste cada aviso. As Dicas do personal também ficam aqui (vêm desligadas): o botão Escolher dias e dicas abre a tela delas.", "Você também pode abrir uma exceção só para um aluno.", "Para receber os push no celular, toque em Ativar em Receber neste aparelho."], rota: "/treinador/automacoes" },
      ],
    },
    {
      id: "mais-conta",
      titulo: "Mais: sua conta",
      resumo: "Seus dados, a marca e a ajuda",
      itens: [
        { nome: "Perfil e plano", para: "Seus dados, a marca (cor e logo), a assinatura e a senha.", como: ["Em Meu painel, escolha o que aparece na tela Hoje."], rota: "/treinador/perfil" },
        { nome: "Tutorial", para: "Esta página.", como: ["Use a busca para achar um assunto.", "Tem duas guias: Como usar (cada menu e submenu) e Marketing e vendas."], rota: "/treinador/tutorial" },
        { nome: "Marketing e vendas", para: "Um guia para atrair alunos, vender avaliações e pacotes, reter e faturar mais usando as funções do sistema.", como: ["Está em Mais > Marketing e vendas e na segunda guia do Tutorial.", "Tem o caminho do dinheiro em 5 passos, ideias de produtos (avaliação avulsa para alunos e não alunos, avaliação com a sua marca, check-up de testes, pacote de 8 semanas, turmas, preparação esportiva e eventos), como precificar, rotina de 30 minutos, plano de 30 dias e mensagens prontas para copiar."], rota: "/treinador/tutorial?aba=marketing" },
      ],
    },
    {
      id: "decisao",
      titulo: "Quem decide é você",
      resumo: "Regras e avisos que o personal liga ou desliga",
      itens: [
        { nome: "Cada regra é sua", para: "Tudo que é regra, contrato ou aviso automático você ativa ou não para os alunos.", como: ["Para todos: em Mais → Regras e combinados e Avisos e automações.", "Para um aluno: na aba Combinados da ficha dele."] },
        { nome: "Instalar o app", para: "Dá para instalar o Foco Personal na tela inicial do celular.", como: ["No iPhone, use Compartilhar → Adicionar à Tela de Início.", "Para o bracelete, abra pelo Bluefy no iPhone ou pelo Chrome no Android."] },
      ],
    },
  ],
};

export const TUTORIAL_ALUNO = {
  titulo: "Como usar o app",
  intro: "Um passeio pelo menu e pelos submenus do seu app. Toque em um assunto para abrir e em Abrir para ir direto à tela.",
  grupos: [
    {
      id: "menu",
      titulo: "O menu principal",
      resumo: "Os botões de baixo e o botão +",
      itens: [
        { nome: "Início", para: "A marca do seu personal, a sua semana e o que ele deixou para você.", como: ["O sino, no alto, abre os avisos do seu personal.", "Em Primeiros passos aparece um passo de cada vez: primeiro treino, check-in, fotos e medidas, cardio e aula ao vivo. Toque em Agora não para esconder por 7 dias."], rota: "/aluno" },
        { nome: "Treino", para: "O treino de hoje, para fazer no celular.", como: ["Toque em Começar para abrir a sessão."], rota: "/aluno/treino" },
        { nome: "Evolução", para: "Seu progresso: corpo, cargas, avaliações e conquistas.", como: ["Use as abas no alto da tela.", "Em Testes: seu resultado, quanto mudou e, se seu personal liberou, a faixa na tabela oficial (só nos testes que têm tabela). Sem tabela, a comparação é com você mesmo."], rota: "/aluno/avaliacao" },
        { nome: "Conta", para: "Mensagens, pagamentos e combinados com seu personal, os avisos deste aparelho, a ajuda e sua privacidade.", como: ["Aqui também ficam este tutorial e o Sair da conta."], rota: "/aluno/perfil" },
        { nome: "Botão + (ações rápidas)", para: "Atalhos do que você faz toda hora: Começar treino em destaque e mais seis ações.", como: ["Cheguei, Check-in, Falar com meu personal, Fotos e evolução, Já paguei e Cardio e aula.", "Em Falar com meu personal, você abre a conversa ou manda um aviso pronto.", "Vídeo para correção: grave dentro do treino, em cada exercício."] },
      ],
    },
    {
      id: "inicio",
      titulo: "Início",
      resumo: "O que aparece na sua tela inicial",
      itens: [
        { nome: "Sua semana", para: "Seus treinos contra a meta, os minutos de cardio e a rotina da semana (energia, sono e humor do check-in diário).", como: ["Treinou, preencheu.", "O cardio conta cada minuto acima de 50% da frequência máxima (dobrado nas zonas 4 e 5); sem bracelete, conta o tempo todo.", "No gráfico Rotina, cada dia mostra as notas de 1 a 5 e um ponto vermelho quando você disse sentir dor.", "Check-in de hoje: três notas (energia, sono, humor) e dor, em uns 15 segundos. Refazer no mesmo dia atualiza. O mesmo vale quando seu personal registra como você chegou no atendimento.", "Abaixo do gráfico aparecem avisos curtos: sono ou energia baixos, dor repetida, ou o que melhorou em relação à semana anterior. Seu personal vê o mesmo."] },
        { nome: "Avaliação pedida", para: "Quando seu personal pede uma avaliação, ela aparece aqui até você registrar.", como: ["Toque para registrar. Leva uns 2 minutos."], rota: "/aluno/avaliacao?aba=avaliacoes" },
        { nome: "Próximos eventos", para: "Os eventos que seu personal marcou: corrida, workshop, confraternização.", como: ["Toque para ver o dia, o local e o que levar.", "Se o evento tem vagas, toque em Quero participar. Se estiver cheio, entre na lista de espera: quando alguém desistir, você é confirmado e recebe um aviso.", "Eles também aparecem na Agenda."], rota: "/aluno/agenda" },
        { nome: "Recados e destaques", para: "Vídeos e avisos que seu personal fixou para você.", como: ["O recado em vídeo mais recente aparece sozinho."] },
        { nome: "Avisos (sino)", para: "Tudo que seu personal enviou: lembretes, cobranças, dicas e avisos.", como: ["Ative as notificações em Conta para receber no celular."], rota: "/aluno/avisos" },
      ],
    },
    {
      id: "treino",
      titulo: "Treino",
      resumo: "Fazer o treino, bracelete e vídeo",
      itens: [
        { nome: "Treino de hoje", para: "Os exercícios do dia, com séries, repetições e descanso.", como: ["Toque em Começar, marque cada série e informe a carga.", "Sem sinal na academia? O treino segue: o que você marca fica guardado no aparelho (aparece o aviso \"Sem sinal\") e vai para o servidor sozinho quando a rede volta. Para registrar o treino no fim, precisa de conexão.", "No fim, conte como foi o esforço.", "Em Mais opções do treino: versão de 20 minutos, recomeçar ou repetir.", "Em Histórico e cargas, veja os últimos treinos e a progressão de cada exercício."], rota: "/aluno/treino" },
        { nome: "Bracelete de batimento (opcional)", para: "Veja batimento, zona e calorias durante o treino.", como: ["Conecte antes de começar ou na tela do exercício.", "No Cardio, toque em Tela cheia: é o mesmo modelo do telão da aula ao vivo, com o cronômetro, a zona, o batimento e a meta em números grandes, sem rolar e com a tela sempre acesa.", "Precisa abrir o app pelo Bluefy (iPhone), pelo Chrome (Android) ou pelo computador.", "Sem bracelete, o treino funciona normalmente."] },
        { nome: "Vídeo para correção", para: "Grave a técnica de um exercício e envie para o seu personal corrigir.", como: ["Na sessão, use a opção de gravar.", "A resposta chega nos seus avisos."] },
        { nome: "Cardio extra", para: "Treinar cardio por conta, com o bracelete, fora da aula.", como: ["Em Treino, toque em Cardio (ou no bloco de cardio da sua semana, no Início).", "Conecte o bracelete, confira o sinal e toque em Começar: cada 10 minutos medidos contam nos seus dias seguidos.", "Seu personal recebe o resultado (tempo, zona e meta) se o aviso estiver ligado. Se ele desligar o cardio extra, esta opção some."], rota: "/aluno/cardio" },
        { nome: "Aula ao vivo", para: "Aulas em grupo do seu personal.", como: ["Quando ele abre uma aula, você entra pela mesma tela de Cardio e conecta o bracelete.", "Você aparece na tela da turma."], rota: "/aluno/cardio" },
      ],
    },
    {
      id: "evolucao",
      titulo: "Evolução",
      resumo: "Progresso, corpo, treinos, avaliações e conquistas",
      itens: [
        { nome: "Progresso", para: "O resumo da sua evolução.", como: ["Fotos e números do seu progresso."], rota: "/aluno/avaliacao" },
        { nome: "Corpo", para: "Peso e medidas ao longo do tempo e as suas fotos de acompanhamento.", como: ["Os dados vêm das avaliações.", "Em Fotos de acompanhamento, toque em Enviar minhas fotos (frente, lado e costas): tire na hora ou escolha da galeria do celular. Só o seu personal vê. Depois compare o antes e o depois em Comparar período."], rota: "/aluno/avaliacao?aba=corpo" },
        { nome: "Treinos", para: "A carga de cada exercício ao longo do tempo.", como: ["Veja se está subindo."], rota: "/aluno/avaliacao?aba=treinos" },
        { nome: "Avaliações", para: "Você registra as suas e o personal comenta.", como: ["Toque em registrar e preencha medidas e fotos. Em cada foto você escolhe entre tirar na hora ou pegar da galeria do celular."], rota: "/aluno/avaliacao?aba=avaliacoes" },
        { nome: "Conquistas", para: "Sequência de treinos, nível e metas batidas.", como: ["Gere o seu card de atleta para compartilhar."], rota: "/aluno/avaliacao?aba=conquistas" },
      ],
    },
    {
      id: "agenda",
      titulo: "Agenda, check-in e pagamentos",
      resumo: "O que você acessa pelo botão +",
      itens: [
        { nome: "Agenda", para: "Seus atendimentos, aulas, avaliações e eventos marcados pelo seu personal.", como: ["Toque em um dia para ver a lista.", "Se o seu personal usa a regra de faltas, você pode avisar que não vai."], rota: "/aluno/agenda" },
        { nome: "Cheguei para o treino", para: "Avisa que você está no local e marca a presença do dia.", como: ["Está na Agenda e no botão +."], rota: "/aluno/agenda" },
        { nome: "Check-in", para: "Conte ao seu personal como você está: adesão à rotina, energia e como foi o período.", como: ["É rápido e ajuda ele a ajustar o seu treino."], rota: "/aluno/checkin" },
        { nome: "Pagamentos", para: "Suas cobranças, Pix e comprovantes.", como: ["Pagou? Toque em Já paguei para avisar."], rota: "/aluno/pagamentos" },
      ],
    },
    {
      id: "conta",
      titulo: "Conta",
      resumo: "Seus dados e a sua privacidade",
      itens: [
        { nome: "Dicas do seu personal", para: "Dicas curtas do seu personal sobre treino, alimentação, rotina, comportamento, sono e motivação, escolhidas para o seu nível e o seu objetivo.", como: ["Quando seu personal ligar as dicas, você recebe um aviso nos dias que ele escolheu. Toque nele e a dica aparece em destaque.", "Em Conta > Dicas do seu personal você relê todas as dicas que combinam com você, com a data em que cada uma chegou. Use o filtro para ver só um assunto.", "A linha só aparece quando há dicas. Se o seu nível ou objetivo não estiver preenchido, você recebe só as dicas para todos: peça ao seu personal para completar a sua ficha."], rota: "/aluno/dicas" },
        { nome: "Meu perfil de treino", para: "Suas respostas sobre objetivo, rotina, dores e saúde. É com elas que o sistema sugere o seu treino e o seu personal ajusta.", como: ["Depois do termo de saúde (ou quando seu personal pedir), o formulário abre sozinho: cinco passos curtos, todos opcionais.", "Quanto mais você responder, mais o treino fica com a sua cara. O que ficar em branco, seu personal vê e confirma com você.", "Mudou algo (uma dor, os dias que você consegue treinar)? Em Conta > Meu perfil de treino você atualiza quando quiser.", "Só você e o seu personal veem estas respostas."], rota: "/aluno/diagnostico" },
        { nome: "Mensagens", para: "A conversa direta com o seu personal.", como: ["Um selo mostra quantas mensagens novas ele mandou.", "Também abre pelo botão +, em Falar com meu personal."], rota: "/aluno/mensagens" },
        { nome: "Combinados", para: "As regras que você e seu personal combinaram.", como: ["Ficam numa linha só; abrem sozinhos quando falta você confirmar.", "Leia e toque em Li e concordo."] },
        { nome: "Neste aparelho", para: "Os avisos no celular e a instalação do app.", como: ["Toque em Ativar e permita no aparelho.", "No iPhone, o aviso só funciona com o app instalado na tela inicial."], rota: "/aluno/perfil" },
        { nome: "Privacidade", para: "Seus dados de saúde e fotos são vistos só pelo seu personal.", como: ["Você pode baixar tudo o que guardamos ou excluir a conta."], rota: "/aluno/perfil" },
        { nome: "Sair da conta", para: "Encerra o acesso neste aparelho.", como: ["O botão fica no fim da tela Conta."], rota: "/aluno/perfil" },
      ],
    },
  ],
};
