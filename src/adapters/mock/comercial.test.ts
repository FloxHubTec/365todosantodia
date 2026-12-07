import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VALIDADE_PIX_MINUTOS } from '@/config/comercial';
import { IDS, assinantes, pagamentos as pagamentosSemente } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import type { NovoPagamento } from '../contratos';
import { simularAssinatura } from './demonstracao';
import { repositoriosMock } from './index';

const MARIA = IDS.assinanteDemo;
const OUTRA = assinantes.find((a) => a.id !== MARIA)?.id ?? '';
const repo = repositoriosMock;
let chave = 0;
const pedido = (extra: Partial<NovoPagamento> = {}): NovoPagamento => ({
  assinanteId: MARIA,
  planoId: IDS.planoMensal,
  operacao: 'contratacao',
  metodo: 'pix',
  parcelas: 1,
  chaveIdempotencia: `teste-${(chave += 1)}`,
  ...extra,
});
const atual = () => repo.assinaturas.obterAtual(MARIA);

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('contratação demonstrativa', () => {
  it('iniciar não libera acesso: a assinatura fica aguardando o pagamento (seção 16)', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    const p = await repo.pagamentos.iniciar(pedido());
    expect(p).toMatchObject({ situacao: 'aguardando', metodo: 'pix', valorCentavos: 12000 });
    expect(p.codigo).toMatch(/^DEMO-/);
    expect(new Date(p.expiraEm ?? '').getTime() - new Date(p.criadoEm).getTime()).toBe(VALIDADE_PIX_MINUTOS * 60_000);
    expect((await atual())?.situacao).toBe('pendente');
  });

  it('toques repetidos não duplicam: mesma chave ou cobrança igual em aberto devolvem o mesmo pagamento', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    const primeiro = await repo.pagamentos.iniciar(pedido({ chaveIdempotencia: 'mesma' }));
    const repetido = await repo.pagamentos.iniciar(pedido({ chaveIdempotencia: 'mesma' }));
    const reaberto = await repo.pagamentos.iniciar(pedido({ chaveIdempotencia: 'outra-pagina' }));
    expect(repetido.id).toBe(primeiro.id);
    expect(reaberto.id).toBe(primeiro.id);
    const emAberto = (await repo.pagamentos.listar(MARIA)).filter((p) => p.situacao === 'aguardando');
    expect(emAberto).toHaveLength(1);
  });

  it('confirmação simulada do PIX ativa a assinatura com as condições contratadas e registra o histórico', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    const p = await repo.pagamentos.iniciar(pedido());
    const confirmado = await repo.pagamentos.simularRetornoPix(MARIA, p.id, 'confirmado');
    expect(confirmado.situacao).toBe('confirmado');
    expect(confirmado.confirmadoEm).not.toBeNull();
    const a = await atual();
    expect(a).toMatchObject({ situacao: 'ativa', planoId: IDS.planoMensal, recorrente: false });
    expect(a?.condicoes?.planoVersao).toBe(1);
    const eventos = await repo.assinaturas.listarEventos(MARIA);
    expect(eventos[0]).toMatchObject({ tipo: 'contratacao', pagamentoId: p.id });
  });

  it('cartão recusado não libera acesso; falha de comunicação não cobra e permite tentar de novo', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    const p = await repo.pagamentos.iniciar(pedido({ planoId: IDS.planoAnual, metodo: 'cartao', parcelas: 12 }));
    const falha = await repo.pagamentos.pagarComCartao(MARIA, p.id, 'falha');
    expect(falha.resultado).toBe('falha');
    expect(falha.pagamento.situacao).toBe('aguardando');
    const recusa = await repo.pagamentos.pagarComCartao(MARIA, p.id, 'recusado');
    expect(recusa.pagamento).toMatchObject({ situacao: 'recusado', cartaoFinal: '0002' });
    expect((await atual())?.situacao).toBe('pendente');
    // Pagamento já encerrado não é processado de novo.
    expect((await repo.pagamentos.pagarComCartao(MARIA, p.id, 'aprovado')).pagamento.situacao).toBe('recusado');
  });

  it('PIX vencido deixa de valer na leitura e não pode mais ser confirmado', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    const p = await repo.pagamentos.iniciar(pedido());
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(Date.now() + (VALIDADE_PIX_MINUTOS + 1) * 60_000));
    expect((await repo.pagamentos.obter(MARIA, p.id))?.situacao).toBe('expirado');
    expect((await repo.pagamentos.simularRetornoPix(MARIA, p.id, 'confirmado')).situacao).toBe('expirado');
    expect((await atual())?.situacao).toBe('pendente');
  });

  it('a tela não escolhe a operação: pedido incoerente com a assinatura é recusado', async () => {
    await simularAssinatura(MARIA, 'ativa');
    await expect(repo.pagamentos.iniciar(pedido({ planoId: IDS.planoAnual, operacao: 'contratacao' }))).rejects.toMatchObject({ motivo: 'dados_invalidos' });
    await expect(repo.pagamentos.iniciar(pedido({ planoId: IDS.planoAnual, metodo: 'pix', parcelas: 3, operacao: 'renovacao' }))).rejects.toMatchObject({ motivo: 'dados_invalidos' });
  });
});

