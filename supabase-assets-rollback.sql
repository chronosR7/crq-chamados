-- Reversão da Etapa 1. Remove somente os objetos criados por supabase-assets.sql.
-- Interrompe a reversão se já houver ativos ou eventos para evitar perda de dados.
begin;

do $$
declare
  has_rows boolean;
begin
  if to_regclass('public.assets') is not null then
    execute 'select exists (select 1 from public.assets)' into has_rows;
    if has_rows then
      raise exception 'Rollback interrompido: public.assets contém dados. Exporte e revise os ativos antes da reversão.';
    end if;
  end if;

  if to_regclass('public.asset_audit_events') is not null then
    execute 'select exists (select 1 from public.asset_audit_events)' into has_rows;
    if has_rows then
      raise exception 'Rollback interrompido: public.asset_audit_events contém dados. Exporte a auditoria antes da reversão.';
    end if;
  end if;
end;
$$;

do $$
begin
  if exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'assets'
  ) then
    execute 'alter publication supabase_realtime drop table public.assets';
  end if;
end;
$$;

drop table if exists public.asset_audit_events;
drop table if exists public.assets;
drop function if exists public.audit_asset_change();
drop function if exists public.set_asset_updated_at();

notify pgrst, 'reload schema';
commit;
