-- X-Tron — Marco 1: catálogo de motos
-- Tabelas, RLS, bucket de fotos e trava de cota (Supabase Free: 1 GB de armazenamento).

-- ============ Equipe com acesso ao painel ============
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  papel      text not null default 'editor' check (papel in ('admin', 'editor')),
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

create policy "admins: cada um vê o próprio registro"
  on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- ============ Motos ============
create table public.motos (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome            text not null check (char_length(nome) between 2 and 80),
  preco_centavos  integer check (preco_centavos is null or preco_centavos between 0 and 100000000),
  preco_obs       text check (char_length(preco_obs) <= 80),
  descricao       text check (char_length(descricao) <= 4000),
  especificacoes  text[] not null default '{}' check (cardinality(especificacoes) <= 40),
  status          text not null default 'rascunho' check (status in ('rascunho', 'publicado', 'vendido')),
  destaque        boolean not null default false,
  ordem           integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index motos_status_ordem_idx on public.motos (status, destaque desc, ordem, created_at desc);
alter table public.motos enable row level security;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger motos_touch before update on public.motos
  for each row execute function public.touch_updated_at();

create policy "motos: público vê publicadas e vendidas"
  on public.motos for select to anon, authenticated
  using (status in ('publicado', 'vendido') or (select public.is_staff()));
create policy "motos: equipe cria"   on public.motos for insert to authenticated with check ((select public.is_staff()));
create policy "motos: equipe edita"  on public.motos for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "motos: equipe apaga"  on public.motos for delete to authenticated using ((select public.is_staff()));

-- ============ Fotos (só o caminho; o arquivo fica no Storage) ============
create table public.moto_fotos (
  id          uuid primary key default gen_random_uuid(),
  moto_id     uuid not null references public.motos (id) on delete cascade,
  caminho     text not null,
  caminho_mini text not null,
  largura     integer,
  altura      integer,
  bytes       integer,
  ordem       integer not null default 0,
  created_at  timestamptz not null default now()
);
create index moto_fotos_moto_idx on public.moto_fotos (moto_id, ordem);
alter table public.moto_fotos enable row level security;

create policy "fotos: público vê fotos de motos visíveis"
  on public.moto_fotos for select to anon, authenticated
  using (exists (select 1 from public.motos m where m.id = moto_id
                 and (m.status in ('publicado', 'vendido') or (select public.is_staff()))));
create policy "fotos: equipe cria"  on public.moto_fotos for insert to authenticated with check ((select public.is_staff()));
create policy "fotos: equipe edita" on public.moto_fotos for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "fotos: equipe apaga" on public.moto_fotos for delete to authenticated using ((select public.is_staff()));

grant select on public.motos, public.moto_fotos to anon, authenticated;
grant insert, update, delete on public.motos, public.moto_fotos to authenticated;
grant select on public.admins to authenticated;

-- ============ Storage: bucket de fotos + trava de cota ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('motos', 'motos', true, 2097152, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Uso total do Storage do projeto, em bytes
create or replace function public.storage_uso_bytes()
returns bigint
language sql stable security definer set search_path = ''
as $$ select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects $$;

-- Limites: alerta aos 70%, bloqueio de upload aos 80% de 1 GB
create or replace function public.storage_cota()
returns json
language sql stable security definer set search_path = ''
as $$
  select json_build_object(
    'usado_bytes', public.storage_uso_bytes(),
    'limite_bytes', 1073741824,
    'alerta_bytes', 751619277,
    'bloqueio_bytes', 858993459)
$$;

create or replace function public.storage_pode_enviar()
returns boolean
language sql stable security definer set search_path = ''
as $$ select public.storage_uso_bytes() < 858993459 $$;

revoke execute on function public.storage_uso_bytes(), public.storage_cota(), public.storage_pode_enviar() from public, anon;
grant execute on function public.storage_cota(), public.storage_pode_enviar() to authenticated;

create policy "storage motos: equipe lista"
  on storage.objects for select to authenticated
  using (bucket_id = 'motos' and (select public.is_staff()));

create policy "storage motos: equipe envia (respeitando a cota)"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'motos' and (select public.is_staff()) and (select public.storage_pode_enviar()));
create policy "storage motos: equipe substitui"
  on storage.objects for update to authenticated
  using (bucket_id = 'motos' and (select public.is_staff()));
create policy "storage motos: equipe apaga"
  on storage.objects for delete to authenticated
  using (bucket_id = 'motos' and (select public.is_staff()));
