
-- Apply this migration only to an existing ZELQIO database created with the older schema.sql.
create extension if not exists pgcrypto;

create table if not exists public.owner_claims (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  claimed_at timestamptz not null default now()
);

alter table public.profiles add column if not exists role text not null default 'user';
alter table public.files add column if not exists index_status text not null default 'stored_pending_parser';
alter table public.seo_records add column if not exists domain text;
alter table public.seo_records add column if not exists niche text not null default '';
alter table public.seo_records add column if not exists da numeric(5,2);
alter table public.seo_records add column if not exists dr numeric(5,2);
alter table public.seo_records add column if not exists organic_traffic bigint;
alter table public.seo_records add column if not exists traffic_country text not null default '';
alter table public.seo_records add column if not exists spam_score numeric(5,2);
alter table public.seo_records add column if not exists guest_post_available boolean not null default false;
alter table public.seo_records add column if not exists source_file text not null default '';

update public.seo_records
set domain = lower(regexp_replace(regexp_replace(coalesce(target,''), '^https?://', ''), '/$', ''))
where domain is null;

-- Keep the newest row for each normalized domain before enforcing uniqueness.
with ranked as (
  select ctid,
         row_number() over (
           partition by domain
           order by updated_at desc nulls last, created_at desc nulls last
         ) as rn
  from public.seo_records
)
delete from public.seo_records s
using ranked r
where s.ctid = r.ctid and r.rn > 1;

alter table public.seo_records alter column domain set not null;
alter table public.seo_records alter column target drop not null;

create unique index if not exists seo_records_domain_unique
on public.seo_records(domain);

create table if not exists public.seo_audit_log (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  record_id uuid references public.seo_records(id) on delete set null,
  action text not null,
  snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_id uuid not null references public.files(id) on delete cascade,
  filename text not null,
  source_label text not null default '',
  content text not null,
  created_at timestamptz not null default now()
);

-- Existing installations: claim Owner for the earliest registered account exactly once.
insert into public.owner_claims (singleton, user_id)
select true, id
from auth.users
order by created_at asc
limit 1
on conflict (singleton) do nothing;

update public.profiles p
set role = 'owner'
where exists (
  select 1
  from public.owner_claims oc
  where oc.singleton and oc.user_id = p.id
);

alter table public.owner_claims enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.seo_audit_log enable row level security;

drop policy if exists knowledge_owner on public.knowledge_chunks;

create policy knowledge_owner
on public.knowledge_chunks
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists seo_owner on public.seo_records;

create policy seo_owner
on public.seo_records
for all
using (
  exists (
    select 1
    from public.owner_claims oc
    where oc.singleton and oc.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.owner_claims oc
    where oc.singleton and oc.user_id = auth.uid()
  )
);

drop policy if exists seo_audit_owner on public.seo_audit_log;

create policy seo_audit_owner
on public.seo_audit_log
for all
using (
  exists (
    select 1
    from public.owner_claims oc
    where oc.singleton and oc.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.owner_claims oc
    where oc.singleton and oc.user_id = auth.uid()
  )
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name','')
  )
  on conflict (id) do nothing;

  perform pg_advisory_xact_lock(hashtext('zelqio_first_owner_claim'));

  insert into public.owner_claims (singleton, user_id)
  values (true, new.id)
  on conflict (singleton) do nothing;

  if exists (
    select 1
    from public.owner_claims
    where singleton = true and user_id = new.id
  ) then
    update public.profiles
    set role = 'owner'
    where id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();
