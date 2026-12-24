# Homologação (ambiente de teste de verdade)

**Decisão (24/12/2026): fica para quando existir o primeiro personal pagante.** Até lá, o modo demonstração (`?demo=`) e os testes do servidor, que usam banco de mentira, bastam para testar sem tocar dado real.

## Quando fizer

- Um projeto Supabase de homologação e um projeto Firebase de homologação, separados dos de produção, com dados sintéticos (personal, alunos, treinos e cobranças inventados).
- As migrações entram primeiro na homologação, com `node scripts/migracoes.mjs` conferindo o livro, e só depois em produção (com backup conferido, como manda o runbook).
- Pré-visualização do front **apenas contra a homologação**: nunca apontar um build de teste para a API de produção.
- Aceite: testar cobrança e assinatura de ponta a ponta sem tocar dado real de ninguém.

## O que é do dono

Criar os dois projetos e os segredos da homologação (consoles do Supabase e do Firebase). Nada disso se faz por código nem se pede credencial por conversa.
