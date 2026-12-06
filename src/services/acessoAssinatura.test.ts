import { describe, expect, it } from 'vitest';
import { montarAssinatura, type CenarioAssinatura } from '@/adapters/mock/demonstracao';
import { avaliarAcesso, type CondicaoAcesso } from './acessoAssinatura';

const AGORA = new Date('2026-12-06T12:00:00.000Z');

describe('acesso conforme a assinatura (RN-02)', () => {
  const casos: Array<[CenarioAssinatura, CondicaoAcesso, boolean]> = [
    ['sem_assinatura', 'sem_assinatura', false],
    ['pendente', 'aguardando_pagamento', false],
    ['ativa', 'ativa', true],
    ['proxima_do_vencimento', 'proxima_do_vencimento', true],
    ['em_atraso', 'em_atraso', true],
    ['expirada', 'expirada', false],
    ['cancelada', 'cancelada', false],
    ['reativada', 'ativa', true],
  ];

  it.each(casos)('%s resulta em %s (conteúdo liberado: %s)', (cenario, condicao, liberado) => {
    const situacao = avaliarAcesso(montarAssinatura('a1', cenario, AGORA), AGORA);
    expect(situacao.condicao).toBe(condicao);
    expect(situacao.acessoConteudo).toBe(liberado);
  });

  it('reativada fica marcada para a mensagem de boas-vindas de volta', () => {
    expect(avaliarAcesso(montarAssinatura('a1', 'reativada', AGORA), AGORA).reativada).toBe(true);
  });

  it('cancelada mantém o acesso até o fim do período pago (proposta PD-020)', () => {
    const base = montarAssinatura('a1', 'ativa', AGORA);
    if (!base) throw new Error('cenário vazio');
    const situacao = avaliarAcesso({ ...base, situacao: 'cancelada', canceladaEm: AGORA.toISOString() }, AGORA);
    expect(situacao.condicao).toBe('cancelada_com_acesso');
    expect(situacao.acessoConteudo).toBe(true);
  });

  it('ativa com vencimento passado conta como expirada', () => {
    const base = montarAssinatura('a1', 'ativa', AGORA);
    if (!base) throw new Error('cenário vazio');
    expect(avaliarAcesso({ ...base, vencimento: '2026-12-01T00:00:00.000Z' }, AGORA).condicao).toBe('expirada');
  });

  it('suspensa bloqueia o conteúdo', () => {
    const base = montarAssinatura('a1', 'ativa', AGORA);
    if (!base) throw new Error('cenário vazio');
    expect(avaliarAcesso({ ...base, situacao: 'suspensa' }, AGORA).acessoConteudo).toBe(false);
  });
});
