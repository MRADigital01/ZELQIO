-- ZELQIO database schema for Supabase SQL Editor.
-- Run this after creating the Supabase project. It is safe to run once on a new project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  preferences jsonb not null default '{}'::jsonb,
  memory_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  storage_path text not null unique,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.seo_records (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  target text not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_updated_idx on public.projects(user_id, updated_at desc);
create index if not exists conversations_user_updated_idx on public.conversations(user_id, updated_at desc);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id, created_at);
create index if not exists notes_user_updated_idx on public.notes(user_id, updated_at desc);
create index if not exists files_user_created_idx on public.files(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.notes enable row level security;
alter table public.files enable row level security;
alter table public.seo_records enable row level security;

drop policy if exists profiles_owner on public.profiles;
create policy profiles_owner on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists projects_owner on public.projects;
create policy projects_owner on public.projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists conversations_owner on public.conversations;
create policy conversations_owner on public.conversations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists messages_owner on public.messages;
create policy messages_owner on public.messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists notes_owner on public.notes;
create policy notes_owner on public.notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists files_owner on public.files;
create policy files_owner on public.files for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists seo_owner on public.seo_records;
create policy seo_owner on public.seo_records for all using (auth.uid() = owner_user_id) with check (auth.uid() = owner_user_id);

insert into storage.buckets (id, name, public) values ('zelqio-files', 'zelqio-files', false) on conflict (id) do nothing;
drop policy if exists files_storage_owner on storage.objects;
create policy files_storage_owner on storage.objects for all using (bucket_id = 'zelqio-files' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'zelqio-files' and (storage.foldername(name))[1] = auth.uid()::text);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', '')) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
