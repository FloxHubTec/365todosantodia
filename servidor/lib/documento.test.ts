import { describe, expect, it } from 'vitest';
import { validarCpf, validarCpfCnpj, validarCnpj } from './documento';

describe('documento no servidor', () => {
  it('aceita CPF e CNPJ válidos', () => {
    expect(validarCpf('52998224725')).toBe(true);
    expect(validarCnpj('11222333000181')).toBe(true);
    expect(validarCpfCnpj('52998224725')).toBe(true);
    expect(validarCpfCnpj('11222333000181')).toBe(true);
  });

  it('recusa inválidos e vazio', () => {
    expect(validarCpfCnpj('')).toBe(false);
    expect(validarCpfCnpj('11111111111')).toBe(false);
    expect(validarCpfCnpj('11222333000180')).toBe(false);
  });
});
