-- Remarcação com sugestão de horários e meta de peso do aluno. Só acrescenta colunas; nada aqui apaga ou muda dado existente.
--  * agenda_faltas.sugestoes: horários (ISO) que o aluno sugeriu ao avisar que não vai (até 2). O personal aceita um deles
--    em um toque e o app marca a reposição nesse horário. Nulo = o aluno só avisou, sem sugerir.
--  * alunos.meta_peso_kg: a meta de peso que o personal combinou com o aluno. Com ela, a Evolução do aluno mostra a projeção
--    até a meta. Nulo = sem meta (nada de projeção).
-- Só o servidor (service_role) lê e grava, como no resto do banco.

alter table agenda_faltas add column if not exists sugestoes jsonb;
do $$ begin
  alter table agenda_faltas add constraint agenda_faltas_sugestoes_check check (sugestoes is null or (jsonb_typeof(sugestoes) = 'array' and jsonb_array_length(sugestoes) <= 2));
exception when duplicate_object then null; end $$;

alter table alunos add column if not exists meta_peso_kg numeric(5,1);
do $$ begin
  alter table alunos add constraint alunos_meta_peso_check check (meta_peso_kg is null or (meta_peso_kg >= 20 and meta_peso_kg <= 400));
exception when duplicate_object then null; end $$;
