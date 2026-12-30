-- Controle de gastos: uma linha por lançamento, conta recorrente, dívida, cartão ou categoria.
-- Cada pessoa só enxerga e altera as próprias linhas.
create table if not exists public.itens (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) <= 80),
  doc jsonb not null check (pg_column_size(doc) < 20000),
  primary key (user_id, id)
);

alter table public.itens enable row level security;

revoke all on public.itens from anon;
revoke all on public.itens from authenticated;
grant select, insert, update, delete on public.itens to authenticated;

create policy "ver os proprios itens" on public.itens
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "criar os proprios itens" on public.itens
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "alterar os proprios itens" on public.itens
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "apagar os proprios itens" on public.itens
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Chamada uma vez por dia pelo GitHub para o projeto grátis não pausar. Não lê nem altera dados.
create or replace function public.acordado() returns timestamptz
  language sql stable security invoker set search_path = ''
  as $$ select pg_catalog.now() $$;
revoke all on function public.acordado() from public;
grant execute on function public.acordado() to anon, authenticated;
