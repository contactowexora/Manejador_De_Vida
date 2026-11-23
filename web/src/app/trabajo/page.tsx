'use client';

import { type FormEvent, useState } from 'react';

import { Area, Aviso, Boton, Campo, Cargando, Chip, Encabezado, Pildora, Tarjeta, Texto, Titulo, type Tono, Vacio } from '@/components/ui';
import { cambiarEstadoSolicitud, crearSolicitud, ESTADOS, listarSnippets, listarSolicitudes, TIPOS_SOLICITUD } from '@/lib/data';
import { fechaCorta, haceCuanto, mensajeError, useCarga } from '@/lib/util';

const TONO_ESTADO: Record<string, Tono> = {
  received: 'azul',
  in_progress: 'ambar',
  in_review: 'ambar',
  delivered: 'verde',
  waiting: 'gris',
};

const FILTROS = [
  { id: 'abiertas', label: 'Abiertas' },
  { id: 'received', label: 'Recibidas' },
  { id: 'in_progress', label: 'En curso' },
  { id: 'waiting', label: 'Esperando' },
  { id: 'delivered', label: 'Entregadas' },
];

const ETIQUETA_TIPO: Record<string, string> = Object.fromEntries(TIPOS_SOLICITUD.map((t) => [t.kind, t.label]));

