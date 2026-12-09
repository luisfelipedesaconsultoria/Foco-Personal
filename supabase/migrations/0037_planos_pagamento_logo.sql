-- Planos de pagamento do personal e logo da marca.
--  - treinadores.planos_pagamento: os planos que o personal oferece (nome, valor em centavos, de quantos em quantos meses cobra).
--  - treinadores.logo_url: a logo do personal/empresa, que aparece em destaque nos cartões que o aluno compartilha.
--  - alunos.plano_pagamento_id: qual plano o aluno contratou (o valor e o intervalo ficam copiados no aluno,
--    então mudar ou apagar o plano depois não altera o que já foi combinado).
--  - alunos.intervalo_meses: de quantos em quantos meses a cobrança automática é criada (1 = mensal).
alter table public.treinadores add column if not exists planos_pagamento jsonb not null default '[]'::jsonb;
alter table public.treinadores add column if not exists logo_url text;
alter table public.alunos add column if not exists plano_pagamento_id text;
alter table public.alunos add column if not exists intervalo_meses integer not null default 1 check (intervalo_meses between 1 and 12);
