// Catálogo da prescrição de corrida para o personal: cada estímulo, modelo de periodização e filtro, com o "por quê" em linguagem simples
// e a fonte. Os ids são os do servidor (functions/lib/corrida-estimulos.js); um teste confere que não se separam.
// Os textos explicam a lógica do treino e o que a pesquisa mostra; nada aqui substitui o olhar do personal sobre o aluno.

export const FAMILIAS = [
  { id: "base", nome: "Base e longão" },
  { id: "ritmo", nome: "Ritmo e limiar" },
  { id: "velocidade", nome: "Velocidade e VO2" },
  { id: "forca", nome: "Força e técnica" },
];

// nucleo: não dá para desligar (todo plano de corrida tem rodagem leve e longão).
export const ESTIMULOS = [
  { id: "leve", familia: "base", nome: "Rodagem leve", nucleo: true, resumo: "Corrida confortável (Z2), a base de tudo.",
    porque: "É onde ficam cerca de 80% do volume dos corredores bem-sucedidos: constrói capilares, mitocôndrias e resistência com pouco custo de recuperação, e deixa o aluno inteiro para os treinos fortes.", fonte: "Seiler (2010), Int J Sports Physiol Perform; Esteve-Lanao et al. (2007)" },
  { id: "recuperacao", familia: "base", nome: "Recuperação", resumo: "Trote bem curto no dia seguinte a um treino forte (Z1).",
    porque: "Aumenta o fluxo de sangue nas pernas sem somar fadiga. Serve também para chegar a 5 ou 6 dias de corrida sem sobrecarregar: corre-se mais vezes, mas cada vez menos.", fonte: "Pfitzinger e Douglas, Advanced Marathoning; Daniels, Daniels' Running Formula" },
  { id: "longao", familia: "base", nome: "Longão", nucleo: true, resumo: "O treino mais longo da semana, em Z2.",
    porque: "Treina o corpo para o tempo de prova: gasta o glicogênio, ensina a usar gordura como combustível e fortalece tendões e ossos. Limite usado: no máximo cerca de 25 a 30% do volume da semana e 2h30 para a maioria.", fonte: "Daniels, Daniels' Running Formula; Pfitzinger e Douglas, Advanced Marathoning" },
  { id: "longao_progressivo", familia: "base", nome: "Longão progressivo", resumo: "Termina os últimos km mais forte, com as pernas cansadas.",
    porque: "Treina a parte mais difícil da prova: manter o ritmo com a fadiga já instalada. Usado só na fase específica e nunca em semana de alívio, porque custa mais caro para recuperar que o longão comum.", fonte: "Prática de Pfitzinger e Magness (The Science of Running, 2014)" },
  { id: "longao_parcelado", familia: "base", nome: "Longão parcelado", resumo: "O longão dividido em dois dias seguidos (maratona e ultra).",
    porque: "Dá o tempo de pé de uma prova muito longa sem o impacto de uma única sessão enorme: o segundo dia começa com as pernas cansadas, como na prova. É prática comum entre treinadores de ultramaratona; não há ensaio clínico direto, então o personal decide caso a caso.", fonte: "Prática de treinadores de ultra e maratona" },
  { id: "limiar", familia: "ritmo", nome: "Tempo run (limiar)", resumo: "20 a 40 min contínuos em ritmo firme (Z4).",
    porque: "O limiar de lactato é a velocidade mais alta que o corpo sustenta com o lactato sob controle, e é um dos melhores previsores de desempenho em 10 km a maratona. Treinar nele empurra essa velocidade para cima. Limite: no máximo cerca de 10% do volume semanal.", fonte: "Daniels, Daniels' Running Formula; Faude et al. (2009), Sports Med" },
  { id: "cruise", familia: "ritmo", nome: "Limiar intervalado", resumo: "Blocos de limiar com 1 min de trote entre eles.",
    porque: "Dá o mesmo estímulo do tempo run com pausas curtas, o que acumula mais tempo no limiar com menos desgaste mental. Ótimo para variar o tempo run e para quem ainda não sustenta 30 minutos seguidos.", fonte: "Daniels, Daniels' Running Formula (cruise intervals)" },
  { id: "progressivo", familia: "ritmo", nome: "Corrida progressiva", resumo: "Começa leve e termina firme, em blocos.",
    porque: "Ensina a controlar o início e a acelerar com inteligência, que é a base de uma boa estratégia de prova. Custa menos que o tempo run, por isso é uma boa alternativa para quem está voltando ou é iniciante.", fonte: "Magness, The Science of Running (2014)" },
  { id: "moderado", familia: "ritmo", nome: "Ritmo moderado", resumo: "Contínuo em Z3, entre o leve e o limiar.",
    porque: "É a \"zona cinzenta\": mais forte que o leve, mais fácil que o limiar. Em excesso atrapalha a recuperação, mas em pequena dose constrói resistência para provas longas e é o estímulo central do modelo piramidal.", fonte: "Seiler e Tønnessen (2009), Sportscience; Muñoz et al. (2014), Int J Sports Physiol Perform" },
  { id: "ritmo", familia: "ritmo", nome: "Ritmo de prova", resumo: "Treino no ritmo exato que o aluno vai manter na prova.",
    porque: "O corpo e a cabeça aprendem o ritmo da prova, e o personal descobre se a meta é realista. Entra na fase específica e no polimento, onde mantém a intensidade enquanto o volume cai.", fonte: "Daniels, Daniels' Running Formula; Mujika e Padilla (2003), Med Sci Sports Exerc" },
  { id: "intervalado", familia: "velocidade", nome: "Intervalado (VO2máx)", resumo: "Repetições de 3 a 5 min em Z5 com pausa em trote.",
    porque: "Os intervalos longos mantêm o consumo de oxigênio perto do máximo por mais tempo do que uma corrida contínua forte, e é isso que eleva o VO2máx. Limite: até 8% do volume semanal ou 10 km, o que for menor.", fonte: "Billat (2001), Sports Med; Daniels, Daniels' Running Formula" },
  { id: "piramide", familia: "velocidade", nome: "Intervalado em pirâmide", resumo: "Tiros que sobem e descem (1-2-3-2-1 min).",
    porque: "Faz o mesmo trabalho do intervalado com menos monotonia, e os tiros mais curtos do começo e do fim deixam o treino mais gostoso. Boa troca para o intervalado quando o aluno enjoa de tiros iguais.", fonte: "Billat (2001), Sports Med (variação de intervalados)" },
  { id: "tiros", familia: "velocidade", nome: "Tiros curtos", resumo: "Repetições de 200 a 400 m, rápidas e relaxadas.",
    porque: "Melhoram a economia de corrida e a coordenação em velocidade, sem acumular muito ácido. Entram com volume pequeno (até cerca de 5% do volume semanal) e só depois de uma base de corrida; não são indicados com dor no joelho, canela ou tendão.", fonte: "Barnes e Kilding (2015), Sports Med; Daniels, Daniels' Running Formula (repetições)" },
  { id: "fartlek", familia: "velocidade", nome: "Fartlek", resumo: "Acelerações soltas dentro de uma corrida leve.",
    porque: "É a porta de entrada para a intensidade: o aluno acelera e recupera pela sensação, sem o peso do cronômetro. Funciona bem na base, para o iniciante e para quem precisa de variedade.", fonte: "Gösta Holmér (1930s); Åstrand e Rodahl, Textbook of Work Physiology" },
  { id: "subidas", familia: "forca", nome: "Subidas curtas", resumo: "6 a 10 subidas de 10 a 12 s, fortes, com volta caminhando.",
    porque: "Sprints curtos em subida recrutam muita força da perna com pouco impacto e pouca fadiga, e a pesquisa mostra ganho de economia de corrida. É a forma mais barata de ganhar força de corredor.", fonte: "Barnes et al. (2013), Int J Sports Physiol Perform; Lydiard e Gilmour, Running to the Top" },
  { id: "ladeira", familia: "forca", nome: "Ladeira (repetições longas)", resumo: "4 a 8 subidas de 2 min em Z4, descendo em trote.",
    porque: "Une força e resistência: a subida segura o impacto e obriga a trabalhar o limiar com a musculatura exigida. Foi a base do modelo de Lydiard antes dos tiros de velocidade.", fonte: "Lydiard e Gilmour, Running to the Top; Barnes et al. (2013)" },
  { id: "strides", familia: "forca", nome: "Educativos e estímulos", resumo: "4 a 6 acelerações de 15 a 20 s no fim da rodagem leve.",
    porque: "Soltam a passada e mantêm a técnica e o recrutamento rápido sem fazer o aluno \"treinar forte\". Entram no fim de rodagens leves a partir da fase de desenvolvimento.", fonte: "Saunders et al. (2004), Sports Med (economia de corrida)" },
];

