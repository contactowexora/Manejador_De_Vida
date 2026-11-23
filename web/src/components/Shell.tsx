'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { estadoAcceso, pedirVinculo } from '@/lib/data';
import { mensajeError } from '@/lib/util';

import { Aviso, Boton, Tarjeta } from './ui';

const SECCIONES = [
  { href: '/', label: 'Hoy' },
  { href: '/inbox', label: 'Inbox' },
  { href: '/trabajo', label: 'Trabajo' },
  { href: '/reuniones', label: 'Reuniones' },
  { href: '/proyectos', label: 'Proyectos' },
  { href: '/relaciones', label: 'Relaciones' },
  { href: '/metas', label: 'Metas' },
  { href: '/buscar', label: 'Buscar' },
  { href: '/dispositivos', label: 'Dispositivos' },
];

type Acceso = 'cargando' | 'listo' | 'vincular';

function nombreNavegador(): string {
  const ua = navigator.userAgent;
  const nav = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const so = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return `Web · ${nav}${so ? ` en ${so}` : ''}`;
}

export function Shell({ children }: { children: ReactNode }) {
  const [acceso, setAcceso] = useState<Acceso>('cargando');
  const [error, setError] = useState('');
  const ruta = usePathname();

  const revisar = useCallback(async () => {
    try {
      const estado = await estadoAcceso();
      setAcceso(estado.confiable ? 'listo' : 'vincular');
      setError('');
    } catch (e) {
      setError(mensajeError(e));
      setAcceso((a) => (a === 'cargando' ? 'vincular' : a));
    }
  }, []);

  useEffect(() => {
    let vivo = true;
    estadoAcceso()
      .then((estado) => vivo && setAcceso(estado.confiable ? 'listo' : 'vincular'))
      .catch((e) => {
        if (vivo) {
          setError(mensajeError(e));
          setAcceso('vincular');
        }
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (acceso === 'cargando') {
    return <div className="min-h-dvh" />;
  }
  if (acceso === 'vincular') {
    return <Vincular error={error} onRevisar={revisar} />;
  }

  const activa = (href: string) => (href === '/' ? ruta === '/' : ruta.startsWith(href));

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1280px] flex-col md:flex-row">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:m-2 focus:rounded-lg focus:bg-blanco focus:p-2">
        Saltar al contenido
      </a>
      <nav aria-label="Secciones" className="shrink-0 px-4 pt-4 md:sticky md:top-0 md:h-dvh md:w-56 md:py-6">
        <p className="mb-4 hidden px-3 text-lg font-bold tracking-tight md:block">Manejador de Vida</p>
        <ul className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
          {SECCIONES.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={activa(s.href) ? 'page' : undefined}
                className={`flex min-h-10 items-center rounded-xl px-3 text-[15px] font-semibold whitespace-nowrap ${
                  activa(s.href) ? 'bg-tinta text-blanco' : 'text-tinta2 hover:bg-blanco hover:text-tinta'
                }`}
              >
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <main id="contenido" className="min-w-0 flex-1 space-y-4 px-4 pt-4 pb-12 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}

function Vincular({ error, onRevisar }: { error: string; onRevisar: () => Promise<void> }) {
  const [codigo, setCodigo] = useState('');
  const [fallo, setFallo] = useState('');

  useEffect(() => {
    let vivo = true;
    const pedir = () =>
      pedirVinculo(nombreNavegador())
        .then((nuevo) => {
          if (vivo) {
            setCodigo(nuevo);
            setFallo('');
          }
        })
        .catch((e) => vivo && setFallo(mensajeError(e)));
    pedir();
    // Revisa cada 3 s si ya lo aprobaste; el código se renueva solo antes de vencer.
    const revisar = setInterval(onRevisar, 3000);
    const renovar = setInterval(pedir, 60000);
    return () => {
      vivo = false;
      clearInterval(revisar);
      clearInterval(renovar);
    };
  }, [onRevisar]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Conecta este navegador</h1>
        <p className="mt-1 text-tinta2">Sin correo ni contraseña: este navegador tiene su propia llave y solo falta aprobarla una vez.</p>
      </div>
      {fallo || error ? <Aviso>{fallo || error}</Aviso> : null}
      <Tarjeta className="text-center">
        <p className="text-sm font-semibold text-tinta2">Tu código</p>
        <p className="my-2 font-mono text-5xl font-bold tracking-[0.2em]" aria-live="polite">
          {codigo || '······'}
        </p>
        <p className="text-sm text-tinta2">Vence en 15 minutos; se renueva solo.</p>
      </Tarjeta>
      <Tarjeta>
        <p className="font-bold">Apruébalo de una de estas formas:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-tinta2">
          <li>
            En la app del celular: <b className="text-tinta">Ajustes → Dispositivos</b>, escribe el código y toca «Conectar otro dispositivo».
          </li>
          <li>
            En Claude Code: «autoriza el dispositivo con el código {codigo || '…'}».
          </li>
        </ul>
        <p className="mt-2 text-sm text-tinta2">En cuanto lo apruebes, esta página entra sola.</p>
      </Tarjeta>
      <Boton tipo="secundario" onClick={() => onRevisar()}>
        Ya lo aprobé
      </Boton>
    </main>
  );
}
