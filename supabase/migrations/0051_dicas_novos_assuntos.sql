-- Dicas do personal: três assuntos novos (rotina, comportamento e cardio), além de treino, alimentação, recuperação, motivação e saúde.
-- Só amplia a lista de assuntos aceitos: nenhuma dica existente muda e nenhum dado é apagado.

alter table public.dicas_personal drop constraint if exists dicas_personal_categoria_check;
alter table public.dicas_personal add constraint dicas_personal_categoria_check
  check (categoria in ('treino', 'alimentacao', 'recuperacao', 'motivacao', 'saude', 'rotina', 'comportamento', 'cardio'));
