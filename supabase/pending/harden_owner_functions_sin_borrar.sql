-- Manejador de Vida · endurecer funciones de dueño (versión sin borrado)
-- 1) current_owner pasa a SECURITY INVOKER: para un usuario con sesión devuelve auth.uid();
--    para los agentes (postgres/service_role, que no pasan por RLS) devuelve el dueño registrado.
-- 2) El reclamo del sistema sale de la API pública: queda en el esquema private y solo
--    se ejecuta desde Claude/SQL (service_role o postgres), nunca desde internet.

alter function public.current_owner() security invoker;

-- En lugar de borrarla (eso pide una confirmación extra), se le quita el permiso a la API:
revoke execute on function public.claim_ownership() from public, anon, authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.set_owner(p_owner uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_current uuid;
  t text;
begin
  if p_owner is null then
    raise exception 'Falta el id del dueño';
  end if;

  select c.owner_id into v_current from public.app_config c where c.id for update;
  if v_current is not null and v_current <> p_owner then
    raise exception 'Este sistema ya tiene dueño';
  end if;

  update public.app_config set owner_id = p_owner where id;

  foreach t in array array[
    'areas', 'cycles', 'goals', 'projects', 'app_projects', 'meetings', 'emails', 'captures', 'tasks',
    'notes', 'routines', 'habit_logs', 'people', 'interactions', 'relationship_rituals', 'study_items',
    'flashcards', 'reviews', 'work_requests', 'snippets', 'agent_runs'
  ] loop
    execute format('update public.%I set user_id = $1 where user_id is null', t) using p_owner;
  end loop;
end;
$$;

revoke all on function private.set_owner(uuid) from public, anon, authenticated;
comment on function private.set_owner(uuid) is 'Ejecutar una sola vez tras crear tu usuario en Supabase Auth: select private.set_owner(''<tu-uuid>''); luego desactiva el registro público.';
