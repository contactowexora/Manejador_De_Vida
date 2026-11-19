-- Manejador de Vida · datos iniciales
-- Configuración: Lima y SQL Server. Áreas: 8, sin Finanzas (se lleva en otra app).
-- user_id queda nulo hasta que el dueño llame a public.claim_ownership().

insert into public.app_config (id, timezone, sql_engine)
values (true, 'America/Lima', 'sqlserver')
on conflict (id) do nothing;

insert into public.areas (name, slug, icon, color, tint, sort_order, is_focus) values
  ('Trabajo',              'trabajo',     'briefcase',   '#3D5BD9', '#E6EAFB', 1, true),
  ('Apps y producto',      'apps',        'code',        '#6A4BE0', '#EEE9FE', 2, false),
  ('Proyectos personales', 'personal',    'folder',      '#0B7A6B', '#DDF2EE', 3, false),
  ('Vida amorosa',         'amor',        'heart',       '#C23B66', '#FBE4EA', 4, false),
  ('Familia y amigos',     'familia',     'users',       '#A86510', '#F8EBD9', 5, false),
  ('Salud y energía',      'salud',       'activity',    '#2F7A33', '#E2F1E2', 6, false),
  ('Estudios',             'estudios',    'book',        '#15739C', '#DDEFF7', 7, false),
  ('Crecimiento personal', 'crecimiento', 'trending-up', '#8A5A22', '#F2E8DB', 8, false)
on conflict do nothing;
