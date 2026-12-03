-- Defesa em profundidade: as tabelas do Foco só são acessadas pela API (service_role).
-- O RLS já bloqueia tudo para anon/authenticated (sem nenhuma policy), mas o Supabase
-- concede por padrão todos os privilégios a esses papéis. Aqui os privilégios saem de vez,
-- então mesmo um RLS desligado por engano não expõe dado de saúde, pagamento ou vídeo.
-- Só as tabelas do Foco: as tabelas do GO-ON no mesmo projeto usam policies e ficam como estão.

revoke all on table
  alunos, anamneses, exercicios, foco_hr_sessions, notificacao_curtidas, notificacoes,
  pagamentos, periodos, propostas_periodizacao, recados_video, recados_vistos,
  revisoes_video, treinadores, treino_registros, treinos_atribuidos, treinos_templates
from anon, authenticated;

-- Chave estrangeira sem índice (apontada pelo advisor de performance).
create index if not exists notificacao_curtidas_aluno_idx on notificacao_curtidas(aluno_id);
