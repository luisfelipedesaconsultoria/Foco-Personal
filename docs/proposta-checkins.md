# Proposta: aproveitar os check-ins do aluno (para validar)

Nada disto foi implementado. É a ideia para você aprovar, ajustar ou cortar.

## O que existe hoje e o que se perde

| Check-in | Quando | O que o aluno responde | O que acontece depois |
|---|---|---|---|
| **De chegada (treino a treino)** | Ao iniciar um treino | Energia, sono, humor (1 a 5), dor (e onde), observação, dieta, refeição antes, álcool, água | Fica guardado na sessão (`treino_sessoes.checkin`). Só aparece no atendimento presencial, na hora. Depois some da vista: não entra na tela inicial nem nos relatórios. |
| **Mensal** | Pedido pelo personal | Adesão, energia, satisfação (+ dieta, álcool) e um texto | **Sobrescreve** a avaliação do último período: o check-in de ontem apaga o de antes. Não existe histórico nem tendência. |

Resultado: o aluno responde toda vez, o personal quase não vê retorno, e o dado que poderia explicar um treino ruim ou uma queda de carga não é cruzado com nada.

## Proposta em 4 partes (do mais seguro ao mais ambicioso)

### 1. Guardar o histórico do check-in mensal (corrige a perda)
- Cada check-in mensal vira um registro próprio (data, notas, texto). Hoje ele só atualiza o período.
- Mudança aditiva: nova tabela, a antiga continua igual. Precisa de migração (só com seu OK).

### 2. Bloco "Como você chegou" nos relatórios
- No **relatório semanal**: média da semana de energia, sono e humor; quantos treinos tiveram dor (e onde); dieta seguida em X de Y treinos; água e álcool. Uma frase de leitura, por exemplo: "Nos dias de sono ruim a carga ficou 8% menor".
- No **relatório de avaliações**: o resumo do período (últimos 30 dias) ao lado das medidas, para explicar o que mudou.
- Só aparece se o aluno respondeu. Sem resposta, o bloco não existe.

### 3. Tela inicial
- **Aluno**: um cartão leve "Sua semana em sinais" (energia e sono em barrinhas, sequência de check-ins) e uma dica curta quando há padrão (ex.: sono baixo 3 dias seguidos).
- **Personal**: em Hoje e em Atenção, alertas por aluno: dor repetida no mesmo local, sono ou energia caindo, 3 treinos seguidos sem check-in, dieta "não" por 2 semanas. Cada alerta leva à ficha com o histórico.

### 4. Regras que o personal liga ou desliga (princípio "quem decide é o personal")
- Em Combinados, por aluno e como padrão: quais perguntas fazer, se o aluno vê o bloco "Como você chegou", se os alertas viram aviso para o personal.
- Perguntas sensíveis (álcool, dieta) desligáveis individualmente.

## O que preciso que você decida
1. Aprova guardar o histórico mensal (parte 1, exige migração)?
2. O bloco "Como você chegou" entra nos dois relatórios, só no semanal ou em nenhum?
3. Quais alertas o personal quer ver na tela inicial (lista da parte 3)?
4. O aluno vê o próprio bloco, ou só o personal?
