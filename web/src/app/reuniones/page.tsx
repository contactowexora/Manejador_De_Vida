'use client';

import { useState } from 'react';

import { Aviso, Cargando, Encabezado, Pildora, Tarjeta, Texto, Titulo, Vacio } from '@/components/ui';
import { listarReuniones } from '@/lib/data';
import { fechaCorta, textoDe, useCarga } from '@/lib/util';

export default function Reuniones() {
  const { datos, error, cargando } = useCarga(listarReuniones);
  const [elegida, setElegida] = useState<string | null>(null);

  const reuniones = datos?.reuniones ?? [];
  const actual = reuniones.find((r) => r.id === elegida) ?? reuniones[0];
  const tareas = (datos?.tareas ?? []).filter((t) => t.meeting_id === actual?.id);

  return (
    <>
      <Encabezado titulo="Reuniones" sobretitulo="Granola → resumen, decisiones y acciones" />
      {error ? <Aviso>{error}</Aviso> : null}

      <Tarjeta>
        <Titulo>Cómo procesar una reunión</Titulo>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-tinta2">
          <li>Graba con Granola como siempre (el plan gratuito guarda los últimos 30 días).</li>
          <li>
            En Claude Code escribe <code className="font-mono text-tinta">/reunion</code>. Si tienes el conector de Granola, la trae sola; si no, pega las notas.
          </li>
          <li>El secretario guarda aquí el resumen, las decisiones y tus acciones, y te deja el correo de seguimiento listo para copiar.</li>
        </ol>
      </Tarjeta>

      {cargando && !datos ? <Cargando /> : null}
      {datos && reuniones.length === 0 ? (
        <Tarjeta>
          <Vacio>Todavía no hay reuniones procesadas.</Vacio>
        </Tarjeta>
      ) : null}

      {actual ? (
        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.6fr]">
          <Tarjeta>
            <Titulo detalle={`${reuniones.length}`}>Recientes</Titulo>
            <ul>
              {reuniones.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    aria-current={r.id === actual.id ? 'true' : undefined}
                    onClick={() => setElegida(r.id)}
                    className={`w-full cursor-pointer rounded-xl px-3 py-2.5 text-left ${r.id === actual.id ? 'bg-tinta text-blanco' : 'hover:bg-blanco'}`}
                  >
                    <span className="block text-[15px] font-semibold">{r.title}</span>
                    <span className={`text-xs ${r.id === actual.id ? 'text-linea' : 'text-tinta2'}`}>
                      {fechaCorta(r.started_at)}
                      {r.processed_at ? '' : ' · sin procesar'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Tarjeta>

          <Tarjeta className="space-y-5">
            <div>
              <h2 className="text-xl font-bold">{actual.title}</h2>
              <p className="text-sm text-tinta2">
                {[fechaCorta(actual.started_at), actual.attendees.length ? actual.attendees.join(', ') : null].filter(Boolean).join(' · ')}
              </p>
            </div>
            <section>
              <h3 className="mb-1 font-bold">Resumen</h3>
              {actual.summary_md ? <Texto>{actual.summary_md}</Texto> : <Vacio>Sin resumen todavía.</Vacio>}
            </section>
            {actual.decisions.length ? (
              <section>
                <h3 className="mb-1 font-bold">Decisiones</h3>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {actual.decisions.map((d, i) => (
                    <li key={i}>{textoDe(d)}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section>
              <h3 className="mb-1 font-bold">Acciones</h3>
              {tareas.length === 0 ? <Vacio>Sin acciones registradas.</Vacio> : null}
              <ul>
                {tareas.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 border-t border-linea py-2 first:border-t-0">
                    <span className={`text-[15px] ${t.status === 'done' ? 'text-tinta3 line-through' : ''}`}>{t.title}</span>
                    {t.waiting_on ? <Pildora tono="ambar">{`Espera a ${t.waiting_on}`}</Pildora> : <Pildora>{t.status === 'done' ? 'Hecha' : 'Tuya'}</Pildora>}
                  </li>
                ))}
              </ul>
            </section>
            {actual.open_questions.length ? (
              <section>
                <h3 className="mb-1 font-bold">Preguntas abiertas</h3>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {actual.open_questions.map((q, i) => (
                    <li key={i}>{textoDe(q)}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            {actual.follow_up_md ? (
              <section>
                <h3 className="mb-1 font-bold">Correo de seguimiento</h3>
                <pre className="overflow-x-auto rounded-lg bg-blanco p-3 text-sm whitespace-pre-wrap">{actual.follow_up_md}</pre>
                <CopiarBoton texto={actual.follow_up_md} />
              </section>
            ) : null}
          </Tarjeta>
        </div>
      ) : null}
    </>
  );
}

function CopiarBoton({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        } catch {
          setCopiado(false);
        }
      }}
      className="mt-2 min-h-9 cursor-pointer rounded-xl border border-linea bg-blanco px-3 text-[13px] font-semibold hover:bg-fondo"
    >
      <span aria-live="polite">{copiado ? 'Copiado' : 'Copiar correo'}</span>
    </button>
  );
}
