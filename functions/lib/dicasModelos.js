// Biblioteca de sugestões prontas de dicas (além das que ficam em lib/dicas.js). O personal adiciona uma a uma ou todas de
// um assunto, e depois edita à vontade. Textos gerais e seguros: nada de prescrição individual, dieta ou suplemento.
// Formato: [chave, assunto, título (até 80), texto (até 600), níveis, objetivos]; níveis/objetivos vazios = vale para todos.

const T = [
  // ---- Treino ----
  ['trn-ritmo', 'treino', 'Controle a descida', 'Na maioria dos exercícios, desça a carga em 2 a 3 segundos e suba com firmeza. Controlar o movimento trabalha melhor o músculo e poupa as articulações.'],
  ['trn-respirar', 'treino', 'Respire junto com o movimento', 'Solte o ar no esforço (quando você empurra ou puxa) e puxe o ar na volta. Segurar a respiração por muito tempo faz a pressão subir e você perde força.'],
  ['trn-conexao', 'treino', 'Sinta o músculo trabalhando', 'Antes de aumentar a carga, tente sentir o músculo certo fazendo o trabalho. Reduza um pouco o peso e foque em onde deve queimar: o resultado costuma ser melhor.', ['iniciante', 'intermediario']],
  ['trn-reps-reserva', 'treino', 'Termine com uma ou duas repetições sobrando', 'Na maior parte das séries, pare quando sentir que ainda dava para fazer mais uma ou duas com boa técnica. Treinar sempre até a falha cansa demais e atrapalha o resto da semana.', ['intermediario', 'avancado']],
  ['trn-anotar', 'treino', 'Registre suas cargas', 'Anote a carga e as repetições no app em cada série. É assim que a gente enxerga se você está evoluindo e sabe a hora certa de subir o peso.'],
  ['trn-ordem', 'treino', 'Siga a ordem da ficha', 'A ordem foi pensada: os exercícios mais exigentes vêm primeiro, quando você está descansado. Se o aparelho estiver ocupado, faça outro da ficha e volte depois.'],
  ['trn-unilateral', 'treino', 'Capriche no lado mais fraco', 'Quando um lado é mais fraco, comece sempre por ele e faça no outro só o mesmo número de repetições. Aos poucos a diferença diminui.', ['intermediario', 'avancado']],
  ['trn-amplitude', 'treino', 'Use a amplitude completa', 'Fazer o movimento completo, dentro do que seu corpo permite com conforto, desenvolve mais força e flexibilidade do que meias repetições com muita carga.'],
  ['trn-postura', 'treino', 'Postura antes de tudo', 'Peito aberto, abdômen firme e olhar à frente. Uma postura estável protege a coluna e deixa a força chegar onde precisa.'],
  ['trn-celular', 'treino', 'Celular longe no descanso', 'Use o descanso entre as séries para respirar e se preparar para a próxima, não para rolar a tela. Treino com foco rende mais em menos tempo.'],
  ['trn-final', 'treino', 'Termine desacelerando', 'Dois a cinco minutos de caminhada leve ou alongamento depois do treino ajudam o corpo a voltar ao ritmo normal e a relaxar.'],
  ['trn-peso-corpo', 'treino', 'Sem academia, sem desculpa', 'Agachamento, flexão, prancha e afundo com o peso do corpo mantêm o hábito em viagens e dias corridos. Faça 3 rodadas e siga o resto do dia.'],

  // ---- Alimentação ----
  ['ali-prato', 'alimentacao', 'Monte seu prato com cor e proteína', 'Uma regra simples: metade do prato com legumes e verduras, um quarto com proteína e um quarto com carboidrato. É um bom ponto de partida; ajustes finos ficam com seu nutricionista.'],
  ['ali-pos', 'alimentacao', 'Depois do treino, comida de verdade', 'Uma refeição com proteína e carboidrato nas horas seguintes ao treino ajuda a recuperar. Não precisa ser sofisticado: arroz, feijão e um ovo já resolvem.'],
  ['ali-planejar', 'alimentacao', 'Planeje a semana, não só o dia', 'Reserve meia hora no fim de semana para decidir o que vai comer e deixar o básico pronto. Quando a comida boa está à mão, a escolha fica fácil.'],
  ['ali-mercado', 'alimentacao', 'Faça compras sem fome', 'Ir ao mercado com fome aumenta a chance de levar ultraprocessados. Vá depois de comer e com uma lista na mão.'],
  ['ali-fibras', 'alimentacao', 'Fibras ajudam a saciedade', 'Frutas com casca, verduras, legumes, feijões e aveia deixam você satisfeito por mais tempo e ajudam o intestino. Aumente aos poucos e beba água.'],
  ['ali-devagar', 'alimentacao', 'Coma devagar', 'O corpo leva cerca de 20 minutos para avisar que está satisfeito. Mastigue bem, descanse o talher entre as garfadas e evite comer na frente da tela.'],
  ['ali-liquidas', 'alimentacao', 'Cuidado com as calorias que você bebe', 'Refrigerante, suco adoçado e bebida alcoólica somam muita energia sem dar saciedade. Troque por água, água com gás, chá ou café sem açúcar quando puder.', [], ['emagrecimento', 'saude']],
  ['ali-sem-vilao', 'alimentacao', 'Nenhum alimento é vilão', 'Um pedaço de bolo no aniversário não estraga nada. O que pesa é o que você faz na maior parte dos dias. Aproveite sem culpa e volte ao normal na refeição seguinte.'],
  ['ali-proteina-barata', 'alimentacao', 'Proteína barata e fácil', 'Ovos, feijão com arroz, sardinha, frango, iogurte natural e queijo branco são opções acessíveis para completar a proteína do dia sem gastar muito.', [], ['hipertrofia', 'emagrecimento']],
  ['ali-fome', 'alimentacao', 'Fome ou vontade de comer?', 'Antes de beliscar, tome um copo de água e espere alguns minutos. Se a fome continuar, coma sem culpa; se passou, era hábito ou tédio.'],
  ['ali-fora', 'alimentacao', 'Comer fora também dá', 'No restaurante, comece pela salada ou pelos legumes, escolha uma proteína grelhada ou assada e coma com calma. Não precisa abrir mão da vida social.'],
  ['ali-sal', 'alimentacao', 'Menos sal, mais tempero', 'Ervas, alho, limão e especiarias dão sabor sem pesar no sal. Com o tempo o paladar se adapta e a comida fica saborosa do mesmo jeito.', [], ['saude']],

  // ---- Recuperação ----
  ['rec-dia-ativo', 'recuperacao', 'Dia de descanso é dia ativo', 'Nos dias sem treino, caminhe, brinque, alongue. Ficar parado o dia todo não acelera a recuperação; movimento leve ajuda o corpo a se recompor.'],
  ['rec-dor-tardia', 'recuperacao', 'Dolorido no dia seguinte? Em geral é normal', 'Dor muscular leve a moderada, de 24 a 48 horas depois do treino, é comum, principalmente com exercício novo. Se for forte, aguda ou na articulação, me avise.', ['iniciante']],
  ['rec-banho', 'recuperacao', 'Desacelere antes de dormir', 'Banho morno, luz baixa e alguns minutos de respiração lenta ajudam o corpo a desligar e melhoram a qualidade do sono.'],
  ['rec-cochilo', 'recuperacao', 'Cochilo curto ajuda', 'Se der, um cochilo de 15 a 20 minutos à tarde recupera a disposição sem atrapalhar o sono da noite. Evite passar de 30 minutos.'],
  ['rec-soltar', 'recuperacao', 'Solte o corpo à noite', 'Cinco minutos de alongamento leve ou de rolo de massagem à noite aliviam a rigidez depois de um dia de treino pesado.'],
  ['rec-semana-pesada', 'recuperacao', 'Semana pesada fora da academia? Avise', 'Trabalho, estudo e problemas em casa também cansam o corpo. Se você está esgotado, me conte: eu ajusto o treino para ele ajudar em vez de pesar.'],
  ['rec-cafeina', 'recuperacao', 'Café tarde demais atrapalha', 'A cafeína fica no corpo por muitas horas. Se você dorme mal, evite café, energético e pré-treino nas 6 horas antes de deitar.'],
  ['rec-reposicao', 'recuperacao', 'Reponha líquidos depois do treino', 'Quanto mais você suou, mais importante é beber água depois. Em treinos longos ou no calor, uma refeição com um pouco de sal também ajuda.'],
  ['rec-calor', 'recuperacao', 'Treino no calor pede cuidado', 'Em dias muito quentes, beba mais água, use roupa leve e diminua o ritmo se sentir tontura, enjoo ou palpitação. Se piorar, pare e procure ajuda.'],

  // ---- Motivação ----
  ['mot-porque', 'motivacao', 'Lembre o seu porquê', 'Quando bater a preguiça, releia o motivo que fez você começar. Escreva em uma frase e deixe visível no celular ou no espelho.'],
  ['mot-comparar', 'motivacao', 'Compare-se com você mesmo', 'O único comparativo justo é com a sua versão de semanas atrás. Veja suas cargas, medidas e fotos no app: o progresso costuma ser maior do que parece.'],
  ['mot-pequenas', 'motivacao', 'Celebre as pequenas vitórias', 'Fechar uma semana inteira, subir uma carga, dormir melhor: tudo conta. Reconhecer o avanço mantém a motivação viva.'],
  ['mot-plato', 'motivacao', 'Platô faz parte', 'Todo mundo passa por semanas em que parece que nada muda. É normal: o corpo se adapta. Me conte e eu ajusto o treino.', ['intermediario', 'avancado']],
  ['mot-parceiro', 'motivacao', 'Treine com alguém', 'Combinar o treino com um amigo ou colega cria compromisso e deixa tudo mais leve. Você falta menos e se diverte mais.'],
  ['mot-musica', 'motivacao', 'Monte a sua playlist', 'Música de que você gosta melhora o humor e o esforço percebido. Faça uma lista só para o treino.'],
  ['mot-recomeco', 'motivacao', 'Faltou uma semana? Recomece sem culpa', 'Parar uma semana não desfaz o que você construiu. Volte no treino seguinte, mais leve se precisar, e siga. Aqui ninguém cobra perfeição.'],
  ['mot-identidade', 'motivacao', 'Você não está tentando, está treinando', 'Quem treina com regularidade já é uma pessoa que treina. Pense no treino como parte de quem você é, não como uma tarefa extra.'],
  ['mot-meta', 'motivacao', 'Metas pequenas, passos claros', 'Em vez de "ficar em forma", escolha algo medível para as próximas 4 semanas: treinar 3 vezes por semana, caminhar 20 minutos, beber 2 litros de água.'],
  ['mot-antes', 'motivacao', 'Registre o ponto de partida', 'Guarde medidas e fotos no começo. Daqui a algumas semanas, são elas que vão mostrar o que a memória esquece.', ['iniciante']],

  // ---- Saúde ----
  ['sau-levantar', 'saude', 'Levante a cada hora', 'Quem passa o dia sentado deve se levantar, caminhar um pouco e se alongar a cada 50 a 60 minutos. Isso alivia coluna e quadril.'],
  ['sau-medico', 'saude', 'Exames em dia', 'Faça check-up com seu médico com regularidade, principalmente se tem pressão alta, diabetes ou histórico na família. Me avise sobre qualquer novidade.'],
  ['sau-sinais', 'saude', 'Sinais para parar o treino', 'Dor no peito, falta de ar fora do normal, tontura forte, palpitação ou dor aguda: pare e procure atendimento. Depois me conte.'],
  ['sau-dor', 'saude', 'Dor que não passa merece avaliação', 'Se uma dor dura mais de uma semana ou volta toda vez que você faz certo movimento, me avise e procure um profissional. Eu adapto o treino.'],
  ['sau-sol', 'saude', 'Um pouco de sol faz bem', 'Caminhar ao ar livre pela manhã ajuda o humor, o sono e a vitamina D. Use protetor solar nos horários de sol forte.'],
  ['sau-alcool', 'saude', 'Álcool e treino não combinam', 'O álcool atrapalha o sono, a recuperação e a hidratação. Se for beber, faça com moderação, com água ao lado e longe da véspera de um treino importante.'],
  ['sau-mental', 'saude', 'Saúde mental também conta', 'Treinar melhora o humor e a ansiedade, mas não substitui ajuda profissional. Se você está mal há vários dias, procure um psicólogo ou um médico.'],
  ['sau-ergonomia', 'saude', 'Ajuste sua cadeira e a tela', 'Pés no chão, costas apoiadas e a tela na altura dos olhos reduzem a dor no pescoço e nas costas ao longo do dia.'],

  // ---- Rotina ----
  ['rot-horario', 'rotina', 'Escolha um horário fixo', 'Treinar no mesmo horário cria hábito. Escolha o momento do dia em que você tem mais chance de cumprir e proteja esse compromisso como uma reunião.'],
  ['rot-roupa', 'rotina', 'Deixe a roupa separada', 'Separe o tênis e a roupa de treino na noite anterior. Menos decisões de manhã, mais chance de ir.'],
  ['rot-agenda', 'rotina', 'Coloque o treino na agenda', 'Marque os treinos no calendário do celular com lembrete. O que está na agenda tem muito mais chance de acontecer.'],
  ['rot-garrafa', 'rotina', 'Deixe a garrafa de água à vista', 'Encha a garrafa pela manhã e leve com você. Ver a água lembra de beber ao longo do dia.'],
  ['rot-dormir', 'rotina', 'Horário de dormir também é compromisso', 'Defina uma hora para ir à cama e um alarme para começar a desacelerar uma hora antes. Quem dorme bem treina melhor.'],
  ['rot-viagem', 'rotina', 'Viajando? Mantenha o mínimo', 'Em viagem, caminhe bastante e faça um treino curto com o peso do corpo no quarto. Manter o hábito importa mais do que manter o volume.'],
  ['rot-domingo', 'rotina', 'Planeje a semana no domingo', 'Dedique alguns minutos no domingo para olhar a semana: quando vai treinar, o que vai comer e quando vai dormir mais cedo.'],
  ['rot-corrida', 'rotina', 'Treino curto em dia corrido', 'Em semanas apertadas, 20 a 30 minutos já fazem diferença. Peça uma versão reduzida do treino para esses dias.'],
  ['rot-lembrete', 'rotina', 'Use os lembretes do app', 'Ative as notificações para receber o lembrete de treino e o check-in. Um toque no aviso já abre o que você precisa.'],
  ['rot-manha', 'rotina', 'Comece o dia com um passo simples', 'Beba um copo de água, abra a janela e alongue por um minuto. Pequenos rituais de manhã dão o tom do resto do dia.'],
  ['rot-pausas', 'rotina', 'Pausas durante o expediente', 'A cada hora, levante, beba água e alongue o pescoço e o quadril. São dois minutos que aliviam o corpo e a cabeça.'],
  ['rot-familia', 'rotina', 'Envolva quem mora com você', 'Conte para a família ou os amigos o que você está fazendo e peça apoio. Quando todos sabem do seu compromisso, fica mais fácil cumprir.'],
  ['rot-fim-semana', 'rotina', 'Fim de semana também conta', 'Uma caminhada longa, um passeio de bicicleta ou uma brincadeira com as crianças somam movimento sem parecer treino.'],

  // ---- Comportamento ----
  ['cmp-repeticao', 'comportamento', 'Hábito se constrói repetindo', 'No começo exige esforço; com a repetição vira automático. Não dependa da motivação do dia: faça o básico e a rotina carrega você.'],
  ['cmp-gatilho', 'comportamento', 'Amarre o hábito novo a um antigo', 'Escovou os dentes? Faça 5 agachamentos. Tomou café? Beba um copo de água. Ligar o novo a algo que você já faz facilita a repetição.'],
  ['cmp-tudo-nada', 'comportamento', 'Fuja do tudo ou nada', 'Errou na alimentação ou faltou ao treino? Não jogue o dia fora. Faça a próxima escolha boa e siga: um tropeço não é uma queda.'],
  ['cmp-ambiente', 'comportamento', 'Arrume o ambiente a seu favor', 'Deixe frutas à vista e doces guardados. O que está mais à mão é o que você acaba escolhendo.'],
  ['cmp-conversa', 'comportamento', 'Escolha treinar, não "ter que" treinar', 'Trocar "eu preciso treinar" por "eu escolho treinar" muda a relação com o hábito. Falar com você de forma gentil e firme sustenta a rotina por mais tempo.'],
  ['cmp-dois-min', 'comportamento', 'A regra dos dois minutos', 'Sem vontade? Comprometa-se com só dois minutos: calce o tênis e comece o aquecimento. Quase sempre você continua.'],
  ['cmp-medir', 'comportamento', 'O que é medido melhora', 'Registrar treino, água e sono mostra o que funciona e o que falta ajustar. O app faz isso em poucos toques.'],
  ['cmp-errar', 'comportamento', 'Errar faz parte do processo', 'Ninguém acerta tudo. Quando algo sair do plano, olhe com curiosidade: o que aconteceu e o que dá para ajustar? Sem julgamento.'],
  ['cmp-tempo', 'comportamento', 'Resultado leva tempo', 'Mudanças reais aparecem em semanas e meses, não em dias. Quem insiste vira o jogo; quem busca atalho costuma desistir.'],
  ['cmp-redes', 'comportamento', 'Cuidado com as comparações nas redes', 'O que aparece nas redes é uma pequena parte, quase sempre editada. Seu corpo, sua rotina e seu ritmo são só seus.'],
  ['cmp-falar', 'comportamento', 'Fale comigo', 'Dor, cansaço, dúvida ou falta de tempo: me conte. Eu só consigo ajustar o que eu sei, e pedir ajuda cedo evita que você desista.'],
  ['cmp-premio', 'comportamento', 'Recompensa que não atrapalha', 'Combine prêmios por metas cumpridas que não sejam comida: uma roupa de treino nova, um passeio, um filme. Reforça o hábito sem atrapalhar o plano.'],

  // ---- Cardio ----
  ['car-conversa', 'cardio', 'O teste da conversa', 'No cardio leve, você deve conseguir falar frases curtas sem ficar sem ar. Se não consegue, diminua um pouco o ritmo.'],
  ['car-intervalado', 'cardio', 'Intervalos rendem em pouco tempo', 'Alternar minutos mais fortes com minutos leves melhora o condicionamento em sessões curtas. Comece com poucos blocos e evolua aos poucos.', ['intermediario', 'avancado'], ['condicionamento', 'emagrecimento']],
  ['car-caminhada', 'cardio', 'Caminhada também é cardio', 'Uma caminhada rápida de 30 minutos, na maioria dos dias, já melhora coração, humor e sono. Comece por onde der.', ['iniciante']],
  ['car-aquecer', 'cardio', 'Comece o cardio devagar', 'Os primeiros 5 minutos servem para o coração e a respiração subirem aos poucos. Só depois aumente o ritmo.'],
  ['car-desacelerar', 'cardio', 'Desacelere no final', 'Termine com 3 a 5 minutos mais leves antes de parar. A frequência cardíaca volta ao normal de forma gradual e você se sente melhor.'],
  ['car-tenis', 'cardio', 'Tênis certo evita dor', 'Corre ou caminha muito? Um tênis adequado, trocado a cada 600 a 800 km, poupa joelhos e tornozelos.'],
  ['car-baixo-impacto', 'cardio', 'Alternativas de baixo impacto', 'Bicicleta, natação e elíptico trabalham o coração com menos impacto nas articulações. Ótimas se você tem dor no joelho ou está voltando de uma pausa.'],
  ['car-frequencia', 'cardio', 'No cardio, frequência vence distância', 'Três sessões moderadas na semana valem mais do que uma sessão enorme no fim de semana. Faça o que você consegue repetir.'],
];

const MODELOS_EXTRA = T.map(([chave, categoria, titulo, corpo, niveis = [], objetivos = []]) => ({ chave, categoria, niveis, objetivos, titulo, corpo }));

module.exports = { MODELOS_EXTRA };
