import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// Llave secreta de este celular. Se genera sola la primera vez y se guarda cifrada por Android.
// La base solo responde a llaves autorizadas: no hay correo ni contraseña.
const CLAVE = 'llave-dispositivo';

let llave: string | null = null;
let preparando: Promise<string> | null = null;

export function prepararLlave(): Promise<string> {
  if (llave) {
    return Promise.resolve(llave);
  }
  if (!preparando) {
    preparando = (async () => {
      let guardada = await SecureStore.getItemAsync(CLAVE);
      if (!guardada) {
        const bytes = Crypto.getRandomBytes(32);
        guardada = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        await SecureStore.setItemAsync(CLAVE, guardada);
      }
      llave = guardada;
      return guardada;
    })().finally(() => {
      preparando = null;
    });
  }
  return preparando;
}
