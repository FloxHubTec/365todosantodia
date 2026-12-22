import { describe, expect, it, vi } from 'vitest';

vi.mock('./clienteServidor', () => ({ clienteServidor: vi.fn() }));
import { calcularMudanca } from './acessoExcepcional';

const HOJE = '2026-12-22';
const ativa = { situacao: 'ativa', vencimento: '2027-01-10' };

describe('ações excepcionais de acesso', () => {
  it('libera quem não tem acesso, só com data futura', () => {
    expect(calcularMudanca('liberacao_excepcional', null, '2027-01-22', HOJE)).toEqual({ situacao: 'ativa', vencimento: '2027-01-22' });
    expect(() => calcularMudanca('liberacao_excepcional', null, HOJE, HOJE)).toThrow(/data futura/);
    expect(() => calcularMudanca('liberacao_excepcional', ativa, '2027-01-22', HOJE)).toThrow(/já tem acesso/);
  });

  it('suspende e restabelece conforme a vigência', () => {
    expect(calcularMudanca('suspensao', ativa, null, HOJE).situacao).toBe('suspensa');
    expect(calcularMudanca('restabelecimento', { ...ativa, situacao: 'suspensa' }, null, HOJE).situacao).toBe('ativa');
    expect(calcularMudanca('restabelecimento', { situacao: 'suspensa', vencimento: '2026-12-21' }, null, HOJE).situacao).toBe('expirada');
    expect(() => calcularMudanca('restabelecimento', ativa, null, HOJE)).toThrow();
  });

  it('ajusta a vigência e corrige a situação', () => {
    expect(calcularMudanca('ajuste_vigencia', { situacao: 'expirada', vencimento: '2026-12-01' }, '2027-02-01', HOJE)).toEqual({ situacao: 'ativa', vencimento: '2027-02-01' });
    expect(calcularMudanca('ajuste_vigencia', ativa, '2026-12-20', HOJE).situacao).toBe('expirada');
    expect(calcularMudanca('correcao_situacao', { situacao: 'ativa', vencimento: '2026-12-21' }, null, HOJE).situacao).toBe('expirada');
    expect(() => calcularMudanca('correcao_situacao', ativa, null, HOJE)).toThrow();
    expect(() => calcularMudanca('suspensao', null, null, HOJE)).toThrow(/não tem assinatura/);
  });
});
