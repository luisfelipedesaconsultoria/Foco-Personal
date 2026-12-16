# Novos modelos de treino e base de cada um

Esta lista acompanha a ampliação da biblioteca (catálogo versão 8). Cada modelo novo nasce de um método com uso consolidado
na prática e na literatura. **As referências abaixo são de memória e precisam ser conferidas por você antes de qualquer uso comercial.**

## Como os modelos entram no sistema

- São gerados no código (`functions/lib/catalogo/programas-musculacao.js` e `programas-extras.js`) e sincronizados com o banco na
  primeira abertura da biblioteca depois da nova versão. Não há SQL novo.
- Todos usam os mesmos objetivos, níveis e a mesma estrutura de dias e séries dos modelos anteriores. Por isso entram sozinhos na
  periodização automática e na manual, no assistente de métodos avançados e na troca de exercícios.
- No assistente de periodização há agora o filtro opcional **Foco do treino** (feminino, glúteos, abdômen, peitoral, costas,
  implementos, Hyrox, endurance). O foco escolhido sobe na lista os modelos que combinam; para aluna, os modelos femininos ganham
  um pequeno impulso. O personal decide: sem foco escolhido, tudo funciona como antes.

## Modelos por foco (cada objetivo e nível ganhou 4 modelos: de 12 para 16)

| Modelo | Ideia | Base (conferir) |
|---|---|---|
| Feminino: corpo todo com ênfase em glúteos (3x) | Mais volume para glúteos e pernas, superiores em volume moderado | Contreras e cols. (hip thrust ativa mais o glúteo máximo que o agachamento); Schoenfeld (volume semanal por músculo) |
| Feminino: glúteos e pernas em 3 dias, superiores em 1 (4x) | Prioriza músculo-alvo com frequência de 2 a 3 vezes por semana | Schoenfeld, Ogborn e Krieger 2016 (frequência de 2x ou mais por semana é melhor que 1x para hipertrofia) |
| Glúteos em foco (5x) e Glúteos em casa com elástico (3x) | Variações de hip thrust, abdução, ponte e dobradiça de quadril; versão sem equipamento | Contreras 2015 e 2016; Neto e cols. 2020 sobre hip thrust e ponte |
| Abdômen e core em foco (3x) | Flexão de tronco, antirrotação (Pallof), pranchas e dobradiça, junto de pernas e costas | McGill (estabilidade do core); não existe queima de gordura localizada (Vispute 2011): o texto do modelo diz isso ao aluno |
| Peitoral em foco (4x) e Costas em foco (4x) | Dois treinos por semana do músculo, um pesado e um de volume | Schoenfeld 2016 (frequência); Krieger 2010 (múltiplas séries) |
| PHUL (4x) e PHAT (5x) | Dias pesados (poucas repetições) e dias de volume, superior e inferior | Método PHUL (Brandon Campbell) e PHAT (Layne Norton): são populares, mas pouco estudados como pacote; a base está nos princípios (frequência, força e volume) |
| Corpo todo em alta frequência (4x) | Cada músculo mais de 2 vezes por semana com pouco volume por treino | Schoenfeld 2016; Ralston 2018 (volume semanal importa mais que a divisão) |
| Funcional com implementos (3x) e Suspensão e elástico (3x) | Kettlebell, sandbag, medicine ball, corda naval, TRX | Falatic 2015 e Lake e Lauder 2012 (kettlebell: força e potência); Calatayud 2015 (elástico equivale a pesos livres em ativação) |
| Preparação para Hyrox (4x) | 8 estações separadas por corridas de 1 km: ergômetros, trenó, burpee, carregadas, avanços, wall ball | Formato oficial da prova; Berry 2021 sobre treino concorrente; os pesos ficam livres para o personal definir |
| Endurance: base aeróbica e força (3x) | Zona 2, ritmo e treino longo mais força 2 vezes por semana | Seiler 2010 (distribuição de intensidade); Rønnestad e Mujika 2014 (força melhora a economia) |

## Modelos novos nas modalidades (de 4 para 6 por nível; musculação e corrida, de 2 para 3)

Futebol (feminino com prevenção de LCA estilo FIFA 11+, pelada, goleiro, prevenção 11+, pré-temporada intensiva, velocidade repetida),
corrida (5 km do zero, esteira, base de meia, economia de corrida, maratona, polarizado 80/20), calistenia (flexões, pernas, 10 barras,
pistol, planche, parada de mão), ciclismo (urbano, emagrecer, mountain bike, limiar, sweet spot, critério), natação (triathlon,
hidroginástica, quatro nados, triathlon olímpico, limiar, sprint) e lutas (introdução ao MMA, emagrecer, judô e grappling,
kickboxing com força, semana de luta, força para grappling).

Referências de apoio: Soligard 2008 e Silvers-Granelli 2015 (FIFA 11+); Blagrove 2018 (força e economia de corrida); Seiler 2010
(polarizado); Rønnestad 2014 (força para ciclistas).

## Exercícios novos

107 exercícios no catálogo (lote 4): variações de supino, remada, ombros, braços, pernas, posteriores, glúteos e core; implementos
(sandbag, kettlebell, medicine ball, landmine, TRX, trenó, corda naval); estações do Hyrox em distância; endurance (tempo run,
progressivo, regenerativo, zona 2, rucking, subidas). Cada um tem explicação, equipamento e vídeo curto escolhido pela mesma linha de
busca do YouTube usada antes (`scripts/buscar-videos.mjs`).