export default function Trabajo() {
  const solicitudes = useCarga(listarSolicitudes);
  const snippets = useCarga(listarSnippets);
  const [tipo, setTipo] = useState<string>('sql');
  const [descripcion, setDescripcion] = useState('');
  const [vence, setVence] = useState('');
  const [filtro, setFiltro] = useState('abiertas');
  const [abierta, setAbierta] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const limpio = descripcion.trim();
    if (!limpio) return;
    try {
      await crearSolicitud(tipo, limpio, vence || null);
      setDescripcion('');
      setVence('');
      const t = TIPOS_SOLICITUD.find((x) => x.kind === tipo);
      setAviso(
        `Pedido guardado. En Claude Code escribe «atiende mis pedidos de trabajo»${t?.comando ? ` o usa ${t.comando} para hacerlo ya` : ''}.`
      );
      solicitudes.recargar();
    } catch (err) {
      solicitudes.setError(mensajeError(err));
    }
  }

  async function cambiarEstado(id: string, status: string) {
    try {
      await cambiarEstadoSolicitud(id, status);
      solicitudes.recargar();
    } catch (err) {
      solicitudes.setError(mensajeError(err));
    }
  }

  const todas = solicitudes.datos ?? [];
  const visibles = todas.filter((s) => (filtro === 'abiertas' ? s.status !== 'delivered' : s.status === filtro));

  return (
    <>
      <Encabezado titulo="Trabajo" sobretitulo="Equipo de Trabajo · líder en Opus" />
      {solicitudes.error ? <Aviso>{solicitudes.error}</Aviso> : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          <Tarjeta>
            <Titulo>Nuevo pedido</Titulo>
            <form onSubmit={enviar} className="space-y-3">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Tipo</legend>
                <div className="flex flex-wrap gap-2">
                  {TIPOS_SOLICITUD.map((t) => (
                    <Chip key={t.kind} activo={tipo === t.kind} onClick={() => setTipo(t.kind)}>
                      {t.label}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Qué necesitas</span>
                <Area
                  value={descripcion}
                  onChange={(e) => {
                    setDescripcion(e.target.value);
                    setAviso('');
                  }}
                  placeholder="Describe la idea, los nombres de columnas o tablas y el resultado esperado. Sin datos reales de la empresa."
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Para cuándo (opcional)</span>
                <Campo type="date" value={vence} onChange={(e) => setVence(e.target.value)} />
              </label>
              <Boton type="submit" disabled={!descripcion.trim()} className="w-full">
                Enviar al equipo
              </Boton>
              {aviso ? <Aviso tono="ok">{aviso}</Aviso> : null}
            </form>
          </Tarjeta>

          <Tarjeta>
            <Titulo>Biblioteca de snippets</Titulo>
            {snippets.datos && snippets.datos.length === 0 ? (
              <Vacio>Las queries, fórmulas y scripts que entregue el equipo se guardan aquí para reutilizarlos.</Vacio>
            ) : null}
            <ul>
              {(snippets.datos ?? []).map((s) => (
                <li key={s.id} className="border-t border-linea py-2.5 first:border-t-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-semibold">{s.title}</span>
                    <Pildora>{s.kind}</Pildora>
                  </div>
                  {s.repo_path ? <code className="font-mono text-xs text-tinta2">{s.repo_path}</code> : null}
                </li>
              ))}
            </ul>
          </Tarjeta>
        </div>

        <Tarjeta>
          <Titulo detalle={`${todas.filter((s) => s.status !== 'delivered').length} abiertos`}>Pedidos</Titulo>
          <div className="mb-3 flex flex-wrap gap-2">
            {FILTROS.map((f) => (
              <Chip key={f.id} activo={filtro === f.id} onClick={() => setFiltro(f.id)}>
                {f.label}
              </Chip>
            ))}
          </div>
          {solicitudes.cargando && !solicitudes.datos ? <Cargando /> : null}
          {solicitudes.datos && visibles.length === 0 ? <Vacio>No hay pedidos en esta vista.</Vacio> : null}
          <ul>
            {visibles.map((s) => {
              const expandida = abierta === s.id;
              return (
                <li key={s.id} className="border-t border-linea first:border-t-0">
                  <button
                    type="button"
                    aria-expanded={expandida}
                    onClick={() => setAbierta(expandida ? null : s.id)}
                    className="flex w-full cursor-pointer items-center gap-3 py-3 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{s.title}</span>
                      <span className="text-xs text-tinta2">
                        {[ETIQUETA_TIPO[s.kind] ?? s.kind, s.agent, haceCuanto(s.created_at), s.due_on ? `para el ${fechaCorta(s.due_on)}` : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <Pildora tono={TONO_ESTADO[s.status] ?? 'gris'}>{ESTADOS[s.status] ?? s.status}</Pildora>
                  </button>
                  {expandida ? (
                    <div className="mb-3 space-y-3 rounded-xl bg-blanco p-4">
                      <Texto>{s.description}</Texto>
                      {s.deliverable_md ? (
                        <div>
                          <p className="mb-1 text-sm font-bold">Entregable</p>
                          <pre className="overflow-x-auto rounded-lg bg-fondo p-3 font-mono text-[13px] leading-relaxed whitespace-pre-wrap">{s.deliverable_md}</pre>
                        </div>
                      ) : null}
                      {s.deliverable_path ? (
                        <p className="text-sm">
                          Archivo: <code className="font-mono text-[13px]">{s.deliverable_path}</code>
                        </p>
                      ) : null}
                      {s.review_notes ? (
                        <div>
                          <p className="mb-1 text-sm font-bold">Revisión del líder</p>
                          <Texto>{s.review_notes}</Texto>
                        </div>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        {s.status !== 'delivered' ? (
                          <Boton onClick={() => cambiarEstado(s.id, 'delivered')} className="min-h-9 text-[13px]">
                            Marcar entregada
                          </Boton>
                        ) : (
                          <Boton tipo="secundario" onClick={() => cambiarEstado(s.id, 'in_progress')} className="min-h-9 text-[13px]">
                            Reabrir
                          </Boton>
                        )}
                        {s.status !== 'waiting' && s.status !== 'delivered' ? (
                          <Boton tipo="secundario" onClick={() => cambiarEstado(s.id, 'waiting')} className="min-h-9 text-[13px]">
                            Esperando a alguien
                          </Boton>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Tarjeta>
      </div>
    </>
  );
}