// Modelos de periodização: o que a pesquisa diz e para quem serve (a ordem é a do seletor).
export const MODELOS = [
  { id: "classica", nome: "Clássica (linear)", resumo: "Base, depois qualidade, depois específico.", paraQuem: "A escolha segura para a maioria, principalmente iniciante e intermediário.",
    porque: "O volume e a intensidade sobem em ordem, e cada fase prepara a seguinte. É a lógica mais antiga e mais usada (Matveyev) e a que tem mais respaldo na prática: previsível, fácil de ajustar e de explicar ao aluno.", fonte: "Matveyev (1964); Bompa e Haff, Periodization (2018)" },
  { id: "lydiard", nome: "Lydiard", resumo: "Base aeróbia longa, subidas e só então a velocidade.", paraQuem: "Provas de 10 km a maratona, para quem tem tempo (14 semanas ou mais).",
    porque: "Primeiro muito volume leve para construir a base aeróbia; depois subidas para a força de corrida; só no fim a velocidade. Produziu campeões olímpicos e é o ancestral da maioria dos planos de maratona.", fonte: "Lydiard e Gilmour, Running to the Top" },
  { id: "blocos", nome: "Em blocos", resumo: "Acumulação, transmutação e realização, em ciclos curtos.", paraQuem: "Intermediário e avançado em provas curtas (5 a 21 km).",
    porque: "Em vez de treinar tudo ao mesmo tempo, concentra um estímulo por bloco de poucas semanas, o que deixa o corpo responder mais a cada um. A pesquisa mostra bons resultados em atletas de alto nível; para o amador funciona, mas exige mais atenção ao descanso.", fonte: "Issurin (2010), Sports Med" },
  { id: "reversa", nome: "Reversa", resumo: "Começa por intensidade e termina por volume.", paraQuem: "Quem já tem base e tem pouco tempo para a prova.",
    porque: "Inverte a ordem clássica: a intensidade vem primeiro, e o volume vai subindo depois. Útil para quem já corre e quer ganhar velocidade cedo. A evidência é limitada e vem da prática; para provas longas, a clássica costuma ser melhor.", fonte: "Bompa e Haff, Periodization (2018); evidência limitada" },
  { id: "ondulatoria", nome: "Ondulatória", resumo: "Semanas que alternam volume e intensidade.", paraQuem: "Quem treina 4 dias ou mais e enjoa de fases longas.",
    porque: "Alterna semanas de mais volume e de mais intensidade em vez de fases longas, o que varia o estímulo e dá constância ao aluno. As provas de que funciona vêm sobretudo da musculação (Rhea et al., 2002); na corrida é uma prática de treinadores.", fonte: "Rhea et al. (2002), J Strength Cond Res; prática de treinadores" },
];

