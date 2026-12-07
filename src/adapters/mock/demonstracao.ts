/**
 * SOMENTE DESENVOLVIMENTO E TESTES: muda a situação da assinatura de um assinante para
 * demonstrar os fluxos (RN-02). O número público nunca muda (RN-01.4).
 */
import { IDS, planos } from '@/mocks/dados';
import { montarCondicoes } from '@/utils/comercial';
import type { Assinatura } from '@/types';
import { assinaturasSimuladas } from './baseLocal';

export type CenarioAssinatura = 'sem_assinatura' | 'pendente' | 'ativa' | 'proxima_do_vencimento' | 'em_atraso' | 'expirada' | 'cancelada' | 'reativada';

export const CENARIOS: Array<{ valor: CenarioAssinatura; texto: string }> = [
  { valor: 'sem_assinatura', texto: 'Conta sem assinatura' },
  { valor: 'pendente', texto: 'Aguardando pagamento' },
  { valor: 'ativa', texto: 'Assinatura ativa' },
  { valor: 'proxima_do_vencimento', texto: 'Ativa, vence em 5 dias' },
  { valor: 'em_atraso', texto: 'Pagamento em atraso' },
  { valor: 'expirada', texto: 'Expirada' },
  { valor: 'cancelada', texto: 'Cancelada, período encerrado' },
  { valor: 'reativada', texto: 'Reativada' },
];

const dias = (n: number, base = new Date()) => new Date(base.getTime() + n * 86_400_000).toISOString();

export function montarAssinatura(assinanteId: string, cenario: CenarioAssinatura, agora = new Date()): Assinatura | null {
  if (cenario === 'sem_assinatura') return null;
  const base: Assinatura = {
    id: `demo-${assinanteId}`,
    assinanteId,
    planoId: IDS.planoAnual,
    situacao: 'ativa',
    inicio: dias(-165, agora),
    vencimento: dias(200, agora),
    recorrente: false,
    canceladaEm: null,
    reativadaEm: null,
    condicoes: null,
  };
  const anual = planos.find((p) => p.id === IDS.planoAnual);
  if (anual) base.condicoes = montarCondicoes(anual, 'pix', 1, new Date(base.inicio));
  switch (cenario) {
    case 'pendente':
      return { ...base, situacao: 'pendente', inicio: agora.toISOString(), vencimento: dias(365, agora) };
    case 'ativa':
      return base;
    case 'proxima_do_vencimento':
      return { ...base, inicio: dias(-360, agora), vencimento: dias(5, agora) };
    case 'em_atraso':
      return { ...base, situacao: 'em_atraso', inicio: dias(-368, agora), vencimento: dias(-3, agora) };
    case 'expirada':
      return { ...base, situacao: 'expirada', inicio: dias(-385, agora), vencimento: dias(-20, agora) };
    case 'cancelada':
      return { ...base, situacao: 'cancelada', inicio: dias(-370, agora), vencimento: dias(-5, agora), canceladaEm: dias(-60, agora) };
    case 'reativada':
      return { ...base, inicio: agora.toISOString(), vencimento: dias(365, agora), reativadaEm: agora.toISOString() };
  }
}

export async function simularAssinatura(assinanteId: string, cenario: CenarioAssinatura): Promise<void> {
  await assinaturasSimuladas.salvar(assinanteId, { assinatura: montarAssinatura(assinanteId, cenario) });
}
