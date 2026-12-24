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

/** Plano do período grátis de 3 dias. Nunca fica à venda; id fixo, criado na migração 20261224000000. */
export const PLANO_GRATIS = '30000000-0000-4000-8000-000000000000';
export const DIAS_GRATIS = 3;

/** Restrições entre os planos pagos. Marcar o período grátis não tira o item de nenhum assinante. */
export const planosPagos = (planosAutorizados: readonly string[]) => planosAutorizados.filter((id) => id !== PLANO_GRATIS);

/** Lista vazia = todos os planos pagos. O período grátis só abre o que foi marcado para ele. O acesso institucional abre qualquer plano. */
export function planoLibera(planosAutorizados: readonly string[], planoId: string | null): boolean {
  if (planoId === PLANO_GRATIS) return planosAutorizados.includes(PLANO_GRATIS);
  const pagos = planosPagos(planosAutorizados);
  return pagos.length === 0 || planoId === ACESSO_INSTITUCIONAL || (planoId !== null && pagos.includes(planoId));
}
