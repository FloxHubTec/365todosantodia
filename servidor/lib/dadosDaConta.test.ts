import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ entrar: vi.fn(), atualizarAuth: vi.fn(), usuarios: vi.fn(), tipoAlvo: 'assinante', erroUsuario: null as unknown }));
vi.mock('./ambiente', () => ({ ambienteSupabase: () => ({ url: 'http://localhost', chaveServico: 'teste' }) }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { signInWithPassword: m.entrar, signOut: async () => ({}) } }) }));
vi.mock('./clienteServidor', () => ({
  clienteServidor: () => ({
    auth: { admin: { getUserById: async (id: string) => ({ data: { user: { id, email: 'antigo@exemplo.invalid', user_metadata: { departamento: 'x' } } }, error: null }), updateUserById: m.atualizarAuth } },
    from: (tabela: string) => {
      const c = {
        select: () => c,
        neq: () => c,
        eq: () => c,
        limit: async () => ({ data: [], error: null }),
        maybeSingle: async () => ({ data: { tipo: m.tipoAlvo }, error: null }),
        update: (d: unknown) => {
          if (tabela === 'usuarios') m.usuarios(d);
          return { eq: async () => ({ error: tabela === 'usuarios' ? m.erroUsuario : null }) };
        },
      };
      return c;
    },
  }),
}));

import type { ContaAutenticada } from './conta';
import { salvarDadosDaConta } from './dadosDaConta';
import { reiniciarLimites } from './limitacao';

const conta = { tipo: 'administrador', nome: 'Rairany', token: '', usuario: { id: 'u1', email: 'antigo@exemplo.invalid' } } as ContaAutenticada;
const dados = { usuarioId: 'u1', nome: 'Rairany', email: 'Novo@exemplo.invalid', telefone: '81999999999' };

describe('dados da própria conta', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    reiniciarLimites();
    m.tipoAlvo = 'assinante';
    m.erroUsuario = null;
    m.atualizarAuth.mockResolvedValue({ error: null });
    m.entrar.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  });

  it('troca o e-mail de entrada e o do perfil juntos, com a senha certa', async () => {
    await salvarDadosDaConta(conta, { ...dados, senhaAtual: 'valor-de-teste' });
    expect(m.atualizarAuth).toHaveBeenCalledWith('u1', { email: 'novo@exemplo.invalid', email_confirm: true, user_metadata: { departamento: 'x', nome: 'Rairany' } });
    expect(m.usuarios).toHaveBeenCalledWith({ email: 'novo@exemplo.invalid', telefone: '81999999999' });
  });

  it('sem a senha certa, nada muda', async () => {
    await expect(salvarDadosDaConta(conta, dados)).rejects.toThrow(/senha atual/);
    m.entrar.mockResolvedValue({ data: { user: null }, error: { message: 'x' } });
    await expect(salvarDadosDaConta(conta, { ...dados, senhaAtual: 'errada' })).rejects.toThrow(/não confere/);
    expect(m.atualizarAuth).not.toHaveBeenCalled();
    expect(m.usuarios).not.toHaveBeenCalled();
  });

  it('não pede senha quando o e-mail continua o mesmo', async () => {
    await salvarDadosDaConta(conta, { ...dados, email: 'antigo@exemplo.invalid' });
    expect(m.entrar).not.toHaveBeenCalled();
    expect(m.atualizarAuth.mock.calls[0]?.[1]).not.toHaveProperty('email');
  });

  it('ninguém troca o e-mail de outra pessoa, nem edita outra conta da equipe', async () => {
    await expect(salvarDadosDaConta(conta, { ...dados, usuarioId: 'u2', senhaAtual: 'x' })).rejects.toMatchObject({ codigo: 'SEM_PERMISSAO' });
    m.tipoAlvo = 'master';
    await expect(salvarDadosDaConta(conta, { ...dados, usuarioId: 'u2', email: 'antigo@exemplo.invalid' })).rejects.toMatchObject({ codigo: 'SEM_PERMISSAO' });
    expect(m.atualizarAuth).not.toHaveBeenCalled();
  });

  it('desfaz a troca de entrada quando o perfil não grava', async () => {
    m.erroUsuario = { message: 'falhou' };
    await expect(salvarDadosDaConta(conta, { ...dados, senhaAtual: 'valor-de-teste' })).rejects.toMatchObject({ codigo: 'INTERNO' });
    expect(m.atualizarAuth).toHaveBeenLastCalledWith('u1', { email: 'antigo@exemplo.invalid', email_confirm: true });
  });
});
