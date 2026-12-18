import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cifrar, decifrar, dicaDoSegredo, reiniciarChaveDoCofre } from './cofre';

const chaveOriginal = process.env.CRIPTO_CHAVE_ATIVA;

beforeEach(() => {
  process.env.CRIPTO_CHAVE_ATIVA = 'chave-de-teste-suficientemente-longa-para-o-cofre';
  reiniciarChaveDoCofre();
});

afterEach(() => {
  if (chaveOriginal === undefined) delete process.env.CRIPTO_CHAVE_ATIVA;
  else process.env.CRIPTO_CHAVE_ATIVA = chaveOriginal;
  reiniciarChaveDoCofre();
});

const linha = (c: ReturnType<typeof cifrar>) => ({ valor_cifrado: c.valorCifrado, iv: c.iv, tag: c.tag, chave_id: c.chaveId });

describe('cofre de credenciais', () => {
  it('cifra e decifra sem deixar o valor original no registro', () => {
    const valor = 'sk_teste_1234567890abcdef';
    const cifrado = cifrar(valor);
    expect(cifrado.valorCifrado).not.toContain(valor);
    expect(decifrar(linha(cifrado))).toBe(valor);
  });

  it('guarda dica só de segredo longo', () => {
    expect(dicaDoSegredo('curto')).toBeNull();
    expect(dicaDoSegredo('123456789012')).toBe('9012');
  });

  it('mostra o início do segredo quando o campo pede', () => {
    expect(dicaDoSegredo('$aact_hmlg_123456789', 'inicio')).toBe('$aact_hmlg_1');
    expect(dicaDoSegredo('curto', 'inicio')).toBeNull();
  });

  it('recusa valor adulterado', () => {
    const cifrado = cifrar('valor-secreto-123456');
    const bruto = Buffer.from(cifrado.valorCifrado, 'base64');
    bruto.writeUInt8(bruto.readUInt8(0) ^ 1, 0);
    expect(() => decifrar({ ...linha(cifrado), valor_cifrado: bruto.toString('base64') })).toThrow(/abrir a credencial/);
  });

  it('recusa registro cifrado com outra chave', () => {
    const cifrado = cifrar('valor-secreto-123456');
    expect(() => decifrar({ ...linha(cifrado), chave_id: 'antiga' })).toThrow(/chave antiga/);
  });
});
