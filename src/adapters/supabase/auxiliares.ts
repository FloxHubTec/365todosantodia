/** Auxiliares comuns aos adaptadores reais. Nenhum valor secreto é registrado. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { clienteConsulta, invalidarConsultas } from '@/lib/consulta';
import type { Id } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { clienteSupabase } from './cliente';

export function conferir(resultados: ReadonlyArray<{ error: unknown }>): void {
  for (const resultado of resultados) {
    if (!resultado.error) continue;
    const erro = resultado.error as { code?: string };
    throw new ErroAcesso(erro.code === '42501' ? 'sem_permissao' : 'conexao', { cause: resultado.error });
  }
}

const titularesConhecidos = new Map<Id, Id>();

/** Titular dos registros: o id pode ser de assinante ou de usuário. */
export async function titularDe(id: Id): Promise<Id> {
  const conhecido = titularesConhecidos.get(id);
  if (conhecido) return conhecido;
  const { data } = await clienteSupabase.from('assinantes').select('usuario_id').eq('id', id).maybeSingle();
  const titular = (data?.usuario_id as string | undefined) ?? id;
  titularesConhecidos.set(id, titular);
  return titular;
}

export interface RegistroPessoal {
  titular_id: string;
  colecao: string;
  registro_id: string;
  dados: Record<string, unknown>;
  versao: number;
  atualizado_em: string;
}

export async function listarPessoais<T>(colecao: string, titularId: Id): Promise<T[]> {
  const titular = await titularDe(titularId);
  const { data, error } = await clienteSupabase
    .from('dados_pessoais')
    .select('dados')
    .eq('titular_id', titular)
    .eq('colecao', colecao);
  if (error) throw new ErroAcesso('conexao', { cause: error });
  return (data ?? []).map((linha) => linha.dados as T);
}

export async function obterPessoal<T>(colecao: string, titularId: Id, registroId: Id): Promise<T | null> {
  const titular = await titularDe(titularId);
  const { data, error } = await clienteSupabase
    .from('dados_pessoais')
    .select('dados')
    .eq('titular_id', titular)
    .eq('colecao', colecao)
    .eq('registro_id', registroId)
    .maybeSingle();
  if (error) throw new ErroAcesso('conexao', { cause: error });
  return (data?.dados as T | undefined) ?? null;
}

export async function salvarPessoal(colecao: string, titularId: Id, registro: object, chave?: string): Promise<void> {
  const titular = await titularDe(titularId);
  const registroId = chave ?? (registro as { id?: string }).id ?? uuid();
  const { error } = await clienteSupabase.from('dados_pessoais').upsert({
    titular_id: titular,
    colecao,
    registro_id: registroId,
    dados: registro as unknown as Record<string, unknown>,
    atualizado_em: new Date().toISOString(),
  }, { onConflict: 'titular_id,colecao,registro_id' });
  if (error) throw new ErroAcesso('conexao', { cause: error });
  invalidarConsultas();
}

export async function removerPessoal(colecao: string, titularId: Id, registroId: Id): Promise<void> {
  const titular = await titularDe(titularId);
  const { error } = await clienteSupabase
    .from('dados_pessoais')
    .delete()
    .eq('titular_id', titular)
    .eq('colecao', colecao)
    .eq('registro_id', registroId);
  if (error) throw new ErroAcesso('conexao', { cause: error });
  invalidarConsultas();
}

/** Coleção pessoal genérica, no formato do contrato. */
export function colecaoPessoal<T extends { id: Id }>(colecao: string) {
  return {
    listar: (titularId: Id) => listarPessoais<T>(colecao, titularId),
    salvar: (titularId: Id, item: T) => salvarPessoal(colecao, titularId, item),
    excluir: (titularId: Id, id: Id) => removerPessoal(colecao, titularId, id),
  };
}

export interface RegistroAdministrativo {
  modulo: string;
  colecao: string;
  registro_id: string;
  dados: Record<string, unknown>;
}

/** Leitura de coleção administrativa em cache curto, por módulo e coleção. */
export function listarAdmin<T>(modulo: string, colecao: string): Promise<T[]> {
  return clienteConsulta.fetchQuery({
    queryKey: ['admin', modulo, colecao],
    queryFn: async () => {
      const { data, error } = await clienteSupabase
        .from('dados_administrativos')
        .select('dados')
        .eq('modulo', modulo)
        .eq('colecao', colecao);
      if (error) throw new ErroAcesso('conexao', { cause: error });
      return (data ?? []).map((linha) => linha.dados as T);
    },
  });
}

export function obterAdmin<T>(modulo: string, colecao: string, registroId: Id): Promise<T | null> {
  return clienteConsulta.fetchQuery({
    queryKey: ['admin', modulo, colecao, registroId],
    queryFn: async () => {
      const { data, error } = await clienteSupabase
        .from('dados_administrativos')
        .select('dados')
        .eq('modulo', modulo)
        .eq('colecao', colecao)
        .eq('registro_id', registroId)
        .maybeSingle();
      if (error) throw new ErroAcesso('conexao', { cause: error });
      return (data?.dados as T | undefined) ?? null;
    },
  });
}

export function uuid(): string {
  return crypto.randomUUID();
}

export async function salvarAdmin(modulo: string, colecao: string, registro: object): Promise<void> {
  const registroId = (registro as { id?: string }).id ?? uuid();
  const { error } = await clienteSupabase.from('dados_administrativos').upsert({
    modulo,
    colecao,
    registro_id: registroId,
    dados: registro as unknown as Record<string, unknown>,
  }, { onConflict: 'modulo,colecao,registro_id' });
  if (error) throw new ErroAcesso('conexao', { cause: error });
  invalidarConsultas();
}

export { clienteSupabase };

export async function removerAdmin(modulo: string, colecao: string, registroId: Id): Promise<void> {
  const { error } = await clienteSupabase
    .from('dados_administrativos')
    .delete()
    .eq('modulo', modulo)
    .eq('colecao', colecao)
    .eq('registro_id', registroId);
  if (error) throw new ErroAcesso('conexao', { cause: error });
  invalidarConsultas();
}

/** Cliente opcional, para consultas que precisam de um cliente explícito. */
export function cliente(): SupabaseClient {
  return clienteSupabase;
}

export const agora = () => new Date().toISOString();
