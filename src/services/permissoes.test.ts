import { describe, expect, it } from 'vitest';
import { administradores, funcoes, IDS } from '@/mocks/dados';
import type { Administrador, Funcao } from '@/types';
import { modulosVisiveis, pode, podeAcessarAmbiente, type ContextoAutorizacao } from './permissoes';

const adminBase = administradores.find((a) => a.id === IDS.administradorDemo) as Administrador;
const ctxAdmin = (mudanca: Partial<Administrador> = {}, lista: Funcao[] = funcoes): ContextoAutorizacao => ({
  perfil: 'administrador',
  administrador: { ...adminBase, ...mudanca },
  funcoes: lista,
});
const ctxMaster: ContextoAutorizacao = { perfil: 'master', administrador: null, funcoes };
const ctxAssinante: ContextoAutorizacao = { perfil: 'assinante', administrador: null, funcoes };

describe('ambientes', () => {
  it('libera cada perfil só no seu ambiente; o Master também entra na Administração 365', () => {
    expect(podeAcessarAmbiente('assinante', 'assinante')).toBe(true);
    expect(podeAcessarAmbiente('assinante', 'admin')).toBe(false);
    expect(podeAcessarAmbiente('administrador', 'admin')).toBe(true);
    expect(podeAcessarAmbiente('administrador', 'assinante')).toBe(true);
    expect(podeAcessarAmbiente('master', 'assinante')).toBe(true);
    expect(podeAcessarAmbiente('administrador', 'master')).toBe(false);
    expect(podeAcessarAmbiente('master', 'master')).toBe(true);
    expect(podeAcessarAmbiente('master', 'admin')).toBe(true);
    expect(podeAcessarAmbiente(null, 'assinante')).toBe(false);
  });
});

describe('permissões', () => {
  it('Master acessa tudo, inclusive auditoria', () => {
    expect(pode(ctxMaster, 'auditoria')).toBe(true);
    expect(pode(ctxMaster, 'split', 'editar')).toBe(true);
  });

  it('assinante e sessão ausente não acessam módulos administrativos', () => {
    expect(pode(ctxAssinante, 'dashboard')).toBe(false);
    expect(pode(null, 'dashboard')).toBe(false);
  });

  it('administrador acessa o que a função concede', () => {
    expect(pode(ctxAdmin(), 'dashboard')).toBe(true);
    expect(pode(ctxAdmin(), 'assinantes')).toBe(true);
    expect(pode(ctxAdmin(), 'conteudos', 'publicar')).toBe(true);
  });

  it('auditoria nunca é delegável, mesmo se uma função ou concessão individual tentar liberar', () => {
    const funcaoIndevida: Funcao = {
      id: 'indevida',
      nome: 'Indevida',
      descricao: '',
      ativa: true,
      permissoes: [{ modulo: 'auditoria', acao: 'visualizar', escopo: 'todos' }],
    };
    const ctx = ctxAdmin(
      {
        funcaoIds: [...adminBase.funcaoIds, 'indevida'],
        permissoesIndividuais: [{ tipo: 'concessao', modulo: 'auditoria', acao: 'visualizar', escopo: 'todos', motivo: 'Tentativa indevida' }],
      },
      [...funcoes, funcaoIndevida],
    );
    expect(pode(ctx, 'auditoria')).toBe(false);
    for (const modulo of ['governanca', 'integracoes', 'split', 'config_distribuicao', 'infraestrutura'] as const) {
      expect(pode(ctx, modulo)).toBe(false);
    }
    expect(modulosVisiveis(ctx)).not.toContain('auditoria');
  });

  it('negação individual vence a função', () => {
    // O administrador de demonstração tem negação individual em relatórios.
    expect(pode(ctxAdmin(), 'relatorios')).toBe(false);
    expect(pode(ctxAdmin({ permissoesIndividuais: [] }), 'relatorios')).toBe(true);
  });

  it('administrador suspenso perde todos os acessos', () => {
    expect(pode(ctxAdmin({ situacao: 'suspenso' }), 'dashboard')).toBe(false);
  });

  it('função desativada deixa de conceder', () => {
    const desativadas = funcoes.map((f) => ({ ...f, ativa: false }));
    expect(pode(ctxAdmin({}, desativadas), 'dashboard')).toBe(false);
  });

  it('respeita escopos restritos do financeiro', () => {
    const ctx = ctxAdmin({ funcaoIds: [IDS.funcaoFinanceiro], permissoesIndividuais: [] });
    expect(pode(ctx, 'financeiro', 'visualizar', 'conta_365')).toBe(true);
    expect(pode(ctx, 'financeiro', 'visualizar', 'todos')).toBe(false);
  });

  it('ação inexistente no módulo é negada até para o Master', () => {
    expect(pode(ctxMaster, 'auditoria', 'excluir')).toBe(false);
  });
});
