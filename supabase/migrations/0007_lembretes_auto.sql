-- Lembretes automáticos por push: cada treinador liga ou desliga no próprio
-- perfil (desligado por padrão — o aluno recebe mensagens em nome dele).
alter table treinadores add column if not exists lembretes_auto boolean not null default false;
