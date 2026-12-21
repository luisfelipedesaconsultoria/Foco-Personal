-- Plano de corrida em rascunho: o personal monta o plano e só publica para o aluno quando quiser.
-- Só amplia o que a coluna aceita (mudança aditiva): 'rascunho' passa a ser um status válido de planos_corrida.
-- O aluno nunca vê um rascunho e nenhum plano ativo é encerrado até a publicação.
alter table planos_corrida drop constraint if exists planos_corrida_status_check;
alter table planos_corrida add constraint planos_corrida_status_check check (status in ('ativo', 'encerrado', 'rascunho'));