describe('gerenciamento da assinatura', () => {
  it('renovação antecipada soma ao vencimento e preserva o número', async () => {
    await simularAssinatura(MARIA, 'ativa');
    const antes = await atual();
    const numero = (await repo.assinantes.obter(MARIA))?.assinante.numeroPublico;
    const p = await repo.pagamentos.iniciar(pedido({ planoId: IDS.planoAnual, operacao: 'renovacao' }));
    await repo.pagamentos.simularRetornoPix(MARIA, p.id, 'confirmado');
    const depois = await atual();
    expect(depois?.inicio).toBe(antes?.inicio);
    expect(new Date(depois?.vencimento ?? '').getTime()).toBeGreaterThan(new Date(antes?.vencimento ?? '').getTime());
    expect((await repo.assinantes.obter(MARIA))?.assinante.numeroPublico).toBe(numero);
  });

  it('troca de plano fica programada para o fim do período, sem cobrança proporcional', async () => {
    await simularAssinatura(MARIA, 'ativa');
    const antes = await atual();
    const p = await repo.pagamentos.iniciar(pedido({ planoId: IDS.planoTrimestral, operacao: 'alteracao' }));
    await repo.pagamentos.simularRetornoPix(MARIA, p.id, 'confirmado');
    const depois = await atual();
    expect(depois?.planoId).toBe(IDS.planoAnual);
    expect(depois?.mudancaProgramada).toMatchObject({ planoId: IDS.planoTrimestral, aPartirDe: antes?.vencimento, pagamentoId: p.id });
    expect(p.valorCentavos).toBe(depois?.mudancaProgramada?.condicoes.valorCentavos);
    expect((await repo.assinaturas.listarEventos(MARIA))[0]?.tipo).toBe('alteracao_programada');
  });

  it('reativação de assinatura expirada mantém o número e marca a data', async () => {
    await simularAssinatura(MARIA, 'expirada');
    const numero = (await repo.assinantes.obter(MARIA))?.assinante.numeroPublico;
    const p = await repo.pagamentos.iniciar(pedido({ planoId: IDS.planoAnual, operacao: 'reativacao' }));
    await repo.pagamentos.simularRetornoPix(MARIA, p.id, 'confirmado');
    const a = await atual();
    expect(a).toMatchObject({ situacao: 'ativa', planoId: IDS.planoAnual });
    expect(a?.reativadaEm).not.toBeNull();
    expect((await repo.assinantes.obter(MARIA))?.assinante.numeroPublico).toBe(numero);
  });

  it('cancelar mantém o acesso até o vencimento, guarda o motivo opcional e desliga a renovação', async () => {
    await simularAssinatura(MARIA, 'ativa');
    const antes = await atual();
    const cancelada = await repo.assinaturas.cancelar(MARIA, '  Prefiro outro plano ');
    expect(cancelada).toMatchObject({ situacao: 'cancelada', vencimento: antes?.vencimento, recorrente: false });
    expect((await repo.assinaturas.listarEventos(MARIA))[0]).toMatchObject({ tipo: 'cancelamento', motivo: 'Prefiro outro plano' });
    await expect(repo.assinaturas.cancelar(MARIA, null)).rejects.toMatchObject({ motivo: 'dados_invalidos' });
  });

  it('renovação automática só existe em plano recorrente e nunca liga sozinha', async () => {
    await simularAssinatura(MARIA, 'ativa');
    await expect(repo.assinaturas.definirRenovacaoAutomatica(MARIA, true)).rejects.toMatchObject({ motivo: 'dados_invalidos' });
    await simularAssinatura(MARIA, 'sem_assinatura');
    const p = await repo.pagamentos.iniciar(pedido());
    await repo.pagamentos.simularRetornoPix(MARIA, p.id, 'confirmado');
    expect((await atual())?.recorrente).toBe(false);
    expect((await repo.assinaturas.definirRenovacaoAutomatica(MARIA, true)).recorrente).toBe(true);
    expect((await repo.assinaturas.listarEventos(MARIA))[0]?.tipo).toBe('renovacao_automatica_ligada');
  });
});