// Os filtros do assistente, cada um com o "por quê". Os ids de `opcoes` são os valores que o servidor aceita.
export const FILTROS = {
  distribuicao: { titulo: "Distribuição da intensidade", porque: "Polarizado: cerca de 80% leve, quase nada moderado e 20% forte, o que mostrou os melhores resultados em corredores treinados. Piramidal: mais moderado, que funciona melhor em provas longas e para quem está construindo base. Para o amador, os dois funcionam: a diferença é pequena.", fonte: "Seiler (2010); Muñoz et al. (2014), Int J Sports Physiol Perform" },
  progressao: { titulo: "Quanto o volume sobe por semana", porque: "Em corredores iniciantes, subir a distância semanal em mais de 30% ao longo de duas semanas parece aumentar as lesões ligadas à distância (evidência exploratória, resultado no limite da significância); a regra dos 10% é uma referência prática, sem prova direta. 5% é o recomendado para iniciante, lesionado, 50+ e quem dorme pouco; 8% é o padrão; 10% é para quem já tem base.", fonte: "Nielsen et al. (2014), J Orthop Sports Phys Ther" },
  aliviar: { titulo: "Semana de alívio", porque: "A cada 3 ou 4 semanas o volume cai cerca de 25%. A adaptação ao treino acontece na recuperação, e uma semana leve evita o acúmulo de fadiga. 3 semanas para iniciante e quem tem 50 anos ou mais; 4 para os demais.", fonte: "Bompa e Haff, Periodization (2018); Pfitzinger e Douglas, Advanced Marathoning" },
  taper: { titulo: "Polimento antes da prova", porque: "Reduzir o volume em cerca de 40 a 60% nas últimas semanas, mantendo a intensidade, melhora o desempenho em torno de 3% em média (de 0,5 a 6%); a meta-análise aponta cerca de 2 semanas como o ponto ótimo. A duração por prova é regra do sistema: 1 semana para provas curtas, 2 para meia e 3 para maratona e ultra.", fonte: "Mujika e Padilla (2003); Bosquet et al. (2007), Med Sci Sports Exerc" },
  qualidades: { titulo: "Treinos fortes por semana", porque: "Dois treinos fortes por semana bastam para a grande maioria dos corredores amadores: o resto é leve. Mais do que isso aumenta o risco de lesão e de excesso de treino sem ganho proporcional.", fonte: "Seiler (2010); Daniels, Daniels' Running Formula" },
  dias: { titulo: "Dias de corrida", porque: "A frequência é o que mais pesa na adaptação do amador: quatro dias bem divididos rendem mais do que três dias pesados. Provas de maratona e ultra pedem pelo menos 4 dias.", fonte: "Pfitzinger e Douglas, Advanced Marathoning" },
  semanas: { titulo: "Duração do plano", porque: "De 8 a 30 semanas, para qualquer prova. Para 5 e 10 km, 8 a 12 semanas bastam; para meia, 12 a 16; para maratona, 16 a 24; ultra, 20 ou mais. Menos tempo que o ideal vira aviso de viabilidade.", fonte: "Daniels, Daniels' Running Formula; Pfitzinger e Douglas" },
};

