import { describe, expect, it } from 'vitest';
import { IDS } from '@/mocks/dados';
import type { DadosCadastro } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { contasLocais, credenciaisLocais, SENHA_DEMONSTRACAO } from './baseLocal';
import { simularAssinatura } from './demonstracao';
import { repositoriosMock } from './index';

const auth = repositoriosMock.autenticacao;
const CHAVE = '365tsd.v1.sessao-demonstrativa';
let contador = 0;

function dados(extra: Partial<DadosCadastro> = {}): DadosCadastro {
  contador += 1;
  return {
    nome: 'Joana Teste Silva',
    email: `joana.${contador}@exemplo.invalid`,
    telefone: '(81) 99999-0000',
    senha: 'senha-segura-1',
    aceitouTermos: true,
    cienciaPrivacidade: true,
    aceitaComunicacoes: false,
    ...extra,
  };
}

async function motivo(promessa: Promise<unknown>) {
  try {
    await promessa;
  } catch (erro) {
    return erro instanceof ErroAcesso ? erro.motivo : 'outro';
  }
  return 'sem_erro';
}

describe('cadastro demonstrativo', () => {
  it('cria conta com número público válido, sem assinatura e com aceites registrados', async () => {
    const sessao = await auth.cadastrar(dados());
    expect(sessao.perfil).toBe('assinante');
    expect(sessao.assinante?.numeroPublico).toMatch(/^365-[1-9]\d{7}$/);
    expect(sessao.demonstrativa).toBe(true);
    const assinatura = await repositoriosMock.assinaturas.obterAtual(sessao.assinante?.id ?? '');
    expect(assinatura).toBeNull();
  });

  it('não guarda a senha, só a derivação', async () => {
    const d = dados();
    const sessao = await auth.cadastrar(d);
    const credencial = await credenciaisLocais.obter(sessao.usuario.id);
    expect(JSON.stringify(credencial)).not.toContain(d.senha);
    expect(credencial?.dados.hash).toMatch(/^[A-Za-z0-9+/]{43}=$/);
  });

  it('recusa e-mail já usado, mesmo com maiúsculas e espaços', async () => {
    const d = dados();
    await auth.cadastrar(d);
    expect(await motivo(auth.cadastrar({ ...d, email: `  ${d.email.toUpperCase()} ` }))).toBe('email_em_uso');
  });

  it('recusa cadastro incompleto ou sem aceites', async () => {
    expect(await motivo(auth.cadastrar(dados({ nome: 'Joana' })))).toBe('dados_invalidos');
    expect(await motivo(auth.cadastrar(dados({ senha: '123' })))).toBe('dados_invalidos');
    expect(await motivo(auth.cadastrar(dados({ aceitouTermos: false })))).toBe('dados_invalidos');
    expect(await motivo(auth.cadastrar(dados({ cienciaPrivacidade: false })))).toBe('dados_invalidos');
  });

  it('o número continua o mesmo ao entrar de novo e ao mudar a assinatura', async () => {
    const d = dados();
    const criada = await auth.cadastrar(d);
    const numero = criada.assinante?.numeroPublico;
    await auth.sair();
    const id = criada.assinante?.id ?? '';
    for (const cenario of ['ativa', 'expirada', 'cancelada', 'reativada'] as const) {
      await simularAssinatura(id, cenario);
      const sessao = await auth.entrar({ modalidade: 'email_senha', email: d.email, senha: d.senha, manterConectado: true });
      expect(sessao.assinante?.numeroPublico).toBe(numero);
    }
  });
});

