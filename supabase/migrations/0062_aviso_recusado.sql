-- Desbloqueio provisório: quando o aluno avisa que pagou, o treino fica liberado por até 48h até o personal conferir.
-- Se o personal não encontrar o pagamento, ele recusa o aviso: o treino volta a pausar na hora e o aviso não libera de novo.
-- Só aditivo: uma coluna nova, sem mexer no que já existe. O código funciona sem ela (só a ação "Não recebi" depende dela).

alter table pagamentos add column if not exists aviso_recusado_em timestamptz;
