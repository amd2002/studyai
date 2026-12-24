-- StudyAI : la progression (`progress`) et chaque cours sont des documents JSON privés.
create table public.documents (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 100),
  data jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, name)
);

comment on table public.documents is 'Documents de StudyAI, visibles seulement par leur propriétaire.';

alter table public.documents enable row level security;

create policy "Lire ses documents" on public.documents
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Créer ses documents" on public.documents
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Modifier ses documents" on public.documents
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Pas de suppression : un cours effacé garde une trace, pour ne pas revenir depuis un autre appareil.
revoke all on public.documents from anon, authenticated;
grant select, insert, update on public.documents to authenticated;

-- L'heure du serveur sert de numéro de version : celle des téléphones peut être fausse.
create function public.touch_updated_at() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function public.touch_updated_at() from public, anon, authenticated;

create trigger documents_touch before insert or update on public.documents
  for each row execute function public.touch_updated_at();
