/**
 * PROMPT 12 · Central financeira sobre os dados da demonstração: cada indicador igual à lista que
 * ele abre, venda única por contratação, permissões por ação, reembolso com decisão registrada,
 * cancelamento de cobrança, ajuste na conciliação, cupons e relatórios financeiros.
 */
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { administradores, assinantes, funcoes, IDS, idPagamentoDemo } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { ErroEditorial } from '@/types/erros';
import { iniciarPagamento, pagarComCartao } from './comercial';
import {
  alterarStatusCupom,
  cancelarCobranca,
  decidirReembolso,
  exportarTransacoes,
  exportarVendas,
  listarCupons,
  listarTransacoes,
  listarVendas,
  obterCentralFinanceira,
  obterConciliacao,
  obterConsolidado,
  obterContasAReceber,
  obterVenda,
  registrarAjuste,
  salvarCupom,
  solicitarReembolsoEquipe,
  type FiltroTransacoes,
  type FiltroVendas,
} from './financeiro';
import { carregarBaseAdministrativa, type Operador } from './gestao';
import { gerarRelatorio, RELATORIOS, type TipoRelatorio } from './relatorios';

const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: administradores.find((a) => a.id === IDS.administradorDemo) ?? null, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};
const FINANCEIRO: Operador = {
  ctx: { perfil: 'administrador', administrador: { id: 'adm-financeiro-teste', usuarioId: 'usuario-financeiro-teste', situacao: 'ativo', funcaoIds: [IDS.funcaoFinanceiro], permissoesIndividuais: [] }, funcoes },
  autor: { id: 'usuario-financeiro-teste', nome: 'Equipe financeira' },
  perfil: 'administrador',
};
const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const AGORA = new Date('2026-12-05T15:00:00.000Z');
const ANO = { de: '2026-01-01', ate: '2026-12-31' };
const ANA = '11000000-0000-4000-8000-000000000002';
const semPermissao = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'sem_permissao' });
const soma = (l: Array<{ valorCentavos: number }>) => l.reduce((t, x) => t + x.valorCentavos, 0);

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
});

/** Lê o link do indicador como a tela de destino lê a URL. */
function filtroDoLink(para: string): { tela: 'vendas' | 'transacoes' | 'outra'; vendas: FiltroVendas; transacoes: FiltroTransacoes } {
  const [caminho = '', q = ''] = para.split('?');
  const p = new URLSearchParams(q);
  const de = p.get('de') ?? ANO.de;
  const ate = p.get('ate') ?? ANO.ate;
  const metodo = p.get('metodo') === 'pix' || p.get('metodo') === 'cartao' ? (p.get('metodo') as 'pix' | 'cartao') : null;
  return {
    tela: caminho.endsWith('/vendas') ? 'vendas' : caminho.endsWith('/transacoes') ? 'transacoes' : 'outra',
    vendas: { de, ate, criterio: (p.get('criterio') ?? 'contratacao') as FiltroVendas['criterio'], confirmadas: p.get('confirmadas') === '1', operacao: (p.get('operacao') as FiltroVendas['operacao']) ?? null, planoId: p.get('planoId'), metodo, parcelado: p.has('parcelado') ? p.get('parcelado') === '1' : null },
    transacoes: { de, ate, tipo: (p.get('tipo') as FiltroTransacoes['tipo']) ?? null, situacao: p.get('situacao'), metodo },
  };
}

