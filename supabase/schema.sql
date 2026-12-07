-- ============================================================================
-- OWG — Esquema da base de dados (Supabase / PostgreSQL)
-- Cole este ficheiro inteiro em: Supabase → SQL Editor → New query → Run
-- ============================================================================

create extension if not exists pgcrypto;

-- ------------------------------- Propriedades -------------------------------
create table if not exists public.properties (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  title       text not null check (char_length(title) between 2 and 140),
  type        text not null default 'Moradia',        -- tipologia
  location    text not null check (char_length(location) between 2 and 120),
  price       numeric(14,2) not null default 0 check (price >= 0),
  area        numeric(10,2) not null default 0 check (area >= 0),   -- m²
  bedrooms    int not null default 0 check (bedrooms >= 0),
  bathrooms   int not null default 0 check (bathrooms >= 0),
  status      text not null default 'disponivel'
              check (status in ('disponivel','reservado','vendido','oculto')),
  description text not null default '',
  images      jsonb not null default '[]'::jsonb      -- lista de URLs; a 1.ª é a capa
);

-- ------------------------- Pedidos de contacto/visita -----------------------
create table if not exists public.contact_requests (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  kind           text not null default 'contacto' check (kind in ('contacto','visita')),
  name           text not null check (char_length(name) between 2 and 120),
  email          text check (email is null or (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  phone          text check (phone is null or char_length(phone) <= 40),
  subject        text check (subject is null or char_length(subject) <= 200),
  message        text check (message is null or char_length(message) <= 4000),
  property_id    uuid references public.properties(id) on delete set null,
  property_title text check (property_title is null or char_length(property_title) <= 200),
  visit_date     date,
  status         text not null default 'novo'
                 check (status in ('novo','contactado','visita','proposta','fechado','perdido')),
  source         text not null default 'site'
                 check (source in ('site','telefone','whatsapp','email','presencial','redes','indicacao','outro')),
  notes          text check (notes is null or char_length(notes) <= 4000)
);

-- ----------------------------------------------------------------------------
-- MIGRAÇÃO (só se já tinha corrido a versão anterior deste ficheiro):
-- alter table public.contact_requests drop constraint if exists contact_requests_status_check;
-- alter table public.contact_requests alter column email drop not null;
-- alter table public.contact_requests alter column message drop not null;
-- alter table public.contact_requests drop constraint if exists contact_requests_email_check;
-- alter table public.contact_requests drop constraint if exists contact_requests_message_check;
-- update public.contact_requests set status = 'contactado' where status = 'lido';
-- alter table public.contact_requests add constraint contact_requests_status_check
--   check (status in ('novo','contactado','visita','proposta','fechado','perdido'));
-- alter table public.contact_requests add column if not exists source text not null default 'site'
--   check (source in ('site','telefone','whatsapp','email','presencial','redes','indicacao','outro'));
-- alter table public.contact_requests add column if not exists notes text;
-- ----------------------------------------------------------------------------

-- ------------------------------ Textos do site ------------------------------
create table if not exists public.site_content (
  key   text primary key check (char_length(key) <= 80),
  value text not null default '' check (char_length(value) <= 4000)
);

-- ============================================================================
-- Segurança ao nível da linha (RLS)
-- ============================================================================
alter table public.properties       enable row level security;
alter table public.contact_requests enable row level security;
alter table public.site_content     enable row level security;

-- Propriedades: o público vê tudo exceto "oculto"; o administrador vê e altera tudo
drop policy if exists "public read properties"  on public.properties;
drop policy if exists "admin read properties"   on public.properties;
drop policy if exists "admin write properties"  on public.properties;
create policy "public read properties" on public.properties for select using (status <> 'oculto');
create policy "admin read properties"  on public.properties for select to authenticated using (true);
create policy "admin write properties" on public.properties for all    to authenticated using (true) with check (true);

-- Pedidos: qualquer visitante pode ENVIAR (nunca ler); só o administrador lê/gere
drop policy if exists "anyone can send request" on public.contact_requests;
drop policy if exists "admin manage requests"   on public.contact_requests;
create policy "anyone can send request" on public.contact_requests for insert to anon, authenticated
  with check (status = 'novo' and source = 'site' and email is not null and message is not null and char_length(message) >= 5);
create policy "admin manage requests"   on public.contact_requests for all to authenticated
  using (true) with check (true);

-- Textos do site: leitura pública; escrita só do administrador
drop policy if exists "public read content" on public.site_content;
drop policy if exists "admin write content" on public.site_content;
create policy "public read content" on public.site_content for select using (true);
create policy "admin write content" on public.site_content for all to authenticated using (true) with check (true);

-- ============================================================================
-- Armazenamento de fotografias (bucket público "properties")
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('properties', 'properties', true)
on conflict (id) do nothing;

drop policy if exists "public read images"  on storage.objects;
drop policy if exists "admin upload images" on storage.objects;
drop policy if exists "admin update images" on storage.objects;
drop policy if exists "admin delete images" on storage.objects;
create policy "public read images"  on storage.objects for select using (bucket_id = 'properties');
create policy "admin upload images" on storage.objects for insert to authenticated with check (bucket_id = 'properties');
create policy "admin update images" on storage.objects for update to authenticated using (bucket_id = 'properties');
create policy "admin delete images" on storage.objects for delete to authenticated using (bucket_id = 'properties');
