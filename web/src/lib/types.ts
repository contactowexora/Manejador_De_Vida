/** Relación embebida: Supabase la devuelve como objeto o como lista según el tipo de unión. */
export type Uno<T> = T | T[] | null;

export type AreaMini = { name: string; color: string | null };
export type AppMini = { stage: string; stack: string[]; repo_url: string | null };

export type Mit = {
  id: string;
  title: string;
  done: boolean;
  priority: 'high' | 'medium' | 'low';
  estimate_min: number | null;
  area: string | null;
  color: string | null;
};

export type HabitoHoy = { id: string; name: string; done_today: boolean };

export type Resumen = {
  day: string;
  mits: Mit[];
  inbox_count: number;
  next_count: number;
  waiting_count: number;
  work_open: number;
  cards_due: number;
  habits: HabitoHoy[];
};

export type FechaImportante = { label: string; person: string | null; date: string };

export type DatosHoy = {
  summary: Resumen;
  week_mits_total: number;
  week_mits_done: number;
  work: { id: string; title: string; kind: string; status: string }[];
  dates: FechaImportante[];
};

export type Estancado = { project_id: string; title: string; area: string | null; days_idle: number; has_next_action: boolean };

export type Captura = { id: string; text: string; source: string; created_at: string };

export type Solicitud = {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  agent: string | null;
  status: string;
  deliverable_md: string | null;
  deliverable_path: string | null;
  review_notes: string | null;
  due_on: string | null;
  created_at: string;
  delivered_at: string | null;
};

export type Snippet = {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  times_used: number;
  repo_path: string | null;
};

export type Reunion = {
  id: string;
  title: string;
  started_at: string | null;
  attendees: string[];
  summary_md: string | null;
  decisions: unknown[];
  open_questions: unknown[];
  follow_up_md: string | null;
  processed_at: string | null;
};

export type TareaReunion = { id: string; title: string; status: string; meeting_id: string; waiting_on: string | null };

export type Proyecto = {
  id: string;
  title: string;
  kind: string;
  status: string;
  priority: string;
  progress: number;
  due_on: string | null;
  expected_outcome: string | null;
  areas: Uno<AreaMini>;
  app_projects: Uno<AppMini>;
};

export type ProyectoNormal = Omit<Proyecto, 'areas' | 'app_projects'> & { areas: AreaMini | null; app_projects: AppMini | null };

export type Persona = {
  id: string;
  name: string;
  relation: string;
  important_dates: { label?: string; date?: string }[];
  love_language: string | null;
  likes: string[];
};

export type Ritual = {
  id: string;
  person_id: string | null;
  kind: string;
  title: string;
  status: string;
  happened_on: string | null;
};

export type Ciclo = { id: string; name: string; starts_on: string; ends_on: string; theme: string | null };

export type Meta = {
  id: string;
  horizon: string;
  title: string;
  metric: string | null;
  target_value: number | null;
  current_value: number | null;
  unit: string | null;
  status: string;
  cycle_id: string | null;
  areas: Uno<AreaMini>;
};

export type Resultado = { kind: string; id: string; title: string; excerpt: string; rank: number };

export type PedidoClaude = {
  id: string;
  origen: string;
  sesion_id: string | null;
  proyecto: string | null;
  texto: string;
  respuesta: string | null;
  estado: string;
  creado_at: string;
  respondido_at: string | null;
};
