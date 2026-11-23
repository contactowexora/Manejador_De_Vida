-- Manejador de Vida · puente con Claude: los tokens se aprueban desde la web.
-- Ningún secreto pasa por el chat: el instalador de la PC genera el token en tu computadora y pide acceso;
-- tú lo apruebas en la web (sección Claude → Conexiones), con tu sesión de dueño.

alter table private.tokens_claude add column if not exists aprobado_at timestamptz;

-- Solo valen los tokens aprobados y no revocados.
create or replace function private.token_claude(p_token text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from private.tokens_claude t
    where length(coalesce(p_token, '')) >= 32
      and t.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
      and t.aprobado_at is not null
      and t.revocado_at is null
  );
$$;

-- Un equipo nuevo pide acceso con su token (queda pendiente). Devuelve: aprobado, pendiente o revocado.
create or replace function public.claude_pedir_acceso(p_nombre text, p_token text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text := private.token_de(p_token);
  v_hash text;
  v_fila private.tokens_claude;
begin
  if length(coalesce(v_token, '')) < 32 then
    raise exception 'Token muy corto';
  end if;
  v_hash := encode(extensions.digest(v_token, 'sha256'), 'hex');
  select * into v_fila from private.tokens_claude t where t.token_hash = v_hash;
  if found then
    return case when v_fila.revocado_at is not null then 'revocado'
                when v_fila.aprobado_at is not null then 'aprobado'
                else 'pendiente' end;
  end if;
  if (select count(*) from private.tokens_claude t where t.aprobado_at is null and t.revocado_at is null) >= 10 then
    raise exception 'Hay demasiadas conexiones pendientes';
  end if;
  insert into private.tokens_claude (nombre, token_hash)
  values (left(coalesce(nullif(trim(p_nombre), ''), 'Equipo sin nombre'), 80), v_hash);
  return 'pendiente';
end;
$$;

-- Solo el dueño (sesión en la web o la app) ve y aprueba las conexiones.
create or replace function private.es_dueno()
returns boolean
language sql
stable
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and (select auth.uid()) = (select c.owner_id from public.app_config c where c.id);
$$;

create or replace function public.claude_conexiones()
returns table (id uuid, nombre text, creado_at timestamptz, aprobado_at timestamptz, revocado_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select t.id, t.nombre, t.creado_at, t.aprobado_at, t.revocado_at
  from private.tokens_claude t
  where private.es_dueno()
  order by t.creado_at desc;
$$;

create or replace function public.claude_aprobar(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.es_dueno() then
    raise exception 'Solo el dueño puede aprobar conexiones';
  end if;
  update private.tokens_claude set aprobado_at = now() where id = p_id and revocado_at is null;
end;
$$;

-- Revocar no borra: marca revocado_at.
create or replace function public.claude_revocar(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.es_dueno() then
    raise exception 'Solo el dueño puede revocar conexiones';
  end if;
  update private.tokens_claude set revocado_at = now() where id = p_id and revocado_at is null;
end;
$$;

revoke all on function private.es_dueno() from public, anon, authenticated;
revoke all on function
  public.claude_pedir_acceso(text, text),
  public.claude_conexiones(),
  public.claude_aprobar(uuid),
  public.claude_revocar(uuid)
from public;
grant execute on function public.claude_pedir_acceso(text, text) to anon, authenticated, service_role;
grant execute on function public.claude_conexiones(), public.claude_aprobar(uuid), public.claude_revocar(uuid)
  to authenticated, service_role;

-- El token generado durante la construcción no lo tiene nadie: se revoca.
update private.tokens_claude set revocado_at = now() where revocado_at is null and aprobado_at is null;
