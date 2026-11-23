-- Manejador de Vida · acceso sin correo ni contraseña.
-- Cada aparato (celular, navegador) genera su propia llave secreta y la manda en el encabezado
-- «x-llave-dispositivo». La base solo responde a llaves autorizadas:
--   · el celular se autoriza solo con el código de instalación que va dentro del APK (un solo uso);
--   · cualquier otro aparato muestra un código de 6 letras que se aprueba desde un aparato ya autorizado
--     (o desde Claude Code con: select private.autorizar_codigo('ABC123');).
-- Sin una llave autorizada no se ve ni se escribe nada. No se borra ningún dato.

-- ───────────────────────── Tablas privadas (fuera de la API) ─────────────────────────
create table if not exists private.dispositivos (
  id uuid primary key default gen_random_uuid(),
  llave_hash text not null unique,
  nombre text not null,
  creado_at timestamptz not null default now(),
  visto_at timestamptz,
  revocado_at timestamptz
);

create table if not exists private.codigos_vinculo (
  codigo text primary key,
  llave_hash text not null,
  nombre text not null,
  creado_at timestamptz not null default now(),
  vence_at timestamptz not null,
  usado_at timestamptz
);

create table if not exists private.instalacion (
  id boolean primary key default true check (id),
  codigo_hash text not null,
  usado_at timestamptz
);

-- Solo se guarda el hash; el código vive en mobile/.env (fuera de git) y dentro del APK.
insert into private.instalacion (codigo_hash)
values ('3a9098e38f04398d70e7d0bb9a4acc659de29584d6e8d42e45dca06f333645c0')
on conflict (id) do nothing;

revoke all on all tables in schema private from public, anon, authenticated;

-- ───────────────────────── Llave del aparato ─────────────────────────
create or replace function private.llave_hash()
returns text
language sql
stable
set search_path = ''
as $$
  select encode(extensions.digest(h.llave, 'sha256'), 'hex')
  from (
    select nullif(trim((nullif(current_setting('request.headers', true), '')::json) ->> 'x-llave-dispositivo'), '') as llave
  ) h
  where length(h.llave) >= 32;
$$;

create or replace function public.dispositivo_confiable()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.dispositivos d
    where d.llave_hash = private.llave_hash() and d.revocado_at is null
  );
$$;
comment on function public.dispositivo_confiable() is 'true si la llave del aparato que llama está autorizada. Base de todas las políticas de seguridad.';

-- ───────────────────────── Políticas: el aparato autorizado ve todo ─────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'areas', 'cycles', 'goals', 'projects', 'app_projects', 'meetings', 'emails', 'captures', 'tasks',
    'notes', 'routines', 'habit_logs', 'people', 'interactions', 'relationship_rituals', 'study_items',
    'flashcards', 'reviews', 'work_requests', 'snippets', 'agent_runs'
  ] loop
    execute format('alter policy owner_select on public.%I to anon, authenticated using ((select public.dispositivo_confiable()))', t);
    execute format('alter policy owner_insert on public.%I to anon, authenticated with check ((select public.dispositivo_confiable()))', t);
    execute format('alter policy owner_update on public.%I to anon, authenticated using ((select public.dispositivo_confiable())) with check ((select public.dispositivo_confiable()))', t);
  end loop;
end;
$$;

alter policy owner_select on public.app_config to anon, authenticated using ((select public.dispositivo_confiable()));
alter policy owner_update on public.app_config to anon, authenticated
  using ((select public.dispositivo_confiable())) with check ((select public.dispositivo_confiable()));

-- Leer, crear y actualizar (nunca borrar). Las políticas de arriba exigen la llave autorizada.
grant select, insert, update on all tables in schema public to anon;
grant usage, select on all sequences in schema public to anon;

grant execute on function
  public.current_owner(),
  public.capture(text, text),
  public.today_summary(date),
  public.stalled_projects(integer),
  public.search_all(text, integer),
  public.widget_data(date)
to anon;

-- ───────────────────────── Vincular aparatos ─────────────────────────
create or replace function public.estado_acceso()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := private.llave_hash();
  v_ok boolean;
begin
  if v_hash is null then
    return jsonb_build_object('confiable', false, 'llave', false);
  end if;
  update private.dispositivos set visto_at = now() where llave_hash = v_hash and revocado_at is null;
  v_ok := found;
  return jsonb_build_object('confiable', v_ok, 'llave', true);
end;
$$;

