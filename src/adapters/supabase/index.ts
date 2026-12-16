/**
 * Ligação do adaptador real com o cliente Supabase.
 *
 * Este módulo é carregado só quando VITE_PROVEDOR_DADOS=supabase, então o
 * cliente e as chaves públicas ficam fora do caminho da demonstração.
 */
import { clienteSupabase } from './cliente';
import { consultasSupabase, criarAutenticacaoSupabase } from './autenticacao';

export const autenticacaoSupabase = criarAutenticacaoSupabase(clienteSupabase, consultasSupabase(clienteSupabase));
