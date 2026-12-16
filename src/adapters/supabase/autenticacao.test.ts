import { describe, expect, it } from 'vitest';
import { montarSessao, motivoDeFalha, type ConsultasSessao, type DadosDaSessao } from './autenticacao';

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

  it('recusa conta suspensa e conta inexistente', async () => {
    await expect(
      montarSessao(consultas({ usuario: { ...usuarioBase, situacao: 'suspenso' } }), pessoa),
    ).rejects.toMatchObject({ motivo: 'sem_permissao' });
    await expect(montarSessao(consultas({ usuario: null }), pessoa)).rejects.toMatchObject({
      motivo: 'credenciais',
    });
  });
});
