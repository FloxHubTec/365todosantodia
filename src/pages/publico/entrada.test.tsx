import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { repositorios } from '@/adapters';
import { simularAssinatura } from '@/adapters/mock/demonstracao';
import { TOPICOS_AJUDA } from '@/features/ajuda/topicos';
import type * as ModuloImagem from '@/features/perfil/reduzirImagem';
import { ETAPAS_TUTORIAL } from '@/features/tutorial/etapas';
import { lerEstadoTutorial } from '@/features/tutorial/estado';
import { IDS } from '@/mocks/dados';
import { ConexaoContexto, renderizarApp } from '@/tests/auxiliares';

vi.mock('@/features/perfil/reduzirImagem', async (original) => ({
  ...(await original<typeof ModuloImagem>()),
  reduzirImagem: vi.fn(async () => 'data:image/jpeg;base64,FOTO'),
}));

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome });
const MENSAGEM_CREDENCIAIS = 'Não conseguimos entrar na sua conta. Confira seus dados e tente novamente.';

afterEach(async () => {
  ConexaoContexto.ficarOnline();
  await simularAssinatura(IDS.assinanteDemo, 'ativa');
});

describe('Criar nova senha', () => {
  it('encerra a sessão aberta na tela, para a pessoa entrar de novo de verdade', async () => {
    const { codigoDemonstracao } = await repositorios.autenticacao.solicitarRecuperacao('maria.aparecida.souza@exemplo.invalid');
    const { roteador } = renderizarApp(`/redefinir-senha?token_hash=${codigoDemonstracao}`, 'assinante');
    await titulo('Criar nova senha');
    await userEvent.type(screen.getByLabelText('Nova senha'), 'demonstracao365');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    await titulo('Senha alterada');
    await act(() => roteador.navigate('/app/perfil'));
    await titulo('Entrar na minha conta');
  });
});

describe('Entrar', () => {
  it('campos vazios mostram o que falta', async () => {
    renderizarApp('/entrar');
    await titulo('Entrar na minha conta');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Escreva seu e-mail para continuar.')).toBeInTheDocument();
    expect(screen.getByText('Escreva sua senha para continuar.')).toBeInTheDocument();
  });

  it('dados errados mostram a mensagem combinada, sem dizer qual campo errou', async () => {
    renderizarApp('/entrar');
    await titulo('Entrar na minha conta');
    await userEvent.type(screen.getByLabelText('E-mail'), 'maria.aparecida.souza@exemplo.invalid');
    await userEvent.type(screen.getByLabelText('Senha'), 'senha-errada');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText(MENSAGEM_CREDENCIAIS)).toBeInTheDocument();
  });

  it('mostrar senha alterna o tipo do campo', async () => {
    renderizarApp('/entrar');
    await titulo('Entrar na minha conta');
    const campo = screen.getByLabelText('Senha');
    expect(campo).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: /Mostrar/ }));
    expect(campo).toHaveAttribute('type', 'text');
  });

  it('dados certos levam a Hoje', async () => {
    const { roteador } = renderizarApp('/entrar');
    await titulo('Entrar na minha conta');
    await userEvent.type(screen.getByLabelText('E-mail'), 'maria.aparecida.souza@exemplo.invalid');
    await userEvent.type(screen.getByLabelText('Senha'), 'demonstracao365');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/app/hoje'));
  });

  it('sem internet, avisa em vez de tentar', async () => {
    renderizarApp('/entrar');
    await titulo('Entrar na minha conta');
    ConexaoContexto.ficarOffline();
    await userEvent.type(screen.getByLabelText('E-mail'), 'maria.aparecida.souza@exemplo.invalid');
    await userEvent.type(screen.getByLabelText('Senha'), 'demonstracao365');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText(/conecte-se à internet|sem internet|conexão/i, { selector: '[role="alert"] *, [role="alert"]' })).toBeInTheDocument();
  });
});

