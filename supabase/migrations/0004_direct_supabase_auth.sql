-- LOKA DZ: authentification directe via Supabase Auth, sans Edge Function.
-- Migration autonome : la table profil existe aussi si la migration 0001 n'a pas encore été lancée.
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

-- Le marqueur est appliqué côté base avant le trigger TESTE afin d'isoler les comptes.
create or replace function public.loka_mark_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if coalesce(new.raw_user_meta_data->>'app','') = 'loka' then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('app','loka');
  end if;
  return new;
end;
$$;

drop trigger if exists loka_mark_auth_user_before_insert on auth.users;
create trigger loka_mark_auth_user_before_insert
before insert on auth.users
for each row execute function public.loka_mark_auth_user();

-- Crée le profil automatiquement même si Supabase demande de confirmer l'e-mail.
create or replace function public.loka_create_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_name text := trim(coalesce(new.raw_user_meta_data->>'full_name',''));
  v_phone text := regexp_replace(coalesce(new.raw_user_meta_data->>'phone',''), '[[:space:]().-]', '', 'g');
begin
  if coalesce(new.raw_app_meta_data->>'app','') <> 'loka' then
    return new;
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 70 then
    v_name := 'Utilisateur LOKA';
  end if;
  if char_length(v_phone) < 8 or char_length(v_phone) > 20 then
    v_phone := 'LOKA-' || right(new.id::text, 12);
  end if;
  insert into public.profiles(id, full_name, phone, email)
  values(new.id, v_name, v_phone, lower(new.email))
  on conflict (id) do update
    set full_name = excluded.full_name,
        phone = excluded.phone,
        email = excluded.email;
  return new;
end;
$$;

drop trigger if exists loka_create_profile_after_signup on auth.users;
create trigger loka_create_profile_after_signup
after insert on auth.users
for each row execute function public.loka_create_profile_from_auth();

alter table public.profiles enable row level security;
drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);
