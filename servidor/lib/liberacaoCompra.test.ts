import { describe, expect, it } from 'vitest';
import { ehParcelaSeguinte, metodoDoPagamento, planoPeloValor, textoDeVolta, textoDoEmail } from './liberacaoCompra';

const planos = [
  { id: 'mensal', meses: 1, precoCentavos: 12000 },
  { id: 'trimestral', meses: 3, precoCentavos: 30000 },
  { id: 'anual', meses: 12, precoCentavos: 144000 },
];

describe('liberação de compra pela página de vendas', () => {
  it('escolhe o plano pelo total pago, com cupom e Pix', () => {
    expect(planoPeloValor(12000, planos)?.id).toBe('mensal');
    expect(planoPeloValor(32970, planos)?.id).toBe('trimestral');
    expect(planoPeloValor(30000, planos)?.id).toBe('trimestral');
    expect(planoPeloValor(118800, planos)?.id).toBe('anual');
    expect(planoPeloValor(109700, planos)?.id).toBe('anual');
    expect(planoPeloValor(100000, planos)?.id).toBe('anual');
    expect(planoPeloValor(500, planos)).toBeNull();
  });

  it('só a primeira parcela libera o acesso', () => {
    expect(ehParcelaSeguinte({ installment: 'ins_1', installmentNumber: 1 })).toBe(false);
    expect(ehParcelaSeguinte({ installment: 'ins_1', installmentNumber: 2 })).toBe(true);
    expect(ehParcelaSeguinte({})).toBe(false);
  });

  it('traduz o método e escreve o e-mail sem travessão', () => {
    expect(metodoDoPagamento('PIX')).toBe('pix');
    expect(metodoDoPagamento('CREDIT_CARD')).toBe('cartao');
    const texto = textoDoEmail('Maria Silva', 'https://exemplo.test/link');
    expect(texto).toContain('Maria, seja bem-vindo');
    expect(texto).toContain('https://exemplo.test/link');
    expect(texto).toContain('Padre Alex');
    expect(texto).not.toContain('—');
  });

  it('quem já teve acesso recebe outra mensagem, sem boas-vindas', () => {
    const texto = textoDeVolta('Maria Silva', 'https://exemplo.test/link');
    expect(texto).toContain('Maria, que bom que você voltou!');
    expect(texto).toContain('https://exemplo.test/link');
    expect(texto).not.toMatch(/bem-vind|—/i);
  });
});
