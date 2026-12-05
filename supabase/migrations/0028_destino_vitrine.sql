-- Cada aviso guarda para onde leva (o sino e o push abrem a mesma tela) e o personal
-- guarda a vitrine que os alunos veem no início (frase, destaques, painel).
alter table notificacoes add column if not exists destino text;
alter table treinadores add column if not exists vitrine jsonb;
