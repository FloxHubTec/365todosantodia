/**
 * PROMPT 13 · Telas do split: cada rota abre, as permissões aparecem na tela, a carteira de outra
 * empresa é só consulta e os fluxos de saque, simulador e nova versão de regra funcionam.
 * Regras e serviços estão em utils/prompt13.regras.test.ts e services/prompt13.split.test.ts.
 */
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { CATALOGO_ROTAS } from '@/config/rotas';
import { idPagamentoDemo } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { renderizarApp } from '@/tests/auxiliares';

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 5000 });
const MARIA_VENDA = idPagamentoDemo(0, 2);

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => cleanup());

const TELAS: Array<[string, string | RegExp]> = [
  ['/admin/financeiro/distribuicao', 'Distribuição financeira'],
  [`/admin/financeiro/distribuicao/${MARIA_VENDA}`, /^Distribuição da venda /],
  ['/admin/financeiro/simulador', 'Simulador de split'],
  ['/admin/financeiro/conciliacao-split', 'Conciliação do split'],
  ['/admin/financeiro/carteira', 'Carteira · FloxHub'],
  ['/admin/financeiro/extrato', 'Extrato · FloxHub'],
  ['/admin/financeiro/recebimentos-futuros', 'Recebimentos futuros · FloxHub'],
  ['/admin/financeiro/saques', 'Saques · FloxHub'],
  ['/admin/financeiro/saques/saque-demo-1', 'Saque SQ-0001'],
  ['/admin/financeiro/saques/novo', 'Solicitar saque'],
  ['/master/integracoes/pagamentos', 'Pagamentos'],
  ['/master/financeiro/beneficiarios', 'Beneficiários'],
  ['/master/financeiro/beneficiarios/casa365', '365 Todo Santo Dia'],
  ['/master/financeiro/regras', 'Regras de split'],
  ['/master/financeiro/regras/nova', 'Nova versão de regra'],
  ['/master/financeiro/saques', 'Todos os saques'],
];

describe('rotas do PROMPT 13', () => {
  it('toda tela do PROMPT 13 no catálogo está coberta aqui', () => {
    const cobertas = new Set(TELAS.map(([c]) => c.split('?')[0]));
    const doPrompt = CATALOGO_ROTAS.filter((r) => r.prompt === '13' && r.situacao === 'implementada' && !r.caminho.includes(':'));
    expect(doPrompt.length).toBeGreaterThan(10);
    expect(doPrompt.filter((r) => !cobertas.has(r.caminho)).map((r) => r.caminho)).toEqual([]);
  });

  it.each(TELAS)('%s abre para o ADM Master', async (caminho, nome) => {
    renderizarApp(caminho, 'master');
    expect(await titulo(nome)).toBeInTheDocument();
  });

  it('o menu marca só o item da tela aberta, não a seção inteira', async () => {
    renderizarApp('/admin/financeiro/saques', 'master');
    await titulo('Saques · FloxHub');
    // O menu pode aparecer no painel lateral e na gaveta: cada cópia marca um único item.
    for (const menu of screen.getAllByRole('navigation', { name: 'Menu do painel' })) {
      const ativos = within(menu)
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page');
      expect(ativos).toHaveLength(1);
    }
  });

  it('venda sem distribuição e saque inexistente explicam o que aconteceu', async () => {
    renderizarApp('/admin/financeiro/distribuicao/nao-existe', 'master');
    expect(await screen.findByText('Venda sem distribuição', undefined, { timeout: 5000 })).toBeInTheDocument();
    cleanup();
    renderizarApp('/admin/financeiro/saques/nao-existe', 'master');
    expect(await titulo('Saque não encontrado')).toBeInTheDocument();
  });
});

