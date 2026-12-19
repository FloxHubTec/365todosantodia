/**
 * PROMPT 14 · Telas do ADM Master: cada rota abre, a Administração 365 não entra, ações críticas
 * pedem motivo, a sessão de suporte abre as telas reais só para leitura, com conteúdo privado
 * bloqueado, e o retorno ao ADM Master funciona. Regras e serviços em
 * utils/prompt14.regras.test.ts e services/prompt14.governanca.test.ts.
 */
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { simularPedidoDeSuporte } from '@/adapters/suporte';
import { CATALOGO_ROTAS } from '@/config/rotas';
import { assinantes, IDS } from '@/mocks/dados';
import { iniciarSessaoSuporte } from '@/services/sessaoSuporte';
import type { Operador } from '@/services/gestao';
import { funcoes } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { renderizarApp } from '@/tests/auxiliares';

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 5000 });
const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  simularPedidoDeSuporte(null);
});

const TELAS: Array<[string, string | RegExp]> = [
  ['/master', 'Painel Master'],
  ['/master/administradores', 'Administradores'],
  ['/master/administradores/novo', 'Novo administrador'],
  [`/master/administradores/${IDS.administradorDemo}`, 'Carla Mendes'],
  ['/master/usuarios', 'Usuários'],
  ['/master/funcoes', 'Funções e permissões'],
  ['/master/funcoes/nova', 'Nova função'],
  [`/master/funcoes/${IDS.funcaoFinanceiro}`, 'Financeiro 365'],
  ['/master/permissoes', 'Matriz de permissões'],
  ['/master/permissoes/simulador', 'Simulador de permissões'],
  ['/master/modulos', 'Módulos da plataforma'],
  ['/master/configuracoes', 'Configurações gerais'],
  ['/master/configuracoes/seguranca', 'Configurações de segurança'],
  ['/master/integracoes', 'Integrações'],
  ['/master/integracoes/comunicacao', 'Canais de comunicação'],
  ['/master/infraestrutura', 'Monitoramento e infraestrutura'],
  ['/master/privacidade', 'Privacidade e LGPD'],
  ['/master/minha-conta', 'Minha conta Master'],
  ['/master/auditoria', 'Logs e auditoria'],
  ['/master/auditoria/exportacoes', 'Exportações'],
  ['/master/auditoria/aud-demo-02', /^Autenticação: entrada/],
  [`/master/auditoria/linha-do-tempo/${IDS.usuarioAdminDemo}`, 'Linha do tempo · Carla Mendes'],
];

describe('rotas do PROMPT 14', () => {
  it('toda tela do PROMPT 14 no catálogo está coberta aqui', () => {
    const cobertas = new Set(TELAS.map(([c]) => c.split('?')[0]));
    const doPrompt = CATALOGO_ROTAS.filter((r) => r.prompt === '14' && r.situacao === 'implementada' && !r.caminho.includes(':'));
    expect(doPrompt.length).toBeGreaterThan(15);
    expect(doPrompt.filter((r) => !cobertas.has(r.caminho)).map((r) => r.caminho)).toEqual([]);
    expect(CATALOGO_ROTAS.filter((r) => r.ambiente === 'master' && r.situacao !== 'implementada')).toEqual([]);
  });

  it.each(TELAS)('%s abre para o ADM Master', async (caminho, nome) => {
    renderizarApp(caminho, 'master');
    expect(await titulo(nome)).toBeInTheDocument();
  });

  it('o menu do ADM Master segue as áreas da seção 4', async () => {
    renderizarApp('/master', 'master');
    await titulo('Painel Master');
    const menu = screen.getAllByRole('navigation').find((n) => within(n).queryByRole('link', { name: 'Administradores' }));
    expect(menu).toBeTruthy();
    for (const grupo of ['Visão executiva', 'Administradores', 'Funções e permissões', 'Suporte', 'Monitoramento', 'Logs e auditoria', 'Integrações', 'Configurações']) expect(within(menu as HTMLElement).getAllByText(grupo).length).toBeGreaterThan(0);
  });
});

describe('exclusividade do ADM Master (seção 8)', () => {
  it('a Administração 365 não abre governança, auditoria, integrações nem configurações', async () => {
    for (const caminho of ['/master/administradores', '/master/funcoes', '/master/auditoria', '/master/integracoes', '/master/configuracoes', '/master/suporte']) {
      renderizarApp(caminho, 'administrador');
      expect(await screen.findByRole('heading', { name: 'Você não tem acesso a esta área' }, { timeout: 5000 })).toBeInTheDocument();
      cleanup();
    }
    const negados = (await repositorios.governanca.listarEventos()).filter((e) => e.acao === 'rota_negada' && !e.demonstracao);
    expect(negados.length).toBeGreaterThan(0);
  });
});

