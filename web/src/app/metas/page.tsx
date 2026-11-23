'use client';

import { Aviso, Barra, Cargando, Encabezado, Pildora, Tarjeta, Titulo, Vacio } from '@/components/ui';
import { listarMetas } from '@/lib/data';
import type { Meta } from '@/lib/types';
import { fechaCorta, hoyLima, useCarga } from '@/lib/util';

const HORIZONTES = [
  { id: 'cycle', label: 'Este ciclo de 12 semanas' },
  { id: 'year', label: 'Este año' },
  { id: 'three_years', label: 'En 3 años' },
  { id: 'vision', label: 'Visión' },
];

const ESTADO: Record<string, string> = { active: 'Activa', achieved: 'Lograda', dropped: 'Descartada' };

function avance(m: Meta): number | null {
  if (m.target_value === null || m.current_value === null || m.target_value === 0) return null;
  return (m.current_value / m.target_value) * 100;
}

export default function Metas() {
  const { datos, error, cargando } = useCarga(listarMetas);
  const hoy = hoyLima();

  const ciclo = datos?.ciclos.find((c) => c.starts_on <= hoy && hoy <= c.ends_on) ?? null;
  const semana = ciclo ? Math.min(12, Math.floor((Date.parse(hoy) - Date.parse(ciclo.starts_on)) / (7 * 86400000)) + 1) : null;
  const metas = (datos?.metas ?? []).map((m) => ({ ...m, areas: Array.isArray(m.areas) ? (m.areas[0] ?? null) : m.areas }));

  return (
    <>
      <Encabezado titulo="Metas" sobretitulo="Ciclo de 12 semanas y largo plazo" />
      {error ? <Aviso>{error}</Aviso> : null}
      {cargando && !datos ? <Cargando /> : null}

      <Tarjeta>
        <Titulo detalle={ciclo ? `${fechaCorta(ciclo.starts_on)} – ${fechaCorta(ciclo.ends_on)}` : undefined}>
          {ciclo ? ciclo.name : 'Sin ciclo activo'}
        </Titulo>
        {ciclo && semana ? (
          <>
            <p className="mb-2 text-sm text-tinta2">
              Semana {semana} de 12{ciclo.theme ? ` · ${ciclo.theme}` : ''}
            </p>
            <Barra valor={(semana / 12) * 100} etiqueta="Avance del ciclo" />
          </>
        ) : (
          <Vacio>En Claude Code escribe /trimestral para abrir tu ciclo de 12 semanas con la rueda de la vida.</Vacio>
        )}
      </Tarjeta>

      {HORIZONTES.map((h) => {
        const lista = metas.filter((m) => m.horizon === h.id && (h.id !== 'cycle' || !ciclo || m.cycle_id === ciclo.id || !m.cycle_id));
        if (!lista.length) return null;
        return (
          <Tarjeta key={h.id}>
            <Titulo detalle={`${lista.length}`}>{h.label}</Titulo>
            <ul className="grid gap-3 md:grid-cols-2">
              {lista.map((m) => {
                const a = avance(m);
                return (
                  <li key={m.id} className="space-y-2 rounded-xl bg-blanco p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[15px] font-semibold">{m.title}</span>
                      <Pildora tono={m.status === 'achieved' ? 'verde' : m.status === 'dropped' ? 'gris' : 'azul'}>{ESTADO[m.status] ?? m.status}</Pildora>
                    </div>
                    <p className="text-xs text-tinta2">{[m.areas?.name, m.metric].filter(Boolean).join(' · ')}</p>
                    {a !== null ? (
                      <div className="flex items-center gap-2">
                        <Barra valor={a} etiqueta={`Avance de ${m.title}`} />
                        <span className="text-xs font-semibold whitespace-nowrap tabular-nums">
                          {m.current_value}/{m.target_value} {m.unit ?? ''}
                        </span>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Tarjeta>
        );
      })}

      {datos && metas.length === 0 ? (
        <Tarjeta>
          <Vacio>Aún no hay metas. El estratega de metas te ayuda a bajarlas de la visión al ciclo actual.</Vacio>
        </Tarjeta>
      ) : null}
    </>
  );
}
