import { createClient } from '@supabase/supabase-js';

// Valores públicos: la llave publicable está hecha para ir en el navegador. La seguridad la dan las
// políticas de la base, que solo responden a aparatos autorizados. La llave service_role nunca va aquí.
export const SUPABASE_URL = 'https://fggzywyvbnbcgjqtjobs.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_6OSVCjLdiTPzljyWUzpSXA_gs5bPYPJ';

const CLAVE = 'manejador-llave-dispositivo';
let llave: string | null = null;

/** Llave secreta de este navegador. Se genera sola la primera vez; no hay correo ni contraseña. */
export function llaveDelNavegador(): string {
  if (llave) return llave;
  try {
    llave = localStorage.getItem(CLAVE);
  } catch {
    llave = null;
  }
  if (!llave) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    llave = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    try {
      localStorage.setItem(CLAVE, llave);
    } catch {
      // Navegación privada: la llave dura lo que dure la pestaña.
    }
  }
  return llave;
}

function fetchConLlave(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (typeof window !== 'undefined') {
    headers.set('x-llave-dispositivo', llaveDelNavegador());
  }
  return fetch(input, { ...init, headers });
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: fetchConLlave },
});
