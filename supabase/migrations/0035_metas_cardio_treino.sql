-- Metas do cardio (gamificação) e cardio ligado ao treino de musculação.
--  - aulas.meta: meta escolhida pelo personal ao abrir a aula ({ tipo, alvo }); vale para todos os alunos da aula.
--  - foco_hr_sessions.meta / meta_atingida: a meta daquela sessão (da aula, ou a escolhida no cardio individual) e se foi batida.
--  - foco_hr_sessions.treino_sessao_id: o treino de musculação ao qual os dados do bracelete pertencem (calorias, zonas, bpm).
alter table public.aulas add column if not exists meta jsonb;
alter table public.foco_hr_sessions add column if not exists meta jsonb;
alter table public.foco_hr_sessions add column if not exists meta_atingida boolean;
alter table public.foco_hr_sessions add column if not exists treino_sessao_id uuid references public.treino_sessoes(id) on delete set null;
create index if not exists foco_hr_sessions_treino_idx on public.foco_hr_sessions (treino_sessao_id) where treino_sessao_id is not null;