describe('Criar conta', () => {
  it('três etapas, voltar sem perder dados, foto opcional e tutorial', async () => {
    const { roteador } = renderizarApp('/cadastro');
    await titulo('Seus dados');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await screen.findByText('Escreva seu nome para continuar.')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/Nome completo/), 'Rita de Cássia Lima');
    await userEvent.type(screen.getByLabelText(/E-mail/), 'rita.lima@exemplo.invalid');
    await userEvent.type(screen.getByLabelText(/Celular/), '81988887777');
    expect(screen.getByLabelText(/Celular/)).toHaveValue('(81) 98888-7777');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    await titulo('Sua senha');
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    await titulo('Seus dados');
    expect(screen.getByLabelText(/Nome completo/)).toHaveValue('Rita de Cássia Lima');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    await titulo('Sua senha');
    await userEvent.type(screen.getByLabelText(/Crie uma senha/), 'senha-da-rita');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    await titulo('Termos e privacidade');
    const comunicacoes = screen.getByRole('checkbox', { name: /novidades/ });
    expect(comunicacoes).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Criar minha conta' }));
    expect(await screen.findAllByText(/aceite|aceitar|confirme/i)).not.toHaveLength(0);
    await userEvent.click(screen.getByRole('checkbox', { name: /termos de uso/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /política de privacidade/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Criar minha conta' }));

    await titulo('Sua foto no perfil');
    expect(roteador.state.location.pathname).toBe('/cadastro/foto');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar sem foto' }));
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/tutorial'));
  });

  it('e-mail já cadastrado volta para a primeira etapa com o aviso', async () => {
    renderizarApp('/cadastro');
    await titulo('Seus dados');
    await userEvent.type(screen.getByLabelText(/Nome completo/), 'Outra Maria');
    await userEvent.type(screen.getByLabelText(/E-mail/), 'maria.aparecida.souza@exemplo.invalid');
    await userEvent.type(screen.getByLabelText(/Celular/), '81988887777');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await titulo('Sua senha');
    await userEvent.type(screen.getByLabelText(/Crie uma senha/), 'senha-qualquer');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await titulo('Termos e privacidade');
    await userEvent.click(screen.getByRole('checkbox', { name: /termos de uso/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /política de privacidade/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Criar minha conta' }));
    await titulo('Seus dados');
    expect(await screen.findAllByText(/já (tem|está|existe)|já cadastrad/i)).not.toHaveLength(0);
  });

  it('sem internet, avisa que é preciso se conectar e mantém o preenchido', async () => {
    renderizarApp('/cadastro');
    await titulo('Seus dados');
    await userEvent.type(screen.getByLabelText(/Nome completo/), 'Rita Lima');
    ConexaoContexto.ficarOffline();
    expect(await screen.findByText(/Para criar sua conta, conecte-se à internet/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome completo/)).toHaveValue('Rita Lima');
  });
});

describe('Recuperar senha', () => {
  it('confirma sem revelar se o e-mail tem conta e oferece o link de demonstração', async () => {
    renderizarApp('/recuperar-senha');
    await titulo('Recuperar minha senha');
    await userEvent.type(screen.getByLabelText('E-mail'), 'ninguem@exemplo.invalid');
    await userEvent.click(screen.getByRole('button', { name: 'Pedir nova senha' }));
    await titulo('Pedido registrado');
    expect(screen.getByText(/Se houver uma conta com ninguem@exemplo.invalid/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir o link de demonstração' })).toBeInTheDocument();
  });
});

describe('Quem comprou e ainda não tem senha', () => {
  it('ao tentar se cadastrar de novo, vai para criar a senha com o e-mail preenchido', async () => {
    renderizarApp('/cadastro');
    await userEvent.type(await screen.findByLabelText(/Nome completo/), 'Maria Souza');
    await userEvent.type(screen.getByLabelText(/^E-mail/), 'maria.aparecida.souza@exemplo.invalid');
    await userEvent.type(screen.getByLabelText(/Celular com DDD/), '81999990000');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.type(await screen.findByLabelText(/Crie uma senha/), 'demonstracao365');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.click(await screen.findByRole('checkbox', { name: /Li e aceito os termos/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /Li a política/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Criar minha conta' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Criar minha senha' }));
    await titulo('Criar minha senha');
    expect(screen.getByLabelText('E-mail')).toHaveValue('maria.aparecida.souza@exemplo.invalid');
  });
});

describe('Tutorial', () => {
  it('tem 9 etapas: avança, volta, retoma e conclui', async () => {
    expect(ETAPAS_TUTORIAL).toHaveLength(9);
    const primeiro = renderizarApp('/tutorial');
    await titulo(ETAPAS_TUTORIAL[0]?.titulo ?? '');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await titulo(ETAPAS_TUTORIAL[1]?.titulo ?? '');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await titulo(ETAPAS_TUTORIAL[2]?.titulo ?? '');
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    await titulo(ETAPAS_TUTORIAL[1]?.titulo ?? '');
    expect(lerEstadoTutorial()).toEqual({ situacao: 'em_andamento', etapa: 1 });
    primeiro.unmount();

    renderizarApp('/tutorial');
    await titulo(ETAPAS_TUTORIAL[1]?.titulo ?? '');
    expect(screen.getByText('Continuando de onde você parou')).toBeInTheDocument();
    for (let i = 1; i < 8; i += 1) await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await titulo(ETAPAS_TUTORIAL[8]?.titulo ?? '');
    expect(screen.queryByRole('button', { name: 'Pular apresentação' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Começar minha jornada' }));
    expect(lerEstadoTutorial().situacao).toBe('concluido');
  });

  it('pular apresentação registra a escolha', async () => {
    renderizarApp('/tutorial');
    await titulo(ETAPAS_TUTORIAL[0]?.titulo ?? '');
    await userEvent.click(screen.getByRole('button', { name: 'Pular apresentação' }));
    expect(lerEstadoTutorial().situacao).toBe('pulado');
  });

  it('sem gravação, não mostra botão de ouvir', async () => {
    renderizarApp('/tutorial');
    await titulo(ETAPAS_TUTORIAL[0]?.titulo ?? '');
    expect(screen.queryByRole('button', { name: /Ouvir/ })).not.toBeInTheDocument();
  });
});

describe('Assinatura e acesso', () => {
  it('assinatura vencida bloqueia Hoje com caminho para Minha assinatura', async () => {
    await simularAssinatura(IDS.assinanteDemo, 'expirada');
    const { roteador } = renderizarApp('/app/hoje', 'assinante');
    expect(await screen.findByRole('heading', { name: 'Sua assinatura venceu' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Ver minha assinatura' }));
    await titulo('Minha assinatura');
    expect(roteador.state.location.pathname).toBe('/app/perfil/assinatura');
    expect(screen.getByText('365-', { exact: false })).toBeInTheDocument();
  });

  it('o Diário continua aberto sem assinatura ativa', async () => {
    await simularAssinatura(IDS.assinanteDemo, 'sem_assinatura');
    renderizarApp('/app/diario', 'assinante');
    expect(await screen.findByRole('heading', { level: 1, name: /Diário/ })).toBeInTheDocument();
  });

  it('vencimento próximo mostra aviso em Hoje sem bloquear', async () => {
    await simularAssinatura(IDS.assinanteDemo, 'proxima_do_vencimento');
    renderizarApp('/app/hoje', 'assinante');
    await titulo(/Maria/);
    expect(await screen.findByText('Sua assinatura vence em breve')).toBeInTheDocument();
  });
});

describe('Perfil', () => {
  it('adiciona e remove a foto; sem foto mostra as iniciais', async () => {
    const { container } = renderizarApp('/app/perfil/foto', 'assinante');
    await titulo('Minha foto');
    expect(screen.getByText('Sem foto, mostramos as iniciais do seu nome.')).toBeInTheDocument();
    const entrada = container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!entrada) throw new Error('campo de arquivo ausente');
    await userEvent.upload(entrada, new File(['x'], 'foto.png', { type: 'image/png' }));
    expect(await screen.findByText('Esta é a foto que aparece no seu perfil.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Remover/ }));
    expect(screen.getByText('Sem foto, mostramos as iniciais do seu nome.')).toBeInTheDocument();
  });

  it('sair encerra a sessão e volta às boas-vindas', async () => {
    const { roteador } = renderizarApp('/app/perfil', 'assinante');
    await titulo('Meu Perfil');
    await userEvent.click(screen.getByRole('button', { name: 'Sair da conta' }));
    const dialogo = await screen.findByRole('dialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(roteador.state.location.pathname).not.toMatch(/^\/app/));
    expect(localStorage.getItem('365tsd.v1.sessao-demonstrativa')).toBeNull();
  });
});

describe('Ajuda com o aplicativo', () => {
  it('lista os 24 tópicos e abre um deles', async () => {
    // PROMPT 08, seção 38: conta, assinatura, pagamentos, favoritos e uso sem internet.
    expect(TOPICOS_AJUDA).toHaveLength(24);
    renderizarApp('/ajuda');
    await titulo('Ajuda com o aplicativo');
    for (const topico of TOPICOS_AJUDA) expect(screen.getByRole('link', { name: new RegExp(topico.titulo) })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: new RegExp(TOPICOS_AJUDA[2]?.titulo ?? '') }));
    await titulo(TOPICOS_AJUDA[2]?.titulo ?? '');
  });

  it('não inventa canais de contato', async () => {
    renderizarApp('/ajuda');
    await titulo('Ajuda com o aplicativo');
    expect(screen.queryByText(/whatsapp\.com|wa\.me|@floxhub|\(\d{2}\) \d{4,5}-\d{4}/)).not.toBeInTheDocument();
  });
});
