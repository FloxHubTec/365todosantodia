/**
 * Cliente público do Supabase na SPA.
 *
 * Usa apenas a URL e a chave pública (anon). A chave de serviço é exclusiva do
 * servidor Next.js. O módulo só é carregado quando VITE_PROVEDOR_DADOS=supabase.
 */
import { createClient } from '@supabase/supabase-js';
import { armazenamentoSessao } from './armazenamento';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const chavePublica = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

if (!url || !chavePublica) {
  throw new Error('Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.');
}

export const clienteSupabase = createClient(url, chavePublica, {
  auth: {
    storage: armazenamentoSessao,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    // Troca de código no link de recuperação sem expor o token na URL final.
    flowType: 'pkce',
  },
});
