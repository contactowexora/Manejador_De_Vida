import AsyncStorage from '@react-native-async-storage/async-storage';

import { leerPropsWidget } from '../../modules/widget-store';
import { mostrarCaptura } from '../notifications/Captura';
import Ciclo, { type CicloProps } from '../widgets/Ciclo';
import Cuenta from '../widgets/Cuenta';
import LasTres, { type LasTresProps } from '../widgets/LasTres';
import Trabajo from '../widgets/Trabajo';
import { hoyLima } from './config';
import { cargarDatos, marcarTarea, registrarHabito } from './data';
import { supabase } from './supabase';
import type { DatosWidgets, FechaImportante } from './types';

const CLAVE_CUENTA = 'widget-cuenta';
const CLAVE_CAPTURA = 'notificacion-captura';
const MESES =['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export async function guardarFechaCuenta(fecha: FechaImportante | null) {
  if (fecha) {
    await AsyncStorage.setItem(CLAVE_CUENTA, JSON.stringify(fecha));
  } else {
    await AsyncStorage.removeItem(CLAVE_CUENTA);
  }
}

export async function leerFechaCuenta(): Promise<FechaImportante | null> {
  try {
    const raw = await AsyncStorage.getItem(CLAVE_CUENTA);
    return raw ? (JSON.parse(raw) as FechaImportante) : null;
  } catch {
    return null;
  }
}

export async function guardarCapturaActiva(activa: boolean) {
  await AsyncStorage.setItem(CLAVE_CAPTURA, activa ? '1' : '0');
}

export async function leerCapturaActiva(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(CLAVE_CAPTURA)) === '1';
  } catch {
    return false;
  }
}

/** Días hasta la fecha. Las fechas de personas (cumpleaños, aniversarios) se repiten cada año. */
export function diasHasta(fecha: FechaImportante, hoy: string): { days: number; dateText: string } | null {
  const [y, m, d] = fecha.date.split('-').map(Number);
  if (!m || !d) {
    return null;
  }
  const base = Date.UTC(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - 1, Number(hoy.slice(8, 10)));
  let objetivo = Date.UTC(y, m - 1, d);
  if (objetivo < base && fecha.person) {
    const anio = Number(hoy.slice(0, 4));
    objetivo = Date.UTC(anio, m - 1, d);
    if (objetivo < base) {
      objetivo = Date.UTC(anio + 1, m - 1, d);
    }
  }
  if (objetivo < base) {
    return null;
  }
  return { days: Math.round((objetivo - base) / 86400000), dateText: `${d} ${MESES[m - 1]}` };
}

/** Sube a Supabase lo que se tocó en los widgets desde la última sincronización. */
async function subirCambiosDeWidgets() {
  const lasTres = leerPropsWidget<LasTresProps>('LasTres');
  for (const [id, hecha] of Object.entries(lasTres?.changes ?? {})) {
    await marcarTarea(id, hecha);
  }
  const ciclo = leerPropsWidget<CicloProps>('Ciclo');
  if (ciclo?.habit && typeof ciclo.changes?.habit === 'boolean') {
    await registrarHabito(ciclo.habit.id, hoyLima(), ciclo.changes.habit);
  }
}

/** Escribe en los widgets lo último de la base. */
export async function pintarWidgets(datos: DatosWidgets) {
  const { summary } = datos;
  LasTres.updateSnapshot({
    tasks: summary.mits.map((m) => ({ id: m.id, title: m.title, done: m.done })),
    changes: {},
    empty: 'Sin prioridades para hoy. Pide /hoy en Claude.',
  });

  const total = datos.week_mits_total;
  const habito = summary.habits[0];
  Ciclo.updateSnapshot({
    percent: total ? Math.round((datos.week_mits_done / total) * 100) : 0,
    label: 'Esta semana',
    habit: habito ? { id: habito.id, name: habito.name, done: habito.done_today } : null,
    changes: {},
  });

  Trabajo.updateSnapshot({
    items: datos.work.map((w) => ({ id: w.id, title: w.title, status: w.status })),
    open: summary.work_open,
  });

  const elegida = await leerFechaCuenta();
  const cuenta = elegida ? diasHasta(elegida, summary.day) : null;
  Cuenta.updateSnapshot({
    label: elegida?.label ?? 'Cuenta regresiva',
    days: cuenta?.days ?? null,
    dateText: cuenta?.dateText ?? '',
  });

  // La notificación fija de captura muestra cuántas cosas esperan en el Inbox.
  if (await leerCapturaActiva()) {
    await mostrarCaptura(summary.inbox_count).catch(() => {});
  }
}

let enCurso: Promise<DatosWidgets | null> | null = null;

/** Sincroniza en ambos sentidos: primero sube lo tocado en los widgets, luego los repinta. */
export function sincronizar(): Promise<DatosWidgets | null> {
  if (enCurso) {
    return enCurso;
  }
  enCurso = (async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      return null;
    }
    await subirCambiosDeWidgets();
    const datos = await cargarDatos();
    await pintarWidgets(datos);
    return datos;
  })().finally(() => {
    enCurso = null;
  });
  return enCurso;
}
