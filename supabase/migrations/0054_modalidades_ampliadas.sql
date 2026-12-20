-- NÃO APLICADA. Amplia as modalidades aceitas no cadastro do aluno.
--
-- Por quê: a restrição criada na 0005 só aceita musculacao, corrida e ambos. O sistema já oferece funcional, calistenia,
-- ciclismo, natação, lutas e futebol (functions/lib/modalidades.js), e agora também jovens, idosos, performance e taf
-- (concursos públicos). Sem esta migração, escolher uma dessas ao cadastrar ou editar o aluno é recusado pelo banco.
--
-- Só afasta a restrição: troca a lista por uma mais larga (nenhuma linha existente deixa de valer). Nada é apagado.
-- Aplique ANTES de publicar o código que oferece as modalidades novas.

alter table public.alunos drop constraint if exists alunos_modalidade_check;
alter table public.alunos add constraint alunos_modalidade_check check (
  modalidade is null or modalidade in (
    'musculacao', 'funcional', 'calistenia', 'corrida', 'ambos', 'ciclismo', 'natacao', 'lutas', 'futebol',
    'jovens', 'idosos', 'performance', 'taf'
  )
);