describe('entrar e sessão demonstrativa', () => {
  it('perfil fixo entra com a senha de demonstração', async () => {
    const sessao = await auth.entrar({ modalidade: 'email_senha', email: 'maria.aparecida.souza@exemplo.invalid', senha: SENHA_DEMONSTRACAO, manterConectado: true });
    expect(sessao.usuario.id).toBe(IDS.usuarioAssinanteDemo);
  });

  it('dados errados e e-mail inexistente dão o mesmo erro', async () => {
    expect(await motivo(auth.entrar({ modalidade: 'email_senha', email: 'maria.aparecida.souza@exemplo.invalid', senha: 'errada123', manterConectado: false }))).toBe('credenciais');
    expect(await motivo(auth.entrar({ modalidade: 'email_senha', email: 'ninguem@exemplo.invalid', senha: 'errada123', manterConectado: false }))).toBe('credenciais');
  });

  it('conta suspensa não entra, como no adaptador real', async () => {
    const d = dados();
    const sessao = await auth.cadastrar(d);
    const conta = await contasLocais.obter(sessao.usuario.id);
    if (!conta) throw new Error('Conta local não encontrada.');
    await contasLocais.salvar(sessao.usuario.id, { ...conta.dados, usuario: { ...conta.dados.usuario, situacao: 'suspenso' } });
    expect(await motivo(auth.entrar({ modalidade: 'email_senha', email: d.email, senha: d.senha, manterConectado: false }))).toBe('sem_permissao');
  });

  it('manter conectado usa localStorage; sem marcar, só a aba atual', async () => {
    const d = dados();
    await auth.cadastrar(d);
    await auth.entrar({ modalidade: 'email_senha', email: d.email, senha: d.senha, manterConectado: false });
    expect(localStorage.getItem(CHAVE)).toBeNull();
    expect(sessionStorage.getItem(CHAVE)).not.toBeNull();
    await auth.entrar({ modalidade: 'email_senha', email: d.email, senha: d.senha, manterConectado: true });
    expect(localStorage.getItem(CHAVE)).not.toBeNull();
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('sair apaga a sessão e reabrir não restaura', async () => {
    await auth.cadastrar(dados());
    expect((await auth.restaurarSessao()).sessao).not.toBeNull();
    await auth.sair();
    expect(await auth.restaurarSessao()).toEqual({ sessao: null, invalida: false });
  });

  it('sessão de usuário inexistente ou corrompida é encerrada', async () => {
    localStorage.setItem(CHAVE, JSON.stringify('usuario-que-nao-existe'));
    expect(await auth.restaurarSessao()).toEqual({ sessao: null, invalida: true });
    expect(localStorage.getItem(CHAVE)).toBeNull();
    localStorage.setItem(CHAVE, '{quebrado');
    expect((await auth.restaurarSessao()).invalida).toBe(true);
  });
});

describe('recuperação de senha simulada', () => {
  it('responde igual com ou sem conta, sem revelar o cadastro', async () => {
    const d = dados();
    await auth.cadastrar(d);
    const comConta = await auth.solicitarRecuperacao(d.email);
    const semConta = await auth.solicitarRecuperacao('nao.existe@exemplo.invalid');
    expect(Object.keys(comConta)).toEqual(Object.keys(semConta));
    expect(comConta.simulada).toBe(true);
    expect(semConta.simulada).toBe(true);
  });

  it('nova senha passa a valer e o link só serve uma vez', async () => {
    const d = dados();
    await auth.cadastrar(d);
    const { codigoDemonstracao } = await auth.solicitarRecuperacao(d.email);
    await auth.redefinirSenha(codigoDemonstracao, 'outra-senha-2');
    expect(await motivo(auth.entrar({ modalidade: 'email_senha', email: d.email, senha: d.senha, manterConectado: false }))).toBe('credenciais');
    await auth.entrar({ modalidade: 'email_senha', email: d.email, senha: 'outra-senha-2', manterConectado: false });
    expect(await motivo(auth.redefinirSenha(codigoDemonstracao, 'terceira-senha'))).toBe('link_invalido');
  });

  it('link de e-mail sem conta não troca senha de ninguém', async () => {
    const { codigoDemonstracao } = await auth.solicitarRecuperacao('nao.existe@exemplo.invalid');
    expect(await motivo(auth.redefinirSenha(codigoDemonstracao, 'qualquer-senha'))).toBe('link_invalido');
  });
});

describe('foto do perfil local', () => {
  it('adiciona, troca e remove a foto', async () => {
    const sessao = await auth.cadastrar(dados());
    const id = sessao.assinante?.id ?? '';
    const foto = async () => (await repositoriosMock.assinantes.obter(id))?.assinante.fotoUrl;
    expect(await foto()).toBeNull();
    await repositoriosMock.assinantes.atualizarFoto(id, 'data:image/jpeg;base64,AAA');
    expect(await foto()).toBe('data:image/jpeg;base64,AAA');
    await repositoriosMock.assinantes.atualizarFoto(id, 'data:image/jpeg;base64,BBB');
    expect(await foto()).toBe('data:image/jpeg;base64,BBB');
    await repositoriosMock.assinantes.atualizarFoto(id, null);
    expect(await foto()).toBeNull();
  });
});
