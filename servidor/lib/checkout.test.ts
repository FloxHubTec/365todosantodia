import { describe, expect, it } from 'vitest';
import { ErroApi } from './erros';
import { montarCondicoesDoCheckout, novaVigenciaDoCheckout, operacaoDoCheckout, parcelasDoCheckout, type PlanoParaCheckout } from './checkout';

const AGORA = new Date('2026-12-17T12:00:00.000Z');

const plano: PlanoParaCheckout = {
  id: 'plano-mensal',
  nome: 'Mensal',
  meses: 1,
  precoCentavos: 4990,
  beneficios: ['Jornada completa'],
  ativo: true,
  arquivadoEm: null,
  versao: 2,
  cobranca: 'recorrente',
  metodos: ['pix', 'cartao'],
  parcelasMaximas: 3,
};

describe('operação do checkout', () => {
  it('sem assinatura ou pendente é contratação', () => {
    expect(operacaoDoCheckout(null, plano.id, AGORA)).toBe('contratacao');
    expect(operacaoDoCheckout({ planoId: plano.id, situacao: 'pendente', vencimento: null }, plano.id, AGORA)).toBe('contratacao');
  });

  it('vigente no mesmo plano renova e em outro plano troca', () => {
    const ativa = { planoId: plano.id, situacao: 'ativa', vencimento: '2027-01-10' };
    expect(operacaoDoCheckout(ativa, plano.id, AGORA)).toBe('renovacao');
    expect(operacaoDoCheckout(ativa, 'outro-plano', AGORA)).toBe('alteracao');
  });

  it('vencida, cancelada ou suspensa reativa', () => {
    expect(operacaoDoCheckout({ planoId: plano.id, situacao: 'ativa', vencimento: '2026-12-01' }, plano.id, AGORA)).toBe('reativacao');
    expect(operacaoDoCheckout({ planoId: plano.id, situacao: 'cancelada', vencimento: '2027-01-10' }, plano.id, AGORA)).toBe('reativacao');
    expect(operacaoDoCheckout({ planoId: plano.id, situacao: 'suspensa', vencimento: null }, plano.id, AGORA)).toBe('reativacao');
  });
});

describe('vigência do novo período', () => {
  it('contratação começa agora', () => {
    const v = novaVigenciaDoCheckout('contratacao', null, 1, AGORA);
    expect(v.inicio).toBe(AGORA.toISOString());
    expect(v.vencimento).toBe('2027-01-17T12:00:00.000Z');
  });

  it('renovação vigente soma ao vencimento atual', () => {
    const v = novaVigenciaDoCheckout('renovacao', { planoId: plano.id, situacao: 'ativa', vencimento: '2027-01-10' }, 3, AGORA);
    expect(v.inicio).toBe('2027-01-10');
    expect(v.vencimento).toBe('2027-04-10T00:00:00.000Z');
  });

  it('assinatura vencida recomeça agora', () => {
    const v = novaVigenciaDoCheckout('reativacao', { planoId: plano.id, situacao: 'ativa', vencimento: '2026-12-01' }, 1, AGORA);
    expect(v.inicio).toBe(AGORA.toISOString());
  });
});

describe('condições do checkout', () => {
  it('PIX é à vista e cartão segue o máximo do plano', () => {
    expect(parcelasDoCheckout(plano, 'pix')).toEqual([1]);
    expect(parcelasDoCheckout(plano, 'cartao')).toEqual([1, 2, 3]);
  });

  it('congela nome, valor e versão do plano, sem confiar no navegador', () => {
    const c = montarCondicoesDoCheckout(plano, 'cartao', 2, 4, AGORA);
    expect(c).toMatchObject({
      planoId: plano.id,
      planoNome: 'Mensal',
      planoVersao: 2,
      meses: 1,
      valorCentavos: 4990,
      metodo: 'cartao',
      parcelas: 2,
      regraFinanceiraVersao: 4,
      contratadaEm: AGORA.toISOString(),
    });
  });

  it('recusa plano inativo, arquivado, método indisponível e parcelas inválidas', () => {
    expect(() => montarCondicoesDoCheckout({ ...plano, ativo: false }, 'pix', 1, 1, AGORA)).toThrow(ErroApi);
    expect(() => montarCondicoesDoCheckout({ ...plano, arquivadoEm: '2026-12-01T00:00:00Z' }, 'pix', 1, 1, AGORA)).toThrow(ErroApi);
    expect(() => montarCondicoesDoCheckout({ ...plano, metodos: ['pix'] }, 'cartao', 1, 1, AGORA)).toThrow(ErroApi);
    expect(() => montarCondicoesDoCheckout(plano, 'pix', 3, 1, AGORA)).toThrow(ErroApi);
    expect(() => montarCondicoesDoCheckout(plano, 'cartao', 4, 1, AGORA)).toThrow(ErroApi);
  });
});
