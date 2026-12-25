-- Aplicada em 24/12/2026 com a autorização do dono, depois do backup conferido (63 tabelas, 678 colunas, 2559 linhas) e conferida no banco real
-- (checks ampliados, RLS ligado, sem privilégio para anon/authenticated, 8 linhas iniciais de histórico).
-- Tipos de aluno (decisão do dono, 24/12/2026): presencial, consultoria e avulso.
--  * alunos.tipo passa a aceitar 'avulso' (quem compra aula ou pacote, sem mensalidade). Quem já existe continua com o tipo que tem
--    (presencial ou consultoria); nada é apagado nem reclassificado aqui.
--  * agenda.tipo passa a aceitar 'sessao' (sessão de consultoria): compromisso distinto do atendimento presencial e da aula avulsa.
--  * aluno_tipo_historico: cada mudança de tipo fica registrada (de que tipo, para qual, quando, por quê). A migração grava uma linha
--    inicial por aluno com o tipo que ele tinha, para o histórico começar completo.
-- Só aditivo. A tabela nova é lida e gravada só pelo servidor (RLS ligado, nenhum privilégio para anon/authenticated).

alter table alunos drop constraint if exists alunos_tipo_check;
alter table alunos add constraint alunos_tipo_check check (tipo in ('presencial', 'consultoria', 'avulso'));

alter table agenda drop constraint if exists agenda_tipo_check;
alter table agenda add constraint agenda_tipo_check check (tipo in ('atendimento', 'sessao', 'aula', 'aula_grupo', 'avaliacao', 'evento', 'outro'));

create table if not exists aluno_tipo_historico (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  tipo_anterior text check (tipo_anterior is null or tipo_anterior in ('presencial', 'consultoria', 'avulso')),
  tipo_novo text not null check (tipo_novo in ('presencial', 'consultoria', 'avulso')),
  origem text not null default 'personal' check (origem in ('cadastro', 'personal', 'lote', 'sistema')),
  motivo text check (motivo is null or char_length(motivo) <= 200),
  em timestamptz not null default now()
);
create index if not exists aluno_tipo_historico_aluno_idx on aluno_tipo_historico(aluno_id, em desc);
create index if not exists aluno_tipo_historico_treinador_idx on aluno_tipo_historico(treinador_id, em desc);
alter table aluno_tipo_historico enable row level security;
revoke all on table aluno_tipo_historico from anon, authenticated;

insert into aluno_tipo_historico (treinador_id, aluno_id, tipo_anterior, tipo_novo, origem, motivo, em)
select a.treinador_id, a.id, null, a.tipo, 'sistema', 'Tipo que o aluno já tinha quando os tipos foram criados', now()
from alunos a
where not exists (select 1 from aluno_tipo_historico h where h.aluno_id = a.id);
