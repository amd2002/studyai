-- StudyAI : rappels envoyés au téléphone, pour qu'une notification touchée ouvre l'app.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- Un téléphone qui a accepté les rappels. L'adresse vient d'Apple, de Google, etc.
create table public.reminders (
  endpoint text primary key check (
    length(endpoint) <= 1000
    and endpoint ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'
  ),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.reminders is 'Téléphones qui reçoivent les rappels, visibles seulement par leur propriétaire.';

create index reminders_user on public.reminders (user_id);
alter table public.reminders enable row level security;

create policy "Lire ses rappels" on public.reminders
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Activer ses rappels" on public.reminders
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Couper ses rappels" on public.reminders
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.reminders from anon, authenticated;
grant select, insert, delete on public.reminders to authenticated;
grant select, delete on public.reminders to service_role;

-- Une seule ligne, lue seulement par le serveur : le mot de passe de l'envoi et la clé de signature.
-- La clé est fabriquée par la fonction `reminders` : personne n'a à la copier.
create table public.reminder_secrets (
  id boolean primary key default true check (id),
  token text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  signing_key jsonb
);

comment on table public.reminder_secrets is 'Secrets des rappels, inaccessibles depuis l''app.';

alter table public.reminder_secrets enable row level security;
revoke all on public.reminder_secrets from anon, authenticated;
grant select, update on public.reminder_secrets to service_role;
insert into public.reminder_secrets default values;

create function public.send_reminders() returns void
  language sql set search_path = '' as $$
  select net.http_post(
    url := 'https://czslrctvatojlsxmydfq.supabase.co/functions/v1/reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-reminder-token', token),
    timeout_milliseconds := 20000
  )
  from public.reminder_secrets
  where exists (select from public.reminders);
$$;
revoke all on function public.send_reminders() from public, anon, authenticated;

-- 8 h 46, 12 h 46, 16 h 46, 19 h 46 et 21 h 46 en Chine (la base compte en heure UTC).
select cron.schedule('studyai-reminders', '46 0,4,8,11,13 * * *', 'select public.send_reminders()');
