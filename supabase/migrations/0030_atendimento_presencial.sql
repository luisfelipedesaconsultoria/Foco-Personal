-- Atendimento presencial: o treinador registra o treino do aluno no próprio celular.
-- `registrada_por` diz quem lançou a sessão e `checkin` guarda como o aluno chegou (energia, sono, dor).
alter table treino_sessoes add column if not exists registrada_por text not null default 'aluno';
alter table treino_sessoes add column if not exists checkin jsonb;
do $$ begin
  alter table treino_sessoes add constraint treino_sessoes_registrada_por_check check (registrada_por in ('aluno', 'treinador'));
exception when duplicate_object then null; end $$;