describe('pagamentos, reembolso e privacidade', () => {
  it('cada pessoa só lê os próprios pagamentos', async () => {
    const daOutra = pagamentosSemente.find((p) => p.assinanteId === OUTRA);
    expect(daOutra).toBeDefined();
    expect(await repo.pagamentos.obter(MARIA, daOutra?.id ?? '')).toBeNull();
    expect((await repo.pagamentos.listar(MARIA)).every((p) => p.assinanteId === MARIA)).toBe(true);
  });

  it('a base demonstrativa tem confirmado, recusado e aguardando, sem número de cartão real', async () => {
    const situacoes = new Set(pagamentosSemente.map((p) => p.situacao));
    for (const s of ['confirmado', 'recusado', 'aguardando'] as const) expect(situacoes.has(s)).toBe(true);
    for (const p of pagamentosSemente) {
      expect(p.cartaoFinal === null || /^000\d$/.test(p.cartaoFinal)).toBe(true);
      expect(JSON.stringify(p)).not.toMatch(/\b\d{13,19}\b/);
      expect(Object.keys(p)).not.toContain('split');
    }
  });

  it('reembolso só para pagamento confirmado, sem aprovação automática', async () => {
    const confirmado = (await repo.pagamentos.listar(MARIA)).find((p) => p.situacao === 'confirmado');
    const recusado = (await repo.pagamentos.listar(MARIA)).find((p) => p.situacao === 'recusado');
    expect(confirmado && recusado).toBeTruthy();
    await expect(repo.pagamentos.solicitarReembolso(MARIA, recusado?.id ?? '', null)).rejects.toMatchObject({ motivo: 'dados_invalidos' });
    const pedidoReembolso = await repo.pagamentos.solicitarReembolso(MARIA, confirmado?.id ?? '', ' ');
    expect(pedidoReembolso.situacao).toBe('confirmado');
    expect(pedidoReembolso.reembolso).toMatchObject({ situacao: 'em_analise', motivo: null });
  });

  it('pedido de exclusão fica registrado e pode ser desfeito, sem apagar nada', async () => {
    expect(await repo.privacidade.obterSolicitacaoExclusao(IDS.usuarioAssinanteDemo)).toBeNull();
    await repo.privacidade.solicitarExclusao(IDS.usuarioAssinanteDemo);
    expect(await repo.privacidade.obterSolicitacaoExclusao(IDS.usuarioAssinanteDemo)).toMatchObject({ situacao: 'registrada' });
    expect(await repo.assinantes.obter(MARIA)).not.toBeNull();
    await repo.privacidade.desistirExclusao(IDS.usuarioAssinanteDemo);
    expect(await repo.privacidade.obterSolicitacaoExclusao(IDS.usuarioAssinanteDemo)).toBeNull();
  });
});
