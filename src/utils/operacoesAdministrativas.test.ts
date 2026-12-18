import { describe, expect, it } from 'vitest';
import { normalizarOperacao, operacaoDaPessoa } from './operacoesAdministrativas';

describe('normalização da operação administrativa', () => {
  it('mantém o formato novo, com autor e módulo', () => {
    const o = normalizarOperacao({
      id: '1',
      em: '2026-12-18T17:51:21.288Z',
      autor: { id: 'u1', nome: 'Carla', perfil: 'administrador' },
      modulo: 'governanca',
      acao: 'criar',
      alvo: { tipo: 'administrador', id: 'a1', rotulo: 'Carla' },
      detalhe: 'Administrador criado no servidor.',
    });
    expect(o).toMatchObject({
      id: '1',
      autor: { id: 'u1', nome: 'Carla', perfil: 'administrador' },
      modulo: 'governanca',
      alvo: { tipo: 'administrador', id: 'a1', rotulo: 'Carla' },
    });
  });

  it('lê o formato antigo, que só tinha por', () => {
    const o = normalizarOperacao({
      id: '2',
      em: '2026-12-18T17:53:39.948Z',
      por: 'carla.mendes@exemplo.invalid',
      acao: 'rota_negada',
      alvo: { tipo: 'rota', id: null, rotulo: '/master/configuracoes' },
      detalhe: 'Tentou abrir uma área sem permissão.',
    });
    expect(o.autor).toEqual({ id: '', nome: 'carla.mendes@exemplo.invalid', perfil: 'administrador' });
    expect(o.modulo).toBe('governanca');
    expect(o.alvo).toEqual({ tipo: 'rota', id: null, rotulo: '/master/configuracoes' });
  });

  it('troca um módulo desconhecido por governança, para a tela não quebrar', () => {
    expect(normalizarOperacao({ modulo: 'nao-existe' }).modulo).toBe('governanca');
  });
});

describe('operação da pessoa', () => {
  it('casa pelo identificador quando existe', () => {
    const o = normalizarOperacao({ autor: { id: 'u1', nome: 'Carla' } });
    expect(operacaoDaPessoa(o, 'u1', 'carla@exemplo.com')).toBe(true);
    expect(operacaoDaPessoa(o, 'u2', 'carla@exemplo.com')).toBe(false);
  });

  it('casa pelo e-mail quando o registro antigo não tem identificador', () => {
    const o = normalizarOperacao({ por: 'carla@exemplo.com' });
    expect(operacaoDaPessoa(o, 'u1', 'Carla@Exemplo.com')).toBe(true);
    expect(operacaoDaPessoa(o, 'u1', 'outra@exemplo.com')).toBe(false);
  });
});
