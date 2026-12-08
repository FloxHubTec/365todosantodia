/**
 * PROMPT 12 · Telas da central financeira: cada rota abre, os botões seguem as permissões, o
 * indicador leva à lista filtrada e a decisão de reembolso aparece para a pessoa no aplicativo.
 * Regras e serviços estão em utils/prompt12.regras.test.ts e services/prompt12.financeiro.test.ts.
 */
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CATALOGO_ROTAS } from '@/config/rotas';
import { funcoes, idPagamentoDemo, IDS } from '@/mocks/dados';
import { decidirReembolso, solicitarReembolsoEquipe } from '@/services/financeiro';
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
  ['/admin/financeiro', 'Central financeira'],
  ['/admin/financeiro/vendas', 'Todas as vendas'],
  [`/admin/financeiro/vendas/${MARIA_VENDA}`, /^Venda /],
  ['/admin/financeiro/transacoes', 'Transações'],
  ['/admin/financeiro/pix', 'Cobranças PIX'],
  ['/admin/financeiro/cartao', 'Cobranças no cartão'],
  ['/admin/financeiro/recorrencia', 'Recorrência'],
  ['/admin/financeiro/a-receber', 'Contas a receber'],
  ['/admin/financeiro/reembolsos', 'Reembolsos'],
  ['/admin/financeiro/ocorrencias', 'Estornos e contestações'],
  ['/admin/financeiro/conciliacao', 'Conciliação'],
  ['/admin/financeiro/tarifas', 'Tarifas'],
  ['/admin/financeiro/cupons', 'Cupons'],
  ['/master/financeiro', 'Financeiro consolidado'],
  ['/master/financeiro/conciliacao', 'Conciliação'],
  ['/master/financeiro/ocorrencias', 'Estornos e contestações'],
];

describe('rotas do PROMPT 12', () => {
  it('toda tela do PROMPT 12 no catálogo está coberta aqui', () => {
    const cobertas = new Set(TELAS.map(([c]) => c.split('?')[0]));
    const doPrompt = CATALOGO_ROTAS.filter((r) => r.prompt === '12' && r.situacao === 'implementada' && !r.caminho.includes(':'));
    expect(doPrompt.filter((r) => !cobertas.has(r.caminho)).map((r) => r.caminho)).toEqual([]);
  });

  it.each(TELAS)('%s abre para o ADM Master', async (caminho, nome) => {
    renderizarApp(caminho, 'master');
    expect(await titulo(nome)).toBeInTheDocument();
  });

  it('venda inexistente explica e oferece a lista', async () => {
    renderizarApp('/admin/financeiro/vendas/nao-existe', 'master');
    expect(await titulo('Venda não encontrada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver todas as vendas' })).toBeInTheDocument();
  });
});

describe('permissões nas telas (seção 21)', () => {
  it('a coordenação vê vendas sem exportar e não abre conciliação nem consolidado', async () => {
    expect(funcoes.find((f) => f.id === IDS.funcaoCoordenacao)?.permissoes.some((p) => p.modulo === 'conciliacao')).toBe(false);
    renderizarApp('/admin/financeiro/vendas', 'administrador');
    await titulo('Todas as vendas');
    await screen.findByText(/vendas?\. Soma dos valores finais/, undefined, { timeout: 5000 });
    expect(screen.queryByRole('button', { name: 'Exportar CSV' })).not.toBeInTheDocument();
    cleanup();
    renderizarApp('/admin/financeiro/conciliacao', 'administrador');
    await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: 'Conciliação' })).not.toBeInTheDocument());
    cleanup();
    renderizarApp('/master/financeiro', 'administrador');
    await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: 'Financeiro consolidado' })).not.toBeInTheDocument());
  });

  it('a ficha da venda mostra as ações a quem pode e só a consulta a quem não pode', async () => {
    renderizarApp(`/admin/financeiro/vendas/${idPagamentoDemo(15, 1)}`, 'master');
    await titulo(/^Venda /);
    expect(await screen.findByRole('button', { name: 'Decidir pedido' }, { timeout: 5000 })).toBeInTheDocument();
    cleanup();
    renderizarApp(`/admin/financeiro/vendas/${idPagamentoDemo(15, 1)}`, 'administrador');
    await titulo(/^Venda /);
    await screen.findByText('Em análise', undefined, { timeout: 5000 });
    expect(screen.queryByRole('button', { name: 'Decidir pedido' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Registrar ajuste' })).not.toBeInTheDocument();
  });
});

describe('detalhamento e fluxo (seções 2, 14 e 20)', () => {
  it('o indicador de vendas abre a lista com o mesmo período e o mesmo total', async () => {
    renderizarApp('/admin/financeiro?periodo=personalizado&de=2026-01-01&ate=2026-12-31', 'master');
    await titulo('Central financeira');
    const cartao = await screen.findByRole('link', { name: /Total de vendas/ }, { timeout: 5000 });
    const total = within(cartao).getByText(/^\d+$/).textContent ?? '';
    await userEvent.click(cartao);
    await titulo('Todas as vendas');
    expect(await screen.findByText(new RegExp(`^${total} vendas?\\.`), undefined, { timeout: 5000 })).toBeInTheDocument();
  });

  it('decidir na administração muda o que a pessoa vê no aplicativo, sem a justificativa interna', async () => {
    const op = { ctx: { perfil: 'master' as const, administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' as const };
    // Maria tem um pagamento confirmado: a equipe registra o pedido, depois aprova parte.
    await solicitarReembolsoEquipe(op, MARIA_VENDA, 10000, 'Pedido feito pelo atendimento');
    await decidirReembolso(op, MARIA_VENDA, { aprovar: true, valorCentavos: 10000, justificativa: 'Anotação interna da equipe financeira' });
    renderizarApp(`/app/perfil/pagamentos/${MARIA_VENDA}`, 'assinante');
    expect(await screen.findByText('Reembolso aprovado', undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText(/R\$\s100,00/)).toBeInTheDocument();
    expect(screen.queryByText(/Anotação interna/)).not.toBeInTheDocument();
  });
});
