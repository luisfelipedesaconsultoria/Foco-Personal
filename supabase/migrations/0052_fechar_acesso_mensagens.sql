-- Fecha por escrito o acesso direto à tabela de mensagens (chat aluno e personal).
-- Hoje ela já está fechada (RLS ligado e sem acesso para anon/authenticated), mas a migração que a criou não trazia o revoke
-- como as demais. Esta deixa a garantia registrada e à prova de mudança futura nos privilégios padrão do Supabase.
-- Só tira permissão que ninguém deveria ter: nada que já funciona muda (o servidor usa a service_role).

alter table public.mensagens enable row level security;
revoke all on public.mensagens from anon, authenticated;
