import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ambienteSupabase } from './ambiente';

let instancia: SupabaseClient | null = null;

/** Cliente privilegiado do servidor. Nunca importar em código do navegador. */
export function clienteServidor(): SupabaseClient {
  if (!instancia) {
    const { url, chaveServico } = ambienteSupabase();
    instancia = createClient(url, chaveServico, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return instancia;
}
