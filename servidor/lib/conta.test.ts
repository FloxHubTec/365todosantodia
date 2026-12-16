import { describe, expect, it } from 'vitest';
import { nivelDoToken } from './conta';

const token = (carga: object) => `cabecalho.${Buffer.from(JSON.stringify(carga)).toString('base64url')}.assinatura`;

describe('nível do token', () => {
  it('reconhece o segundo fator confirmado', () => {
    expect(nivelDoToken(token({ aal: 'aal2' }))).toBe('aal2');
  });

  it('trata o restante como primeiro fator', () => {
    expect(nivelDoToken(token({ aal: 'aal1' }))).toBe('aal1');
    expect(nivelDoToken(token({}))).toBe('aal1');
  });

  it('não inventa nível para token malformado', () => {
    expect(nivelDoToken('sem-partes')).toBeNull();
    expect(nivelDoToken('a.b.c')).toBeNull();
  });
});
