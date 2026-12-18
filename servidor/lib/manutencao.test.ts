import { describe, expect, it } from 'vitest';
import { confirmacaoConfere, contaComAcesso, ehContaDeTeste } from './manutencao';

describe('contas de teste', () => {
  it('reconhece o domínio @exemplo.test sem diferenciar maiúsculas', () => {
    expect(ehContaDeTeste('sync-a@exemplo.test')).toBe(true);
    expect(ehContaDeTeste('pessoa@EXEMPLO.TEST')).toBe(true);
    expect(ehContaDeTeste('  pessoa@exemplo.test  ')).toBe(true);
    expect(ehContaDeTeste('pessoa@exemplo.test.com')).toBe(false);
  });

  it('não trata @exemplo.invalid como conta de teste', () => {
    expect(ehContaDeTeste('carla.mendes@exemplo.invalid')).toBe(false);
    expect(ehContaDeTeste('maria.aparecida.souza@exemplo.invalid')).toBe(false);
  });

  it('e-mail vazio ou nulo não é conta de teste', () => {
    expect(ehContaDeTeste(null)).toBe(false);
    expect(ehContaDeTeste(undefined)).toBe(false);
    expect(ehContaDeTeste('')).toBe(false);
  });
});

describe('acesso da conta de teste', () => {
  it('só conta não banida com perfil ativo tem acesso', () => {
    expect(contaComAcesso({ bloqueada: false, perfil: 'ativo' })).toBe(true);
    expect(contaComAcesso({ bloqueada: true, perfil: 'ativo' })).toBe(false);
    expect(contaComAcesso({ bloqueada: false, perfil: 'suspenso' })).toBe(false);
    expect(contaComAcesso({ bloqueada: false, perfil: null })).toBe(false);
  });
});

describe('confirmação do reinício', () => {
  it('aceita o mesmo e-mail com maiúsculas e espaços diferentes', () => {
    expect(confirmacaoConfere('  Douglas@Exemplo.com ', 'douglas@exemplo.com')).toBe(true);
  });

  it('recusa e-mail diferente ou vazio', () => {
    expect(confirmacaoConfere('outra@pessoa.com', 'douglas@exemplo.com')).toBe(false);
    expect(confirmacaoConfere('', 'douglas@exemplo.com')).toBe(false);
  });
});
