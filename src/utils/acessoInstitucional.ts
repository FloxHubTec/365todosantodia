/**
 * Acesso institucional (diretriz de acesso unificado, RN-02.10). Administradores 365 ativos e
 * o ADM Master usam o aplicativo com a própria conta, sem assinatura comercial. Não é um plano:
 * não gera assinatura, receita, venda, renovação nem distribuição financeira, e a conta não
 * entra na contagem de assinantes. Regra pura, usada por serviços e adaptadores.
 * Fase 2: o servidor decide pela função administrativa da identidade autenticada.
 */
import type { Administrador, TipoUsuario } from '@/types';

/** Valor usado no lugar do plano nas regras de elegibilidade de conteúdo. */
export const ACESSO_INSTITUCIONAL = 'acesso-institucional';

export function temAcessoInstitucional(perfil: TipoUsuario, administrador: Administrador | null): boolean {
  if (perfil === 'master') return true;
  return perfil === 'administrador' && administrador?.situacao === 'ativo';
}

/** Lista vazia = todos os planos. O acesso institucional abre qualquer plano. */
export function planoLibera(planosAutorizados: readonly string[], planoId: string | null): boolean {
  return planosAutorizados.length === 0 || planoId === ACESSO_INSTITUCIONAL || (planoId !== null && planosAutorizados.includes(planoId));
}
