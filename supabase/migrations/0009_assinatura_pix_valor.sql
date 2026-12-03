-- Pedido de assinatura (trial vencido) e chave Pix por treinador.
alter table treinadores add column if not exists assinatura_solicitada_em timestamptz;
alter table treinadores add column if not exists pix_chave text;
alter table treinadores add column if not exists pix_tipo text check (pix_tipo in ('cpf', 'cnpj', 'email', 'telefone', 'aleatoria'));
alter table treinadores add column if not exists pix_cidade text;

-- Valor da cobrança (em centavos) e aviso de pagamento feito pelo aluno.
alter table pagamentos add column if not exists valor integer check (valor is null or valor >= 0);
alter table pagamentos add column if not exists aviso_pagamento_em timestamptz;
