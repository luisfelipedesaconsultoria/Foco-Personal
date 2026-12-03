-- Conteúdo inicial compartilhado: biblioteca de exercícios e modelos de treino
-- prontos, visíveis a todos os treinadores (treinador_id nulo + compartilhado).
-- Sem isso um treinador novo abre o app e encontra tudo vazio. Idempotente.
--
-- Também: meta semanal do aluno e cor da marca do treinador (personalização).

alter table alunos add column if not exists meta_semanal smallint not null default 3 check (meta_semanal between 1 and 7);
alter table treinadores add column if not exists marca_cor text;

-- Séries do modelo: n séries de r repetições, sem carga definida.
create or replace function pg_temp.serie(n int, r int) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('reps', r, 'carga', null, 'feita', false)) from generate_series(1, n)
$$;

-- ---------- Exercícios ----------
insert into exercicios (treinador_id, compartilhado, nome, categoria, grupo_muscular, explicacao)
select null, true, v.nome, v.categoria, v.grupo, v.dica
from (values
  ('Supino reto com barra', 'Força', 'Peito', 'Escápulas juntas e firmes no banco. Desça a barra até o meio do peito e empurre sem tirar o quadril.'),
  ('Supino reto com halteres', 'Força', 'Peito', 'Cotovelos a 45° do tronco. Desça até sentir o peito alongar e suba juntando os halteres sem bater.'),
  ('Supino inclinado com halteres', 'Força', 'Peito', 'Banco a 30°. Foque na parte de cima do peito e não deixe os ombros subirem em direção às orelhas.'),
  ('Crucifixo com halteres', 'Força', 'Peito', 'Cotovelos levemente flexionados e fixos. Abra até alongar o peito e feche como quem abraça uma árvore.'),
  ('Crossover na polia', 'Força', 'Peito', 'Tronco levemente inclinado. Feche os braços à frente do corpo apertando o peito no final.'),
  ('Flexão de braço', 'Força', 'Peito', 'Corpo em linha reta da cabeça aos pés. Desça até o peito quase tocar o chão. Apoie os joelhos se precisar.'),
  ('Puxada frontal', 'Força', 'Costas', 'Peito aberto. Puxe a barra até a altura do queixo levando os cotovelos para baixo e para trás.'),
  ('Remada curvada com barra', 'Força', 'Costas', 'Tronco inclinado e coluna neutra. Leve a barra ao umbigo e aperte as escápulas no final.'),
  ('Remada baixa na polia', 'Força', 'Costas', 'Sentado com o tronco firme. Puxe o triângulo ao abdômen sem balançar o corpo.'),
  ('Remada unilateral com halter', 'Força', 'Costas', 'Apoie uma mão no banco. Puxe o halter em direção ao quadril, com o cotovelo rente ao corpo.'),
  ('Barra fixa', 'Força', 'Costas', 'Comece com os braços estendidos. Suba até o queixo passar da barra sem balançar. Use elástico para ajudar.'),
  ('Levantamento terra romeno', 'Força', 'Posterior de coxa', 'Joelhos levemente flexionados, coluna reta. Empurre o quadril para trás e desça a barra rente às pernas.'),
  ('Desenvolvimento com halteres', 'Força', 'Ombros', 'Sentado, costas apoiadas. Empurre os halteres acima da cabeça sem arquear a lombar.'),
  ('Elevação lateral', 'Força', 'Ombros', 'Cotovelos levemente flexionados. Suba os halteres até a altura dos ombros, sem balançar o tronco.'),
  ('Elevação frontal', 'Força', 'Ombros', 'Suba o halter até a altura dos olhos com o braço quase reto. Desça devagar.'),
  ('Crucifixo inverso', 'Força', 'Ombros', 'Tronco inclinado. Abra os braços para os lados apertando a parte de trás dos ombros.'),
  ('Encolhimento com halteres', 'Força', 'Trapézio', 'Suba os ombros em direção às orelhas, segure um segundo e desça. Sem girar os ombros.'),
  ('Rosca direta com barra', 'Força', 'Bíceps', 'Cotovelos colados ao corpo. Suba a barra sem balançar e desça controlando.'),
  ('Rosca alternada com halteres', 'Força', 'Bíceps', 'Gire o punho para cima durante a subida. Alterne os braços sem usar impulso.'),
  ('Rosca martelo', 'Força', 'Bíceps', 'Pegada neutra (palmas de frente uma para a outra). Cotovelos fixos ao lado do corpo.'),
  ('Tríceps corda na polia', 'Força', 'Tríceps', 'Cotovelos fixos ao lado do corpo. Estenda os braços abrindo a corda no final.'),
  ('Tríceps testa', 'Força', 'Tríceps', 'Deitado, cotovelos apontando para o teto. Desça a barra até a testa e estenda sem abrir os cotovelos.'),
  ('Mergulho no banco', 'Força', 'Tríceps', 'Mãos no banco atrás do corpo. Desça até 90° nos cotovelos e empurre de volta.'),
  ('Agachamento livre', 'Força', 'Quadríceps', 'Pés na largura dos ombros. Quadril para trás e para baixo, joelhos alinhados com os pés, peito aberto.'),
  ('Agachamento com barra', 'Força', 'Quadríceps', 'Barra apoiada nas costas, abdômen firme. Desça até as coxas ficarem paralelas ao chão.'),
  ('Agachamento búlgaro', 'Força', 'Quadríceps', 'Pé de trás apoiado no banco. Desça com o tronco ereto e empurre pelo calcanhar da frente.'),
  ('Leg press 45°', 'Força', 'Quadríceps', 'Pés na largura dos ombros. Desça até 90° nos joelhos sem tirar o quadril do encosto.'),
  ('Cadeira extensora', 'Força', 'Quadríceps', 'Costas apoiadas. Estenda os joelhos e segure um segundo no alto. Desça devagar.'),
  ('Afundo com halteres', 'Força', 'Quadríceps', 'Passo largo à frente. Desça o joelho de trás perto do chão, tronco ereto, e volte empurrando pelo calcanhar.'),
  ('Passada (avanço)', 'Força', 'Quadríceps', 'Dê passos alternados mantendo o tronco ereto e o joelho da frente alinhado com o pé.'),
  ('Mesa flexora', 'Força', 'Posterior de coxa', 'Quadril colado no banco. Flexione os joelhos levando os calcanhares aos glúteos.'),
  ('Stiff com halteres', 'Força', 'Posterior de coxa', 'Joelhos quase retos, coluna neutra. Desça os halteres rente às pernas até sentir a parte de trás da coxa alongar.'),
  ('Elevação pélvica', 'Força', 'Glúteos', 'Costas apoiadas no banco. Suba o quadril até alinhar tronco e coxas e aperte os glúteos por um segundo.'),
  ('Ponte de glúteos', 'Força', 'Glúteos', 'Deitada de barriga para cima, pés no chão. Suba o quadril apertando os glúteos e desça devagar.'),
  ('Abdução de quadril na máquina', 'Força', 'Glúteos', 'Costas apoiadas. Abra as pernas sem usar impulso e controle a volta.'),
  ('Coice na polia', 'Força', 'Glúteos', 'Apoie as mãos, tronco firme. Estenda a perna para trás apertando o glúteo, sem arquear a lombar.'),
  ('Panturrilha em pé', 'Força', 'Panturrilha', 'Suba o máximo que conseguir, segure um segundo e desça alongando bem.'),
  ('Panturrilha sentado', 'Força', 'Panturrilha', 'Joelhos a 90°. Suba nas pontas dos pés com controle e alongue na descida.'),
  ('Prancha abdominal (segundos)', 'Força', 'Abdômen', 'Antebraços no chão, corpo em linha reta. Abdômen e glúteos contraídos, sem deixar o quadril cair.'),
  ('Abdominal supra', 'Força', 'Abdômen', 'Deitado, joelhos flexionados. Suba só as escápulas do chão contraindo o abdômen. Sem puxar o pescoço.'),
  ('Abdominal infra (elevação de pernas)', 'Força', 'Abdômen', 'Deitado, lombar colada no chão. Suba as pernas e desça sem encostar os pés.'),
  ('Prancha lateral (segundos)', 'Força', 'Abdômen', 'Apoie um antebraço e os pés. Mantenha o corpo em linha reta sem girar o tronco.'),
  ('Russian twist', 'Força', 'Abdômen', 'Tronco inclinado, pés elevados ou no chão. Gire o tronco de um lado ao outro com controle.'),
  ('Burpee', 'Cardio', 'Corpo todo', 'Agache, leve os pés para trás, faça a flexão, volte e salte. Mantenha o ritmo sem perder a postura.'),
  ('Polichinelo', 'Cardio', 'Corpo todo', 'Salte abrindo pernas e braços ao mesmo tempo. Aterrisse com os joelhos macios.'),
  ('Mountain climber', 'Cardio', 'Corpo todo', 'Posição de flexão. Leve os joelhos ao peito alternando rápido, com o quadril baixo.'),
  ('Agachamento com salto', 'Cardio', 'Pernas', 'Agache e salte o mais alto possível. Aterrisse suave e já desça para o próximo.'),
  ('Kettlebell swing', 'Cardio', 'Corpo todo', 'Empurre o quadril para frente com força. O kettlebell sobe pelo impulso do quadril, não dos braços.'),
  ('Corda de pular (minutos)', 'Cardio', 'Corpo todo', 'Saltos curtos, só na ponta dos pés, punhos girando a corda. Ritmo constante.'),
  ('Esteira: caminhada rápida (minutos)', 'Cardio', 'Cardio', 'Passos firmes e braços soltos. Intensidade em que ainda dá para conversar.'),
  ('Esteira: corrida leve (minutos)', 'Cardio', 'Cardio', 'Ritmo confortável, respiração tranquila. Passadas curtas e postura alta.'),
  ('Bicicleta ergométrica (minutos)', 'Cardio', 'Cardio', 'Banco na altura do quadril. Pedale com cadência constante e a coluna reta.'),
  ('Remo ergométrico (minutos)', 'Cardio', 'Cardio', 'Empurre com as pernas, depois leve o tronco e puxe com os braços. Volte na ordem inversa.'),
  ('Alongamento de posterior de coxa', 'Mobilidade', 'Pernas', 'Perna esticada à frente, tronco inclinado até sentir alongar. Respire e não force.'),
  ('Alongamento de quadríceps', 'Mobilidade', 'Pernas', 'Em pé, leve o calcanhar ao glúteo e mantenha os joelhos juntos.'),
  ('Alongamento de peitoral na parede', 'Mobilidade', 'Peito', 'Braço apoiado na parede na altura do ombro. Gire o tronco para o lado oposto até sentir o peito alongar.'),
  ('Mobilidade de quadril (90/90)', 'Mobilidade', 'Quadril', 'Sentado com as pernas a 90°. Gire o quadril de um lado ao outro mantendo o tronco ereto.'),
  ('Gato-camelo', 'Mobilidade', 'Coluna', 'Em quatro apoios, alterne arredondar e arquear a coluna devagar, respirando fundo.')
) as v(nome, categoria, grupo, dica)
where not exists (select 1 from exercicios e where e.compartilhado and e.nome = v.nome);

