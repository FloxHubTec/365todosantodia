import { describe, expect, it } from 'vitest';
import { idDoAtor } from './auditoria';

/** Evento de sistema não tem ator humano; o id vazio precisa virar null no banco. */
describe('auditoria', () => {
  it('converte id vazio em null e preserva id de humano', () => {
    expect(idDoAtor('')).toBeNull();
    expect(idDoAtor('11111111-1111-4111-8111-111111111111')).toBe('11111111-1111-4111-8111-111111111111');
  });
});
