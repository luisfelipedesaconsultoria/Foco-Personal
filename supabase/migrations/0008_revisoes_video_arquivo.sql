-- Vídeo real na revisão de técnica: o arquivo fica no Firebase Storage
-- (videos/<uid-do-aluno>/...); aqui guardamos só o caminho, o tamanho e o
-- retorno do treinador.
alter table revisoes_video add column if not exists video_path text;
alter table revisoes_video add column if not exists video_bytes bigint;
alter table revisoes_video add column if not exists comentario text;
alter table revisoes_video add column if not exists resolvido_em timestamptz;
