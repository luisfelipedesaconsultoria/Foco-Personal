-- Programas de treino com vários dias (A/B/C...), foto de perfil e vídeos.
--
--  * treinos_templates: um modelo pode ser um programa (dias = lista de treinos),
--    com duração em semanas e descrição. Modelos antigos seguem valendo
--    (dias nulo = um treino só, em `exercicios`).
--  * treinos_atribuidos: guarda o programa inteiro do aluno e o dia atual.
--    `treino_hoje` continua sendo o treino do dia em andamento.
--  * alunos / treinadores: foto de perfil (link do Firebase Storage).

alter table treinos_templates add column if not exists dias jsonb;
alter table treinos_templates add column if not exists semanas smallint check (semanas is null or semanas between 1 and 52);
alter table treinos_templates add column if not exists descricao text;

alter table treinos_atribuidos add column if not exists programa jsonb;

alter table alunos add column if not exists foto_url text;
alter table treinadores add column if not exists foto_url text;
