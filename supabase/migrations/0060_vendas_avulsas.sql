-- Vendas avulsas do personal: aula avulsa, pacote de aulas e (na segunda entrega) avaliação física avulsa.
--  - avaliados: a ficha de quem ainda não é aluno (compra uma aula, um pacote ou faz uma avaliação avulsa). Não tem acesso ao app e
--    pode virar aluno depois (aluno_id aponta para o cadastro criado). consentimento_em guarda quando a pessoa autorizou o uso dos dados.
--  - vendas_avulsas: cada venda (valor, quantidade de aulas, validade e se já foi recebida). O saldo de aulas de um pacote não fica guardado:
--    é calculado das presenças do aluno (e de ajuste_aulas, a correção manual do personal), como os outros totais do sistema.
--    Para aluno cadastrado, a venda recebida também vira uma linha em pagamentos (pagamento_id), que alimenta recibo e Contabilidade.
--  - treinadores.vendas_ativas: o personal liga ou desliga esta área (padrão ligado).
-- Só o servidor (service_role) acessa: RLS ligado sem policy, como o resto do banco. Mudança só aditiva.

create table if not exists avaliados (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 80),
  telefone text check (telefone is null or char_length(telefone) <= 30),
  email text check (email is null or char_length(email) <= 120),
  nascimento date,
  genero text check (genero is null or char_length(genero) <= 20),
  observacoes text check (observacoes is null or char_length(observacoes) <= 500),
  consentimento_em timestamptz,
  aluno_id uuid references alunos(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists avaliados_treinador_idx on avaliados(treinador_id, created_at desc);
alter table avaliados enable row level security;
revoke all on table avaliados from anon, authenticated;

create table if not exists vendas_avulsas (
  id uuid primary key default gen_random_uuid(),
  treinador_id uuid not null references treinadores(id) on delete cascade,
  aluno_id uuid references alunos(id) on delete cascade,
  avaliado_id uuid references avaliados(id) on delete cascade,
  tipo text not null check (tipo in ('aula', 'pacote', 'avaliacao')),
  titulo text not null check (char_length(titulo) between 1 and 80),
  plano_id text,
  quantidade integer not null default 1 check (quantidade between 1 and 200),
  valor_hora integer check (valor_hora is null or valor_hora between 0 and 100000000),
  desconto integer not null default 0 check (desconto between 0 and 100000000),
  valor_total integer not null check (valor_total between 0 and 100000000),
  data date not null default current_date,
  validade_em date,
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  pago_em timestamptz,
  pagamento_id uuid references pagamentos(id) on delete set null,
  ajuste_aulas integer not null default 0 check (ajuste_aulas between -200 and 200),
  obs text check (obs is null or char_length(obs) <= 300),
  created_at timestamptz not null default now(),
  check (aluno_id is not null or avaliado_id is not null)
);
create index if not exists vendas_avulsas_treinador_idx on vendas_avulsas(treinador_id, data desc, created_at desc);
create index if not exists vendas_avulsas_aluno_idx on vendas_avulsas(aluno_id) where aluno_id is not null;
create index if not exists vendas_avulsas_avaliado_idx on vendas_avulsas(avaliado_id) where avaliado_id is not null;
alter table vendas_avulsas enable row level security;
revoke all on table vendas_avulsas from anon, authenticated;

alter table treinadores add column if not exists vendas_ativas boolean not null default true;
