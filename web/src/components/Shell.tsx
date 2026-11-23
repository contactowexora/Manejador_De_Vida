'use client';

import type { Session } from '@supabase/supabase-js';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

import { Aviso, Boton, Campo, Tarjeta } from './ui';

const SECCIONES = [
  { href: '/', label: 'Hoy' },
  { href: '/inbox', label: 'Inbox' },
  { href: '/trabajo', label: 'Trabajo' },
  { href: '/reuniones', label: 'Reuniones' },
  { href: '/proyectos', label: 'Proyectos' },
  { href: '/relaciones', label: 'Relaciones' },
  { href: '/metas', label: 'Metas' },
  { href: '/claude', label: 'Claude' },
  { href: '/buscar', label: 'Buscar' },
];

export function Shell({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const ruta = usePathname();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return <div className="min-h-dvh" />;
  }
  if (!session) {
    return <Login />;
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
          <li className="md:hidden">
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="flex min-h-10 cursor-pointer items-center rounded-xl px-3 text-[15px] font-semibold whitespace-nowrap text-tinta2 hover:bg-blanco"
            >
              Salir
            </button>
          </li>
        </ul>
        <div className="mt-6 hidden px-3 md:block">
          <p className="truncate text-xs text-tinta2">{session.user.email}</p>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="mt-1 cursor-pointer text-xs font-semibold text-tinta underline-offset-2 hover:underline"
          >
            Cerrar sesión
          </button>
        </div>
      </nav>
      <main id="contenido" className="min-w-0 flex-1 space-y-4 px-4 pt-4 pb-12 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}

function Login() {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setMensaje('');
    const { error } = await supabase.auth.signInWithPassword({ email: correo.trim(), password: clave });
    setOcupado(false);
    if (error) setMensaje(error.message);
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Manejador de Vida</h1>
        <p className="mt-1 text-tinta2">Entra con la misma cuenta de la app del celular.</p>
      </div>
      <Tarjeta>
        <form onSubmit={entrar} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Correo</span>
            <Campo type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Contraseña</span>
            <Campo type="password" autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} />
          </label>
          <Boton type="submit" disabled={ocupado} className="w-full">
            {ocupado ? 'Entrando…' : 'Entrar'}
          </Boton>
          {mensaje ? <Aviso>{mensaje}</Aviso> : null}
        </form>
      </Tarjeta>
      <p className="text-sm text-tinta2">¿Aún no tienes cuenta? Créala desde la app del celular: la primera queda como dueña del sistema.</p>
    </main>
  );
}
