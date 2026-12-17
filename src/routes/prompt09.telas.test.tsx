/**
 * PROMPT 09 · Fluxos de tela: pedido de ajuda pelo aplicativo, separação de quem vê o quê e
 * permissões refletidas nos botões. Regras e serviços estão nos testes prompt09 de utils e services.
 */
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fecharBanco } from '@/storage/bancoLocal';
import { renderizarApp } from '@/tests/auxiliares';

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 3000 });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  sessionStorage.clear();
});
afterEach(() => cleanup());

describe('pedido de ajuda pelo aplicativo', () => {
  it('a ajuda do app oferece o pedido; a ajuda pública não', async () => {
    renderizarApp('/app/ajuda', 'assinante');
    await titulo(/Ajuda/);
    expect(await screen.findByRole('link', { name: 'Pedir ajuda' })).toHaveAttribute('href', '/app/ajuda/pedido');
    expect(screen.getByRole('link', { name: 'Meus pedidos de ajuda' })).toHaveAttribute('href', '/app/ajuda/pedidos');
    cleanup();
    renderizarApp('/ajuda');
    await titulo(/Ajuda/);
    expect(screen.queryByRole('link', { name: 'Pedir ajuda' })).not.toBeInTheDocument();
  });

  it('valida, envia, mostra o número e permite responder', async () => {
    const { roteador } = renderizarApp('/app/ajuda/pedido', 'assinante');
    await titulo('Pedir ajuda com o aplicativo');
    expect(screen.getByRole('link', { name: 'Preciso de uma Pausa' })).toHaveAttribute('href', '/app/pausa');

    await userEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    expect(await screen.findByText('Escolha o assunto que mais se aproxima.')).toBeInTheDocument();
    expect(screen.getByText(/pelo menos 3 letras/)).toBeInTheDocument();
    expect(screen.getByText(/pelo menos 10 caracteres/)).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByRole('combobox', { name: /Sobre o que é/ }), 'video');
    await userEvent.type(screen.getByRole('textbox', { name: /Assunto/ }), 'Vídeo não abre');
    await userEvent.type(screen.getByRole('textbox', { name: /O que aconteceu/ }), 'O vídeo de hoje fica carregando sem parar.');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));

    const recebido = await screen.findByText(/^Pedido CH-\d{6} recebido$/, {}, { timeout: 3000 });
    expect(roteador.state.location.pathname).toMatch(/^\/app\/ajuda\/pedidos\/.+/);
    await titulo('Vídeo não abre');
    const numero = recebido.textContent?.match(/CH-\d{6}/)?.[0] ?? '';

    await userEvent.type(screen.getByRole('textbox', { name: 'Sua mensagem' }), 'Uso o celular.');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }));
    expect(await screen.findByText('Mensagem enviada.')).toBeInTheDocument();
    const conversa = screen.getByRole('region', { name: 'Conversa' });
    expect(await within(conversa).findByText('Uso o celular.')).toBeInTheDocument();

    await roteador.navigate('/app/ajuda/pedidos');
    await titulo('Meus pedidos de ajuda');
    expect(await screen.findByText(new RegExp(`Pedido ${numero}`))).toBeInTheDocument();
  }, 20_000);

  it('pedido de outra pessoa não abre', async () => {
    renderizarApp('/app/ajuda/pedidos/chamado-102', 'assinante');
    expect(await titulo('Pedido não encontrado')).toBeInTheDocument();
  });

  it('o pedido aberto no app chega às solicitações da equipe', async () => {
    const app = renderizarApp('/app/ajuda/pedido', 'assinante');
    await titulo('Pedir ajuda com o aplicativo');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: /Sobre o que é/ }), 'outros');
    await userEvent.type(screen.getByRole('textbox', { name: /Assunto/ }), 'Letra pequena');
    await userEvent.type(screen.getByRole('textbox', { name: /O que aconteceu/ }), 'Não acho onde aumentar a letra.');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar pedido' }));
    await screen.findByText(/^Pedido CH-\d{6} recebido$/, {}, { timeout: 3000 });
    app.unmount();
    renderizarApp('/admin/suporte/solicitacoes', 'administrador');
    await titulo('Solicitações');
    expect(await screen.findByText('Letra pequena', {}, { timeout: 3000 })).toBeInTheDocument();
  }, 20_000);
});

describe('minha conta administrativa', () => {
  it('mostra os dados e as permissões em modo somente leitura', async () => {
    renderizarApp('/admin/minha-conta', 'administrador');
    await titulo('Minha conta administrativa');
    expect(await screen.findByText('carla.mendes@exemplo.invalid')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Permissões que você possui' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trocar a senha em Minha conta' })).toHaveAttribute('href', '/app/perfil/seguranca');

    cleanup();
    renderizarApp('/admin/minha-conta', 'master');
    await titulo('Minha conta administrativa');
    expect(await screen.findByText('ADM Master: acesso integral')).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Permissões que você possui' })).not.toBeInTheDocument();
  }, 20_000);
});

describe('permissões refletidas na tela', () => {
  it('Coordenação 365 não exporta nem abre relatórios; o Master exporta', async () => {
    renderizarApp('/admin/assinantes', 'administrador');
    await titulo('Todos os assinantes');
    expect(await screen.findByRole('button', { name: 'Salvar como segmento' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Exportar' })).not.toBeInTheDocument();
    cleanup();

    renderizarApp('/admin/relatorios', 'administrador');
    expect(await screen.findByRole('heading', { name: /não está disponível|não tem acesso/ }, { timeout: 3000 })).toBeInTheDocument();
    cleanup();

    renderizarApp('/admin/assinantes', 'master');
    await titulo('Todos os assinantes');
    expect(await screen.findByRole('button', { name: 'Exportar' })).toBeInTheDocument();
  }, 15_000);

  it('o indicador leva o período e a lista oferece a volta ao dashboard', async () => {
    const { roteador } = renderizarApp('/admin?periodo=7d', 'administrador');
    await titulo('Dashboard');
    await userEvent.click(await screen.findByRole('link', { name: /Assinaturas ativas/ }));
    await titulo('Todos os assinantes');
    await userEvent.click(screen.getByRole('link', { name: 'Voltar ao dashboard' }));
    await titulo('Dashboard');
    await waitFor(() => expect(new URLSearchParams(roteador.state.location.search).get('periodo')).toBe('7d'));
  });
});
