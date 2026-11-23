import { createClient } from '@supabase/supabase-js';

// Valores públicos: la llave publicable está hecha para ir en el navegador; la seguridad la da RLS.
// La llave service_role nunca va aquí.
export const SUPABASE_URL = 'https://fggzywyvbnbcgjqtjobs.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_6OSVCjLdiTPzljyWUzpSXA_gs5bPYPJ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});
