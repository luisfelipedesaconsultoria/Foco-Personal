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
        { nome: "Mais", para: "Tudo o que você não usa todo dia: financeiro, treinos, vídeos, avisos, página pública, ajustes e este tutorial.", como: ["Os itens estão em grupos: automações, seus alunos, seu material, conta e ajuda."], rota: "/treinador/mais" },
        { nome: "Botão + (ações rápidas)", para: "Atalhos para o que você faz toda hora, de qualquer tela.", como: ["Avaliar, Cobrar, Atribuir treino, Avisar, Recado em vídeo, Novo aluno, Aula ao vivo, Correções, Relatório, Financeiro, Agenda, Atenção e Presença de hoje.", "Quando há aula ao vivo rodando, o botão mostra uma marca."] },
      ],
    },
    {
      id: "hoje",
      titulo: "Hoje",
      resumo: "O que aparece na sua tela inicial",
      itens: [
        { nome: "Faixa de Atenção", para: "Mostra quantos assuntos esperam por você: cobranças, vídeos para corrigir, alunos sumindo, cadastros para aprovar.", como: ["Toque na faixa para abrir a lista completa em Atenção.", "Cada assunto vem com a mensagem pronta para enviar ao aluno."], rota: "/treinador/atencao" },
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
        { nome: "Falta e reposição", para: "Se o aluno falta ou avisa que não vai, a aula vira reposição com prazo, conforme as suas regras.", como: ["Dentro do atendimento: Aluno faltou, Aluno avisou que não vem, Marcar reposição, Liberar reposição.", "As regras (aviso com antecedência, prazo para repor) ficam em Mais → Regras e combinados."], rota: "/treinador/combinados" },
      ],
    },
    {
      id: "alunos",
      titulo: "Alunos",
      resumo: "Lista, ficha e atendimento presencial",
      itens: [
        { nome: "Lista de alunos", para: "Todos os alunos, com busca e filtros por situação (por exemplo, quem está sumindo).", como: ["Toque no aluno para abrir a ficha.", "Alunos que se cadastraram sozinhos e aguardam aprovação aparecem com selo."], rota: "/treinador/alunos" },
        { nome: "Novo aluno", para: "Cadastra o aluno em uma tela só e já entrega o acesso pronto, com senha provisória.", como: ["Preencha nome, e-mail, WhatsApp, tipo de atendimento e a data de nascimento (a idade e a FC máxima ficam certas sozinhas). Toque nos dias em que ele treina: no presencial, informe o horário e o sistema coloca os atendimentos toda semana na sua agenda. Depois toque em Cadastrar aluno. O sistema cria o acesso na hora.", "Na tela seguinte, toque em Enviar pelo WhatsApp: a mensagem já vai com o endereço do app, o e-mail e a senha provisória. Se perder, use Reenviar acesso na ficha dele.", "No primeiro acesso o aluno entra com e-mail e senha provisória e o app pede para ele criar a própria senha. Prefere link? Toque em Prefere mandar um link em vez da senha.", "Se o aluno se cadastrar sozinho pelo site (com o seu código ou digitando o e-mail e tocando em Primeiro acesso), o cadastro se completa sozinho, sem você fazer nada."], rota: "/treinador/alunos/novo" },
        { nome: "Ficha do aluno", para: "Tudo de um aluno em abas: Resumo, Treino, Evolução, Avaliações, Cardio, Cobrança e Combinados. O botão Mensagens, no topo, abre a conversa com ele.", como: ["Mensagens: o botão no topo mostra quantas mensagens novas ele mandou. Os avisos de mensagem abrem a conversa direto.", "Editar dados: data de nascimento, FC máxima medida e a rotina de treino (dias e horários).", "Treino: atribuir o treino e ver o histórico.", "Avaliações: registrar medidas e fotos.", "Cobrança: plano e mensalidade do aluno.", "Combinados: as regras que valem para ele."] },
        { nome: "Inativar ou excluir aluno", para: "Pausar o acesso de um aluno ou apagar o cadastro de vez.", como: ["Inativar: ele perde o acesso, mas o histórico fica guardado e você pode reativar.", "Excluir (no fim da aba Resumo): apaga tudo dele, inclusive o acesso, e não dá para desfazer. Pede para digitar EXCLUIR.", "Quem ainda não entrou no app tem Excluir cadastro, sem perder nada. O e-mail fica livre para um novo cadastro."] },
        { nome: "Atendimento presencial", para: "Você faz o treino com o aluno no seu celular, marcando série, carga e feedback.", como: ["Abas: Check-in (como o aluno chegou), Treino, Cardio e Mais.", "Toque em Começar (ou Continuar) o treino do aluno para a tela cheia.", "Ao terminar, o resumo pode ser enviado ao aluno."] },
        { nome: "Bracelete no atendimento", para: "Conecte o bracelete do aluno no seu celular para ver batimento, zona e calorias durante o treino.", como: ["Conecte antes de começar, no cartão do bracelete acima do botão de começar, ou na tela do exercício.", "Toque em Tela cheia para ver o batimento em tamanho grande, com a tela sempre acesa.", "Funciona no Bluefy (iPhone), no Chrome (Android) e no Chrome ou Edge no computador.", "A medição é gravada no nome do aluno, dentro do treino dele."] },
      ],
    },
    {
      id: "mais-alunos",
      titulo: "Mais: seus alunos",
      resumo: "Atenção, convites, regras, página, agenda, financeiro e comunicação",
      itens: [
        { nome: "Atenção", para: "A fila de quem precisa de você hoje.", como: ["Cobrança em atraso, vídeo para corrigir, aluno sumindo, cadastro para aprovar.", "Cada item tem a mensagem pronta e o atalho para resolver."], rota: "/treinador/atencao" },
        { nome: "Retenção", para: "Quantos alunos estão treinando e quem está esfriando.", como: ["Em dia, esfriando (7 a 13 dias sem treinar), em risco (14 ou mais) e quem ainda não começou.", "Toque em quem mais precisa de você para abrir a ficha, ou em Ver quem chamar para mandar a mensagem pronta."], rota: "/treinador/retencao" },
        { nome: "Convidar alunos", para: "Seu código e convites para o aluno se cadastrar sozinho.", como: ["Copie o código, envie por WhatsApp ou mostre o QR.", "Você pode pausar o código e escolher se aprova cada aluno antes de ele entrar.", "Convites individuais são de uso único e têm validade."], rota: "/treinador/convidar" },
        { nome: "Regras e combinados", para: "O que vale para cada aluno: atraso, faltas e reposição.", como: ["Cada regra pode ser ligada ou desligada para todos ou só para um aluno.", "O aluno lê e aceita os combinados no app."], rota: "/treinador/combinados" },
        { nome: "Sua página pública", para: "Um endereço para colocar no Instagram, onde quem quer treinar pede contato.", como: ["Edite a vitrine (foto, texto, destaques).", "Os pedidos chegam como interessados, e você pode convidar para o app."], rota: "/treinador/pagina" },
        { nome: "Agenda", para: "O atalho para o calendário.", como: ["Veja o item Agenda neste tutorial para os detalhes."], rota: "/treinador/agenda" },
        { nome: "Financeiro", para: "Cobranças, Pix e recibos.", como: ["Cadastre sua chave Pix e registre cobranças.", "Defina o plano de cobrança do aluno (valor e dia do vencimento) e deixe a cobrança sair sozinha, se quiser."], rota: "/treinador/financeiro" },
        { nome: "Comunicar", para: "Tudo que fala com o aluno, ou que o aluno manda, num só lugar.", como: ["Caixa de entrada, correções de execução, avisos, recados em vídeo, relatório e automações: veja o grupo Mais: Comunicar."], rota: "/treinador/comunicar" },
      ],
    },
    {
      id: "mais-material",
      titulo: "Mais: seu material",
      resumo: "Treinos, avaliações e aula ao vivo",
      itens: [
        { nome: "Biblioteca de treinos", para: "Seus modelos de treino e periodizações.", como: ["Monte um modelo uma vez e atribua a quantos alunos quiser."], rota: "/treinador/treinos" },
        { nome: "Modelos de avaliação", para: "Define o que medir numa avaliação: medidas, fotos e cardio.", como: ["Crie um modelo e use quando for avaliar o aluno."], rota: "/treinador/modelos" },
        { nome: "Aula ao vivo", para: "Treino e cardio em grupo, com o bracelete de cada aluno.", como: ["Abra a aula, os alunos entram e aparecem na tela.", "Use o telão para mostrar a turma em outra tela. No celular, em pé ou deitado, ele cabe inteiro na tela, sem rolar: cada aluno mostra a frequência cardíaca e a meta da aula em números grandes.", "O bracelete conecta pelo Bluefy (iPhone), Chrome (Android) ou computador."], rota: "/treinador/cardio" },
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
        { nome: "Recado em vídeo", para: "Grave um recado e envie para um aluno ou para todos.", como: ["O recado aparece no início do aluno."], rota: "/treinador/recados" },
        { nome: "Relatório do período", para: "Um resultado pronto para compartilhar (imagem).", como: ["Abra, escolha o resultado e gere a imagem para compartilhar."], rota: "/treinador/publicar-relatorio" },
        { nome: "Avisos e automações", para: "Lembretes, check-ins e resumos que já saem sozinhos, com o padrão ligado.", como: ["Desligue ou ajuste cada aviso.", "Você também pode abrir uma exceção só para um aluno."], rota: "/treinador/automacoes" },
      ],
    },
    {
      id: "mais-conta",
      titulo: "Mais: automações, conta e ajuda",
      resumo: "O que funciona sozinho e seus dados",
      itens: [
        { nome: "Avisos e automações", para: "Lembretes, check-ins e resumos que já saem sozinhos, com o padrão ligado.", como: ["Desligue ou ajuste cada aviso.", "Você também pode abrir uma exceção só para um aluno."], rota: "/treinador/automacoes" },
        { nome: "Perfil e plano", para: "Seus dados, a marca (cor e logo) e a assinatura.", como: ["Em Meu painel, escolha o que aparece na tela Hoje."], rota: "/treinador/perfil" },
        { nome: "Tutorial", para: "Esta página.", como: ["Use a busca para achar um assunto."] },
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
        { nome: "Início", para: "A marca do seu personal, a sua semana e o que ele deixou para você.", como: ["O sino, no alto, abre os avisos do seu personal."], rota: "/aluno" },
        { nome: "Treino", para: "O treino de hoje, para fazer no celular.", como: ["Toque em Começar para abrir a sessão."], rota: "/aluno/treino" },
        { nome: "Evolução", para: "Seu progresso: corpo, cargas, avaliações e conquistas.", como: ["Use as abas no alto da tela."], rota: "/aluno/avaliacao" },
        { nome: "Conta", para: "Seus dados, notificações, combinados, pagamentos e privacidade.", como: ["Aqui também fica este tutorial."], rota: "/aluno/perfil" },
        { nome: "Botão + (ações rápidas)", para: "Atalhos do que você faz toda hora.", como: ["Cheguei, Começar treino, Check-in, Já paguei, Agenda, Avaliação, Enviar fotos, Vídeo para correção, Falar com meu personal e Treino ao vivo."] },
      ],
    },
    {
      id: "inicio",
      titulo: "Início",
      resumo: "O que aparece na sua tela inicial",
      itens: [
        { nome: "Sua semana", para: "Uma barrinha por treino da sua meta, preenchida conforme você treina.", como: ["Treinou, preencheu."] },
        { nome: "Avaliação pedida", para: "Quando seu personal pede uma avaliação, ela aparece aqui até você registrar.", como: ["Toque para registrar. Leva uns 2 minutos."], rota: "/aluno/avaliacao?aba=avaliacoes" },
        { nome: "Próximos eventos", para: "Os eventos que seu personal marcou: corrida, workshop, confraternização.", como: ["Toque para ver o dia, o local e o que levar.", "Se o evento tem vagas, toque em Quero participar. Se estiver cheio, entre na lista de espera: quando alguém desistir, você é confirmado e recebe um aviso.", "Eles também aparecem na Agenda."], rota: "/aluno/agenda" },
        { nome: "Recados e destaques", para: "Vídeos e avisos que seu personal fixou para você.", como: ["O recado em vídeo mais recente aparece sozinho."] },
        { nome: "Avisos (sino)", para: "Tudo que seu personal enviou: lembretes, cobranças, avisos.", como: ["Ative as notificações em Conta para receber no celular."], rota: "/aluno/avisos" },
      ],
    },
    {
      id: "treino",
      titulo: "Treino",
      resumo: "Fazer o treino, bracelete e vídeo",
      itens: [
        { nome: "Treino de hoje", para: "Os exercícios do dia, com séries, repetições e descanso.", como: ["Toque em Começar, marque cada série e informe a carga.", "No fim, conte como foi o esforço."], rota: "/aluno/treino" },
        { nome: "Bracelete de batimento (opcional)", para: "Veja batimento, zona e calorias durante o treino.", como: ["Conecte antes de começar ou na tela do exercício.", "No Cardio, toque em Tela cheia para ver o batimento em tamanho grande, sem rolar, com a tela sempre acesa.", "Precisa abrir o app pelo Bluefy (iPhone), pelo Chrome (Android) ou pelo computador.", "Sem bracelete, o treino funciona normalmente."] },
        { nome: "Vídeo para correção", para: "Grave a técnica de um exercício e envie para o seu personal corrigir.", como: ["Na sessão, use a opção de gravar.", "A resposta chega nos seus avisos."] },
        { nome: "Treino ao vivo", para: "Aulas em grupo do seu personal.", como: ["Quando ele abre uma aula, você entra e conecta o bracelete.", "Você aparece na tela da turma."], rota: "/aluno/cardio" },
      ],
    },
    {
      id: "evolucao",
      titulo: "Evolução",
      resumo: "Progresso, corpo, treinos, avaliações e conquistas",
      itens: [
        { nome: "Progresso", para: "O resumo da sua evolução.", como: ["Fotos e números do seu progresso."], rota: "/aluno/avaliacao" },
        { nome: "Corpo", para: "Peso e medidas ao longo do tempo.", como: ["Os dados vêm das avaliações."], rota: "/aluno/avaliacao?aba=corpo" },
        { nome: "Treinos", para: "A carga de cada exercício ao longo do tempo.", como: ["Veja se está subindo."], rota: "/aluno/avaliacao?aba=treinos" },
        { nome: "Avaliações", para: "Você registra as suas e o personal comenta.", como: ["Toque em registrar e preencha medidas e fotos."], rota: "/aluno/avaliacao?aba=avaliacoes" },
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
        { nome: "Notificações", para: "Receba lembretes e avisos no celular.", como: ["Toque em Ativar e permita no aparelho."], rota: "/aluno/perfil" },
        { nome: "Combinados", para: "As regras que você e seu personal combinaram.", como: ["Leia e toque em Li e concordo."] },
        { nome: "Privacidade", para: "Seus dados de saúde e fotos são vistos só pelo seu personal.", como: ["Você pode baixar tudo o que guardamos ou excluir a conta."], rota: "/aluno/perfil" },
        { nome: "Instalar o app", para: "Dá para colocar o app na tela inicial do celular.", como: ["Use o convite de instalação que aparece em Conta."] },
      ],
    },
  ],
};
