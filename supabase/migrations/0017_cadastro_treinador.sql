-- Cadastro de treinador sem convite: plano escolhido no cadastro, origem da conta e aceite da política.
alter table treinadores add column if not exists plano_escolhido text check (plano_escolhido is null or char_length(plano_escolhido) <= 30);
alter table treinadores add column if not exists origem text not null default 'convite' check (origem in ('convite', 'cadastro'));
alter table treinadores add column if not exists termos_aceitos_em timestamptz;
