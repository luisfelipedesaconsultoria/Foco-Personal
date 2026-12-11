-- Agenda com tipos e eventos.
--  * tipo: o que o personal marcou. 'atendimento' (treino com o personal, o que já existia), 'aula' (aula avulsa),
--    'aula_grupo' (aula ao vivo em turma), 'avaliacao' (avaliação física), 'evento' (corrida, workshop, confraternização...)
--    e 'outro' (marcado do zero, sem tipo definido).
--  * local: onde acontece (opcional, mais usado em eventos).
--  * para_todos: o item vale para todos os alunos do personal (sem aluno específico): aparece na agenda e no início de cada um.
-- Só o servidor (service_role) lê e grava, como no resto da agenda. Itens antigos viram 'atendimento' e continuam iguais.

alter table agenda add column if not exists tipo text not null default 'atendimento';
alter table agenda drop constraint if exists agenda_tipo_check;
alter table agenda add constraint agenda_tipo_check check (tipo in ('atendimento', 'aula', 'aula_grupo', 'avaliacao', 'evento', 'outro'));
alter table agenda add column if not exists local text check (local is null or char_length(local) <= 80);
alter table agenda add column if not exists para_todos boolean not null default false;
-- "Para todos" só faz sentido sem aluno específico.
alter table agenda drop constraint if exists agenda_para_todos_check;
alter table agenda add constraint agenda_para_todos_check check (not para_todos or aluno_id is null);

create index if not exists agenda_treinador_tipo_inicio_idx on agenda(treinador_id, tipo, inicio);
