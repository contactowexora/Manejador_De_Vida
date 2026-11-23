'use client';

import { type FormEvent, useState } from 'react';

import { Aviso, Boton, Campo, Cargando, Encabezado, Tarjeta, Titulo, Vacio } from '@/components/ui';
import { archivarCaptura, capturar, listarInbox } from '@/lib/data';
import { haceCuanto, mensajeError, useCarga } from '@/lib/util';

const FUENTES: Record<string, string> = {
  web: 'Web',
  mobile: 'Móvil',
  widget: 'Widget',
  voice: 'Voz',
  claude: 'Claude',
  email: 'Correo',
  granola: 'Granola',
  other: 'Otro',
};

export default function Inbox() {
  const { datos, setDatos, error, setError, cargando, recargar } = useCarga(listarInbox);
  const [texto, setTexto] = useState('');

  async function guardar(e: FormEvent) {
    e.preventDefault();
    const limpio = texto.trim();
    if (!limpio) return;
    try {
      await capturar(limpio);
      setTexto('');
      recargar();
    } catch (err) {
      setError(mensajeError(err));
    }
  }

  async function archivar(id: string) {
    setDatos((d) => (d ? d.filter((c) => c.id !== id) : d));
    try {
      await archivarCaptura(id);
    } catch (err) {
      setError(mensajeError(err));
      recargar();
    }
  }

  const items = datos ?? [];

  return (
    <>
      <Encabezado titulo="Inbox" sobretitulo="Todo lo que capturaste" />
      {error ? <Aviso>{error}</Aviso> : null}

      <Tarjeta>
        <form onSubmit={guardar} className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="nueva" className="sr-only">
            Nueva captura
          </label>
          <Campo id="nueva" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nueva captura…" />
          <Boton type="submit" disabled={!texto.trim()}>
            Guardar
          </Boton>
        </form>
      </Tarjeta>

      <Tarjeta>
        <Titulo detalle={`${items.length} sin procesar`}>Por ordenar</Titulo>
        <p className="mb-2 text-sm text-tinta2">
          En Claude Code escribe «procesa mi inbox»: el capturador convierte cada nota en tarea, idea, persona o pedido de trabajo. Archivar no borra nada.
        </p>
        {cargando && !datos ? <Cargando /> : null}
        {datos && items.length === 0 ? <Vacio>Inbox en cero. Bien hecho.</Vacio> : null}
        <ul>
          {items.map((c) => (
            <li key={c.id} className="flex items-center gap-3 border-t border-linea py-3 first:border-t-0">
              <div className="min-w-0 flex-1">
                <p className="text-[15px]">{c.text}</p>
                <p className="text-xs text-tinta2">
                  {FUENTES[c.source] ?? c.source} · {haceCuanto(c.created_at)}
                </p>
              </div>
              <Boton tipo="secundario" onClick={() => archivar(c.id)} aria-label={`Archivar: ${c.text}`} className="min-h-9 px-3 text-[13px]">
                Archivar
              </Boton>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </>
  );
}
