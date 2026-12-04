-- Biblioteca com filtros e "meus exercícios", avaliações físicas do aluno e push do treinador.

-- 1) Push do treinador (avisos de check-in, pagamento, vídeo e avaliação recebidos).
alter table treinadores add column if not exists push_token text;

-- 2) Exercícios: equipamento (filtro) e "versão minha" de um exercício da plataforma.
--    Quando o treinador edita um exercício compartilhado, o original não muda: nasce uma cópia
--    dele (origem_id aponta para o original) que substitui o original só na biblioteca dele.
alter table exercicios add column if not exists equipamento text;
alter table exercicios add column if not exists origem_id uuid references exercicios(id) on delete set null;
create index if not exists exercicios_origem_idx on exercicios(origem_id);
create index if not exists exercicios_treinador_idx on exercicios(treinador_id);

update exercicios set equipamento = case
  when nome ilike 'Barra fixa%' or nome ilike 'Flexão%' or nome ilike 'Prancha%' or nome ilike 'Abdominal%' or nome ilike 'Elevação de joelhos%' then 'Peso do corpo'
  when nome ilike '%kettlebell%' then 'Kettlebell'
  when nome ilike '%mini band%' then 'Elástico'
  when nome ilike '%medicine ball%' or nome ilike 'Battle rope%' or nome ilike 'Corda de pular%' or nome ilike 'Roda abdominal%' or nome ilike 'Liberação%' or nome ilike '%bastão%' then 'Outros'
  when nome ilike '%polia%' or nome ilike 'Crossover%' or nome ilike 'Face pull%' or nome ilike 'Pulldown%' or nome ilike 'Puxada%' or nome ilike 'Remada baixa%' then 'Polia / cabo'
  when nome ilike '%halter%' or nome ilike 'Agachamento goblet%' or nome ilike 'Desenvolvimento Arnold%' or nome ilike 'Elevação frontal%' or nome ilike 'Elevação lateral%' or nome ilike 'Crucifixo%'
    or nome ilike 'Rosca alternada%' or nome ilike 'Rosca martelo%' or nome ilike 'Rosca concentrada%' or nome ilike 'Tríceps coice%' or nome ilike 'Tríceps francês%' or nome ilike 'Pullover%' then 'Halteres'
  when nome ilike '%smith%' or nome ilike '%máquina%' or nome ilike 'Cadeira%' or nome ilike 'Mesa flexora%' or nome ilike 'Leg press%' or nome ilike 'Hack%' or nome ilike 'Peck deck%'
    or nome ilike 'Panturrilha%' or nome ilike 'Hiperextensão%' or nome ilike 'Remo ergométrico%' or nome ilike 'Bicicleta ergométrica%' or nome ilike 'Elíptico%' or nome ilike 'Esteira%' then 'Máquina'
  when nome ilike '%barra%' or nome ilike 'Levantamento terra%' or nome ilike 'Stiff%' or nome ilike 'Agachamento livre%' or nome ilike 'Rosca scott%' or nome ilike 'Tríceps testa%'
    or nome ilike 'Remada cavalinho%' or nome ilike 'Supino declinado%' or nome ilike 'Supino fechado%' or nome ilike 'Supino reto%' or nome ilike 'Supino inclinado%' then 'Barra'
  else 'Peso do corpo'
end
where equipamento is null and compartilhado = true;

-- 3) Avaliações físicas (o aluno registra a própria; o treinador também registra e comenta).
create table if not exists avaliacoes (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null references alunos(id) on delete cascade,
  tipo text not null check (char_length(tipo) between 1 and 40),
  data date not null default current_date,
  medidas jsonb not null default '{}'::jsonb,
  resultado jsonb not null default '{}'::jsonb,
  observacoes text,
  origem text not null default 'aluno' check (origem in ('aluno', 'treinador')),
  comentario_treinador text,
  comentado_em timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists avaliacoes_aluno_data_idx on avaliacoes(aluno_id, data desc, created_at desc);
alter table avaliacoes enable row level security;
revoke all on table avaliacoes from anon, authenticated;
