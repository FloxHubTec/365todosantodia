import { describe, expect, it } from 'vitest';
import { origemPara, PAGINA_DE_VENDAS } from './cors';
import { emailExato } from './liberacaoCompra';
import { emailAcesseSuaCompra, validarPedido } from './pedidoSite';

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

  it('procura a conta pelo e-mail exato, sem curinga', () => {
    expect(emailExato('a_b%c@x.com')).toBe('a\\_b\\%c@x.com');
  });

  it('escreve o e-mail com o link, sem travessão e com o nome escapado', () => {
    const { assunto, texto, html } = emailAcesseSuaCompra('<b>Maria Silva', 'Anual', 100000, 'https://exemplo.test/link');
    expect(assunto).toContain('Acesse sua compra');
    expect(texto).toContain('https://exemplo.test/link');
    expect(texto).toContain('R$ 1.000,00');
    expect(html).toContain('&lt;b&gt;Maria');
    expect(`${assunto}${texto}${html}`).not.toContain('—');
  });

  it('a página de vendas só fala com as rotas de compra', () => {
    expect(origemPara(PAGINA_DE_VENDAS, '/api/pagamentos/site/oferta')).toBe(PAGINA_DE_VENDAS);
    expect(origemPara(PAGINA_DE_VENDAS, '/api/pagamentos/siteoutro')).not.toBe(PAGINA_DE_VENDAS);
    expect(origemPara(PAGINA_DE_VENDAS, '/api/escrita')).not.toBe(PAGINA_DE_VENDAS);
  });
});
