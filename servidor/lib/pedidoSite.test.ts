import { describe, expect, it } from 'vitest';
import { origemPara, PAGINA_DE_VENDAS } from './cors';
import { emailExato } from './liberacaoCompra';
import { umMesDepois, validarPedido } from './pedidoSite';

const base = {
  chave: '3f0c9a52-6a0e-4a57-9d0e-0c1f5a6b7c8d',
  plano: 'anual',
  nome: '  Maria   da Silva ',
  email: ' Maria_Silva@Exemplo.com ',
  metodo: 'pix',
  cpf: '529.982.247-25',
  valorCentavos: 100000,
};

describe('compra direta na página de vendas', () => {
  it('limpa os dados e guarda o CPF só com números', () => {
    expect(validarPedido(base)).toMatchObject({ nome: 'Maria da Silva', email: 'maria_silva@exemplo.com', cpfCnpj: '52998224725' });
  });

  it('no cartão não pede nem repassa CPF', () => {
    expect(validarPedido({ ...base, metodo: 'cartao' }).cpfCnpj).toBeNull();
  });

  it.each([
    ['plano inexistente', { plano: 'constructor' }],
    ['nome sem sobrenome', { nome: 'Maria' }],
    ['endereço no nome', { nome: 'Ganhe em www.site.com' }],
    ['e-mail com curinga', { email: '%@exemplo.com*' }],
    ['CPF inválido', { cpf: '111.111.111-11' }],
    ['forma de pagamento inválida', { metodo: 'boleto' }],
    ['valor ausente', { valorCentavos: undefined }],
  ])('recusa %s', (_nome, mudanca) => {
    expect(() => validarPedido({ ...base, ...mudanca })).toThrow();
  });

  it('cobrança todo mês só existe no plano Mensal', () => {
    expect(validarPedido({ ...base, plano: 'mensal', todoMes: true }).todoMes).toBe(true);
    expect(validarPedido(base).todoMes).toBe(false);
    expect(() => validarPedido({ ...base, todoMes: true })).toThrow(/Mensal/);
  });

  it('a próxima cobrança cai no mesmo dia ou no último dia do mês', () => {
    expect(umMesDepois('2026-12-23')).toBe('2027-01-23');
    expect(umMesDepois('2027-01-31')).toBe('2027-02-28');
  });

  it('procura a conta pelo e-mail exato, sem curinga', () => {
    expect(emailExato('a_b%c@x.com')).toBe('a\\_b\\%c@x.com');
  });

  it('a página de vendas só fala com as rotas de compra', () => {
    expect(origemPara(PAGINA_DE_VENDAS, '/api/pagamentos/site/oferta')).toBe(PAGINA_DE_VENDAS);
    expect(origemPara(PAGINA_DE_VENDAS, '/api/pagamentos/siteoutro')).not.toBe(PAGINA_DE_VENDAS);
    expect(origemPara(PAGINA_DE_VENDAS, '/api/escrita')).not.toBe(PAGINA_DE_VENDAS);
  });
});
