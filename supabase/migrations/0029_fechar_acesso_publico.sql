-- Fecha o acesso público ao banco. O app só fala com o Supabase pelo servidor (chave service_role, que
-- ignora estas regras): nenhuma tela usa a chave pública (anon). Então anon e authenticated não precisam
-- de acesso a nada no schema public.
--
-- Encontrado na varredura de segurança: 12 tabelas do sistema antigo (GO-ON) estavam com a política
-- "anon, ALL, true". Quem tivesse a chave pública (ela é pública por natureza) lia e gravava alunos,
-- usuários, lançamentos financeiros e mensagens dessas tabelas pela API REST do Supabase.

-- 1) Remove as políticas abertas das tabelas antigas.
drop policy if exists anon_all_assigned_workouts on public.assigned_workouts;
drop policy if exists anon_all_chat on public.chat_messages;
drop policy if exists anon_all_exercises on public.exercises;
drop policy if exists anon_all_financial on public.financial_entries;
drop policy if exists anon_all_hr_sessions on public.hr_sessions;
drop policy if exists anon_all_periodization on public.periodization_proposals;
drop policy if exists anon_all_students on public.students;
drop policy if exists anon_all_tenants on public.tenants;
drop policy if exists anon_all_users on public.users;
drop policy if exists anon_all_video_queue on public.video_review_queue;
drop policy if exists anon_all_feedback on public.workout_feedback;
drop policy if exists anon_all_workout_templates on public.workout_templates;

-- 2) Tira todo privilégio de anon e authenticated no schema public (cinto e suspensório: mesmo que
--    alguém crie uma política aberta por engano, o privilégio de tabela continua barrando).
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

-- 3) Tabelas, sequências e funções criadas daqui para a frente também nascem fechadas.
do $$
declare
  dono text;
begin
  foreach dono in array array['postgres', 'supabase_admin'] loop
    begin
      execute format('alter default privileges for role %I in schema public revoke all on tables from anon, authenticated', dono);
      execute format('alter default privileges for role %I in schema public revoke all on sequences from anon, authenticated', dono);
      execute format('alter default privileges for role %I in schema public revoke all on functions from anon, authenticated', dono);
    exception when insufficient_privilege then
      raise notice 'Sem permissão para ajustar os privilégios padrão de %', dono;
    end;
  end loop;
end $$;

-- Opcional, depois de conferir que o app segue funcionando e de guardar uma cópia se quiser:
-- as 12 tabelas antigas não são usadas pelo código. Apagá-las remove também os dados antigos.
-- drop table public.assigned_workouts, public.chat_messages, public.exercises, public.financial_entries,
--   public.hr_sessions, public.periodization_proposals, public.students, public.tenants, public.users,
--   public.video_review_queue, public.workout_feedback, public.workout_templates;
