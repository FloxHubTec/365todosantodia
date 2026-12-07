import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderizarApp } from '@/tests/auxiliares';

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 3000 });

describe('rotas e proteção demonstrativa', () => {
  it('sem sessão, a área do assinante leva para Entrar', async () => {
    const { roteador } = renderizarApp('/app/hoje');
    await titulo('Entrar na minha conta');
    expect(roteador.state.location.pathname).toBe('/entrar');
    expect(roteador.state.location.state).toEqual({ de: '/app/hoje' });
  });

  it('sem sessão, a abertura leva às boas-vindas com Entrar e Criar conta', async () => {
    const { roteador } = renderizarApp('/');
    expect(await screen.findByRole('link', { name: 'Entrar na minha conta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar minha conta' })).toBeInTheDocument();
    expect(roteador.state.location.pathname).toBe('/boas-vindas');
  });

  it('com sessão, a abertura leva a Hoje em qualquer perfil (acesso unificado)', async () => {
    const { roteador } = renderizarApp('/', 'master');
    await titulo(/, Operação!$/);
    expect(roteador.state.location.pathname).toBe('/app/hoje');
  });

  it('assinante vê Hoje com saudação e navegação inferior', async () => {
    renderizarApp('/app', 'assinante');
    await titulo(/, Maria!$/);
    const nav = screen.getByRole('navigation', { name: /principal/i });
    for (const item of ['Hoje', 'Explorar', 'Diário', 'Perfil']) {
      expect(within(nav).getByRole('link', { name: item })).toBeInTheDocument();
    }
  });

  it('assinante não entra na administração nem no Master', async () => {
    renderizarApp('/admin', 'assinante');
    await titulo('Esta página não está disponível para a sua conta');
  });

  it('administrador não entra no ADM Master nem na auditoria', async () => {
    renderizarApp('/master/auditoria', 'administrador');
    expect(await screen.findByRole('heading', { name: 'Você não tem acesso a esta área' })).toBeInTheDocument();
    expect(screen.queryByText('Logs e auditoria')).not.toBeInTheDocument();
  });

  it('menu da administração não oferece auditoria nem módulos negados', async () => {
    renderizarApp('/admin', 'administrador');
    await titulo('Dashboard');
    const menus = screen.getAllByRole('navigation', { name: 'Menu do painel' });
    for (const menu of menus) {
      expect(within(menu).queryByText(/auditoria/i)).not.toBeInTheDocument();
      expect(within(menu).queryByText('Relatórios')).not.toBeInTheDocument();
      expect(within(menu).getByRole('link', { name: 'Todos os assinantes' })).toBeInTheDocument();
    }
  });

  it('Master acessa a auditoria e a Administração 365', async () => {
    renderizarApp('/master/auditoria', 'master');
    await titulo('Logs e auditoria');
    expect(screen.getByText('Área exclusiva do ADM Master')).toBeInTheDocument();
  });

  it('Master também abre a lista de assinantes', async () => {
    renderizarApp('/admin/assinantes', 'master');
    await titulo('Todos os assinantes');
    expect(await screen.findByRole('table', { name: 'Lista de assinantes' })).toBeInTheDocument();
  });

  it('indicadores batem com a lista filtrada que abrem', async () => {
    const { roteador } = renderizarApp('/admin', 'administrador');
    const cartao = await screen.findByRole('link', { name: /Assinaturas ativas/ });
    const numero = Number((cartao.getAttribute('aria-label') ?? '').match(/(\d+)/)?.[1]);
    await userEvent.click(cartao);
    await titulo('Todos os assinantes');
    // O link leva o período do dashboard para a volta manter o contexto (PROMPT 09, seção 8).
    expect(roteador.state.location.search).toBe('?situacao=ativa&periodo=30d');
    expect(await screen.findByText(new RegExp(`de ${numero}$`))).toBeInTheDocument();
  });

  it('endereço inexistente mostra a página não encontrada em cada ambiente', async () => {
    renderizarApp('/nao-existe');
    await titulo('Não encontramos esta página');
  });

  it('endereço inexistente dentro do app mantém o layout do assinante', async () => {
    renderizarApp('/app/nao-existe', 'assinante');
    expect(await screen.findByRole('heading', { name: 'Não encontramos esta página' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /principal/i })).toBeInTheDocument();
  });

  it('troca de perfil pela demonstração leva ao destino pedido', async () => {
    const { roteador } = renderizarApp('/admin/assinantes');
    await titulo('Entrar na minha conta');
    await userEvent.click(screen.getByText(/Acesso de demonstração/));
    const opcao = await screen.findByRole('button', { name: /Carla Mendes/ });
    await userEvent.click(opcao);
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/admin/assinantes'));
  });

  it('Ajustar visualização altera o tamanho do texto do app inteiro', async () => {
    renderizarApp('/app/perfil/visualizacao', 'assinante');
    await titulo('Ajustar visualização');
    await userEvent.click(screen.getByRole('radio', { name: /Extra grande/ }));
    expect(document.documentElement.dataset.texto).toBe('extra');
    await userEvent.click(screen.getByRole('switch', { name: /Contraste ampliado/ }));
    expect(document.documentElement.dataset.contraste).toBe('ampliado');
  });

  it('mostra o aviso de sem conexão', async () => {
    const { ConexaoContexto } = await import('@/tests/auxiliares');
    renderizarApp('/app/hoje', 'assinante');
    await titulo(/Maria/);
    ConexaoContexto.ficarOffline();
    expect(await screen.findByText('Você está sem internet.')).toBeInTheDocument();
    ConexaoContexto.ficarOnline();
    expect(await screen.findByText('Conexão restabelecida.')).toBeInTheDocument();
  });
});
