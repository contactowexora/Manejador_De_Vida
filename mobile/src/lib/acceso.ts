import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { estadoAcceso, instalarDispositivo } from './data';
import { prepararLlave } from './llave';
import { mensajeError } from './util';

export type Acceso = 'cargando' | 'listo' | 'vincular';

const CLAVE_CONFIABLE = 'acceso-confiable';

let actual: Acceso = 'cargando';
let error = '';
const subs = new Set<() => void>();

function cambiar(nuevo: Acceso) {
  actual = nuevo;
  subs.forEach((f) => f());
}

export function nombreDispositivo(): string {
  const c = Platform.constants as { Brand?: string; Model?: string };
  const modelo = [c.Brand, c.Model].filter(Boolean).join(' ');
  return `Celular ${modelo || 'Android'}`.slice(0, 60);
}

/**
 * Revisa si este celular está autorizado. La primera vez se autoriza solo con el código de instalación.
 * Sin internet, si ya estaba autorizado, entra igual (las pantallas avisan que no hay conexión).
 */
export async function revisarAcceso(): Promise<Acceso> {
  try {
    await prepararLlave();
    let { confiable } = await estadoAcceso();
    if (!confiable) {
      confiable = await instalarDispositivo(nombreDispositivo());
    }
    await SecureStore.setItemAsync(CLAVE_CONFIABLE, confiable ? '1' : '0');
    error = '';
    cambiar(confiable ? 'listo' : 'vincular');
  } catch (e) {
    error = mensajeError(e);
    const antes = await SecureStore.getItemAsync(CLAVE_CONFIABLE).catch(() => null);
    cambiar(antes === '1' ? 'listo' : 'vincular');
  }
  return actual;
}

export function errorAcceso() {
  return error;
}

export function useAcceso(): Acceso {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => {
        subs.delete(cb);
      };
    },
    () => actual
  );
}
