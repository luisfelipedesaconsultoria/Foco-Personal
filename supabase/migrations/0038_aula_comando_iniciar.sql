-- Aula ao vivo com "sala de preparação": o personal abre a sala, alunos e braceletes se conectam e conferem tudo,
-- e o relógio e a medição só começam quando o personal dá o comando de iniciar.
--  - aulas.comecou_em: o instante do comando de iniciar. Nulo = a sala está aberta, mas a aula ainda não começou.
-- As aulas que já existem contam como iniciadas (começaram quando foram abertas).
alter table public.aulas add column if not exists comecou_em timestamptz;
update public.aulas set comecou_em = iniciada_em where comecou_em is null;