describe('central financeira (seções 2 a 4)', () => {
  it('cada indicador é igual à lista que ele abre', async () => {
    const central = await obterCentralFinanceira(MASTER, ANO, AGORA);
    expect(central.indicadores).toHaveLength(18);
    let conferidos = 0;
    for (const i of central.indicadores) {
      const f = filtroDoLink(i.para);
      if (f.tela === 'outra') continue;
      expect(f.vendas.de).toBe(ANO.de);
      if (f.tela === 'transacoes') {
        const lista = await listarTransacoes(MASTER, f.transacoes, AGORA);
        expect(i.formato === 'moeda' ? soma(lista) : lista.length, i.chave).toBe(i.valor);
      } else {
        const lista = await listarVendas(MASTER, f.vendas, AGORA);
        const esperado = i.chave === 'vendas' ? lista.length : i.chave === 'contratado' ? lista.reduce((t, v) => t + v.valorFinalCentavos, 0) : i.chave === 'liquida' ? lista.reduce((t, v) => t + v.liquidoCentavos, 0) : lista.reduce((t, v) => t + v.valorPagoCentavos, 0);
        expect(esperado, i.chave).toBe(i.valor);
      }
      conferidos++;
    }
    expect(conferidos).toBeGreaterThanOrEqual(14);
  });

  it('previsão não se mistura com receita e os casos da demonstração aparecem', async () => {
    const central = await obterCentralFinanceira(MASTER, ANO, AGORA);
    const valor = (chave: string) => central.indicadores.find((i) => i.chave === chave)?.valor ?? -1;
    expect(valor('bruta')).toBeGreaterThan(0);
    expect(valor('recusados')).toBeGreaterThanOrEqual(1);
    expect(valor('expirados')).toBeGreaterThanOrEqual(1);
    expect(valor('estornos')).toBe(12000);
    expect(valor('contestacoes')).toBe(24000);
    expect(valor('reembolsos')).toBe(6000);
    const receber = await obterContasAReceber(MASTER, {}, AGORA);
    expect(valor('a_receber')).toBe(receber.resumo.naoLiquidadoCentavos);
    expect(central.indicadores.find((i) => i.chave === 'projecao')?.definicao).toMatch(/Não inclui renovações futuras/);
    expect(central.alertas.some((a) => /reembolso aguarda/.test(a.texto))).toBe(true);
  });

  it('gráficos levam aos mesmos registros, mês a mês', async () => {
    const central = await obterCentralFinanceira(MASTER, ANO, AGORA);
    const receita = central.graficos.find((g) => g.chave === 'receita');
    expect(receita?.pontos).toHaveLength(12);
    for (const ponto of receita?.pontos ?? []) {
      const lista = await listarTransacoes(MASTER, filtroDoLink(ponto.para ?? '').transacoes, AGORA);
      expect(soma(lista)).toBe(ponto.valor);
    }
    const formas = central.graficos.find((g) => g.chave === 'formas');
    const confirmadas = await listarVendas(MASTER, { ...ANO, criterio: 'pagamento' }, AGORA);
    expect(formas?.pontos.reduce((t, p) => t + p.valor, 0)).toBe(confirmadas.length);
  });
});

