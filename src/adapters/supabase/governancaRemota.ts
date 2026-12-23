/**
 * Chamadas de governança ao servidor Next, que cria contas no Auth e grava com service_role.
 *
 * O cliente do Supabase é importado só na chamada: em modo demonstração nada
 * aqui é carregado, e a suíte de testes continua funcionando sem chaves.
 */
import { provedorDados } from '@/config/ambiente';
import type { FichaAdministrador, PedidoMudancaConta, PermissaoIndividual } from '@/types';

export const governancaNoServidor = () => provedorDados === 'supabase';

async function chamar<T>(caminho: string, corpo?: unknown): Promise<T> {
  const [{ clienteSupabase }, { chamarServidor }] = await Promise.all([
    import('./cliente'),
    import('./servidor'),
  ]);
  return chamarServidor<T>(clienteSupabase, caminho, corpo);
}

interface RespostaCriacao {
  ficha: FichaAdministrador;
  senhaTemporaria: string;
}

export async function listarAdministradoresNoServidor(): Promise<FichaAdministrador[]> {
  const resposta = await chamar<{ administradores: FichaAdministrador[] }>('/api/governanca/administradores');
  return resposta.administradores;
}

export async function criarAdministradorNoServidor(dados: {
  nome: string;
  email: string;
  telefone: string;
  departamento: string;
  funcaoIds: string[];
  motivo: string;
}): Promise<RespostaCriacao> {
  return chamar<RespostaCriacao>('/api/governanca/administradores', dados);
}

export interface PreviaManutencao {
  emailMaster: string;
  usuarios: number;
  administradores: number;
  assinantes: number;
  contasTeste: number;
  contasTesteComAcesso: number;
}

export type ResultadoManutencao =
  | { tipo: 'bloquear_contas_teste'; bloqueadas: string[] }
  | { tipo: 'reiniciar'; mantido: string; usuariosRemovidos: number };

export async function obterManutencaoNoServidor(): Promise<PreviaManutencao> {
  return chamar<PreviaManutencao>('/api/master/manutencao');
}

export async function executarManutencaoNoServidor(
  acao: 'bloquear_contas_teste' | 'reiniciar',
  dados: { motivo: string; confirmacao?: string },
): Promise<ResultadoManutencao> {
  const resposta = await chamar<{ bloqueadas?: string[]; mantido?: string; usuariosRemovidos?: number }>(
    '/api/master/manutencao',
    { acao, ...dados },
  );
  if (acao === 'bloquear_contas_teste') return { tipo: 'bloquear_contas_teste', bloqueadas: resposta.bloqueadas ?? [] };
  return { tipo: 'reiniciar', mantido: resposta.mantido ?? '', usuariosRemovidos: resposta.usuariosRemovidos ?? 0 };
}

export async function atualizarAdministradorNoServidor(
  id: string,
  dados: Partial<Pick<FichaAdministrador, 'nome' | 'email' | 'telefone' | 'departamento'>> & {
    situacao?: 'ativo' | 'suspenso' | 'arquivado';
    funcaoIds?: string[];
    permissoesIndividuais?: PermissaoIndividual[];
  },
): Promise<FichaAdministrador> {
  const resposta = await chamar<{ administrador: FichaAdministrador }>(
    `/api/governanca/administradores/${encodeURIComponent(id)}`,
    dados,
  );
  return resposta.administrador;
}

export async function mudarContaNoServidor({ usuarioId, ...dados }: PedidoMudancaConta): Promise<void> {
  await chamar(`/api/governanca/usuarios/${encodeURIComponent(usuarioId)}`, dados);
}
