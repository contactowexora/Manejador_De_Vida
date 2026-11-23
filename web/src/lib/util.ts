'use client';

import { useCallback, useEffect, useState } from 'react';

import type { FechaImportante } from './types';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Hoy en Lima (UTC−5, sin horario de verano). */
export function hoyLima(): string {
  return new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function fechaLarga(dia: string): string {
  const [y, m, d] = dia.split('-').map(Number);
  const fecha = new Date(Date.UTC(y, m - 1, d));
  return `${DIAS[fecha.getUTCDay()]} ${d} de ${MESES[m - 1]}`;
}

export function fechaCorta(iso: string | null): string {
  if (!iso) {
    return '';
  }
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MESES_CORTOS[m - 1]}${y !== Number(hoyLima().slice(0, 4)) ? ` ${y}` : ''}`;
}

export function haceCuanto(iso: string): string {
  const minutos = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutos < 1) return 'recién';
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  return `hace ${Math.round(horas / 24)} d`;
}

/** Días hasta la fecha. Las de personas (cumpleaños, aniversarios) se repiten cada año. */
export function diasHasta(fecha: FechaImportante, hoy: string): number | null {
  const [y, m, d] = fecha.date.split('-').map(Number);
  if (!m || !d) return null;
  const base = Date.UTC(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)) - 1, Number(hoy.slice(8, 10)));
  let objetivo = Date.UTC(y, m - 1, d);
  if (objetivo < base && fecha.person) {
    const anio = Number(hoy.slice(0, 4));
    objetivo = Date.UTC(anio, m - 1, d);
    if (objetivo < base) objetivo = Date.UTC(anio + 1, m - 1, d);
  }
  if (objetivo < base) return null;
  return Math.round((objetivo - base) / 86400000);
}

export function mensajeError(e: unknown): string {
  const texto = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e);
  return /fetch|network/i.test(texto) ? 'Sin conexión con la base. Revisa tu internet y vuelve a intentar.' : texto;
}

/** Carga datos y expone recargar(). */
export function useCarga<T>(cargar: () => Promise<T>) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await cargar());
      setError('');
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { datos, setDatos, error, setError, cargando, recargar };
}

export function textoDe(valor: unknown): string {
  if (typeof valor === 'string') return valor;
  if (valor && typeof valor === 'object') {
    const o = valor as Record<string, unknown>;
    return String(o.text ?? o.title ?? o.decision ?? o.question ?? JSON.stringify(o));
  }
  return String(valor);
}
