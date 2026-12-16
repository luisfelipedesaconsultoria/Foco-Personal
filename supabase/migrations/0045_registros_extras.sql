-- Registro próprio de cada método de treino (drop set, rest-pause, cluster, myo-reps...).
-- Além de reps e carga da série principal, a tela do aluno guarda aqui o que o método pediu:
-- carga e repetições de cada drop, repetições de cada mini-série, blocos do cluster, se foi à falha etc.
-- Só colunas novas e opcionais: nada do que já existe muda. Os ids aceitos ficam em functions/lib/metodos.js (CAMPOS_EXTRA).

alter table treino_registros add column if not exists extras jsonb;
