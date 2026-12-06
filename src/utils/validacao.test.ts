import { describe, expect, it, vi } from 'vitest';
import { digitosAleatorios, ehNumeroAssinanteValido, gerarNumeroPublico } from './assinante';
import { mascararCelular, normalizarEmail, validarCelular, validarEmail, validarNome, validarSenhaNova } from './validacao';

describe('validações do cadastro', () => {
  it('nome pede nome e sobrenome', () => {
    expect(validarNome('')).toMatch(/Escreva seu nome/);
    expect(validarNome('Maria')).toMatch(/sobrenome/);
    expect(validarNome('  Maria   Souza ')).toBeNull();
  });

  it('e-mail com formato reconhecível', () => {
    expect(validarEmail('')).toMatch(/Escreva seu e-mail/);
    expect(validarEmail('maria@')).toMatch(/Confira o e-mail/);
    expect(validarEmail(' maria@exemplo.com ')).toBeNull();
    expect(normalizarEmail('  Maria@Exemplo.COM ')).toBe('maria@exemplo.com');
  });

  it('celular com DDD e nove dígitos', () => {
    expect(validarCelular('')).toMatch(/DDD/);
    expect(validarCelular('(81) 3333-4444')).toMatch(/Confira o celular/);
    expect(validarCelular('(81) 99999-9999')).toBeNull();
  });

  it('máscara progressiva do celular aceita colar com ou sem formatação', () => {
    expect(mascararCelular('8')).toBe('(8');
    expect(mascararCelular('81999')).toBe('(81) 999');
    expect(mascararCelular('81999998888')).toBe('(81) 99999-8888');
    expect(mascararCelular('+55 (81) 99999-8888 ramal')).toBe('(55) 81999-9988');
    expect(mascararCelular('(81) 99999-8888')).toBe('(81) 99999-8888');
  });

  it('senha com tamanho mínimo', () => {
    expect(validarSenhaNova('')).toMatch(/Crie uma senha/);
    expect(validarSenhaNova('1234567')).toMatch(/pelo menos 8/);
    expect(validarSenhaNova('12345678')).toBeNull();
  });
});

describe('número do assinante (RN-01.2)', () => {
  it('gera no formato 365-XXXXXXXX sem começar por zero', () => {
    for (let i = 0; i < 200; i += 1) {
      const numero = gerarNumeroPublico(() => false);
      expect(ehNumeroAssinanteValido(numero)).toBe(true);
    }
    expect(digitosAleatorios()).toMatch(/^[1-9]\d{7}$/);
  });

  it('não é sequencial: mil números distintos', () => {
    const vistos = new Set<string>();
    for (let i = 0; i < 1000; i += 1) vistos.add(gerarNumeroPublico((n) => vistos.has(n)));
    expect(vistos.size).toBe(1000);
  });

  it('sorteia de novo quando o número já existe', () => {
    const sortear = vi.fn().mockReturnValueOnce('12345678').mockReturnValueOnce('87654321');
    expect(gerarNumeroPublico((n) => n === '365-12345678', sortear)).toBe('365-87654321');
    expect(sortear).toHaveBeenCalledTimes(2);
  });

  it('desiste depois das tentativas, sem repetir número', () => {
    expect(() => gerarNumeroPublico(() => true, () => '12345678', 3)).toThrow();
  });
});
