import { describe, expect, it } from 'vitest';
import { mascararDocumento, validarCpf, validarCpfCnpj, validarCnpj } from './documento';

describe('documento do pagador', () => {
  it('aceita CPF e CNPJ válidos', () => {
    expect(validarCpf('529.982.247-25')).toBe(true);
    expect(validarCnpj('11.222.333/0001-81')).toBe(true);
    expect(validarCpfCnpj('52998224725')).toBeNull();
    expect(validarCpfCnpj('11222333000181')).toBeNull();
  });

  it('recusa dígitos repetidos, tamanho errado e verificador errado', () => {
    expect(validarCpf('111.111.111-11')).toBe(false);
    expect(validarCpf('529.982.247-24')).toBe(false);
    expect(validarCnpj('11.222.333/0001-80')).toBe(false);
    expect(validarCpfCnpj('123')).toMatch(/11 dígitos/);
    expect(validarCpfCnpj('52998224724')).toMatch(/CPF/);
    expect(validarCpfCnpj('11222333000180')).toMatch(/CNPJ/);
  });

  it('aceita vazio no perfil e aplica a máscara progressiva', () => {
    expect(validarCpfCnpj('')).toBeNull();
    expect(mascararDocumento('52998224725')).toBe('529.982.247-25');
    expect(mascararDocumento('11222333000181')).toBe('11.222.333/0001-81');
    expect(mascararDocumento('529')).toBe('529');
  });
});
