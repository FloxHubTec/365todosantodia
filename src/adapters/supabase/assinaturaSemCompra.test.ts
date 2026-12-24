import { describe, expect, it, vi } from 'vitest';

vi.mock('./cliente', () => ({}));
import { assinaturaDe } from './administracao';

const linha = { id: 's1', assinante_id: 'a1', plano_id: '30000000-0000-4000-8000-000000000000', situacao: 'ativa', inicio: '2026-12-23', vencimento: '2026-12-25' };

describe('assinatura sem compra (período grátis)', () => {
  it('não inventa condições contratadas, que derrubavam a ficha do assinante', () => {
    expect(assinaturaDe({ ...linha, condicoes: {} }).condicoes).toBeNull();
    const comGrupo = assinaturaDe({ ...linha, condicoes: { grupoConfirmadoEm: '2026-12-24T00:00:00Z' } });
    expect(comGrupo.condicoes).toBeNull();
    expect(comGrupo.grupoConfirmadoEm).toBe('2026-12-24T00:00:00Z');
  });
  it('mantém as condições de uma compra', () => {
    expect(assinaturaDe({ ...linha, condicoes: { valorCentavos: 4990, planoVersao: 2 } }).condicoes).toMatchObject({ valorCentavos: 4990 });
  });
});
