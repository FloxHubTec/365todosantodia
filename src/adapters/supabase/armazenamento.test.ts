import { beforeEach, describe, expect, it } from 'vitest';
import { armazenamentoSessao, definirManterSessao } from './armazenamento';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('armazenamento da sessão', () => {
  it('guarda no localStorage quando a pessoa escolhe manter conectado', () => {
    definirManterSessao(true);
    armazenamentoSessao.setItem('chave', 'valor');
    expect(localStorage.getItem('chave')).toBe('valor');
    expect(sessionStorage.getItem('chave')).toBeNull();
  });

  it('guarda no sessionStorage quando a pessoa não quer manter conectado', () => {
    definirManterSessao(false);
    armazenamentoSessao.setItem('chave', 'valor');
    expect(sessionStorage.getItem('chave')).toBe('valor');
    expect(localStorage.getItem('chave')).toBeNull();
  });

  it('lê dos dois lugares e remove dos dois', () => {
    sessionStorage.setItem('chave', 'do-session');
    expect(armazenamentoSessao.getItem('chave')).toBe('do-session');

    localStorage.setItem('outra', 'do-local');
    expect(armazenamentoSessao.getItem('outra')).toBe('do-local');

    armazenamentoSessao.removeItem('chave');
    armazenamentoSessao.removeItem('outra');
    expect(sessionStorage.getItem('chave')).toBeNull();
    expect(localStorage.getItem('outra')).toBeNull();
  });
});
