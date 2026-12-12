-- Chat de verdade entre treinador e aluno. Diferente do recado em vídeo (mão única) e do
-- /api/mensagem-aluno (avisos prontos sem resposta, viram notificação de uma via): aqui é uma
-- conversa de verdade, com histórico visível aos dois lados.
-- RLS habilitado sem policy, como todo o resto do banco: só o servidor (service_role) acessa.

create table if not exists mensagens (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  remetente text not null check (remetente in ('treinador', 'aluno')),
  texto text not null check (char_length(texto) between 1 and 2000),
  enviado_em timestamptz not null default now(),
  lida_em timestamptz
);
create index if not exists mensagens_aluno_idx on mensagens(aluno_id, enviado_em);
create index if not exists mensagens_treinador_idx on mensagens(treinador_id, enviado_em);

alter table mensagens enable row level security;
