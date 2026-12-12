-- Tags e nota privada do treinador sobre o aluno: organização própria do treinador, nunca
-- visível ao aluno (só api/alunos.js, que já é exclusiva do papel treinador, lê/grava isso;
-- api/me.js — o que o próprio aluno vê de si — nunca seleciona esta coluna).

alter table alunos add column if not exists tags text[] not null default '{}';
alter table alunos add column if not exists nota_privada text check (nota_privada is null or char_length(nota_privada) <= 2000);

create index if not exists alunos_tags_idx on alunos using gin (tags);