describe('vendas e transações (seções 5 a 7)', () => {
  it('tentativas da mesma contratação são uma venda só, sem pagamento duplicado', async () => {
    const maria = await obterVenda(MASTER, idPagamentoDemo(0, 2), AGORA);
    expect(maria?.venda.cobrancas.map((c) => c.situacao)).toEqual(['recusado', 'confirmado']);
    expect(maria?.transacoes.filter((t) => t.tipo === 'pagamento')).toHaveLength(1);

    const p1 = await iniciarPagamento({ assinanteId: ANA, planoId: IDS.planoTrimestral, operacao: 'renovacao', metodo: 'cartao', parcelas: 1, chaveIdempotencia: 'p12-tentativa-1' });
    await pagarComCartao(ANA, p1.id, 'recusado');
    const p2 = await iniciarPagamento({ assinanteId: ANA, planoId: IDS.planoTrimestral, operacao: 'renovacao', metodo: 'cartao', parcelas: 1, chaveIdempotencia: 'p12-tentativa-2' });
    expect(p2.id).not.toBe(p1.id);
    expect(p2.vendaId).toBe(p1.vendaId);
    await pagarComCartao(ANA, p2.id, 'aprovado');
    const venda = await obterVenda(MASTER, p1.vendaId ?? '', new Date());
    expect(venda?.venda.cobrancas).toHaveLength(2);
    expect(venda?.venda.estado).toBe('confirmado');
    expect(venda?.venda.origem).toBe('aplicativo');
  });

  it('cada venda aponta para uma pessoa da base do CRM; nenhuma base paralela', async () => {
    const base = await carregarBaseAdministrativa();
    const ids = new Set(base.registros.map((r) => r.assinante.id));
    const vendas = await listarVendas(MASTER, { de: '2025-01-01', ate: '2027-12-31', criterio: 'contratacao' }, AGORA);
    expect(vendas.length).toBeGreaterThan(20);
    expect(vendas.every((v) => ids.has(v.assinanteId) && v.nome !== 'Conta removida')).toBe(true);
    expect(new Set(vendas.flatMap((v) => v.cobrancas.map((c) => c.id))).size).toBe(base.pagamentos.length);
  });

  it('filtros por forma, parcelamento e critério de data', async () => {
    const parcelado = await listarVendas(MASTER, { ...ANO, criterio: 'pagamento', metodo: 'cartao', parcelado: true }, AGORA);
    expect(parcelado.length).toBeGreaterThan(0);
    expect(parcelado.every((v) => v.metodo === 'cartao' && v.parcelas > 1)).toBe(true);
    const pix = await listarVendas(MASTER, { ...ANO, criterio: 'contratacao', metodo: 'pix' }, AGORA);
    expect(pix.every((v) => v.metodo === 'pix')).toBe(true);
    const liquidadas = await listarVendas(MASTER, { ...ANO, criterio: 'liquidacao' }, AGORA);
    expect(liquidadas.every((v) => v.parcelasFinanceiras.some((p) => p.externo?.liquidadoEm))).toBe(true);
  });

  it('exportação exige a permissão e fica registrada', async () => {
    await semPermissao(exportarVendas(CARLA, { ...ANO, criterio: 'contratacao' }, ['id', 'nome'], 'teste', AGORA));
    const csv = await exportarVendas(FINANCEIRO, { ...ANO, criterio: 'contratacao' }, ['id', 'nome', 'final', 'situacao'], 'Este ano', AGORA);
    expect(csv.conteudo.split('\n')[0]).toMatch(/"Venda";"Assinante";"Valor final";"Situação"/);
    const t = await exportarTransacoes(FINANCEIRO, { ...ANO, tipo: 'pagamento' }, ['id', 'valor'], 'Pagamentos', AGORA);
    expect(t.quantidade).toBeGreaterThan(0);
    const operacoes = await repositorios.administracao.listarOperacoes();
    expect(operacoes.filter((o) => o.acao === 'exportar' && (o.modulo === 'vendas' || o.modulo === 'transacoes'))).toHaveLength(2);
  });
});

describe('permissões por ação (seção 21)', () => {
  it('coordenação consulta, mas não exporta, não decide, não cancela e não vê conciliação', async () => {
    await expect(obterCentralFinanceira(CARLA, ANO, AGORA)).resolves.toBeTruthy();
    await expect(listarVendas(CARLA, { ...ANO, criterio: 'contratacao' }, AGORA)).resolves.toBeTruthy();
    await semPermissao(decidirReembolso(CARLA, idPagamentoDemo(15, 1), { aprovar: true, valorCentavos: null, justificativa: 'Teste de permissão' }, AGORA));
    await semPermissao(obterConciliacao(CARLA, null, AGORA));
    await semPermissao(obterConsolidado(CARLA, ANO, AGORA));
  });

  it('financeiro registra pedido, mas a decisão e o ajuste ficam com quem tem a permissão', async () => {
    await semPermissao(decidirReembolso(FINANCEIRO, idPagamentoDemo(15, 1), { aprovar: true, valorCentavos: null, justificativa: 'Teste de permissão' }, AGORA));
    await semPermissao(registrarAjuste(FINANCEIRO, { vendaId: idPagamentoDemo(6, 1), valorCentavos: 50, sentido: 'debito', motivo: 'Teste de permissão' }, AGORA));
    await expect(obterConciliacao(FINANCEIRO, null, AGORA)).resolves.toBeTruthy();
    await expect(obterConsolidado(MASTER, ANO, AGORA)).resolves.toMatchObject({ invalidas: 0 });
  });
});