-- El primer aparato (el celular) se autoriza solo con el código de instalación, una sola vez.
create or replace function public.instalar_dispositivo(p_codigo text, p_nombre text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := private.llave_hash();
begin
  if v_hash is null or coalesce(p_codigo, '') = '' then
    return false;
  end if;
  update private.instalacion
     set usado_at = now()
   where id and usado_at is null
     and codigo_hash = encode(extensions.digest(p_codigo, 'sha256'), 'hex');
  if not found then
    return false;
  end if;
  insert into private.dispositivos (llave_hash, nombre)
  values (v_hash, left(coalesce(nullif(trim(p_nombre), ''), 'Celular'), 60))
  on conflict (llave_hash) do update set revocado_at = null;
  return true;
end;
$$;

-- Un aparato nuevo pide un código de 6 caracteres (vence en 15 minutos).
create or replace function public.pedir_vinculo(p_nombre text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := private.llave_hash();
  v_codigo text;
  v_alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_hash is null then
    raise exception 'Falta la llave del dispositivo';
  end if;

  select c.codigo into v_codigo
    from private.codigos_vinculo c
   where c.llave_hash = v_hash and c.usado_at is null and c.vence_at > now()
   order by c.creado_at desc
   limit 1;
  if v_codigo is not null then
    return v_codigo;
  end if;

  if (select count(*) from private.codigos_vinculo c where c.usado_at is null and c.vence_at > now()) >= 20 then
    raise exception 'Hay demasiados códigos pendientes. Intenta en unos minutos.';
  end if;

  loop
    select string_agg(substr(v_alfabeto, 1 + (get_byte(r.b, g.i) % 32), 1), '' order by g.i)
      into v_codigo
      from (select extensions.gen_random_bytes(6) as b) r, generate_series(0, 5) as g(i);
    exit when not exists (select 1 from private.codigos_vinculo c where c.codigo = v_codigo);
  end loop;

  insert into private.codigos_vinculo (codigo, llave_hash, nombre, vence_at)
  values (v_codigo, v_hash, left(coalesce(nullif(trim(p_nombre), ''), 'Otro dispositivo'), 60), now() + interval '15 minutes');
  return v_codigo;
end;
$$;

-- Aprueba un código. Lo usan los aparatos autorizados y Claude Code (como dueño de la base).
create or replace function private.autorizar_codigo(p_codigo text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_hash text;
  v_nombre text;
begin
  update private.codigos_vinculo c
     set usado_at = now()
   where c.codigo = upper(trim(p_codigo)) and c.usado_at is null and c.vence_at > now()
  returning c.llave_hash, c.nombre into v_hash, v_nombre;
  if v_hash is null then
    raise exception 'Código inválido o vencido';
  end if;
  insert into private.dispositivos (llave_hash, nombre)
  values (v_hash, v_nombre)
  on conflict (llave_hash) do update set revocado_at = null, nombre = excluded.nombre;
  return v_nombre;
end;
$$;

create or replace function public.autorizar_vinculo(p_codigo text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.dispositivo_confiable() then
    raise exception 'Este dispositivo no está autorizado';
  end if;
  return private.autorizar_codigo(p_codigo);
end;
$$;

create or replace function public.listar_dispositivos()
returns table (id uuid, nombre text, creado_at timestamptz, visto_at timestamptz, es_este boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.nombre, d.creado_at, d.visto_at, d.llave_hash = private.llave_hash()
  from private.dispositivos d
  where d.revocado_at is null and public.dispositivo_confiable()
  order by d.creado_at;
$$;

-- Quitar un aparato no borra nada: marca revocado_at.
create or replace function public.quitar_dispositivo(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.dispositivo_confiable() then
    raise exception 'Este dispositivo no está autorizado';
  end if;
  update private.dispositivos set revocado_at = now() where id = p_id and revocado_at is null;
end;
$$;

-- Ya no se usan cuentas de Supabase Auth: registrarse no da acceso ni convierte a nadie en dueño.
create or replace function private.claim_first_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  return new;
end;
$$;

revoke all on function private.llave_hash(), private.autorizar_codigo(text) from public, anon, authenticated;
revoke all on function
  public.dispositivo_confiable(),
  public.estado_acceso(),
  public.instalar_dispositivo(text, text),
  public.pedir_vinculo(text),
  public.autorizar_vinculo(text),
  public.listar_dispositivos(),
  public.quitar_dispositivo(uuid)
from public;
grant execute on function
  public.dispositivo_confiable(),
  public.estado_acceso(),
  public.instalar_dispositivo(text, text),
  public.pedir_vinculo(text),
  public.autorizar_vinculo(text),
  public.listar_dispositivos(),
  public.quitar_dispositivo(uuid)
to anon, authenticated, service_role;
