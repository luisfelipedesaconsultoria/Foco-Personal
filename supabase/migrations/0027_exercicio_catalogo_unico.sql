-- Dois acessos ao mesmo tempo não criam o mesmo exercício da plataforma duas vezes.
create unique index if not exists exercicios_plataforma_nome_idx on exercicios(nome) where compartilhado = true;
