-- LOKA DZ marketplace data. These tables are separate from all TESTE tables.
create table if not exists public.loka_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  description text not null default '',
  price text not null,
  area text not null,
  category text not null,
  condition text not null,
  image_url text not null,
  tag text,
  status text not null default 'active' check (status in ('active','sold','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists loka_listings_active_created_idx on public.loka_listings(status, created_at desc);
alter table public.loka_listings enable row level security;
drop policy if exists "Public can view active LOKA listings" on public.loka_listings;
create policy "Public can view active LOKA listings" on public.loka_listings for select using (status='active' or owner_id=auth.uid());
drop policy if exists "LOKA users can create own listings" on public.loka_listings;
create policy "LOKA users can create own listings" on public.loka_listings for insert to authenticated with check (owner_id=auth.uid() and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');
drop policy if exists "LOKA users can update own listings" on public.loka_listings;
create policy "LOKA users can update own listings" on public.loka_listings for update to authenticated using (owner_id=auth.uid() and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka') with check (owner_id=auth.uid() and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

create table if not exists public.loka_conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.loka_listings(id) on delete set null,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  last_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint loka_distinct_participants check (buyer_id <> seller_id),
  constraint loka_unique_listing_conversation unique(listing_id,buyer_id,seller_id)
);
create index if not exists loka_conversations_buyer_updated_idx on public.loka_conversations(buyer_id,updated_at desc);
create index if not exists loka_conversations_seller_updated_idx on public.loka_conversations(seller_id,updated_at desc);
alter table public.loka_conversations enable row level security;
drop policy if exists "Participants can view LOKA conversations" on public.loka_conversations;
create policy "Participants can view LOKA conversations" on public.loka_conversations for select to authenticated using (auth.uid() in (buyer_id,seller_id) and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');
drop policy if exists "LOKA buyers can start conversations" on public.loka_conversations;
create policy "LOKA buyers can start conversations" on public.loka_conversations for insert to authenticated with check (auth.uid()=buyer_id and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');
drop policy if exists "Participants can update LOKA conversations" on public.loka_conversations;
create policy "Participants can update LOKA conversations" on public.loka_conversations for update to authenticated using (auth.uid() in (buyer_id,seller_id) and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka') with check (auth.uid() in (buyer_id,seller_id) and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka');

create table if not exists public.loka_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.loka_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists loka_messages_conversation_created_idx on public.loka_messages(conversation_id,created_at);
alter table public.loka_messages enable row level security;
drop policy if exists "Conversation participants can read LOKA messages" on public.loka_messages;
create policy "Conversation participants can read LOKA messages" on public.loka_messages for select to authenticated using (
  coalesce(auth.jwt()->'app_metadata'->>'app','')='loka' and exists (
    select 1 from public.loka_conversations c where c.id=conversation_id and auth.uid() in (c.buyer_id,c.seller_id)
  )
);
drop policy if exists "LOKA participants can send messages" on public.loka_messages;
create policy "LOKA participants can send messages" on public.loka_messages for insert to authenticated with check (
  sender_id=auth.uid() and coalesce(auth.jwt()->'app_metadata'->>'app','')='loka' and exists (
    select 1 from public.loka_conversations c where c.id=conversation_id and auth.uid() in (c.buyer_id,c.seller_id)
  )
);
