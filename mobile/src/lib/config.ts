// La llave publicable está pensada para ir dentro de la app: la seguridad la dan
// las políticas por fila (RLS) de Supabase. La llave service_role nunca va aquí.
export const SUPABASE_URL = 'https://fggzywyvbnbcgjqtjobs.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_6OSVCjLdiTPzljyWUzpSXA_gs5bPYPJ';

// Perú no tiene horario de verano: Lima es siempre UTC-5.
export function hoyLima(): string {
  return new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Código de un solo uso con el que el celular se autoriza solo la primera vez.
// Vive en mobile/.env (fuera de git) y se compila dentro del APK. Si falta, la app pide vincularse con un código.
export const CODIGO_INSTALACION = process.env.EXPO_PUBLIC_CODIGO_INSTALACION ?? '';
