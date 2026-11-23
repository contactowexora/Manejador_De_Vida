import { supabase } from './supabase';
import type { Captura, DatosWidgets, Solicitud } from './types';

function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) {
    throw new Error(result.error.message);
  }
  return result.data as T;
}

export async function cargarDatos(): Promise<DatosWidgets> {
  return check(await supabase.rpc('widget_data'));
}

export async function capturar(texto: string, fuente: 'mobile' | 'voice' | 'widget' = 'mobile') {
  return check(await supabase.rpc('capture', { p_text: texto, p_source: fuente }));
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

export async function listarInbox(): Promise<Captura[]> {
  return check(
    await supabase
      .from('captures')
      .select('id, text, source, created_at')
      .is('processed_at', null)
      .is('archived_at', null)
      .order('created_at', { ascending: false })
      .limit(50)
  );
}

/** Nunca se borra: se archiva. */
export async function archivarCaptura(id: string) {
  check(await supabase.from('captures').update({ archived_at: new Date().toISOString() }).eq('id', id));
}

export async function listarSolicitudes(): Promise<Solicitud[]> {
  return check(
    await supabase
      .from('work_requests')
      .select('id, kind, title, description, agent, status, created_at')
      .is('archived_at', null)
      .order('created_at', { ascending: false })
      .limit(30)
  );
}

export const TIPOS_SOLICITUD = [
  { kind: 'sql', label: 'Query SQL Server', agent: 'experto-sql' },
  { kind: 'excel_formula', label: 'Fórmula', agent: 'analista-excel' },
  { kind: 'excel_cross', label: 'Cruce de Excel', agent: 'analista-excel' },
  { kind: 'apps_script', label: 'Apps Script', agent: 'dev-apps-script' },
  { kind: 'python_review', label: 'Revisar Python', agent: 'revisor-python' },
  { kind: 'email', label: 'Correo', agent: 'asistente-trabajo' },
  { kind: 'meeting', label: 'Reunión', agent: 'secretario-reuniones' },
] as const;

export async function crearSolicitud(kind: string, descripcion: string) {
  const tipo = TIPOS_SOLICITUD.find((t) => t.kind === kind);
  const titulo = descripcion.length > 70 ? `${descripcion.slice(0, 67)}…` : descripcion;
  check(
    await supabase.from('work_requests').insert({
      kind,
      title: titulo,
      description: descripcion,
      agent: tipo?.agent ?? 'lider-trabajo',
      status: 'received',
    })
  );
}

export const ESTADOS: Record<string, string> = {
  received: 'Recibida',
  in_progress: 'En curso',
  in_review: 'En revisión',
  delivered: 'Entregada',
  waiting: 'Esperando',
};
