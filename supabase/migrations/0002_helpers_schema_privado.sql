-- Move funções auxiliares para um schema não exposto pela API (recomendação do Supabase Advisor)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

alter function public.is_staff() set schema private;
alter function public.storage_uso_bytes() set schema private;
alter function public.storage_pode_enviar() set schema private;

create or replace function private.storage_pode_enviar()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.storage_uso_bytes() < 858993459 $$;

revoke execute on function private.storage_uso_bytes() from public, anon, authenticated;
revoke execute on function private.storage_pode_enviar() from public, anon;
grant execute on function private.storage_pode_enviar() to authenticated;
grant execute on function private.is_staff() to anon, authenticated;

-- Cota visível só para a equipe
create or replace function public.storage_cota()
returns json language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_staff() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  return json_build_object(
    'usado_bytes', private.storage_uso_bytes(),
    'limite_bytes', 1073741824,
    'alerta_bytes', 751619277,
    'bloqueio_bytes', 858993459);
end $$;
revoke execute on function public.storage_cota() from public, anon;
grant execute on function public.storage_cota() to authenticated;
