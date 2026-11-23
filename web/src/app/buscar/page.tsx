'use client';

import { type FormEvent, useState } from 'react';

import { Aviso, Boton, Campo, Encabezado, Pildora, Tarjeta, Vacio } from '@/components/ui';
import { buscar } from '@/lib/data';
import type { Resultado } from '@/lib/types';
import { mensajeError } from '@/lib/util';

const TIPO: Record<string, string> = { note: 'Nota', snippet: 'Snippet', task: 'Tarea', meeting: 'Reunión' };

export default function Buscar() {
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [error, setError] = useState('');
  const [buscando, setBuscando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setBuscando(true);
    try {
      setResultados(await buscar(texto.trim()));
      setError('');
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setBuscando(false);
    }
  }

  return (
    <>
      <Encabezado titulo="Buscar" sobretitulo="¿Qué sé sobre…?" />
      <Tarjeta>
        <form onSubmit={enviar} role="search" className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="q" className="sr-only">
            Buscar en notas, snippets, tareas y reuniones
          </label>
          <Campo id="q" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej.: cruce de planillas, Gofine, cumpleaños" />
          <Boton type="submit" disabled={!texto.trim() || buscando}>
            {buscando ? 'Buscando…' : 'Buscar'}
          </Boton>
        </form>
      </Tarjeta>
      {error ? <Aviso>{error}</Aviso> : null}
      {resultados ? (
        <Tarjeta>
          <p role="status" className="mb-2 text-sm text-tinta2">
            {resultados.length} resultados
          </p>
          {resultados.length === 0 ? <Vacio>Nada encontrado. Prueba con otras palabras o pídeselo al bibliotecario en Claude Code.</Vacio> : null}
          <ul>
            {resultados.map((r) => (
              <li key={`${r.kind}-${r.id}`} className="border-t border-linea py-3 first:border-t-0">
                <div className="flex items-center gap-2">
                  <Pildora>{TIPO[r.kind] ?? r.kind}</Pildora>
                  <span className="text-[15px] font-semibold">{r.title}</span>
                </div>
                {r.excerpt ? <p className="mt-1 text-sm text-tinta2">{r.excerpt}</p> : null}
              </li>
            ))}
          </ul>
        </Tarjeta>
      ) : null}
    </>
  );
}
