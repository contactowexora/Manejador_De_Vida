'use client';

import Link from 'next/link';
import { type FormEvent, useState } from 'react';

import { Aviso, Barra, Boton, Campo, Cargando, Contador, Encabezado, FilaCheck, Pildora, Tarjeta, Titulo, Vacio } from '@/components/ui';
import { capturar, cargarEstancados, cargarHoy, ESTADOS, marcarTarea, registrarHabito } from '@/lib/data';
import { diasHasta, fechaCorta, fechaLarga, mensajeError, useCarga } from '@/lib/util';

export default function Hoy() {
  const hoy = useCarga(cargarHoy);
  const estancados = useCarga(cargarEstancados);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');

  const datos = hoy.datos;
  const r = datos?.summary;

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const limpio = texto.trim();
    if (!limpio) return;
    try {
      await capturar(limpio);
      setTexto('');
      setAviso('Guardado en el Inbox.');
      hoy.recargar();
    } catch (err) {
      hoy.setError(mensajeError(err));
    }
  }

  async function alternarTarea(id: string, hecha: boolean) {
    if (!datos) return;
    hoy.setDatos({ ...datos, summary: { ...datos.summary, mits: datos.summary.mits.map((m) => (m.id === id ? { ...m, done: hecha } : m)) } });
    try {
      await marcarTarea(id, hecha);
      hoy.recargar();
    } catch (err) {
      hoy.setError(mensajeError(err));
    }
  }

  async function alternarHabito(id: string, hecho: boolean) {
    if (!datos) return;
    hoy.setDatos({
      ...datos,
      summary: { ...datos.summary, habits: datos.summary.habits.map((h) => (h.id === id ? { ...h, done_today: hecho } : h)) },
    });
    try {
      await registrarHabito(id, datos.summary.day, hecho);
    } catch (err) {
      hoy.setError(mensajeError(err));
    }
  }

  const hechas = r?.mits.filter((m) => m.done).length ?? 0;
  const semana = datos && datos.week_mits_total ? (datos.week_mits_done / datos.week_mits_total) * 100 : 0;
  const proximas = r
    ? (datos?.dates ?? [])
        .map((f) => ({ ...f, dias: diasHasta(f, r.day) }))
        .filter((f): f is typeof f & { dias: number } => f.dias !== null && f.dias <= 60)
        .sort((a, b) => a.dias - b.dias)
        .slice(0, 5)
    : [];

  return (
    <>
      <Encabezado titulo="Hoy" sobretitulo={r ? fechaLarga(r.day) : undefined} />
      {hoy.error ? <Aviso>{hoy.error}</Aviso> : null}

      <Tarjeta>
        <form onSubmit={guardar} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="captura" className="sr-only">
            Captura rápida
          </label>
          <Campo
            id="captura"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setAviso('');
            }}
            placeholder="Anota lo que tengas en la cabeza…"
          />
          <Boton type="submit" disabled={!texto.trim()}>
            Guardar en Inbox
          </Boton>
        </form>
        {aviso ? <p role="status" className="mt-2 text-sm text-verde">{aviso}</p> : null}
      </Tarjeta>

      {!datos && hoy.cargando ? <Cargando /> : null}

      {r ? (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <Tarjeta>
              <Titulo detalle={`${hechas} de ${r.mits.length}`}>Las 3 de hoy</Titulo>
              {r.mits.length === 0 ? <Vacio>Sin prioridades para hoy. En Claude Code escribe /hoy y el planificador las elige contigo.</Vacio> : null}
              {r.mits.map((m) => (
                <FilaCheck
                  key={m.id}
                  titulo={m.title}
                  detalle={[m.area, m.estimate_min ? `${m.estimate_min} min` : null].filter(Boolean).join(' · ') || undefined}
                  hecho={m.done}
                  onClick={() => alternarTarea(m.id, !m.done)}
                />
              ))}
            </Tarjeta>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Contador valor={r.inbox_count} etiqueta="En el Inbox" />
              <Contador valor={r.next_count} etiqueta="Siguientes" />
              <Contador valor={r.waiting_count} etiqueta="Esperando" />
              <Contador valor={r.work_open} etiqueta="Trabajo abierto" />
              <Contador valor={r.cards_due} etiqueta="Por repasar" />
              <Contador valor={`${datos.week_mits_done}/${datos.week_mits_total}`} etiqueta="Prioridades de la semana" />
            </div>

            <Tarjeta>
              <Titulo detalle={<Link href="/trabajo" className="underline-offset-2 hover:underline">Ver todo</Link>}>Trabajo en curso</Titulo>
              {datos.work.length === 0 ? <Vacio>No hay pedidos abiertos.</Vacio> : null}
              <ul>
                {datos.work.map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-3 border-t border-linea py-2.5 first:border-t-0">
                    <span className="text-[15px] font-semibold">{w.title}</span>
                    <Pildora tono={w.status === 'received' ? 'azul' : 'ambar'}>{ESTADOS[w.status] ?? w.status}</Pildora>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          </div>

          <div className="space-y-4">
            <Tarjeta>
              <Titulo detalle={`${Math.round(semana)}%`}>Esta semana</Titulo>
              <Barra valor={semana} etiqueta="Avance de las prioridades de la semana" />
            </Tarjeta>

            <Tarjeta>
              <Titulo>Hábitos</Titulo>
              {r.habits.length === 0 ? <Vacio>Aún no hay hábitos. Pídele uno al coach de hábitos en Claude Code.</Vacio> : null}
              {r.habits.map((h) => (
                <FilaCheck key={h.id} titulo={h.name} hecho={h.done_today} onClick={() => alternarHabito(h.id, !h.done_today)} />
              ))}
            </Tarjeta>

            <Tarjeta>
              <Titulo>Fechas que se acercan</Titulo>
              {proximas.length === 0 ? <Vacio>Nada en los próximos 60 días.</Vacio> : null}
              <ul>
                {proximas.map((f) => (
                  <li key={`${f.label}-${f.date}`} className="flex items-center justify-between gap-3 border-t border-linea py-2.5 first:border-t-0">
                    <span>
                      <span className="block text-[15px] font-semibold">{f.label}</span>
                      <span className="text-[13px] text-tinta2">{[f.person, fechaCorta(f.date)].filter(Boolean).join(' · ')}</span>
                    </span>
                    <Pildora tono={f.dias <= 7 ? 'rosa' : 'gris'}>{f.dias === 0 ? 'Hoy' : `${f.dias} d`}</Pildora>
                  </li>
                ))}
              </ul>
            </Tarjeta>

            <Tarjeta>
              <Titulo>Proyectos sin avance</Titulo>
              {estancados.datos && estancados.datos.length === 0 ? <Vacio>Todos tus proyectos activos se mueven.</Vacio> : null}
              <ul>
                {(estancados.datos ?? []).slice(0, 5).map((p) => (
                  <li key={p.project_id} className="border-t border-linea py-2.5 first:border-t-0">
                    <span className="block text-[15px] font-semibold">{p.title}</span>
                    <span className="text-[13px] text-tinta2">
                      {[p.area, `${p.days_idle} días sin movimiento`, p.has_next_action ? null : 'sin siguiente acción'].filter(Boolean).join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          </div>
        </div>
      ) : null}
    </>
  );
}
