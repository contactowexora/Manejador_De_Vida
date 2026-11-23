-- Manejador de Vida · puente con Claude.
-- Cada pedido que haces en Claude Code (nube o PC) se registra al instante, y su respuesta al terminar.
-- Lo escriben los hooks de Claude Code con un token propio que solo sirve para esto
-- (registrar pedidos y leer un resumen corto); no da acceso al resto de tus datos.

create table if not exists public.pedidos_claude (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  origen text not null default 'claude-code-pc'
    check (origen in ('claude-code-nube', 'claude-code-pc', 'claude-chat', 'otro')),
  sesion_id text,
  proyecto text,
  texto text not null,
  respuesta text,
  estado text not null default 'en_curso' check (estado in ('en_curso', 'respondido')),
  creado_at timestamptz not null default now(),
  respondido_at timestamptz,
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
comment on table public.pedidos_claude is 'Bitácora de pedidos hechos a Claude (hooks de Claude Code y chats). Texto recortado salvo store_raw_work_content.';

create index if not exists pedidos_claude_creado_idx on public.pedidos_claude (user_id, creado_at desc);
create index if not exists pedidos_claude_sesion_idx on public.pedidos_claude (sesion_id, creado_at desc);

create trigger pedidos_claude_updated_at before update on public.pedidos_claude
  for each row execute function public.set_updated_at();

alter table public.pedidos_claude enable row level security;
create policy owner_select on public.pedidos_claude for select to authenticated using (user_id = (select auth.uid()));
create policy owner_insert on public.pedidos_claude for insert to authenticated with check (user_id = (select auth.uid()));
create policy owner_update on public.pedidos_claude for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.pedidos_claude from anon;

-- ───────────────────────── Token de los hooks ─────────────────────────
create table if not exists private.tokens_claude (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  token_hash text not null unique,
  creado_at timestamptz not null default now(),
  revocado_at timestamptz
);
revoke all on private.tokens_claude from public, anon, authenticated;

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
      and t.revocado_at is null
  );
$$;

-- Lee el token del parámetro o del encabezado x-manejador-token (en la nube lo pone el proxy).
create or replace function private.token_de(p_token text)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(nullif(p_token, ''), (nullif(current_setting('request.headers', true), '')::json) ->> 'x-manejador-token');
$$;

-- ───────────────────────── Funciones que llaman los hooks ─────────────────────────
create or replace function public.claude_registrar(
  p_texto text,
  p_sesion text default null,
  p_proyecto text default null,
  p_origen text default 'claude-code-pc',
  p_token text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_texto text := trim(coalesce(p_texto, ''));
  v_max int;
begin
  if not private.token_claude(private.token_de(p_token)) then
    raise exception 'Token inválido' using errcode = '28000';
  end if;
  -- «#privado» al inicio del pedido = no se registra.
  if v_texto = '' or v_texto ilike '#privado%' then
    return null;
  end if;
  v_max := case when coalesce((select c.store_raw_work_content from public.app_config c where c.id), false) then 4000 else 500 end;
  if length(v_texto) > v_max then
    v_texto := left(v_texto, v_max) || ' […]';
  end if;

  -- Evita duplicados si el hook corre dos veces (global y del proyecto).
  select p.id into v_id
    from public.pedidos_claude p
   where p.sesion_id is not distinct from p_sesion and p.texto = v_texto and p.creado_at > now() - interval '60 seconds'
   limit 1;
  if v_id is not null then
    return v_id;
  end if;

  if (select count(*) from public.pedidos_claude p where p.creado_at > now() - interval '10 minutes') > 200 then
    raise exception 'Demasiados registros seguidos';
  end if;

  insert into public.pedidos_claude (origen, sesion_id, proyecto, texto)
  values (
    case when p_origen in ('claude-code-nube', 'claude-code-pc', 'claude-chat') then p_origen else 'otro' end,
    left(p_sesion, 100),
    left(p_proyecto, 100),
    v_texto
  )
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.claude_responder(p_sesion text, p_respuesta text, p_token text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_texto text := trim(coalesce(p_respuesta, ''));
  v_max int;
begin
  if not private.token_claude(private.token_de(p_token)) then
    raise exception 'Token inválido' using errcode = '28000';
  end if;
  if v_texto = '' or p_sesion is null then
    return;
  end if;
  v_max := case when coalesce((select c.store_raw_work_content from public.app_config c where c.id), false) then 4000 else 800 end;
  if length(v_texto) > v_max then
    v_texto := left(v_texto, v_max) || ' […]';
  end if;
  update public.pedidos_claude p
     set respuesta = v_texto, estado = 'respondido', respondido_at = now()
   where p.id = (
     select q.id from public.pedidos_claude q
      where q.sesion_id = p_sesion and q.estado = 'en_curso' and q.creado_at > now() - interval '12 hours'
      order by q.creado_at desc
      limit 1
   );
end;
$$;

-- Resumen corto que Claude recibe al abrir una sesión en este repo.
create or replace function public.claude_contexto(p_token text default null)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hoy date := (now() at time zone coalesce((select c.timezone from public.app_config c where c.id), 'America/Lima'))::date;
  v_inbox int;
  v_mits text;
  v_trabajo text;
begin
  if not private.token_claude(private.token_de(p_token)) then
    raise exception 'Token inválido' using errcode = '28000';
  end if;

  select count(*) into v_inbox from public.captures c where c.processed_at is null and c.archived_at is null;

  select string_agg('- ' || t.title || case when t.status = 'done' then ' (hecha)' else '' end, E'\n' order by t.created_at)
    into v_mits
    from public.tasks t
   where t.mit_on = v_hoy and t.archived_at is null;

  select string_agg(format('- [%s] %s (%s)',
           case w.status when 'received' then 'Recibida' when 'in_progress' then 'En curso'
                         when 'in_review' then 'En revisión' when 'waiting' then 'Esperando' else w.status end,
           w.title, w.kind), E'\n' order by w.created_at)
    into v_trabajo
    from (select * from public.work_requests x
           where x.status <> 'delivered' and x.archived_at is null
           order by x.created_at desc limit 6) w;

  return concat_ws(E'\n',
    'Segundo cerebro (Supabase manejador-de-vida), hoy ' || to_char(v_hoy, 'YYYY-MM-DD') || ':',
    'Inbox sin procesar: ' || v_inbox,
    case when v_mits is not null then E'Las 3 de hoy:\n' || v_mits end,
    case when v_trabajo is not null then E'Pedidos de trabajo abiertos (algunos vienen de la app del celular):\n' || v_trabajo end,
    case when v_trabajo like '%[Recibida]%' then 'Hay pedidos «Recibida»: ofrécete a atenderlos con el líder de Trabajo.' end
  );
end;
$$;

revoke all on function private.token_claude(text), private.token_de(text) from public, anon, authenticated;
revoke all on function
  public.claude_registrar(text, text, text, text, text),
  public.claude_responder(text, text, text),
  public.claude_contexto(text)
from public;
grant execute on function
  public.claude_registrar(text, text, text, text, text),
  public.claude_responder(text, text, text),
  public.claude_contexto(text)
to anon, authenticated, service_role;

-- La primera cuenta también se queda con los pedidos registrados antes de crearla.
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
    'flashcards', 'reviews', 'work_requests', 'snippets', 'agent_runs', 'pedidos_claude'
  ] loop
    execute format('update public.%I set user_id = $1 where user_id is null', t) using p_owner;
  end loop;
end;
$$;

revoke all on function private.set_owner(uuid) from public, anon, authenticated;