-- ---------- Modelos de treino ----------
insert into treinos_templates (treinador_id, compartilhado, modalidade, nome, nivel, exercicios)
select null, true, v.modalidade, v.nome, v.nivel, v.exercicios
from (values
  ('musculacao', 'Full body A (iniciante)', 'iniciante', jsonb_build_array(
    jsonb_build_object('nome', 'Agachamento livre', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Supino reto com halteres', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Remada unilateral com halter', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Desenvolvimento com halteres', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Prancha abdominal (segundos)', 'series', pg_temp.serie(3, 30)))),
  ('musculacao', 'Full body B (iniciante)', 'iniciante', jsonb_build_array(
    jsonb_build_object('nome', 'Leg press 45°', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Puxada frontal', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Flexão de braço', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Elevação lateral', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Rosca direta com barra', 'series', pg_temp.serie(2, 12)),
    jsonb_build_object('nome', 'Tríceps corda na polia', 'series', pg_temp.serie(2, 12)))),
  ('musculacao', 'ABC · A: Peito e tríceps', 'intermediario', jsonb_build_array(
    jsonb_build_object('nome', 'Supino reto com barra', 'series', pg_temp.serie(4, 10)),
    jsonb_build_object('nome', 'Supino inclinado com halteres', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Crucifixo com halteres', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Tríceps testa', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Tríceps corda na polia', 'series', pg_temp.serie(3, 12)))),
  ('musculacao', 'ABC · B: Costas e bíceps', 'intermediario', jsonb_build_array(
    jsonb_build_object('nome', 'Puxada frontal', 'series', pg_temp.serie(4, 10)),
    jsonb_build_object('nome', 'Remada curvada com barra', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Remada baixa na polia', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Rosca direta com barra', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Rosca martelo', 'series', pg_temp.serie(3, 12)))),
  ('musculacao', 'ABC · C: Pernas e ombros', 'intermediario', jsonb_build_array(
    jsonb_build_object('nome', 'Agachamento com barra', 'series', pg_temp.serie(4, 10)),
    jsonb_build_object('nome', 'Leg press 45°', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Mesa flexora', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Panturrilha em pé', 'series', pg_temp.serie(4, 15)),
    jsonb_build_object('nome', 'Desenvolvimento com halteres', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Elevação lateral', 'series', pg_temp.serie(3, 12)))),
  ('musculacao', 'Glúteos e pernas', 'intermediario', jsonb_build_array(
    jsonb_build_object('nome', 'Elevação pélvica', 'series', pg_temp.serie(4, 12)),
    jsonb_build_object('nome', 'Agachamento búlgaro', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Stiff com halteres', 'series', pg_temp.serie(3, 12)),
    jsonb_build_object('nome', 'Abdução de quadril na máquina', 'series', pg_temp.serie(3, 15)),
    jsonb_build_object('nome', 'Coice na polia', 'series', pg_temp.serie(3, 12)))),
  ('funcional', 'Treino em casa (sem equipamento)', 'iniciante', jsonb_build_array(
    jsonb_build_object('nome', 'Agachamento livre', 'series', pg_temp.serie(3, 15)),
    jsonb_build_object('nome', 'Flexão de braço', 'series', pg_temp.serie(3, 8)),
    jsonb_build_object('nome', 'Afundo com halteres', 'series', pg_temp.serie(3, 10)),
    jsonb_build_object('nome', 'Ponte de glúteos', 'series', pg_temp.serie(3, 15)),
    jsonb_build_object('nome', 'Prancha abdominal (segundos)', 'series', pg_temp.serie(3, 30)))),
  ('funcional', 'HIIT 20 minutos', 'intermediario', jsonb_build_array(
    jsonb_build_object('nome', 'Polichinelo', 'series', pg_temp.serie(4, 40)),
    jsonb_build_object('nome', 'Agachamento com salto', 'series', pg_temp.serie(4, 15)),
    jsonb_build_object('nome', 'Mountain climber', 'series', pg_temp.serie(4, 30)),
    jsonb_build_object('nome', 'Burpee', 'series', pg_temp.serie(4, 10)))),
  ('corrida', 'Corrida: 1º mês (caminhar e correr)', 'iniciante', jsonb_build_array(
    jsonb_build_object('nome', 'Esteira: caminhada rápida (minutos)', 'series', pg_temp.serie(1, 5)),
    jsonb_build_object('nome', 'Esteira: corrida leve (minutos)', 'series', pg_temp.serie(6, 1)),
    jsonb_build_object('nome', 'Esteira: caminhada rápida (minutos)', 'series', pg_temp.serie(1, 5)),
    jsonb_build_object('nome', 'Alongamento de posterior de coxa', 'series', pg_temp.serie(2, 30)))),
  ('musculacao', 'Mobilidade e alongamento', 'iniciante', jsonb_build_array(
    jsonb_build_object('nome', 'Gato-camelo', 'series', pg_temp.serie(2, 10)),
    jsonb_build_object('nome', 'Mobilidade de quadril (90/90)', 'series', pg_temp.serie(2, 10)),
    jsonb_build_object('nome', 'Alongamento de peitoral na parede', 'series', pg_temp.serie(2, 30)),
    jsonb_build_object('nome', 'Alongamento de quadríceps', 'series', pg_temp.serie(2, 30)),
    jsonb_build_object('nome', 'Alongamento de posterior de coxa', 'series', pg_temp.serie(2, 30))))
) as v(modalidade, nome, nivel, exercicios)
where not exists (select 1 from treinos_templates t where t.compartilhado and t.nome = v.nome);
