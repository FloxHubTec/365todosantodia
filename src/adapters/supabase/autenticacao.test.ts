import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { criarAutenticacaoSupabase, montarSessao, motivoDeFalha, type ConsultasSessao, type DadosDaSessao } from './autenticacao';

const usuarioBase: NonNullable<DadosDaSessao['usuario']> = {
  id: 'u1',
  email: 'pessoa@exemplo.test',
  telefone: '11999999999',
  tipo: 'assinante',
  situacao: 'ativo',
  criado_em: '2026-01-01T00:00:00.000Z',
};

const pessoa = { id: 'u1', email: 'pessoa@exemplo.test', user_metadata: {} };

function consultas(dados: Partial<DadosDaSessao> = {}): ConsultasSessao {
  return {
    carregar: async () => ({
      usuario: usuarioBase,
      assinante: null,
      administrador: null,
      funcaoIds: [],
      permissoesIndividuais: [],
      ...dados,
    }),
  };
}

describe('motivoDeFalha', () => {
  it('traduz os motivos conhecidos do Supabase Auth', () => {
    expect(motivoDeFalha({ code: 'invalid_credentials' })).toBe('credenciais');
    expect(motivoDeFalha({ code: 'email_exists' })).toBe('email_em_uso');
    expect(motivoDeFalha({ code: 'weak_password' })).toBe('dados_invalidos');
    expect(motivoDeFalha({ code: 'email_not_confirmed' })).toBe('confirmar_email');
    expect(motivoDeFalha({ code: 'insufficient_aal' })).toBe('segundo_fator');
    expect(motivoDeFalha({ code: 'otp_expired' })).toBe('link_invalido');
  });

  it('trata falha de rede e servidor como conexão', () => {
    expect(motivoDeFalha({ name: 'AuthRetryableFetchError' })).toBe('conexao');
    expect(motivoDeFalha({ status: 0 })).toBe('conexao');
    expect(motivoDeFalha({ status: 503 })).toBe('conexao');
  });

  it('não inventa motivo para o restante', () => {
    expect(motivoDeFalha(null)).toBe('desconhecido');
    expect(motivoDeFalha({ code: 'algo_novo' })).toBe('desconhecido');
  });
});

describe('montarSessao', () => {
  it('monta a sessão do assinante com o número público e sem marcar como demonstrativa', async () => {
    const sessao = await montarSessao(
      consultas({
        assinante: {
          id: 'a1',
          usuario_id: 'u1',
          numero_publico: '365-ABCD1234',
          nome: 'Pessoa A',
          foto_url: null,
          data_ingresso: '2026-01-02',
        },
      }),
      pessoa,
    );

    expect(sessao.demonstrativa).toBe(false);
    expect(sessao.perfil).toBe('assinante');
    expect(sessao.usuario.nome).toBe('Pessoa A');
    expect(sessao.assinante?.numeroPublico).toBe('365-ABCD1234');
    expect(sessao.administrador).toBeNull();
  });

  it('monta a sessão do administrador com funções e permissões individuais', async () => {
    const sessao = await montarSessao(
      consultas({
        usuario: { ...usuarioBase, tipo: 'administrador' },
        administrador: { id: 'adm1', usuario_id: 'u1', situacao: 'ativo' },
        funcaoIds: ['f1'],
        permissoesIndividuais: [
          { tipo: 'negacao', motivo: 'Revisão', modulo: 'financeiro', acao: 'visualizar', escopo: 'todos' },
        ],
      }),
      pessoa,
    );

    expect(sessao.perfil).toBe('administrador');
    expect(sessao.administrador?.funcaoIds).toEqual(['f1']);
    expect(sessao.administrador?.permissoesIndividuais[0]).toMatchObject({
      modulo: 'financeiro',
      tipo: 'negacao',
      motivo: 'Revisão',
    });
  });

  it('mapeia administrador arquivado como suspenso', async () => {
    const sessao = await montarSessao(
      consultas({
        usuario: { ...usuarioBase, tipo: 'administrador' },
        administrador: { id: 'adm1', usuario_id: 'u1', situacao: 'arquivado' },
      }),
      pessoa,
    );
    expect(sessao.administrador?.situacao).toBe('suspenso');
  });

  it('ao entrar, grava o último acesso na própria conta (PD-139)', async () => {
    const gravado: Array<{ tabela: string; dados: unknown; id?: string }> = [];
    const cliente = {
      auth: {
        signInWithPassword: async () => ({ data: { user: pessoa, session: {} }, error: null }),
        mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: 'aal1', nextLevel: 'aal1' } }) },
        signOut: async () => ({ error: null }),
      },
      from: (tabela: string) => ({
        update: (dados: unknown) => ({
          eq: async (_campo: string, id: string) => {
            gravado.push({ tabela, dados, id });
            return { error: null };
          },
        }),
      }),
    } as unknown as SupabaseClient;

    const adaptador = criarAutenticacaoSupabase(cliente, consultas());
    await adaptador.entrar({ modalidade: 'email_senha', email: 'pessoa@exemplo.test', senha: 'senha-valida', manterConectado: true });

    expect(gravado).toHaveLength(1);
    expect(gravado[0]).toMatchObject({ tabela: 'usuarios', id: 'u1', dados: { ultimo_acesso: expect.any(String) } });
  });

  it('cria a senha com o token do link, sem depender do aparelho que pediu', async () => {
    const chamadas: string[] = [];
    let sessao: object | null = null;
    const cliente = (erroDoLink: object | null) =>
      ({
        auth: {
          verifyOtp: async (p: { token_hash: string; type: string }) => {
            chamadas.push(`verificar ${p.type} ${p.token_hash}`);
            if (!erroDoLink) sessao = {};
            return { error: erroDoLink };
          },
          getSession: async () => ({ data: { session: sessao } }),
          updateUser: async () => {
            chamadas.push('salvar');
            return { error: null };
          },
          signOut: async () => ({ error: null }),
        },
      }) as unknown as SupabaseClient;

    await criarAutenticacaoSupabase(cliente(null), consultas()).redefinirSenha('token-1', 'senha-nova-1');
    expect(chamadas).toEqual(['verificar recovery token-1', 'salvar']);

    await expect(
      criarAutenticacaoSupabase(cliente({ code: 'otp_expired', status: 403 }), consultas()).redefinirSenha('token-2', 'senha-nova-1'),
    ).rejects.toMatchObject({ motivo: 'link_invalido' });
    expect(chamadas).toHaveLength(3);
  });

  it('recusa conta suspensa e conta inexistente', async () => {
    await expect(
      montarSessao(consultas({ usuario: { ...usuarioBase, situacao: 'suspenso' } }), pessoa),
    ).rejects.toMatchObject({ motivo: 'sem_permissao' });
    await expect(montarSessao(consultas({ usuario: null }), pessoa)).rejects.toMatchObject({
      motivo: 'credenciais',
    });
  });
});
