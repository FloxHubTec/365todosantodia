import { beforeEach, describe, expect, it } from 'vitest';
import { reiniciarLimites, verificarLimite } from './limitacao';

beforeEach(() => reiniciarLimites());

describe('limite de taxa', () => {
  it('permite até o limite na janela', () => {
    expect(verificarLimite('rota', 'chave', 3, 60_000, 0)).toEqual({ permitido: true, restantes: 2 });
    expect(verificarLimite('rota', 'chave', 3, 60_000, 1).permitido).toBe(true);
    expect(verificarLimite('rota', 'chave', 3, 60_000, 2).permitido).toBe(true);
    expect(verificarLimite('rota', 'chave', 3, 60_000, 3)).toEqual({ permitido: false, restantes: 0 });
  });

  it('renova a janela depois do intervalo', () => {
    verificarLimite('rota', 'chave', 1, 60_000, 0);
    expect(verificarLimite('rota', 'chave', 1, 60_000, 1).permitido).toBe(false);
    expect(verificarLimite('rota', 'chave', 1, 60_000, 60_001).permitido).toBe(true);
  });

  it('isolada por rota e identificador', () => {
    verificarLimite('a', 'x', 1, 60_000, 0);
    expect(verificarLimite('b', 'x', 1, 60_000, 0).permitido).toBe(true);
    expect(verificarLimite('a', 'y', 1, 60_000, 0).permitido).toBe(true);
  });
});
