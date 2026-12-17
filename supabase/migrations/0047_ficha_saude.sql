-- Ficha de saúde do aluno (só aditiva): cuidados por região e liberação médica registrada pelo personal.
--   saude = { regioes: ['joelho', ...], liberacao: { em: 'AAAA-MM-DD' } | null, dispensadas: ['ombro', ...] }
-- Dado de saúde: o app lê e grava só pela API do personal (/api/saude), com a service_role key.
alter table alunos add column if not exists saude jsonb;
