-- Manejador de Vida · esquema base (PARA + GTD + Trabajo)
-- Identificadores en inglés; textos y comentarios en español.
-- Regla: nada se borra, se archiva con archived_at.

-- ───────────────────────── Configuración y dueño ─────────────────────────
create table public.app_config (
  id boolean primary key default true check (id),
  owner_id uuid references auth.users(id) on delete set null,
  timezone text not null default 'America/Lima',
  sql_engine text not null default 'sqlserver',
  formula_locale text check (formula_locale in ('es', 'en')),
  formula_separator text check (formula_separator in (',', ';')),
  store_raw_work_content boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.app_config is 'Fila única de configuración. store_raw_work_content=false: de correos y reuniones del trabajo solo se guardan resúmenes y acciones, no el texto completo.';

-- Dueño actual: el usuario autenticado o, para los agentes (sin sesión), el dueño registrado.
create or replace function public.current_owner()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.uid(), (select c.owner_id from public.app_config c where c.id));
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ───────────────────────── PARA: áreas, metas, proyectos ─────────────────────────
create table public.areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  icon text,
  color text,
  tint text,
  sort_order int not null default 0,
  is_focus boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique nulls not distinct (user_id, slug)
);

create table public.cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  name text not null,
  starts_on date not null,
  ends_on date not null,
  theme text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check (ends_on > starts_on)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  parent_id uuid references public.goals(id) on delete set null,
  area_id uuid references public.areas(id) on delete set null,
  cycle_id uuid references public.cycles(id) on delete set null,
  horizon text not null check (horizon in ('vision', 'three_years', 'year', 'cycle')),
  title text not null,
  description text,
  metric text,
  target_value numeric,
  current_value numeric,
  unit text,
  status text not null default 'active' check (status in ('active', 'achieved', 'dropped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  goal_id uuid references public.goals(id) on delete set null,
  kind text not null default 'personal' check (kind in ('work', 'personal', 'app', 'study', 'relationship', 'health', 'other')),
  title text not null,
  expected_outcome text,
  status text not null default 'active' check (status in ('idea', 'active', 'paused', 'done')),
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  progress smallint not null default 0 check (progress between 0 and 100),
  due_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.app_projects (
  project_id uuid primary key references public.projects(id) on delete cascade,
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  stage text not null default 'idea' check (stage in ('idea', 'validation', 'mvp', 'beta', 'launched')),
  repo_url text,
  stack text[] not null default '{}',
  prd_md text,
  metrics jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── Trabajo: reuniones y correos ─────────────────────────
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  source text not null default 'granola' check (source in ('granola', 'manual', 'other')),
  external_id text,
  title text not null,
  started_at timestamptz,
  ended_at timestamptz,
  attendees text[] not null default '{}',
  raw_notes_md text,
  transcript_md text,
  summary_md text,
  decisions jsonb not null default '[]',
  open_questions jsonb not null default '[]',
  follow_up_md text,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
comment on column public.meetings.transcript_md is 'Solo se llena si app_config.store_raw_work_content = true.';

create table public.emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  subject text,
  from_name text,
  received_at timestamptz,
  body_md text,
  summary_md text,
  reply_draft_md text,
  status text not null default 'new' check (status in ('new', 'processed', 'replied', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
comment on column public.emails.body_md is 'Solo se llena si app_config.store_raw_work_content = true.';

-- ───────────────────────── GTD: capturas y tareas ─────────────────────────
create table public.captures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  text text not null,
  source text not null default 'web' check (source in ('web', 'mobile', 'widget', 'voice', 'claude', 'email', 'granola', 'other')),
  processed_at timestamptz,
  result_kind text check (result_kind in ('task', 'note', 'event', 'idea', 'person', 'work_request', 'discarded')),
  result_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  capture_id uuid references public.captures(id) on delete set null,
  meeting_id uuid references public.meetings(id) on delete set null,
  email_id uuid references public.emails(id) on delete set null,
  title text not null,
  notes text,
  status text not null default 'next' check (status in ('inbox', 'next', 'waiting', 'someday', 'done')),
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  context text,
  energy text check (energy in ('low', 'medium', 'high')),
  estimate_min int check (estimate_min > 0),
  due_on date,
  scheduled_on date,
  mit_on date,
  waiting_on text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
comment on column public.tasks.mit_on is 'Día en que la tarea es una de "Las 3 de hoy".';

-- ───────────────────────── Conocimiento ─────────────────────────
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  meeting_id uuid references public.meetings(id) on delete set null,
  title text not null,
  body_md text,
  summary_md text,
  tags text[] not null default '{}',
  source_url text,
  search tsvector generated always as (
    to_tsvector('spanish'::regconfig, coalesce(title, '') || ' ' || coalesce(summary_md, '') || ' ' || coalesce(body_md, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

-- ───────────────────────── Hábitos y procesos regulares ─────────────────────────
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  name text not null,
  kind text not null default 'habit' check (kind in ('habit', 'routine', 'recurring_task')),
  rrule text,
  steps jsonb not null default '[]',
  target_per_week smallint check (target_per_week between 1 and 7),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  routine_id uuid not null references public.routines(id) on delete cascade,
  logged_on date not null,
  done boolean not null default true,
  value numeric,
  note text,
  created_at timestamptz not null default now(),
  unique (routine_id, logged_on)
);

-- ───────────────────────── Personas y vida amorosa ─────────────────────────
create table public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  name text not null,
  relation text not null default 'other' check (relation in ('partner', 'family', 'friend', 'work', 'other')),
  important_dates jsonb not null default '[]',
  love_language text,
  likes text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
comment on column public.people.important_dates is 'Lista de {label, date, remind_days_before}.';

create table public.interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  kind text,
  happened_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

create table public.relationship_rituals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  person_id uuid references public.people(id) on delete cascade,
  kind text not null check (kind in ('parting', 'reunion', 'appreciation', 'affection', 'date', 'state_of_union', 'date_idea', 'gift_idea')),
  title text,
  status text not null default 'planned' check (status in ('idea', 'planned', 'done', 'skipped')),
  happened_on date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

-- ───────────────────────── Estudios ─────────────────────────
create table public.study_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  kind text not null default 'course' check (kind in ('course', 'book', 'certification', 'topic')),
  title text not null,
  url text,
  progress smallint not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  study_item_id uuid references public.study_items(id) on delete set null,
  note_id uuid references public.notes(id) on delete set null,
  question text not null,
  answer text not null,
  state text not null default 'new' check (state in ('new', 'learning', 'review', 'relearning')),
  due_at timestamptz not null default now(),
  stability real,
  difficulty real,
  reps int not null default 0,
  lapses int not null default 0,
  last_review_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

-- ───────────────────────── Revisiones ─────────────────────────
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('daily', 'weekly', 'quarterly', 'annual')),
  period_start date not null,
  period_end date not null,
  answers jsonb not null default '{}',
  wheel jsonb,
  execution_score numeric check (execution_score between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique nulls not distinct (user_id, kind, period_start)
);

-- ───────────────────────── Equipo de Trabajo ─────────────────────────
create table public.work_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  meeting_id uuid references public.meetings(id) on delete set null,
  email_id uuid references public.emails(id) on delete set null,
  kind text not null check (kind in ('sql', 'apps_script', 'excel_cross', 'excel_formula', 'python_review', 'email', 'meeting', 'other')),
  title text not null,
  description text,
  inputs jsonb not null default '[]',
  agent text,
  status text not null default 'received' check (status in ('received', 'in_progress', 'in_review', 'delivered', 'waiting')),
  deliverable_md text,
  deliverable_path text,
  review_notes text,
  started_on date default current_date,
  due_on date,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
comment on column public.work_requests.inputs is 'Rutas o enlaces a los insumos. Nunca los datos de la empresa.';

create table public.snippets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  request_id uuid references public.work_requests(id) on delete set null,
  kind text not null check (kind in ('sql', 'apps_script', 'python', 'pandas', 'excel_formula', 'sheets_formula')),
  title text not null,
  description text,
  code text not null,
  sql_engine text,
  formula_locale text,
  tags text[] not null default '{}',
  times_used int not null default 0,
  repo_path text,
  search tsvector generated always as (
    to_tsvector('spanish'::regconfig, coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(code, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

-- ───────────────────────── Bitácora de agentes ─────────────────────────
create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default public.current_owner() references auth.users(id) on delete cascade,
  agent text not null,
  model text,
  action text not null,
  entity_type text,
  entity_id uuid,
  summary text,
  created_at timestamptz not null default now()
);

-- ───────────────────────── updated_at automático ─────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'app_config', 'areas', 'cycles', 'goals', 'projects', 'app_projects', 'meetings', 'emails',
    'captures', 'tasks', 'notes', 'routines', 'people', 'relationship_rituals', 'study_items',
    'flashcards', 'reviews', 'work_requests', 'snippets'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t
    );
  end loop;
end;
$$;

-- ───────────────────────── Índices ─────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array[
    'areas', 'cycles', 'goals', 'projects', 'app_projects', 'meetings', 'emails', 'captures', 'tasks',
    'notes', 'routines', 'habit_logs', 'people', 'interactions', 'relationship_rituals', 'study_items',
    'flashcards', 'reviews', 'work_requests', 'snippets', 'agent_runs'
  ] loop
    execute format('create index %I on public.%I (user_id)', t || '_user_id_idx', t);
  end loop;
end;
$$;

create index app_config_owner_id_idx on public.app_config (owner_id);
create index goals_parent_id_idx on public.goals (parent_id);
create index goals_area_id_idx on public.goals (area_id);
create index goals_cycle_id_idx on public.goals (cycle_id);
create index projects_area_id_idx on public.projects (area_id);
create index projects_goal_id_idx on public.projects (goal_id);
create index meetings_area_id_idx on public.meetings (area_id);
create index meetings_project_id_idx on public.meetings (project_id);
create index meetings_started_at_idx on public.meetings (started_at desc);
create unique index meetings_external_uidx on public.meetings (user_id, source, external_id) where external_id is not null;
create index emails_project_id_idx on public.emails (project_id);
create index captures_pending_idx on public.captures (created_at) where processed_at is null and archived_at is null;
create index tasks_area_id_idx on public.tasks (area_id);
create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_capture_id_idx on public.tasks (capture_id);
create index tasks_meeting_id_idx on public.tasks (meeting_id);
create index tasks_email_id_idx on public.tasks (email_id);
create index tasks_status_idx on public.tasks (status) where archived_at is null;
create index tasks_mit_on_idx on public.tasks (mit_on) where mit_on is not null;
create index tasks_due_on_idx on public.tasks (due_on) where due_on is not null;
create index notes_area_id_idx on public.notes (area_id);
create index notes_project_id_idx on public.notes (project_id);
create index notes_meeting_id_idx on public.notes (meeting_id);
create index notes_search_idx on public.notes using gin (search);
create index routines_area_id_idx on public.routines (area_id);
create index interactions_person_id_idx on public.interactions (person_id);
create index relationship_rituals_person_id_idx on public.relationship_rituals (person_id);
create index study_items_area_id_idx on public.study_items (area_id);
create index study_items_project_id_idx on public.study_items (project_id);
create index flashcards_study_item_id_idx on public.flashcards (study_item_id);
create index flashcards_note_id_idx on public.flashcards (note_id);
create index flashcards_due_at_idx on public.flashcards (due_at) where archived_at is null;
create index work_requests_project_id_idx on public.work_requests (project_id);
create index work_requests_meeting_id_idx on public.work_requests (meeting_id);
create index work_requests_email_id_idx on public.work_requests (email_id);
create index work_requests_status_idx on public.work_requests (status) where archived_at is null;
create index snippets_request_id_idx on public.snippets (request_id);
create index snippets_search_idx on public.snippets using gin (search);
