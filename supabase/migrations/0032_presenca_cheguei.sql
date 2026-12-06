-- Presença marcada pelo próprio aluno ("Cheguei"): a linha em `presencas` passa a dizer quem marcou.
alter table presencas add column if not exists origem text not null default 'manual';
do $$ begin
  alter table presencas add constraint presencas_origem_check check (origem in ('manual', 'aluno'));
exception when duplicate_object then null; end $$;
