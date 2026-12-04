-- Cada avaliação com peso, cintura ou % de gordura também gera um ponto na evolução (periodos).
-- O vínculo permite apagar os dois juntos quando a pessoa corrige um registro errado.
alter table avaliacoes add column if not exists periodo_id uuid references periodos(id) on delete set null;
