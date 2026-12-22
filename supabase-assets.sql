-- Etapa 1: patrimônio institucional. Migration aditiva e exclusiva para perfil TIC.
-- Aplicar ao Supabase de produção somente após backup restaurável e revisão do estado atual do schema.
begin;

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  asset_number text not null check (char_length(btrim(asset_number)) between 1 and 80),
  category text not null check (category in ('computacao', 'impressao', 'rede', 'telefonia', 'perifericos')),
  device_type text not null,
  hostname text,
  serial_number text,
  department_id text references public.departments(id) on delete set null,
  location text,
  responsible_user_id uuid references public.profiles(id) on delete set null,
  status text not null default 'em_uso' check (status in ('em_uso', 'estoque', 'manutencao', 'baixado')),
  notes text,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assets_category_type_check check (
    (category = 'computacao' and device_type in ('Desktop', 'Notebook', 'Servidor')) or
    (category = 'impressao' and device_type in ('Impressora', 'Multifuncional', 'Scanner')) or
    (category = 'rede' and device_type in ('Switch', 'Roteador', 'Ponto de acesso', 'Firewall')) or
    (category = 'telefonia' and device_type in ('Telefone IP', 'Aparelho móvel')) or
    (category = 'perifericos' and device_type in ('Monitor', 'Nobreak', 'Projetor', 'Outro periférico'))
  )
);

create unique index if not exists assets_asset_number_ci_unique
  on public.assets (lower(btrim(asset_number)));
create index if not exists assets_category_type_idx on public.assets (category, device_type);
create index if not exists assets_department_status_idx on public.assets (department_id, status);
create index if not exists assets_serial_number_idx on public.assets (serial_number) where serial_number is not null;

create table if not exists public.asset_audit_events (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.assets(id) on delete set null,
  asset_number_snapshot text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('created', 'updated', 'deleted')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists asset_audit_events_asset_created_idx
  on public.asset_audit_events (asset_id, created_at desc);

alter table public.assets enable row level security;
alter table public.asset_audit_events enable row level security;

revoke all on public.assets from anon;
revoke all on public.asset_audit_events from anon;
grant select, insert, update on public.assets to authenticated;
grant select on public.asset_audit_events to authenticated;
revoke delete on public.assets from authenticated;
revoke insert, update, delete on public.asset_audit_events from authenticated;

drop policy if exists assets_tic_read on public.assets;
create policy assets_tic_read on public.assets
  for select to authenticated using (public.current_user_role() = 'tic');

drop policy if exists assets_tic_insert on public.assets;
create policy assets_tic_insert on public.assets
  for insert to authenticated with check (
    public.current_user_role() = 'tic'
    and created_by::text = auth.uid()::text
  );

drop policy if exists assets_tic_update on public.assets;
create policy assets_tic_update on public.assets
  for update to authenticated
  using (public.current_user_role() = 'tic')
  with check (public.current_user_role() = 'tic');

drop policy if exists asset_audit_events_tic_read on public.asset_audit_events;
create policy asset_audit_events_tic_read on public.asset_audit_events
  for select to authenticated using (public.current_user_role() = 'tic');

create or replace function public.set_asset_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists assets_set_updated_at on public.assets;
create trigger assets_set_updated_at before update on public.assets
for each row execute function public.set_asset_updated_at();

create or replace function public.audit_asset_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asset_id uuid;
  v_asset_number text;
  v_action text;
  v_before jsonb;
  v_after jsonb;
begin
  if tg_op = 'INSERT' then
    v_asset_id := new.id;
    v_asset_number := new.asset_number;
    v_action := 'created';
    v_after := to_jsonb(new);
  elsif tg_op = 'UPDATE' then
    v_asset_id := new.id;
    v_asset_number := new.asset_number;
    v_action := 'updated';
    v_before := to_jsonb(old);
    v_after := to_jsonb(new);
  else
    v_asset_id := old.id;
    v_asset_number := old.asset_number;
    v_action := 'deleted';
    v_before := to_jsonb(old);
  end if;

  insert into public.asset_audit_events (asset_id, asset_number_snapshot, actor_id, action, before_data, after_data)
  values (v_asset_id, v_asset_number, auth.uid(), v_action, v_before, v_after);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function public.audit_asset_change() from public;
drop trigger if exists assets_audit_change on public.assets;
create trigger assets_audit_change after insert or update or delete on public.assets
for each row execute function public.audit_asset_change();

do $$
begin
  alter publication supabase_realtime add table public.assets;
exception when duplicate_object then null;
end;
$$;

notify pgrst, 'reload schema';
commit;
