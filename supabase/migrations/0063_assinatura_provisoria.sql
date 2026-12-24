-- Assinatura do personal: quem avisa que pagou não fica só em consulta esperando a conferência.
-- O pedido de assinatura libera o painel por até 48h; se o admin não encontrar o pagamento, ele recusa o pedido
-- (`assinatura_recusada_em`) e o painel volta a ficar só para consulta. `assinatura_avisada_em` é a última vez que o admin
-- foi avisado do pedido (o aviso se repete no máximo a cada 24h). Os dois voltam a nulo quando o admin registra o pagamento.
-- Só aditivo: duas colunas novas, sem mexer no que já existe.

alter table treinadores add column if not exists assinatura_recusada_em timestamptz;
alter table treinadores add column if not exists assinatura_avisada_em timestamptz;