describe('permissões nas telas (seção 24)', () => {
  it('a Coordenação acompanha a distribuição sem saldos e não abre carteira, saques nem regras', async () => {
    renderizarApp('/admin/financeiro/distribuicao', 'administrador');
    await titulo('Distribuição financeira');
    await screen.findByText('Vendas da plataforma', undefined, { timeout: 5000 });
    expect(screen.queryByText('Saldo próprio disponível')).not.toBeInTheDocument();
    for (const [caminho, nome] of [
      ['/admin/financeiro/carteira', /^Carteira/],
      ['/admin/financeiro/saques/novo', 'Solicitar saque'],
      ['/master/financeiro/regras', 'Regras de split'],
    ] as const) {
      cleanup();
      renderizarApp(caminho, 'administrador');
      await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: nome })).not.toBeInTheDocument(), { timeout: 5000 });
    }
  });

  it('o ADM Master consulta a carteira do 365 sem poder movimentá-la', async () => {
    renderizarApp('/admin/financeiro/carteira?beneficiario=casa365', 'master');
    await titulo('Carteira · 365 Todo Santo Dia');
    expect(await screen.findByText('Consulta somente leitura', undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Solicitar saque' })).not.toBeInTheDocument();
    cleanup();
    renderizarApp('/admin/financeiro/carteira', 'master');
    await titulo('Carteira · FloxHub');
    expect(await screen.findByRole('link', { name: 'Solicitar saque' }, { timeout: 5000 })).toBeInTheDocument();
  });

  it('a configuração do provedor gerencia credenciais no cofre e mostra o webhook', async () => {
    renderizarApp('/master/integracoes/pagamentos', 'master');
    await titulo('Pagamentos');
    expect(await screen.findByRole('tab', { name: 'Asaas' }, { timeout: 5000 })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByLabelText('Chave de API')).toBeInTheDocument();
    expect(screen.getByText('Webhook do gateway')).toBeInTheDocument();
    expect(screen.getByText('PAYMENT_RECEIVED')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Salvar alterações' })).toHaveLength(1);
  });
});

describe('fluxos (seções 3, 12 e 19)', () => {
  it('saque: valida o valor, revisa, exige ciência e registra uma única vez', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/financeiro/saques/novo', 'master');
    await titulo('Solicitar saque');
    const valor = await screen.findByLabelText(/Valor do saque/, undefined, { timeout: 5000 });
    await usuario.type(valor, '5,00');
    await usuario.click(screen.getByRole('button', { name: 'Revisar' }));
    expect(await screen.findByText(/valor mínimo de saque/)).toBeInTheDocument();
    await usuario.clear(valor);
    await usuario.type(valor, '150,00');
    await usuario.click(screen.getByRole('button', { name: 'Revisar' }));
    expect(await screen.findByText('Valor: R$ 150,00')).toBeInTheDocument();
    const confirmar = screen.getByRole('button', { name: 'Confirmar saque simulado' });
    expect(confirmar).toBeDisabled();
    await usuario.click(screen.getByRole('checkbox', { name: /nenhum valor será transferido/ }));
    await usuario.click(confirmar);
    expect(await titulo('Saque SQ-0004')).toBeInTheDocument();
    expect((await repositorios.split.listarSaques()).filter((s) => s.situacao === 'em_processamento' && s.valorCentavos === 15000)).toHaveLength(1);
  });

  it('simulador mostra a divisão sem gravar nada', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/financeiro/simulador', 'master');
    await titulo('Simulador de split');
    const valor = await screen.findByLabelText(/Valor da contratação/, undefined, { timeout: 5000 });
    await usuario.clear(valor);
    await usuario.type(valor, '300,00');
    const meses = screen.getByLabelText(/Duração em meses/);
    await usuario.clear(meses);
    await usuario.type(meses, '3');
    await usuario.click(screen.getByRole('button', { name: 'Simular' }));
    expect(await screen.findByText('A divisão é compatível com a remuneração fixa da FloxHub')).toBeInTheDocument();
    expect(screen.getAllByText('R$ 135,00').length).toBeGreaterThan(0);
    expect(await repositorios.administracao.listarOperacoes()).toEqual([]);
  });

  it('nova versão de regra exige motivo e aparece como programada', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/master/financeiro/regras/nova', 'master');
    await titulo('Nova versão de regra');
    await usuario.click(await screen.findByRole('button', { name: 'Programar nova versão' }, { timeout: 5000 }));
    expect(await screen.findByText(/Explique o motivo da nova versão/)).toBeInTheDocument();
    await usuario.type(screen.getByLabelText(/Motivo e observações/), 'Reajuste contratual de demonstração');
    await usuario.click(screen.getByRole('button', { name: 'Programar nova versão' }));
    expect(await titulo('Regras de split')).toBeInTheDocument();
    expect(await screen.findByText('Programada', undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(await repositorios.split.listarRegras()).toHaveLength(2);
  });
});
