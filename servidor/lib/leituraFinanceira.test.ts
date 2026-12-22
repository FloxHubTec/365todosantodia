import { beforeEach, describe, expect, it, vi } from 'vitest';

const podeNoServidor = vi.hoisted(() => vi.fn());
vi.mock('./autorizacaoAdministrativa', () => ({ podeNoServidor }));

import type { ContaAutenticada } from './conta';
import { exigirLeituraFinanceira, recortarParaConta } from './leituraFinanceira';

const conta = (tipo: string) => ({ tipo, nome: 'Teste', token: '', usuario: { id: 'u1' } }) as unknown as ContaAutenticada;
const permitir = (...modulos: string[]) => podeNoServidor.mockImplementation(async (_c: unknown, modulo: string) => modulos.includes(modulo));

describe('leitura financeira por perfil', () => {
  beforeEach(() => podeNoServidor.mockReset());

  it('libera ao administrador de reembolsos o que a decisão precisa', async () => {
    permitir('reembolsos');
    await expect(exigirLeituraFinanceira(conta('administrador'), 'conciliacao')).resolves.toBeUndefined();
    await expect(exigirLeituraFinanceira(conta('administrador'), 'regras')).resolves.toBeUndefined();
    await expect(exigirLeituraFinanceira(conta('administrador'), 'saques')).rejects.toMatchObject({ codigo: 'SEM_PERMISSAO' });
  });

  it('recusa a leitura completa e as seções do Master, mesmo com todas as permissões', async () => {
    podeNoServidor.mockResolvedValue(true);
    for (const secao of [undefined, 'gateway', 'historico_split'] as const) {
      await expect(exigirLeituraFinanceira(conta('administrador'), secao)).rejects.toMatchObject({ codigo: 'SEM_PERMISSAO' });
    }
    await expect(exigirLeituraFinanceira(conta('master'), undefined)).resolves.toBeUndefined();
  });

  it('recusa quem não tem permissão financeira', async () => {
    permitir('conteudos');
    await expect(exigirLeituraFinanceira(conta('administrador'), 'conciliacao')).rejects.toMatchObject({ codigo: 'SEM_PERMISSAO' });
  });

  it('esconde do administrador a carteira da FloxHub', () => {
    const dados = {
      saques: [{ beneficiario_id: 'floxhub' }, { beneficiario_id: 'casa365' }],
      beneficiarios: [{ id: 'floxhub' }, { id: 'casa365' }],
    };
    expect(recortarParaConta({ tipo: 'administrador' }, dados)).toEqual({ saques: [{ beneficiario_id: 'casa365' }], beneficiarios: [{ id: 'casa365' }] });
    expect(recortarParaConta({ tipo: 'master' }, dados)).toBe(dados);
  });
});
