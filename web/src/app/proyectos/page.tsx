'use client';

import { useState } from 'react';

import { Aviso, Barra, Cargando, Chip, Encabezado, Pildora, Tarjeta, Titulo, type Tono, Vacio } from '@/components/ui';
import { listarProyectos } from '@/lib/data';
import type { ProyectoNormal, Uno } from '@/lib/types';
import { fechaCorta, useCarga } from '@/lib/util';

const ETAPAS = [
  { id: 'idea', label: 'Idea' },
  { id: 'validation', label: 'Validación' },
  { id: 'mvp', label: 'MVP' },
  { id: 'beta', label: 'Beta' },
  { id: 'launched', label: 'Lanzada' },
];

const TIPOS: Record<string, string> = {
  work: 'Trabajo',
  personal: 'Personal',
  app: 'App',
  study: 'Estudio',
  relationship: 'Relación',
  health: 'Salud',
  other: 'Otro',
};

const ESTADO: Record<string, { label: string; tono: Tono }> = {
  active: { label: 'Activo', tono: 'verde' },
  idea: { label: 'Idea', tono: 'azul' },
  paused: { label: 'En pausa', tono: 'gris' },
  done: { label: 'Terminado', tono: 'negro' },
};

const PRIORIDAD: Record<string, string> = { high: 'Alta', medium: 'Media', low: 'Baja' };

const relacion = <T,>(v: Uno<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default function Proyectos() {
  const { datos, error, cargando } = useCarga(listarProyectos);
  const [filtro, setFiltro] = useState('active');

  const proyectos: ProyectoNormal[] = (datos ?? []).map((p) => ({ ...p, areas: relacion(p.areas), app_projects: relacion(p.app_projects) }));
  const apps = proyectos.filter((p) => p.app_projects);
  const visibles = proyectos.filter((p) => filtro === 'todos' || p.status === filtro);

  return (
    <>
      <Encabezado titulo="Proyectos" sobretitulo="Trabajo, personales y apps" />
      {error ? <Aviso>{error}</Aviso> : null}
      {cargando && !datos ? <Cargando /> : null}

      {apps.length ? (
        <Tarjeta>
          <Titulo detalle={`${apps.length}`}>Apps en construcción</Titulo>
          <div className="grid gap-3 md:grid-cols-2">
            {apps.map((p) => (
              <AppTarjeta key={p.id} p={p} />
            ))}
          </div>
        </Tarjeta>
      ) : null}

      <Tarjeta>
        <Titulo detalle={`${visibles.length}`}>Todos los proyectos</Titulo>
        <div className="mb-3 flex flex-wrap gap-2">
          {[
            { id: 'active', label: 'Activos' },
            { id: 'idea', label: 'Ideas' },
            { id: 'paused', label: 'En pausa' },
            { id: 'done', label: 'Terminados' },
            { id: 'todos', label: 'Todos' },
          ].map((f) => (
            <Chip key={f.id} activo={filtro === f.id} onClick={() => setFiltro(f.id)}>
              {f.label}
            </Chip>
          ))}
        </div>
        {datos && visibles.length === 0 ? <Vacio>No hay proyectos en esta vista.</Vacio> : null}
        <ul className="grid gap-3 md:grid-cols-2">
          {visibles.map((p) => (
            <li key={p.id} className="space-y-2 rounded-xl bg-blanco p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[15px] font-semibold">{p.title}</span>
                <Pildora tono={ESTADO[p.status]?.tono}>{ESTADO[p.status]?.label ?? p.status}</Pildora>
              </div>
              <p className="text-xs text-tinta2">
                {[p.areas?.name, TIPOS[p.kind], `Prioridad ${PRIORIDAD[p.priority]?.toLowerCase() ?? p.priority}`, p.due_on ? `vence ${fechaCorta(p.due_on)}` : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {p.expected_outcome ? <p className="text-sm">{p.expected_outcome}</p> : null}
              <div className="flex items-center gap-2">
                <Barra valor={p.progress} etiqueta={`Avance de ${p.title}`} />
                <span className="text-xs font-semibold tabular-nums">{p.progress}%</span>
              </div>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </>
  );
}

function AppTarjeta({ p }: { p: ProyectoNormal }) {
  const app = p.app_projects;
  if (!app) return null;
  const indice = ETAPAS.findIndex((e) => e.id === app.stage);
  return (
    <div className="space-y-3 rounded-xl bg-blanco p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-lg font-bold">{p.title}</span>
        <Pildora tono="azul">{ETAPAS[indice]?.label ?? app.stage}</Pildora>
      </div>
      <ol className="flex gap-1" aria-label="Etapa">
        {ETAPAS.map((e, i) => (
          <li key={e.id} className="flex-1">
            <span className={`block h-1.5 rounded-full ${i <= indice ? 'bg-tinta' : 'bg-linea'}`} />
            <span className={`mt-1 block text-[11px] ${i === indice ? 'font-bold' : 'text-tinta2'}`}>{e.label}</span>
          </li>
        ))}
      </ol>
      {app.stack.length ? (
        <div className="flex flex-wrap gap-1">
          {app.stack.map((s) => (
            <Pildora key={s}>{s}</Pildora>
          ))}
        </div>
      ) : null}
      <p className="text-xs text-tinta2">
        Contexto y siguientes pasos: en Claude Code pide «actualiza el contexto de {p.title}» desde la PC (lee su carpeta local).
      </p>
    </div>
  );
}