describe('credenciais e webhooks das integrações (C11)', () => {
  it('a aba do Asaas mostra os eventos recomendados e um único botão de salvar', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/master/integracoes', 'master');
    await titulo('Integrações');

    const abaAsaas = await screen.findByRole('tab', { name: 'Asaas' }, { timeout: 5000 });
    expect(abaAsaas).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('Webhook do gateway')).toBeInTheDocument();
    expect(screen.getByText('PAYMENT_RECEIVED')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Salvar alterações' })).toHaveLength(1);
    // A configuração do provedor veio para cá junto das credenciais.
    expect(await screen.findByRole('combobox', { name: 'Ambiente da API' }, { timeout: 5000 })).toBeInTheDocument();

    await usuario.click(screen.getByRole('tab', { name: 'Mercado Pago' }));
    expect(await screen.findByText('Esta rota ainda não está publicada')).toBeInTheDocument();
    expect(screen.getByText('payment')).toBeInTheDocument();
  });
});

describe('canais de comunicação (C13)', () => {
  it('reúne as credenciais, o webhook da Meta e os modelos do WhatsApp', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/master/integracoes/comunicacao', 'master');
    await titulo('Canais de comunicação');

    const abaWhatsApp = await screen.findByRole('tab', { name: 'WhatsApp' }, { timeout: 5000 });
    expect(abaWhatsApp).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'E-mail' })).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: 'Webhook do WhatsApp' })).toBeInTheDocument();
    expect(screen.getByText('message_template_status_update')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Modelos do WhatsApp' })).toBeInTheDocument();
    expect(await screen.findByText('Vencimento pelo WhatsApp')).toBeInTheDocument();
    // A aba WhatsApp não mistura os requisitos do e-mail.
    expect(screen.queryByText('Provedor de envio')).not.toBeInTheDocument();

    await usuario.click(await screen.findByRole('button', { name: 'Sincronizar com a Meta' }));
    expect((await screen.findAllByText(/não há conexão com a Meta/)).length).toBeGreaterThan(0);

    const enviarTeste = await screen.findAllByRole('button', { name: 'Enviar teste' });
    const primeiro = enviarTeste[0];
    expect(primeiro).toBeTruthy();
    if (primeiro) {
      await usuario.click(primeiro);
      const seletor = await screen.findByRole('combobox', { name: 'Assinante' });
      await waitFor(() => expect(within(seletor).getAllByRole('option').length).toBeGreaterThan(1));
      const opcao = within(seletor)
        .getAllByRole('option')
        .map((o) => o as HTMLOptionElement)
        .find((o) => o.value);
      if (opcao) await usuario.selectOptions(seletor, opcao.value);
      await usuario.click(screen.getByRole('button', { name: 'Enviar mensagem de teste' }));
      expect((await screen.findAllByText(/nenhuma mensagem é enviada/)).length).toBeGreaterThan(0);
    }

    await usuario.click(screen.getByRole('tab', { name: 'E-mail' }));
    expect(await screen.findByLabelText(/Chave de API do Resend/)).toBeInTheDocument();
    // Ao trocar de aba, o conteúdo do WhatsApp sai da tela.
    expect(screen.queryByRole('heading', { name: 'Modelos do WhatsApp' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Webhook do WhatsApp' })).not.toBeInTheDocument();
    expect(screen.getByText('Provedor de envio')).toBeInTheDocument();

    // Um modelo de e-mail escolhido pode ser enviado como teste.
    expect(await screen.findByRole('heading', { name: 'Modelos de e-mail' })).toBeInTheDocument();
    const enviarTesteEmail = await screen.findAllByRole('button', { name: 'Enviar teste' });
    const primeiroEmail = enviarTesteEmail[0];
    expect(primeiroEmail).toBeTruthy();
    if (primeiroEmail) {
      await usuario.click(primeiroEmail);
      expect(await screen.findByLabelText(/E-mail de destino/)).toBeInTheDocument();
      await usuario.click(screen.getByRole('button', { name: 'Enviar e-mail de teste' }));
      expect((await screen.findAllByText(/nenhum e-mail é enviado/)).length).toBeGreaterThan(0);
    }
  });
});

