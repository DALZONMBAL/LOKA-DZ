-- LOKA DZ: profile data and server-only authentication throttling.
-- The PIN is NEVER stored in this schema. Supabase Auth stores its password hash.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 70),
  phone text not null unique check (char_length(phone) between 8 and 20),
  email text not null unique,
  neighborhood text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Only the Edge Function service role may access this table.
create table if not exists public.auth_attempts (
  id bigint generated always as identity primary key,
  identifier_hash text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists auth_attempts_identifier_created_idx
  on public.auth_attempts (identifier_hash, created_at desc);
create index if not exists auth_attempts_ip_created_idx
  on public.auth_attempts (ip_hash, created_at desc);

alter table public.auth_attempts enable row level security;
revoke all on public.auth_attempts from anon, authenticated;

-- Users may edit their display name, but identity fields must stay in sync
-- with Supabase Auth and can only be changed through a trusted server workflow.
create or replace function public.prevent_profile_identity_change()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and (
    new.phone is distinct from old.phone or
    new.email is distinct from old.email
  ) then
    raise exception 'Phone and email changes require account support.';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_identity_guard on public.profiles;
create trigger profiles_identity_guard
before update on public.profiles
for each row execute function public.prevent_profile_identity_change();
