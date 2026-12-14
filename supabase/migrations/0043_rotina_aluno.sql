-- Rotina de treino do aluno (dias da semana e horário) e a origem dos itens da agenda.
--  * alunos.rotina: [{ "dia": 0..6 (0 = domingo), "hora": "HH:MM" | null }]. O horário vale para o aluno presencial; no
--    online só os dias importam. Só o servidor (service_role) lê e grava, como no resto da tabela.
--  * agenda.origem: 'rotina' marca os atendimentos semanais que o sistema cria a partir da rotina do aluno presencial.
--    Nulo = marcado à mão pelo personal (nunca é mexido pela rotina). A data de nascimento e a FC máxima já existem
--    (alunos.data_nascimento e alunos.fc_max): a idade passa a sair da data, sem coluna nova.
-- Nada aqui apaga ou muda dado existente.

alter table alunos add column if not exists rotina jsonb;
do $$ begin
  alter table alunos add constraint alunos_rotina_check check (rotina is null or jsonb_typeof(rotina) = 'array');
exception when duplicate_object then null; end $$;

alter table agenda add column if not exists origem text;
do $$ begin
  alter table agenda add constraint agenda_origem_check check (origem is null or origem in ('rotina'));
exception when duplicate_object then null; end $$;
create index if not exists agenda_aluno_origem_idx on agenda(aluno_id, origem) where origem is not null;