describe('fluxos de governança (seções 5, 6 e 25)', () => {
  it('suspender pede motivo na confirmação e fica no histórico', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/master/administradores/adm-demo-financeiro', 'master');
    await titulo('Rafael Souza');
    await usuario.click(await screen.findByRole('button', { name: 'Suspender' }, { timeout: 5000 }));
    const dialogo = await screen.findByRole('dialog');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Suspender' }));
    expect(await within(dialogo).findByText(/pelo menos 10 caracteres/)).toBeInTheDocument();
    await usuario.type(within(dialogo).getByLabelText(/Motivo/), 'Desligamento da equipe financeira');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Suspender' }));
    await waitFor(async () => expect((await repositorios.governanca.listarFichas()).find((f) => f.administrador.id === 'adm-demo-financeiro')?.administrador.situacao).toBe('suspenso'));
    expect(await screen.findByRole('button', { name: 'Reativar' }, { timeout: 5000 })).toBeInTheDocument();
  });

  it('nova função não oferece módulos exclusivos do ADM Master e exige motivo', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/master/funcoes/nova', 'master');
    await titulo('Nova função');
    expect(screen.queryByRole('checkbox', { name: /Logs e Auditoria/ })).not.toBeInTheDocument();
    await usuario.type(screen.getByLabelText(/^Nome/), 'Consultor autorizado');
    await usuario.type(screen.getByLabelText(/^Descrição/), 'Consulta indicadores sem exportar.');
    await usuario.click(screen.getByRole('checkbox', { name: /Ver em Dashboard/ }));
    await usuario.click(screen.getByRole('button', { name: 'Criar função' }));
    expect(await screen.findByText(/pelo menos 10 caracteres/)).toBeInTheDocument();
    await usuario.type(screen.getByLabelText(/^Motivo/), 'Pedido da coordenação para consultores');
    await usuario.click(screen.getByRole('button', { name: 'Criar função' }));
    expect(await titulo('Consultor autorizado')).toBeInTheDocument();
  });

  it('o simulador mostra o resultado sem gravar nada', async () => {
    renderizarApp(`/master/permissoes/simulador?administrador=${IDS.administradorDemo}`, 'master');
    await titulo('Simulador de permissões');
    expect(await screen.findByText('Ações liberadas', undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getAllByText(/Negado individualmente/).length).toBeGreaterThan(0);
    expect(await repositorios.governanca.listarHistorico()).toEqual([]);
  });
});

describe('sessão de suporte com as telas reais (seções 10 a 14)', () => {
  const maria = assinantes[0];

  it('abre pela central com motivo e mostra o quadro somente leitura', async () => {
    if (!maria) throw new Error('semente sem assinante');
    const usuario = userEvent.setup();
    renderizarApp(`/master/suporte?assinante=${maria.id}`, 'master');
    await titulo('Central de suporte técnico');
    const form = await screen.findByRole('form', { name: /Abrir sessão de suporte/ }, { timeout: 5000 });
    await usuario.type(within(form).getByLabelText(/Motivo da sessão/), 'Pessoa relata que o áudio do dia não abre');
    await usuario.click(within(form).getByRole('button', { name: 'Abrir sessão de suporte' }));
    expect(await titulo(/^Vendo como assinante/)).toBeInTheDocument();
    const quadro = screen.getByTitle(/Tela real como assinante/);
    expect(quadro.getAttribute('src')).toMatch(/^\/app\/hoje\?suporte=sup-/);
    await usuario.click(screen.getByRole('button', { name: 'Encerrar e voltar ao ADM Master' }));
    expect(await titulo('Central de suporte técnico')).toBeInTheDocument();
    const eventos = (await repositorios.governanca.listarEventos()).filter((e) => e.categoria === 'suporte');
    expect(eventos.map((e) => e.acao).sort()).toEqual(['sessao_suporte_encerrada', 'sessao_suporte_iniciada']);
  });

  it('dentro do quadro: identidade da pessoa, faixa de suporte, diário privado e sem sair da conta', async () => {
    if (!maria) throw new Error('semente sem assinante');
    const s = await iniciarSessaoSuporte(MASTER, { tipo: 'assinante', alvoId: maria.id, motivo: 'Conferir o que a pessoa vê no aplicativo', chamadoId: null });
    simularPedidoDeSuporte(s.id);
    renderizarApp('/app/perfil', 'master');
    expect(await screen.findByRole('note', { name: 'Sessão de suporte' }, { timeout: 5000 })).toBeInTheDocument();
    expect(await screen.findByText(maria.numeroPublico, { exact: false }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sair da conta' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao ADM Master' })).toHaveAttribute('target', '_top');
  });

  it('sessão encerrada ou de outra conta não mostra nada da pessoa', async () => {
    simularPedidoDeSuporte('sup-inexistente');
    renderizarApp('/app/hoje', 'master');
    expect(await titulo('Sessão de suporte indisponível')).toBeInTheDocument();
  });
});
