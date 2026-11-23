'use client';

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Encabezado({ titulo, sobretitulo, children }: { titulo: string; sobretitulo?: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {sobretitulo ? <p className="text-sm font-semibold text-tinta2 first-letter:uppercase">{sobretitulo}</p> : null}
        <h1 className="text-3xl font-bold tracking-tight">{titulo}</h1>
      </div>
      {children}
    </header>
  );
}

export function Tarjeta({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx('rounded-[18px] border border-blanco bg-tarjeta p-5', className)}>{children}</section>;
}

export function Titulo({ children, detalle }: { children: ReactNode; detalle?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h2 className="text-[17px] font-bold">{children}</h2>
      {detalle ? <span className="text-sm text-tinta2">{detalle}</span> : null}
    </div>
  );
}

export function Boton({
  tipo = 'principal',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tipo?: 'principal' | 'secundario' }) {
  return (
    <button
      {...props}
      className={cx(
        'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-xl px-4 text-[15px] font-semibold whitespace-nowrap transition-opacity disabled:cursor-not-allowed disabled:opacity-50',
        tipo === 'principal' ? 'bg-tinta text-blanco hover:opacity-90' : 'border border-linea bg-blanco text-tinta hover:bg-fondo',
        className
      )}
    />
  );
}

export function Campo(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cx(
        'min-h-11 w-full rounded-xl border border-linea bg-blanco px-3.5 text-[15px] placeholder:text-tinta3',
        props.className
      )}
    />
  );
}

export function Area(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cx('min-h-28 w-full rounded-xl border border-linea bg-blanco p-3.5 text-[15px] placeholder:text-tinta3', props.className)}
    />
  );
}

export function Chip({ children, activo, onClick }: { children: ReactNode; activo?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={!!activo}
      onClick={onClick}
      className={cx(
        'min-h-9 cursor-pointer rounded-[10px] border px-3 text-[13px] font-semibold',
        activo ? 'border-tinta bg-tinta text-blanco' : 'border-linea bg-blanco text-tinta hover:bg-fondo'
      )}
    >
      {children}
    </button>
  );
}

const TONOS = {
  azul: 'bg-azul-suave text-azul',
  verde: 'bg-verde-suave text-verde',
  ambar: 'bg-ambar-suave text-ambar',
  rosa: 'bg-rosa-suave text-rosa',
  gris: 'bg-linea text-tinta2',
  negro: 'bg-tinta text-blanco',
} as const;

export type Tono = keyof typeof TONOS;

export function Pildora({ children, tono = 'gris' }: { children: ReactNode; tono?: Tono }) {
  return <span className={cx('inline-block rounded-md px-2 py-0.5 text-xs font-bold whitespace-nowrap', TONOS[tono])}>{children}</span>;
}

export function FilaCheck({
  titulo,
  detalle,
  hecho,
  onClick,
}: {
  titulo: string;
  detalle?: string;
  hecho: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={hecho}
      onClick={onClick}
      className="flex min-h-13 w-full cursor-pointer items-center gap-3 border-t border-linea py-2 text-left first:border-t-0"
    >
      <span
        aria-hidden
        className={cx(
          'flex size-6 shrink-0 items-center justify-center rounded-[7px] border-[1.5px] text-sm font-bold',
          hecho ? 'border-tinta bg-tinta text-blanco' : 'border-[#8B8984] bg-blanco'
        )}
      >
        {hecho ? '✓' : ''}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx('block text-[15px] font-semibold', hecho && 'text-tinta3 line-through')}>{titulo}</span>
        {detalle ? <span className="block text-[13px] text-tinta2">{detalle}</span> : null}
      </span>
    </button>
  );
}

export function Barra({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  const v = Math.max(0, Math.min(100, Math.round(valor)));
  return (
    <div role="progressbar" aria-label={etiqueta} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full rounded-full bg-linea">
      <div className="h-2 rounded-full bg-tinta" style={{ width: `${v}%` }} />
    </div>
  );
}

export function Contador({ valor, etiqueta }: { valor: number | string; etiqueta: string }) {
  return (
    <div className="rounded-xl bg-blanco p-3.5">
      <div className="text-2xl font-bold tabular-nums">{valor}</div>
      <div className="text-[13px] text-tinta2">{etiqueta}</div>
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-tinta2">{children}</p>;
}

export function Aviso({ children, tono = 'error' }: { children: ReactNode; tono?: 'error' | 'ok' }) {
  return (
    <p
      role={tono === 'error' ? 'alert' : 'status'}
      className={cx('rounded-xl p-3 text-sm', tono === 'error' ? 'bg-blanco text-rojo' : 'bg-verde-suave text-verde')}
    >
      {children}
    </p>
  );
}

export function Texto({ children }: { children: string | null }) {
  if (!children) return null;
  return <div className="text-sm leading-relaxed whitespace-pre-wrap text-tinta">{children}</div>;
}

export function Cargando() {
  return <p className="text-sm text-tinta2" role="status">Cargando…</p>;
}
