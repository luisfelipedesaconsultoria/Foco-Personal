-- NÃO APLICAR SEM AUTORIZAÇÃO DO DONO, e só depois de:
--   1) conferir no console do Supabase que nenhuma das 12 tabelas é usada (o código do app não usa nenhuma: ver busca em functions/ e src/);
--   2) ter um backup confirmado (ou a cópia fria exportada, se o dono decidir guardar);
--   3. mover este arquivo para supabase/migrations/ com o próximo número livre e registrar em supabase/MIGRACOES.md.
--
-- Expurgo das 12 tabelas do sistema anterior (GO-ON). Têm dado pessoal e financeiro sem finalidade no app atual; a migração 0029 já
-- fechou o acesso público, e o `drop` ficou de fora de propósito. Sem CASCADE: se alguma coisa ainda depender de uma delas
-- (chave estrangeira, view), o comando falha inteiro e nada é apagado.

begin;

drop table if exists
  public.assigned_workouts,
  public.chat_messages,
  public.exercises,
  public.financial_entries,
  public.hr_sessions,
  public.periodization_proposals,
  public.students,
  public.tenants,
  public.users,
  public.video_review_queue,
  public.workout_feedback,
  public.workout_templates;

commit;
