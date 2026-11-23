-- Manejador de Vida · vuelta al acceso por correo (Supabase Auth).
-- Deshace el acceso por llave de dispositivo (20261123053705) a pedido del usuario. No se borra nada:
-- las tablas private.dispositivos / codigos_vinculo / instalacion quedan sin uso y sin acceso desde la API.

-- 1) Políticas: cada fila es del usuario con sesión (la primera cuenta es la dueña).
do $$
declare
  t text;
begin
  foreach t in array array[
    'areas', 'cycles', 'goals', 'projects', 'app_projects', 'meetings', 'emails', 'captures', 'tasks',
    'notes', 'routines', 'habit_logs', 'people', 'interactions', 'relationship_rituals', 'study_items',
    'flashcards', 'reviews', 'work_requests', 'snippets', 'agent_runs'
  ] loop
    execute format('alter policy owner_select on public.%I to authenticated using (user_id = (select auth.uid()))', t);
    execute format('alter policy owner_insert on public.%I to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('alter policy owner_update on public.%I to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end;
$$;

alter policy owner_select on public.app_config to authenticated using (owner_id = (select auth.uid()));
alter policy owner_update on public.app_config to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- 2) Sin sesión no hay acceso a nada.
revoke select, insert, update on all tables in schema public from anon;
revoke usage, select on all sequences in schema public from anon;
revoke execute on function
  public.current_owner(),
  public.capture(text, text),
  public.today_summary(date),
  public.stalled_projects(integer),
  public.search_all(text, integer),
  public.widget_data(date)
from anon;

-- 3) Las funciones de llaves quedan fuera de la API.
revoke execute on function
  public.dispositivo_confiable(),
  public.estado_acceso(),
  public.instalar_dispositivo(text, text),
  public.pedir_vinculo(text),
  public.autorizar_vinculo(text),
  public.listar_dispositivos(),
  public.quitar_dispositivo(uuid)
from public, anon, authenticated;

update private.instalacion set usado_at = now() where usado_at is null;

-- 4) La primera cuenta que se registre vuelve a quedar como dueña, con todas las filas creadas antes.
create or replace function private.claim_first_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select c.owner_id from public.app_config c where c.id) is null then
    perform private.set_owner(new.id);
  end if;
  return new;
end;
$$;

revoke all on function private.claim_first_owner() from public, anon, authenticated;
