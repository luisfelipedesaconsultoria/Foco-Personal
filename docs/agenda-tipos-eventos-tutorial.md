# Agenda com tipos, eventos e tutorial

## Agenda: o que o personal pode marcar

Agenda → **Marcar** pergunta primeiro o que será marcado:

| Tipo (`tipo`) | Para quem | Particularidades |
| --- | --- | --- |
| Atendimento (`atendimento`) | um aluno ou só o personal | repete toda semana; "Atender agora" abre o atendimento |
| Aula avulsa (`aula`) | um aluno ou só o personal | aula única, com local |
| Aula em grupo (`aula_grupo`) | todos os alunos ou só o personal | repete toda semana; abre a aula ao vivo |
| Avaliação física (`avaliacao`) | sempre um aluno | abre a avaliação do aluno |
| Evento (`evento`) | todos os alunos (padrão) ou um aluno | nome, local, descrição; aparece no calendário e no início |
| Compromisso (`outro`) | só o personal (padrão), um aluno ou todos | do zero, sem tipo definido |

- **Para todos** (`para_todos`): só vale sem aluno específico. Cada aluno ativo do personal vê o item na agenda e, se for evento, no início.
- **Avisar** (`avisar`, padrão ligado): manda o aviso (regra `agenda_marcou`, que o personal já pode desligar em Avisos e automações) ao aluno ou a todos os ativos. Alunos aguardando aprovação não recebem.
- Itens antigos viram `atendimento` e continuam iguais.
- O lembrete antes do horário (job `agendaPush`) e o resumo da manhã do personal passam a usar o nome do tipo; eventos entram no resumo à parte.

## Onde os eventos aparecem

Os eventos ficam na Agenda (aba Eventos), para o personal e para o aluno. Desde o corte do Hoje e do Início em 4 blocos (23/12/2026) não há mais o cartão **Próximos eventos** nessas duas telas.

## Tutorial

- Personal: Mais → Ajuda → **Tutorial** (`/treinador/tutorial`).
- Aluno: Conta → Ajuda → **Como usar o app** (`/aluno/tutorial`). O aluno não tem menu Mais; Conta é o equivalente.
- O conteúdo está em `src/lib/tutorial.js`: ao mudar um menu, atualize o tutorial no mesmo commit.

## Migração

`supabase/migrations/0040_agenda_tipos.sql` (colunas `tipo`, `local`, `para_todos` em `agenda`) foi aplicada no banco (projeto GO-ON) e as colunas já estão em `functions/test/schema-real.json`.

## Testes

- Servidor: `functions/test/agenda.test.js` (tipos, para todos, aviso, visibilidade por aluno, próximos eventos, destinos).
- Navegador: `scripts/fluxos-agenda-tipos.mjs` e `scripts/fluxos-tutorial.mjs` (com o demo em `VITE_ENABLE_DEMO=true npx vite --port 5199 --strictPort`).
