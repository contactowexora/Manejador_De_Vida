'use client';

import { useState } from 'react';

import { Aviso, Cargando, Chip, Encabezado, Pildora, Tarjeta, Titulo, type Tono, Vacio } from '@/components/ui';
import { listarPedidosClaude } from '@/lib/data';
import type { PedidoClaude } from '@/lib/types';
import { fechaLarga, haceCuanto, useCarga } from '@/lib/util';

const ORIGEN: Record<string, { label: string; tono: Tono }> = {
  'claude-code-nube': { label: 'Claude Code · nube', tono: 'azul' },
  'claude-code-pc': { label: 'Claude Code · PC', tono: 'verde' },
  'claude-chat': { label: 'Chat de Claude', tono: 'rosa' },
  otro: { label: 'Otro', tono: 'gris' },
};

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'claude-code-nube', label: 'Nube' },
  { id: 'claude-code-pc', label: 'PC' },
  { id: 'claude-chat', label: 'Chat' },
];

/** Día en Lima (UTC−5) de una fecha ISO. */
const diaLima = (iso: string) => new Date(new Date(iso).getTime() - 5 * 3600000).toISOString().slice(0, 10);

export default function PedidosClaude() {
  const { datos, error, cargando } = useCarga(listarPedidosClaude);
  const [filtro, setFiltro] = useState('todos');
  const [abierto, setAbierto] = useState<string | null>(null);

  const visibles = (datos ?? []).filter((p) => filtro === 'todos' || p.origen === filtro);
  const porDia = visibles.reduce<Record<string, PedidoClaude[]>>((acc, p) => {
    (acc[diaLima(p.creado_at)] ??= []).push(p);
    return acc;
  }, {});

  return (
    <>
      <Encabezado titulo="Claude" sobretitulo="Todo lo que le pides a Claude, registrado al instante" />
      {error ? <Aviso>{error}</Aviso> : null}

      <Tarjeta>
        <Titulo>Cómo llega aquí</Titulo>
        <ul className="list-disc space-y-1 pl-5 text-sm text-tinta2">
          <li>Claude Code (nube y PC): cada pedido se guarda al enviarlo y su respuesta al terminar, sin que Claude tenga que acordarse.</li>
          <li>Chats de claude.ai y la app de Claude: se guardan cuando Claude usa el conector de Supabase (ver instrucciones en el repo).</li>
          <li>
            Empieza un pedido con <code className="font-mono text-tinta">#privado</code> para que no se registre. Se guardan como máximo 500
            caracteres del pedido y 800 de la respuesta.
          </li>
        </ul>
      </Tarjeta>

      <div className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <Chip key={f.id} activo={filtro === f.id} onClick={() => setFiltro(f.id)}>
            {f.label}
          </Chip>
        ))}
      </div>

      {cargando && !datos ? <Cargando /> : null}
      {datos && visibles.length === 0 ? (
        <Tarjeta>
          <Vacio>Todavía no hay pedidos registrados.</Vacio>
        </Tarjeta>
      ) : null}

      {Object.entries(porDia).map(([dia, pedidos]) => (
        <Tarjeta key={dia}>
          <Titulo detalle={`${pedidos.length}`}>
            <span className="first-letter:uppercase">{fechaLarga(dia)}</span>
          </Titulo>
          <ul>
            {pedidos.map((p) => {
              const o = ORIGEN[p.origen] ?? ORIGEN.otro;
              const expandido = abierto === p.id;
              return (
                <li key={p.id} className="border-t border-linea first:border-t-0">
                  <button
                    type="button"
                    aria-expanded={expandido}
                    onClick={() => setAbierto(expandido ? null : p.id)}
                    className="w-full cursor-pointer py-3 text-left"
                  >
                    <span className="mb-1 flex flex-wrap items-center gap-2">
                      <Pildora tono={o.tono}>{o.label}</Pildora>
                      {p.proyecto ? <span className="font-mono text-xs text-tinta2">{p.proyecto}</span> : null}
                      <span className="text-xs text-tinta2">{haceCuanto(p.creado_at)}</span>
                      {p.estado === 'en_curso' ? <Pildora tono="ambar">En curso</Pildora> : null}
                    </span>
                    <span className={`block text-[15px] ${expandido ? 'whitespace-pre-wrap' : 'line-clamp-2'}`}>{p.texto}</span>
                  </button>
                  {expandido && p.respuesta ? (
                    <div className="mb-3 rounded-xl bg-blanco p-4">
                      <p className="mb-1 text-sm font-bold">Respuesta de Claude</p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap text-tinta">{p.respuesta}</p>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Tarjeta>
      ))}
    </>
  );
}
