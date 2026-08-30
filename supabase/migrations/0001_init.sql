-- =====================================================================
-- 0001 — schéma initial (items, subtasks)
-- Supabase > SQL Editor > New query > coller > Run
-- Ré-exécutable sans erreur.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Types énumérés ----------
do $$ begin
  create type item_type as enum ('examen', 'koursovaia', 'deadline', 'projet');
exception when duplicate_object then null; end $$;

do $$ begin
  create type item_status as enum ('a_faire', 'en_cours', 'fait', 'abandonne');
exception when duplicate_object then null; end $$;

do $$ begin
  create type item_priority as enum ('basse', 'moyenne', 'haute');
exception when duplicate_object then null; end $$;

-- ---------- Éléments suivis ----------
create table if not exists public.items (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(trim(title)) > 0),
  type         item_type not null,
  description  text,
  due_date     date,
  status       item_status not null default 'a_faire',
  priority     item_priority not null default 'moyenne',
  analysis     jsonb,
  analyzed_at  timestamptz,
  -- prêt pour du multi-utilisateur plus tard : nullable aujourd'hui
  user_id      uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  -- date limite obligatoire sauf pour les projets perso
  constraint items_due_date_required check (type = 'projet' or due_date is not null)
);

-- ---------- Sous-étapes ----------
create table if not exists public.subtasks (
  id         uuid primary key default gen_random_uuid(),
  item_id    uuid not null references public.items(id) on delete cascade,
  title      text not null check (char_length(trim(title)) > 0),
  done       boolean not null default false,
  due_date   date,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Index ----------
create index if not exists items_due_date_idx  on public.items (due_date);
create index if not exists items_status_idx    on public.items (status);
create index if not exists items_type_idx      on public.items (type);
create index if not exists subtasks_item_idx   on public.subtasks (item_id, position);
create index if not exists subtasks_due_idx    on public.subtasks (due_date) where done = false;

-- ---------- updated_at automatique ----------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists items_set_updated_at on public.items;
create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

-- ---------- Sécurité ----------
-- RLS activé et AUCUNE policy : la clé publique anon ne peut rien lire ni écrire.
-- Seule la clé service_role, utilisée côté serveur Next.js, passe.
alter table public.items    enable row level security;
alter table public.subtasks enable row level security;
