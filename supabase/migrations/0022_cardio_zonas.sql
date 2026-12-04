-- Cardio com zonas de frequência cardíaca (estilo Polar): tempo em cada zona, curva da FC e esforço da sessão,
-- e a FC máxima do aluno (o personal pode ajustar; sem ela o app usa 208 - 0,7 x idade).

alter table foco_hr_sessions add column if not exists fc_max smallint check (fc_max is null or fc_max between 100 and 240);
alter table foco_hr_sessions add column if not exists zonas_seg jsonb;   -- segundos em Z1..Z5: [n,n,n,n,n]
alter table foco_hr_sessions add column if not exists serie jsonb;       -- BPM médio a cada 10 s (até 360 pontos)
alter table foco_hr_sessions add column if not exists esforco integer check (esforco is null or esforco >= 0); -- pontos de esforço (minutos x zona)
alter table alunos add column if not exists fc_max smallint check (fc_max is null or fc_max between 120 and 230);
