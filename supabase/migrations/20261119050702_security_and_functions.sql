-- Manejador de Vida · seguridad (RLS) y funciones
-- Cada fila pertenece a su dueño (user_id). Sin políticas de DELETE: se archiva, no se borra.

-- ───────────────────────── RLS ─────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'areas', 'cycles', 'goals', 'projects', 'app_projects', 'meetings', 'emails', 'captures', 'tasks',
    'notes', 'routines', 'habit_logs', 'people', 'interactions', 'relationship_rituals', 'study_items',
    'flashcards', 'reviews', 'work_requests', 'snippets', 'agent_runs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy owner_select on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format(
      'create policy owner_insert on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy owner_update on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end;
$$;

alter table public.app_config enable row level security;
create policy owner_select on public.app_config for select to authenticated using (owner_id = (select auth.uid()));
create policy owner_update on public.app_config for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- El rol anónimo no toca ninguna tabla.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- ───────────────────────── Triggers de negocio ─────────────────────────
create or replace function public.tasks_set_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' then
    if tg_op = 'INSERT' or old.status is distinct from 'done' then
      new.completed_at := coalesce(new.completed_at, now());
    end if;
  else
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger tasks_set_completed_at
  before insert or update of status on public.tasks
  for each row execute function public.tasks_set_completed_at();

-- ───────────────────────── Dueño del sistema ─────────────────────────
-- La primera persona que inicia sesión y llama a esta función queda como dueña,
-- y recibe todas las filas que los agentes crearon antes (user_id nulo).
-- Después de llamarla, desactiva el registro público en Supabase Auth.
create or replace function public.claim_ownership()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  t text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para reclamar el sistema';
  end if;

  select c.owner_id into v_owner from public.app_config c where c.id for update;
  if v_owner is not null and v_owner <> v_uid then
    raise exception 'Este sistema ya tiene dueño';
  end if;

  update public.app_config set owner_id = v_uid where id;

  foreach t in array array[
    'areas', 'cycles', 'goals', 'projects', 'app_projects', 'meetings', 'emails', 'captures', 'tasks',
    'notes', 'routines', 'habit_logs', 'people', 'interactions', 'relationship_rituals', 'study_items',
    'flashcards', 'reviews', 'work_requests', 'snippets', 'agent_runs'
  ] loop
    execute format('update public.%I set user_id = $1 where user_id is null', t) using v_uid;
  end loop;
end;
$$;

-- ───────────────────────── Funciones de uso diario (app, widgets y agentes) ─────────────────────────
create or replace function public.capture(p_text text, p_source text default 'web')
returns uuid
language sql
volatile
set search_path = ''
as $$
  insert into public.captures (text, source) values (p_text, p_source) returning id;
$$;

-- Resumen del día: alimenta la pantalla Hoy y los widgets del celular.
create or replace function public.today_summary(p_day date default null)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with d as (
    select coalesce(
      p_day,
      (now() at time zone coalesce((select c.timezone from public.app_config c where c.id), 'America/Lima'))::date
    ) as day
  )
  select jsonb_build_object(
    'day', d.day,
    'mits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id,
        'title', t.title,
        'done', t.status = 'done',
        'priority', t.priority,
        'estimate_min', t.estimate_min,
        'area', a.name,
        'color', a.color
      ) order by (t.status = 'done'), t.created_at)
      from public.tasks t
      left join public.areas a on a.id = t.area_id
      where t.mit_on = d.day and t.archived_at is null
    ), '[]'::jsonb),
    'inbox_count', (select count(*) from public.captures c where c.processed_at is null and c.archived_at is null),
    'next_count', (select count(*) from public.tasks t where t.status = 'next' and t.archived_at is null),
    'waiting_count', (select count(*) from public.tasks t where t.status = 'waiting' and t.archived_at is null),
    'work_open', (select count(*) from public.work_requests w where w.status <> 'delivered' and w.archived_at is null),
    'cards_due', (select count(*) from public.flashcards f where f.due_at <= now() and f.archived_at is null),
    'habits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', r.id,
        'name', r.name,
        'done_today', exists (
          select 1 from public.habit_logs l where l.routine_id = r.id and l.logged_on = d.day and l.done
        )
      ) order by r.name)
      from public.routines r
      where r.is_active and r.kind = 'habit' and r.archived_at is null
    ), '[]'::jsonb)
  )
  from d;
$$;

-- Proyectos activos sin siguiente acción o sin movimiento en N días (revisión semanal).
create or replace function public.stalled_projects(p_days int default 7)
returns table (project_id uuid, title text, area text, days_idle int, has_next_action boolean)
language sql
stable
set search_path = ''
as $$
  select
    p.id,
    p.title,
    a.name,
    (current_date - greatest(p.updated_at, coalesce(max(t.updated_at), p.updated_at))::date)::int,
    coalesce(bool_or(t.status = 'next'), false)
  from public.projects p
  left join public.areas a on a.id = p.area_id
  left join public.tasks t on t.project_id = p.id and t.archived_at is null
  where p.status = 'active' and p.archived_at is null
  group by p.id, p.title, a.name, p.updated_at
  having not coalesce(bool_or(t.status = 'next'), false)
      or (current_date - greatest(p.updated_at, coalesce(max(t.updated_at), p.updated_at))::date) >= p_days;
$$;

-- Búsqueda en español sobre notas, snippets, tareas y reuniones ("¿qué sé sobre…?").
create or replace function public.search_all(p_query text, p_limit int default 20)
returns table (kind text, id uuid, title text, excerpt text, rank real)
language sql
stable
set search_path = ''
as $$
  with q as (select websearch_to_tsquery('spanish'::regconfig, p_query) as tsq)
  select r.kind, r.id, r.title, r.excerpt, r.rank
  from (
    select 'note'::text as kind, n.id, n.title,
           left(coalesce(n.summary_md, n.body_md, ''), 200) as excerpt,
           ts_rank(n.search, q.tsq) as rank
    from public.notes n, q
    where n.search @@ q.tsq and n.archived_at is null
    union all
    select 'snippet', s.id, s.title, left(coalesce(s.description, s.code), 200), ts_rank(s.search, q.tsq)
    from public.snippets s, q
    where s.search @@ q.tsq and s.archived_at is null
    union all
    select 'task', t.id, t.title, left(coalesce(t.notes, ''), 200),
           ts_rank(to_tsvector('spanish'::regconfig, t.title || ' ' || coalesce(t.notes, '')), q.tsq)
    from public.tasks t, q
    where to_tsvector('spanish'::regconfig, t.title || ' ' || coalesce(t.notes, '')) @@ q.tsq and t.archived_at is null
    union all
    select 'meeting', m.id, m.title, left(coalesce(m.summary_md, ''), 200),
           ts_rank(to_tsvector('spanish'::regconfig, m.title || ' ' || coalesce(m.summary_md, '')), q.tsq)
    from public.meetings m, q
    where to_tsvector('spanish'::regconfig, m.title || ' ' || coalesce(m.summary_md, '')) @@ q.tsq and m.archived_at is null
  ) r
  order by r.rank desc
  limit p_limit;
$$;

-- ───────────────────────── Permisos de funciones ─────────────────────────
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
alter default privileges in schema public revoke execute on functions from public, anon;