describe('reembolsos (seção 14)', () => {
  it('aprovação parcial muda a venda, guarda histórico e não devolve nada', async () => {
    const id = idPagamentoDemo(15, 1);
    await expect(decidirReembolso(MASTER, id, { aprovar: true, valorCentavos: 5000, justificativa: 'curta' }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    await expect(decidirReembolso(MASTER, id, { aprovar: true, valorCentavos: 13000, justificativa: 'Valor acima do pago' }, AGORA)).rejects.toThrow(/entre R\$ 0,01 e R\$\s120,00/);
    await decidirReembolso(MASTER, id, { aprovar: true, valorCentavos: 5000, justificativa: 'Devolução proporcional combinada com a pessoa' }, AGORA);
    const f = await obterVenda(MASTER, id, AGORA);
    expect(f?.venda.estado).toBe('reembolsado_parcial');
    expect(f?.venda.reembolsadoCentavos).toBe(5000);
    expect(f?.venda.valorPagoCentavos).toBe(12000);
    expect(f?.venda.pagamento?.reembolso).toMatchObject({ situacao: 'aprovado', valorAprovadoCentavos: 5000, decididoPor: 'Operação FloxHub' });
    expect(f?.historico.map((h) => h.acao)).toEqual(expect.arrayContaining(['reembolso_solicitado', 'reembolso_aprovado']));
    expect(f?.transacoes.find((t) => t.tipo === 'reembolso')?.situacao).toMatch(/simulação/);
    await expect(decidirReembolso(MASTER, id, { aprovar: false, valorCentavos: null, justificativa: 'Tentativa de decidir de novo' }, AGORA)).rejects.toThrow(/já foi decidido/);
    const operacoes = await repositorios.administracao.listarOperacoes();
    expect(operacoes.some((o) => o.modulo === 'reembolsos' && o.acao === 'aprovar')).toBe(true);
  });

  it('aprovação integral e pedido da equipe, limitado ao valor elegível', async () => {
    await decidirReembolso(MASTER, idPagamentoDemo(15, 1), { aprovar: true, valorCentavos: null, justificativa: 'Contratação por engano confirmada' }, AGORA);
    expect((await obterVenda(MASTER, idPagamentoDemo(15, 1), AGORA))?.venda.estado).toBe('reembolsado_integral');
    const maria = idPagamentoDemo(0, 2);
    // Maria tem o plano anual (R$ 1.440,00): acima disso não é elegível.
    await expect(solicitarReembolsoEquipe(FINANCEIRO, maria, 200000, 'Pedido feito por telefone', AGORA)).rejects.toThrow(/entre R\$ 0,01/);
    await solicitarReembolsoEquipe(FINANCEIRO, maria, 3000, 'Pedido feito pelo atendimento', AGORA);
    const f = await obterVenda(MASTER, maria, AGORA);
    expect(f?.venda.pagamento?.reembolso).toMatchObject({ situacao: 'em_analise', origem: 'equipe', valorSolicitadoCentavos: 3000 });
    expect(f?.venda.estado).toBe('confirmado');
  });

  it('contestação aberta bloqueia o reembolso do mesmo valor', async () => {
    const f = await obterVenda(MASTER, idPagamentoDemo(7, 1), AGORA);
    expect(f?.venda.estado).toBe('em_contestacao');
    expect(f?.elegivelReembolsoCentavos).toBe(0);
  });
});

describe('cobranças e conciliação (seções 9, 13 e 19)', () => {
  it('cancela cobrança em aberto com justificativa; confirmada não se cancela', async () => {
    // Helena tem contratação pendente; o PIX da semente pode ter vencido no relógio real, então abre outro.
    const helena = assinantes[10]?.id ?? '';
    const aberta = await iniciarPagamento({ assinanteId: helena, planoId: IDS.planoTrimestral, operacao: 'contratacao', metodo: 'pix', parcelas: 1, chaveIdempotencia: 'p12-cancelar' });
    expect(aberta.situacao).toBe('aguardando');
    const id = aberta.id;
    await semPermissao(cancelarCobranca(CARLA, id, 'Teste de permissão'));
    await cancelarCobranca(MASTER, id, 'A pessoa pediu para gerar outro código');
    const f = await obterVenda(MASTER, aberta.vendaId ?? id, new Date());
    expect(f?.venda.cobrancas.find((c) => c.id === id)?.situacao).toBe('cancelado');
    expect(f?.historico.some((h) => h.acao === 'cobranca_cancelada' && h.de === 'aguardando' && h.para === 'cancelado')).toBe(true);
    await expect(cancelarCobranca(MASTER, id, 'Cancelar de novo não pode')).rejects.toThrow(/em aberto/);
    await expect(cancelarCobranca(MASTER, idPagamentoDemo(0, 2), 'Confirmado não se cancela')).rejects.toThrow(/reembolso/);
  });

  it('mostra as três diferenças da demonstração; o ajuste concilia sem editar o original', async () => {
    const { contagem, linhas } = await obterConciliacao(MASTER, null, AGORA);
    expect(contagem.ausente).toBeGreaterThanOrEqual(1);
    expect(contagem.divergencia).toBeGreaterThanOrEqual(2);
    const luzia = linhas.find((l) => l.vendaId === idPagamentoDemo(6, 1));
    expect(luzia?.situacao).toBe('divergencia');
    expect(luzia?.diferencaCentavos).toBe(-50);
    await registrarAjuste(MASTER, { vendaId: idPagamentoDemo(6, 1), valorCentavos: 50, sentido: 'debito', motivo: 'Tarifa do provedor maior que a estimada' }, AGORA);
    const depois = (await obterConciliacao(MASTER, null, AGORA)).linhas.find((l) => l.vendaId === idPagamentoDemo(6, 1));
    expect(depois?.situacao).toBe('conciliado');
    expect(depois?.motivos.join(' ')).toMatch(/coberta por ajuste/);
    expect(depois?.venda.valorPagoCentavos).toBe(30000);
  });
});

describe('cupons (seção 17)', () => {
  it('ativar exige compatibilidade; ativo não se edita; código é único', async () => {
    await expect(alterarStatusCupom(MASTER, 'cupom-anual70', 'ativo', AGORA)).rejects.toThrow(/não cobre a regra financeira/);
    await alterarStatusCupom(MASTER, 'cupom-boasvindas10', 'ativo', AGORA);
    const { cupons } = await listarCupons(MASTER);
    const ativo = cupons.find((c) => c.cupom.id === 'cupom-boasvindas10')?.cupom;
    expect(ativo?.status).toBe('ativo');
    await expect(salvarCupom(MASTER, { ...(ativo as NonNullable<typeof ativo>), descricao: 'Mudança direta em cupom ativo' }, AGORA)).rejects.toThrow(/Pause o cupom/);
    await expect(salvarCupom(MASTER, { ...(ativo as NonNullable<typeof ativo>), id: 'cupom-novo', status: 'rascunho', versao: 0 }, AGORA)).rejects.toThrow(/Já existe um cupom com este código/);
    await semPermissao(alterarStatusCupom(CARLA, 'cupom-retorno20', 'ativo', AGORA));
  });
});

describe('relatórios financeiros (seção 18)', () => {
  it('os 12 relatórios geram com aviso gerencial e respeitam a negação individual', async () => {
    const financeiros = (Object.keys(RELATORIOS) as TipoRelatorio[]).filter((t) => RELATORIOS[t].grupo === 'financeiro');
    expect(financeiros).toHaveLength(12);
    for (const t of financeiros) {
      const r = await gerarRelatorio(MASTER, t, { periodo: { chave: 'personalizado', ...ANO } }, AGORA);
      expect(r.aviso, t).toMatch(/Não é documento contábil nem fiscal/);
      expect(r.colunas.length, t).toBeGreaterThan(1);
    }
    await semPermissao(gerarRelatorio(CARLA, 'fin_vendas_periodo', { periodo: { chave: 'personalizado', ...ANO } }, AGORA));
  });
});
