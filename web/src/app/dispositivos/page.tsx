'use client';

import { type FormEvent, useState } from 'react';

import { Aviso, Boton, Campo, Cargando, Encabezado, Pildora, Tarjeta, Titulo } from '@/components/ui';
import { autorizarVinculo, listarDispositivos, quitarDispositivo } from '@/lib/data';
import { haceCuanto, mensajeError, useCarga } from '@/lib/util';

export default function Dispositivos() {
  const { datos, error, setError, cargando, recargar } = useCarga(listarDispositivos);
  const [codigo, setCodigo] = useState('');
  const [aviso, setAviso] = useState('');

  async function conectar(e: FormEvent) {
    e.preventDefault();
    try {
      const nombre = await autorizarVinculo(codigo.trim());
      setCodigo('');
      setAviso(`Listo: «${nombre}» ya puede entrar.`);
      recargar();
    } catch (err) {
      setError(mensajeError(err));
    }
  }

  async function quitar(id: string, nombre: string) {
    try {
      await quitarDispositivo(id);
      setAviso(`«${nombre}» ya no tiene acceso.`);
      recargar();
    } catch (err) {
      setError(mensajeError(err));
    }
  }

  return (
    <>
      <Encabezado titulo="Dispositivos" sobretitulo="Acceso sin correo ni contraseña" />
      {error ? <Aviso>{error}</Aviso> : null}
      {aviso ? <Aviso tono="ok">{aviso}</Aviso> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta>
          <Titulo>Conectar otro dispositivo</Titulo>
          <p className="mb-3 text-sm text-tinta2">
            Abre la app o la web en el aparato nuevo: te mostrará un código de 6 caracteres. Escríbelo aquí.
          </p>
          <form onSubmit={conectar} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="codigo" className="sr-only">
              Código del otro dispositivo
            </label>
            <Campo
              id="codigo"
              value={codigo}
              onChange={(e) => {
                setCodigo(e.target.value.toUpperCase());
                setAviso('');
              }}
              maxLength={6}
              autoComplete="off"
              placeholder="ABC123"
              className="font-mono tracking-widest uppercase"
            />
            <Boton type="submit" disabled={codigo.trim().length !== 6}>
              Conectar
            </Boton>
          </form>
        </Tarjeta>

        <Tarjeta>
          <Titulo detalle={datos ? `${datos.length}` : undefined}>Con acceso</Titulo>
          {cargando && !datos ? <Cargando /> : null}
          <ul>
            {(datos ?? []).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 border-t border-linea py-2.5 first:border-t-0">
                <span>
                  <span className="block text-[15px] font-semibold">
                    {d.nombre} {d.es_este ? <Pildora tono="verde">Este</Pildora> : null}
                  </span>
                  <span className="text-[13px] text-tinta2">{d.visto_at ? `Visto ${haceCuanto(d.visto_at)}` : 'Aún no se conecta'}</span>
                </span>
                {d.es_este ? null : (
                  <Boton tipo="secundario" onClick={() => quitar(d.id, d.nombre)} className="min-h-9 px-3 text-[13px]">
                    Quitar
                  </Boton>
                )}
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>

      <Tarjeta>
        <Titulo>Si pierdes el celular o reinstalas la app</Titulo>
        <p className="text-sm text-tinta2">
          Quita el aparato perdido desde aquí. Si ningún aparato tiene acceso, abre Claude Code en el repo y escribe «autoriza el
          dispositivo con el código ABC123» con el código que te muestre la app o la web.
        </p>
      </Tarjeta>
    </>
  );
}