// O que a literatura traz sobre as escolhas de entrada e de meta do plano (o personal vê o porquê de cada uma).
FILTROS.entrada = { titulo: "Como o aluno começa", porque: "Quem nunca correu, ou volta de uma pausa longa ou de lesão, começa alternando corrida e caminhada em etapas curtas: o tecido (tendão, osso, articulação) se adapta mais devagar que o fôlego, e carga que sobe rápido demais é um dos fatores ligados às lesões do corredor iniciante. Do zero, a etapa inicial vem do teste de Cooper e do que o aluno corre sem parar. Na volta de lesão, o plano sobe mais devagar, não tem treino forte nas primeiras semanas e pede liberação de médico ou fisioterapeuta.", fonte: "Nielsen et al. (2014), J Orthop Sports Phys Ther; Garber et al. (2011), ACSM, Med Sci Sports Exerc" };
FILTROS.ambicao = { titulo: "Ambição do plano", porque: "Define quanto do volume e do longão de referência da prova o plano persegue: conservador 85%, ideal 100%, ousado 110%. Para iniciante e para quem volta de lesão, o conservador chega inteiro à prova; o ousado só vale para quem já corre com folga e tem tempo de adaptação.", fonte: "Pfitzinger e Douglas, Advanced Marathoning; Daniels, Daniels' Running Formula" };
FILTROS.longao = { titulo: "Maior longão e volume de pico", porque: "O longão é o treino que prepara a prova: a referência vai de 9 a 16 km nos 5 km, de 13 a 22 km nos 10 km, de 19 a 28 km na meia e de 29 a 36 km na maratona, do iniciante ao avançado (no 10 km, passa da distância da prova porque a resistência pesa mais que a velocidade). Ele sobe em passos seguros (de 1 a 2,5 km por semana, conforme o nível) e cai em cerca de 25% nas semanas de alívio. Se você escolher um valor, o plano chega lá e o aviso de viabilidade diz se é arriscado para o prazo.", fonte: "Pfitzinger e Douglas, Advanced Marathoning; Daniels, Daniels' Running Formula" };
FILTROS.estagio = { titulo: "Etapa da corrida e caminhada", porque: "As etapas vão de 1 minuto correndo e 2 caminhando até 10 minutos correndo e 1 caminhando. O aluno só passa de etapa quando termina a anterior com a respiração sob controle. A etapa de partida vem do teste de Cooper e da anamnese; você pode começar em outra.", fonte: "Princípio de progressão gradual: Garber et al. (2011), ACSM, Med Sci Sports Exerc. As etapas em si são um protocolo do sistema." };

export const ORIGENS = [
  { id: "sugerido", nome: "Sugerido pelo sistema", resumo: "Monta tudo a partir da anamnese de corrida do aluno e explica cada escolha.", icone: "sugestao" },
  { id: "automatico", nome: "Automático", resumo: "Você escolhe a prova, as semanas e os dias; o sistema lê o aluno (anamnese, testes e corridas) e monta o resto, do nível ao longão.", icone: "raio" },
  { id: "manual", nome: "Manual", resumo: "Você escolhe o modelo, os estímulos e cada filtro, com o porquê de cada um.", icone: "ajustes" },
];

export const porId = (lista, id) => lista.find((x) => x.id === id) || null;

// Os treinos que o personal pode pôr no lugar de outro ao editar uma sessão (os mesmos de functions/lib/corrida-edicao.js).
export const TROCAVEIS = ["leve", "recuperacao", "longao", "longao_progressivo", "limiar", "cruise", "progressivo", "moderado", "intervalado", "piramide", "tiros", "fartlek", "subidas", "ladeira", "ritmo"];
// Treinos que não se trocam (a prova, o teste e os de véspera) e o 2º dia do longão.
export const FIXOS = ["prova", "teste", "ativacao", "shakeout", "caminhada_corrida"];
export const ehFixa = (s) => FIXOS.includes(s.tipo) || (s.tipo === "longao" && /dia 2/.test(s.nome || ""));
