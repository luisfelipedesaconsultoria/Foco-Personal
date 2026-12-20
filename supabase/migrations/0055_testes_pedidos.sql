-- Pedidos de teste: os testes que o app (pela anamnese) ou o personal pedem ao aluno de consultoria online, para o aluno fazer sozinho e
-- registrar no app. O resultado entra na mesma evolução dos testes do atendimento (treino_sessoes/treino_registros); aqui fica só o pedido.
-- Só o servidor (service_role) acessa: RLS ligado sem policy, como o resto do banco. Mudança só aditiva.

create table if not exists testes_pedidos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  treinador_id uuid not null references treinadores(id) on delete cascade,
  origem text not null check (origem in ('automatico', 'personal')),
  -- aguardando_aprovacao: criado, o aluno ainda não foi avisado · pendente: o aluno foi avisado · concluido · dispensado
  status text not null check (status in ('aguardando_aprovacao', 'pendente', 'concluido', 'dispensado')),
  -- [{ nome, motivo, prioridade, estado: 'pendente' | 'feito' | 'pulado' }]
  testes jsonb not null default '[]'::jsonb,
  lembretes integer not null default 0 check (lembretes between 0 and 2),
  criado_em timestamptz not null default now(),
  enviado_em timestamptz,
  concluido_em timestamptz
);
-- Um pedido aberto por aluno: um novo só depois de concluir ou dispensar o anterior.
create unique index if not exists testes_pedidos_aberto_idx on testes_pedidos(aluno_id) where status in ('aguardando_aprovacao', 'pendente');
create index if not exists testes_pedidos_treinador_idx on testes_pedidos(treinador_id, status);

alter table testes_pedidos enable row level security;
revoke all on table testes_pedidos from anon, authenticated;
