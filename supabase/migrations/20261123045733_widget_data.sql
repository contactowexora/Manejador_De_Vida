-- Datos de los widgets de Android en una sola llamada (app móvil).
create or replace function public.widget_data(p_day date default null)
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
  ),
  w as (
    select d.day, (d.day - (extract(isodow from d.day)::int - 1)) as week_start from d
  )
  select jsonb_build_object(
    'summary', public.today_summary(w.day),
    'week_mits_total', (
      select count(*) from public.tasks t
      where t.mit_on between w.week_start and w.week_start + 6 and t.archived_at is null
    ),
    'week_mits_done', (
      select count(*) from public.tasks t
      where t.mit_on between w.week_start and w.week_start + 6 and t.status = 'done' and t.archived_at is null
    ),
    'work', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'title', r.title, 'kind', r.kind, 'status', r.status) order by r.created_at desc)
      from (
        select x.id, x.title, x.kind, x.status, x.created_at from public.work_requests x
        where x.status <> 'delivered' and x.archived_at is null
        order by x.created_at desc
        limit 3
      ) r
    ), '[]'::jsonb),
    'dates', coalesce((
      select jsonb_agg(s.item order by s.item->>'date')
      from (
        select jsonb_build_object('label', coalesce(e->>'label', p.name), 'person', p.name, 'date', e->>'date') as item
        from public.people p
        cross join lateral jsonb_array_elements(p.important_dates) e
        where p.archived_at is null and e ? 'date'
        union all
        select jsonb_build_object('label', pr.title, 'person', null, 'date', pr.due_on::text)
        from public.projects pr
        where pr.due_on >= w.day and pr.archived_at is null and pr.status = 'active'
      ) s
    ), '[]'::jsonb)
  )
  from w;
$$;

revoke execute on function public.widget_data(date) from public, anon;
grant execute on function public.widget_data(date) to authenticated, service_role;
