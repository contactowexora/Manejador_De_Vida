import { supabase } from './supabase';
import type {
  Captura,
  Ciclo,
  DatosHoy,
  Estancado,
  Meta,
  PedidoClaude,
  Persona,
  Proyecto,
  Resultado,
  Reunion,
  Ritual,
  Snippet,
  Solicitud,
  TareaReunion,
} from './types';

function check<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

const ahora = () => new Date().toISOString();

// Hoy
export const cargarHoy = async () => check<DatosHoy>(await supabase.rpc('widget_data'));
export const cargarEstancados = async () => check<Estancado[]>(await supabase.rpc('stalled_projects', { p_days: 7 }));

export async function capturar(texto: string) {
  return check(await supabase.rpc('capture', { p_text: texto, p_source: 'web' }));
}

export async function marcarTarea(id: string, hecha: boolean) {
  check(await supabase.from('tasks').update({ status: hecha ? 'done' : 'next' }).eq('id', id));
}

export async function registrarHabito(routineId: string, dia: string, hecho: boolean) {
  check(
    await supabase
      .from('habit_logs')
      .upsert({ routine_id: routineId, logged_on: dia, done: hecho }, { onConflict: 'routine_id,logged_on' })
  );
}

// Inbox
export async function listarInbox() {
  return check<Captura[]>(
    await supabase
      .from('captures')
      .select('id, text, source, created_at')
      .is('processed_at', null)
      .is('archived_at', null)
      .order('created_at', { ascending: false })
      .limit(100)
  );
}

export async function archivarCaptura(id: string) {
  check(await supabase.from('captures').update({ archived_at: ahora() }).eq('id', id));
}

// Trabajo
export const TIPOS_SOLICITUD = [
  { kind: 'sql', label: 'Query SQL Server', agent: 'experto-sql', comando: '/sql' },
  { kind: 'excel_formula', label: 'Fórmula', agent: 'analista-excel', comando: '/formula' },
  { kind: 'excel_cross', label: 'Cruce de Excel', agent: 'analista-excel', comando: '/cruce' },
  { kind: 'apps_script', label: 'Apps Script', agent: 'dev-apps-script', comando: '/apps-script' },
  { kind: 'python_review', label: 'Revisar Python', agent: 'revisor-python', comando: '/revisar-python' },
  { kind: 'email', label: 'Correo', agent: 'asistente-trabajo', comando: '/correo' },
  { kind: 'meeting', label: 'Reunión', agent: 'secretario-reuniones', comando: '/reunion' },
  { kind: 'other', label: 'Otro', agent: 'lider-trabajo', comando: '' },
] as const;

export const ESTADOS: Record<string, string> = {
  received: 'Recibida',
  in_progress: 'En curso',
  in_review: 'En revisión',
  delivered: 'Entregada',
  waiting: 'Esperando',
};

export async function listarSolicitudes() {
  return check<Solicitud[]>(
    await supabase
      .from('work_requests')
      .select('id, kind, title, description, agent, status, deliverable_md, deliverable_path, review_notes, due_on, created_at, delivered_at')
      .is('archived_at', null)
      .order('created_at', { ascending: false })
      .limit(100)
  );
}

export async function crearSolicitud(kind: string, descripcion: string, venceEl: string | null) {
  const tipo = TIPOS_SOLICITUD.find((t) => t.kind === kind);
  const titulo = descripcion.length > 80 ? `${descripcion.slice(0, 77)}…` : descripcion;
  check(
    await supabase.from('work_requests').insert({
      kind,
      title: titulo,
      description: descripcion,
      agent: tipo?.agent ?? 'lider-trabajo',
      status: 'received',
      due_on: venceEl,
    })
  );
}

export async function cambiarEstadoSolicitud(id: string, status: string) {
  check(
    await supabase
      .from('work_requests')
      .update({ status, delivered_at: status === 'delivered' ? ahora() : null })
      .eq('id', id)
  );
}

export async function listarSnippets() {
  return check<Snippet[]>(
    await supabase
      .from('snippets')
      .select('id, kind, title, description, times_used, repo_path')
      .is('archived_at', null)
      .order('times_used', { ascending: false })
      .limit(12)
  );
}

// Reuniones
export async function listarReuniones() {
  const reuniones = check<Reunion[]>(
    await supabase
      .from('meetings')
      .select('id, title, started_at, attendees, summary_md, decisions, open_questions, follow_up_md, processed_at')
      .is('archived_at', null)
      .order('started_at', { ascending: false, nullsFirst: false })
      .limit(40)
  );
  const tareas = check<TareaReunion[]>(
    await supabase
      .from('tasks')
      .select('id, title, status, meeting_id, waiting_on')
      .not('meeting_id', 'is', null)
      .is('archived_at', null)
  );
  return { reuniones, tareas };
}

// Proyectos
export async function listarProyectos() {
  return check<Proyecto[]>(
    await supabase
      .from('projects')
      .select('id, title, kind, status, priority, progress, due_on, expected_outcome, areas(name, color), app_projects(stage, stack, repo_url)')
      .is('archived_at', null)
      .order('updated_at', { ascending: false })
  );
}

// Relaciones
export async function listarRelaciones() {
  const personas = check<Persona[]>(
    await supabase
      .from('people')
      .select('id, name, relation, important_dates, love_language, likes')
      .is('archived_at', null)
      .order('name')
  );
  const rituales = check<Ritual[]>(
    await supabase
      .from('relationship_rituals')
      .select('id, person_id, kind, title, status, happened_on')
      .is('archived_at', null)
      .order('created_at', { ascending: false })
      .limit(60)
  );
  return { personas, rituales };
}

export async function marcarRitual(id: string, status: 'done' | 'planned' | 'idea') {
  check(
    await supabase
      .from('relationship_rituals')
      .update({ status, happened_on: status === 'done' ? new Date().toISOString().slice(0, 10) : null })
      .eq('id', id)
  );
}

// Metas
export async function listarMetas() {
  const ciclos = check<Ciclo[]>(
    await supabase.from('cycles').select('id, name, starts_on, ends_on, theme').order('starts_on', { ascending: false }).limit(4)
  );
  const metas = check<Meta[]>(
    await supabase
      .from('goals')
      .select('id, horizon, title, metric, target_value, current_value, unit, status, cycle_id, areas(name, color)')
      .is('archived_at', null)
      .order('created_at')
  );
  return { ciclos, metas };
}

// Búsqueda
export async function buscar(texto: string) {
  return check<Resultado[]>(await supabase.rpc('search_all', { p_query: texto, p_limit: 30 }));
}

// Bitácora de pedidos a Claude (la llenan los hooks de Claude Code y los chats)
export async function listarPedidosClaude() {
  return check<PedidoClaude[]>(
    await supabase
      .from('pedidos_claude')
      .select('id, origen, sesion_id, proyecto, texto, respuesta, estado, creado_at, respondido_at')
      .is('archived_at', null)
      .order('creado_at', { ascending: false })
      .limit(150)
  );
}

// Conexiones del puente con Claude (equipos que pueden registrar pedidos). Solo el dueño las ve.
export type ConexionClaude = { id: string; nombre: string; creado_at: string; aprobado_at: string | null; revocado_at: string | null };

export const listarConexionesClaude = async () => check<ConexionClaude[]>(await supabase.rpc('claude_conexiones'));
export async function aprobarConexionClaude(id: string) {
  check(await supabase.rpc('claude_aprobar', { p_id: id }));
}
export async function revocarConexionClaude(id: string) {
  check(await supabase.rpc('claude_revocar', { p_id: id }));
}
