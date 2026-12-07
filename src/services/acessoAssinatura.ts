/**
 * Acesso do assinante conforme a assinatura (RN-02). A regra pura fica em utils/acesso, para
 * ser usada também nos cálculos administrativos sem depender dos adaptadores.
 */
import { repositorios } from '@/adapters';

export { avaliarAcesso, DIAS_AVISO_VENCIMENTO, type CondicaoAcesso, type SituacaoAcesso } from '@/utils/acesso';

export const obterAssinaturaAtual = (assinanteId: string) => repositorios.assinaturas.obterAtual(assinanteId);
