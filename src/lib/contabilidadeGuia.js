// Textos do guia de Contabilidade (a tela mostra o que está aqui; os números e as contas vêm do servidor, functions/lib/contabilidade.js).
// Cada situação tem um resumo (primeira frase vira o título do trecho) e uma lista de pontos. É um guia de orientação, não de cálculo:
// números aproximados ("cerca de") e sem o detalhe de lei que é trabalho do contador. Regras de 2027 e tabelas de renda de 2026 vistas em fontes
// oficiais em 22/12/2026 (lista de fontes na tela). Mudou a lei? Atualize aqui e em contabilidade-tabelas.json.

export const GUIA = [
  {
    id: "pf",
    titulo: "Continuar como pessoa física",
    resumo: "O jeito mais simples, mas o mais caro quando a renda cresce",
    texto:
      "Trabalhar como autônomo, sem empresa, é o jeito mais simples de começar. O custo está no imposto de renda pelo carnê-leão todo mês, no INSS de autônomo e, a partir de 2027, no IBS e na CBS. Quanto maior a renda, mais pesa.",
    pontos: [
      "Imposto de renda pelo carnê-leão, com tabela progressiva (de isento até 27,5%). Com a redução nova, quem recebe até cerca de R$ 5.000 por mês e não tem outra renda paga pouco ou nenhum imposto de renda.",
      "INSS de autônomo: cerca de 20% sobre o valor que você declara (entre o salário mínimo e o teto) ou 11% sobre o mínimo, que só dá direito à aposentadoria por idade.",
      "IBS e CBS em 2027: educação física tem 30% de desconto para pessoa física, cerca de 7,35% da renda.",
      "ISS: depende do município (em muitos é um valor fixo por ano para autônomo) e não entra na simulação.",
      "Seus bens pessoais respondem pelas dívidas do trabalho, porque não há separação entre você e a atividade.",
    ],
  },
  {
    id: "riscos",
    titulo: "Riscos de faturar só na pessoa física",
    resumo: "Imposto não recolhido vira multa, e a Receita cruza os dados",
    texto:
      "Receber dos alunos na conta pessoal sem recolher o carnê-leão é o risco mais comum. O imposto atrasado volta com multa de ofício de 75% (150% quando há fraude) e juros, e a Receita cruza o que bancos e maquininhas informam com o que você declara.",
    pontos: [
      "Renda recebida e não declarada aparece no cruzamento de dados e gera cobrança de anos anteriores.",
      "Contratantes que são empresas, como academias e condomínios, costumam exigir nota fiscal, que a pessoa física sem cadastro não emite.",
      "Em 2027, quem presta serviço de forma habitual como pessoa física passa a ser contribuinte de IBS e CBS e precisa do CNPJ de pessoa física.",
      "Sem separar a conta do trabalho da conta pessoal, fica difícil provar despesa e se defender numa cobrança.",
    ],
  },
  {
    id: "tecnico",
    titulo: "CNPJ técnico (CNPJ da pessoa física)",
    resumo: "É um cadastro, não uma empresa e não um regime de imposto",
    texto:
      "O chamado CNPJ técnico é o CNPJ de Pessoa Física com Atividade Econômica, da Receita Federal. É só um cadastro: não cria empresa, não é MEI e não dá desconto de imposto por si só. O seu CPF continua sendo o dado principal.",
    pontos: [
      "É gratuito e feito pelo aplicativo CNPJ Pessoa Física com Atividade Econômica, no Portal de Serviços, com conta gov.br prata ou ouro.",
      "Profissional regulamentado, como o de educação física, preenche uma autodeclaração de regularidade com o conselho (CREF).",
      "A inscrição passa a ser obrigatória em 2027 para quem é contribuinte de IBS e CBS sem ter empresa.",
      "É um CNPJ por ocupação e endereço. Para trocar a ocupação, é preciso dar baixa e fazer uma nova inscrição.",
      "O ganho de ficar como pessoa física em 2027 é o desconto de cerca de 30% de IBS e CBS para educação física (Lei Complementar 214/2025). Para empresa, esse desconto não vale.",
    ],
  },
  {
    id: "mei",
    titulo: "MEI: não serve para personal trainer",
    resumo: "O imposto fixo é ótimo, mas a sua atividade não está na lista",
    texto:
      "O MEI paga um valor fixo por mês, mas só vale para as ocupações da lista oficial do MEI, e educação física e personal trainer não estão nela. Escolher uma ocupação parecida só para caber no MEI é arriscado: a Receita pode desenquadrar e cobrar a diferença.",
    pontos: [
      "Limite de faturamento: cerca de R$ 81 mil por ano em 2026 e R$ 110 mil em 2027.",
      "O nanoempreendedor (renda até R$ 55 mil por ano em 2027) também segue a lista do MEI, então não se aplica a personal trainer.",
      "Confira a lista de ocupações vigente antes de decidir: ela pode mudar.",
    ],
  },
  {
    id: "simples",
    titulo: "Empresa no Simples Nacional",
    resumo: "Costuma ser o que mais deixa no bolso a partir de uma renda média",
    texto:
      "Abrir uma empresa (microempresa ou empresa individual) no Simples troca vários impostos por uma guia mensal, o DAS. A lei coloca academias de atividades físicas e escolas de esportes no Anexo III quando a folha de pagamento, com o seu pró-labore, é 28% ou mais da receita, e no Anexo V, mais pesado, quando é menos. Confirme com o contador se o seu CNAE entra aí.",
    pontos: [
      "Você recebe um pró-labore, que paga INSS de 11% e imposto de renda, e retira o resto como lucro, isento quando a contabilidade comprova.",
      "Custos novos: contador (a simulação usa o valor que você informar) e o registro da empresa no CREF.",
      "O Simples continua em 2027 e a empresa pode optar por pagar IBS e CBS por fora da guia, útil quando os clientes são empresas que aproveitam crédito.",
      "Limite do Simples: R$ 4,8 milhões por ano.",
    ],
  },
  {
    id: "presumido",
    titulo: "Empresa no Lucro Presumido",
    resumo: "Só costuma compensar com renda alta ou por orientação do contador",
    texto:
      "No Lucro Presumido a empresa paga IRPJ e CSLL sobre 32% da receita, ISS do município e, em 2027, IBS e CBS sem o desconto de 30% da pessoa física. O custo de contabilidade também é maior. É uma opção para rendas altas ou para quem tem sócios e funcionários.",
    pontos: [
      "Há um adicional de 10% de IRPJ para a parte do lucro presumido acima de cerca de R$ 20 mil por mês.",
      "O ISS varia de 2% a 5% conforme o município, e a simulação usa o valor que você informar.",
      "O lucro distribuído aos sócios é isento na simulação, mas uma lei de 2025 criou retenção sobre lucros muito altos: confirme com o contador.",
    ],
  },
  {
    id: "reforma",
    titulo: "O que muda em 2027 (IBS e CBS)",
    resumo: "A reforma tributária começa a valer, com desconto para educação física",
    texto:
      "A reforma tributária cria a CBS (federal) e o IBS (estadual e municipal). Em 2026 é só teste, sem cobrança. Em 2027 a alíquota padrão é de cerca de 10,5% somados, e educação física tem 30% de desconto para pessoa física, o que dá cerca de 7,35% da receita. A empresa paga os 10,5%.",
    pontos: [
      "2026: ano de teste, com cerca de 1% somados de CBS e IBS, apenas informativos.",
      "2027: cerca de 10,5% somados de CBS e IBS pela alíquota padrão. O Simples Nacional e o MEI continuam.",
      "De 2029 a 2032 o ISS e o ICMS caem aos poucos, até a transição acabar em 2033. O teto de 26,5% é para 2033, não vale para 2027.",
    ],
  },
  {
    id: "dicas",
    titulo: "Dicas práticas",
    resumo: "O que fazer já, qualquer que seja o caminho",
    texto: "Organizar o básico vale mais do que escolher o regime certo. Estas medidas reduzem o risco e o imposto em qualquer das situações.",
    pontos: [
      "Use uma conta só para receber dos alunos, mesmo como pessoa física.",
      "Guarde recibo de toda despesa da atividade (livro-caixa): ela reduz a base do carnê-leão.",
      "O carnê-leão vence no último dia útil do mês seguinte ao recebimento (guia DARF).",
      "Antes de abrir empresa, leve esta tela para um contador e peça a simulação do seu caso, com os seus custos reais.",
      "Em 2027, inscreva-se no CNPJ de pessoa física se continuar sem empresa.",
      "Revise o enquadramento todo ano e sempre que a renda mudar de patamar.",
      "No app, o Financeiro registra cada mensalidade paga: é ele que alimenta a renda desta tela.",
    ],
  },
];

export const NOMES_CENARIO = { pf: "Pessoa física", simples: "Simples", presumido: "Lucro Presumido" };

// Cor de cada forma de trabalhar nos gráficos (as mesmas em todos).
export const COR_CENARIO = { pf: "rgb(var(--cor-erro))", simples: "rgb(var(--cor-marca))", presumido: "rgb(var(--cor-roxo-texto))" };
