/**
 * PROMPT 13 · Split sobre os dados da demonstração: cada indicador igual à lista que ele abre,
 * carteiras calculadas só dos lançamentos, escopo de cada operador, saque simulado idempotente,
 * exportação registrada, versões da regra sem retroatividade, beneficiários, provedor sem
 * credenciais e relatórios do split.
 */
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { repositorios } from '@/adapters';
import { administradores, assinantes, funcoes, IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { ErroEditorial } from '@/types/erros';
import { iniciarPagamento, pagarComCartao } from './comercial';
import type { Operador } from './gestao';
import { gerarRelatorio, RELATORIOS, type TipoRelatorio } from './relatorios';
import {
  alterarBeneficiario,
  beneficiarioProprio,
  carteirasVisiveis,
  criarRegra,
  exportarExtrato,
  listarDistribuicoes,
  listarExtrato,
  listarRegras,
  listarSaques,
  obterBeneficiario,
  obterCarteira,
  obterConciliacaoSplit,
  obterDistribuicaoVenda,
  obterGateway,
  obterPainelSplit,
  obterRecebimentosFuturos,
  obterSaque,
  prepararSaque,
  regraParaSimular,
  salvarGateway,
  simular,
  solicitarSaque,
  type FiltroDistribuicao,
} from './split';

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
const MARIA_VENDA = '50000000-0000-4000-8000-000000000002';
const semPermissao = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'sem_permissao' });
const soma = (l: number[]) => l.reduce((t, x) => t + x, 0);

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

/** Lê o link do indicador como a tela de destino lê a URL. */
const parametros = (para: string) => new URLSearchParams(para.split('?')[1] ?? '');
const filtroDistribuicao = (para: string): FiltroDistribuicao => {
  const q = parametros(para);
  return { de: q.get('de'), ate: q.get('ate'), situacao: (q.get('situacao') as FiltroDistribuicao['situacao']) || null, confirmadas: q.get('confirmadas') === '1', comAjuste: q.get('comAjuste') === '1' };
};

describe('indicadores do split iguais às listas que abrem (seções 13 e 14)', () => {
  it.each([
    ['FloxHub', MASTER, 'floxhub'],
    ['365', FINANCEIRO, 'casa365'],
  ] as const)('painel %s', async (_nome, op, b) => {
    const painel = await obterPainelSplit(op, b, ANO, AGORA);
    const ind = (chave: string) => {
      const i = painel.indicadores.find((x) => x.chave === chave);
      if (!i) throw new Error(`indicador ${chave} ausente`);
      return i;
    };
    const vendas = await listarDistribuicoes(op, filtroDistribuicao(ind('vendas').para), AGORA);
    expect(ind('vendas').valor).toBe(vendas.length);
    expect(ind('vendas').valor).toBeGreaterThan(0);
    expect(ind('bruto').valor).toBe(soma((await listarDistribuicoes(op, filtroDistribuicao(ind('bruto').para), AGORA)).map((d) => d.valorBrutoCentavos)));
    const confirmado = await listarDistribuicoes(op, filtroDistribuicao(ind('confirmado').para), AGORA);
    expect(ind('confirmado').valor).toBe(soma(confirmado.map((d) => (b === 'floxhub' ? d.floxhubBrutoCentavos : d.casa365BrutoCentavos))));
    expect(ind('contratada').valor).toBe(soma((await listarDistribuicoes(op, filtroDistribuicao(ind('contratada').para), AGORA)).map((d) => d.floxhubBrutoCentavos)));
    expect(ind('ajustes').valor).toBe((await listarDistribuicoes(op, filtroDistribuicao(ind('ajustes').para), AGORA)).length);
    expect(ind('divergencias').valor).toBe((await obterConciliacaoSplit(op, 'divergencia', AGORA)).linhas.length);

    const carteira = await obterCarteira(op, b, AGORA);
    expect(ind('disponivel').valor).toBe(carteira.carteira.disponivelCentavos);
    expect(ind('a_receber').valor).toBe((await obterRecebimentosFuturos(op, b, AGORA)).liquidoCentavos);
    const extrato = await listarExtrato(op, b, { tipo: parametros(ind('tarifas').para).get('tipo') as 'tarifa' }, AGORA);
    expect(ind('tarifas').valor).toBe(soma(extrato.filter((l) => l.status !== 'cancelado').map((l) => l.tarifaCentavos)));
    const concluidos = await listarSaques(op, { beneficiario: b, situacao: 'concluido' }, AGORA);
    expect(ind('transferido').valor).toBe(soma(concluidos.map((s) => s.valorCentavos)));
    expect(ind('saques').valor).toBe((await listarSaques(op, { beneficiario: b }, AGORA)).length);
  });

  it('quem não abre a carteira não vê indicadores de carteira', async () => {
    const painel = await obterPainelSplit(CARLA, 'casa365', ANO, AGORA);
    expect(painel.carteira).toBeNull();
    expect(painel.indicadores.map((i) => i.chave)).not.toContain('disponivel');
    expect(painel.carteiras).toEqual([]);
  });

  it('o painel da FloxHub para o ADM Master traz as duas carteiras', async () => {
    const painel = await obterPainelSplit(MASTER, 'floxhub', ANO, AGORA);
    expect(painel.carteiras.map((c) => c.beneficiario)).toEqual(['floxhub', 'casa365']);
  });
});

describe('carteiras calculadas dos lançamentos (seções 15 e 16)', () => {
  it('saldo disponível nunca fica negativo e confere com o extrato e a conciliação', async () => {
    const conferencia = await obterConciliacaoSplit(MASTER, null, AGORA);
    expect(conferencia.carteiras).toHaveLength(2);
    for (const b of ['floxhub', 'casa365'] as const) {
      const { carteira } = await obterCarteira(MASTER, b, AGORA);
      const extrato = await listarExtrato(MASTER, b, {}, AGORA);
      const saldos = extrato.filter((l) => l.afetaSaldo).map((l) => l.saldoCentavos ?? 0);
      expect(Math.min(...saldos)).toBeGreaterThanOrEqual(0);
      // O extrato vem do mais recente para o mais antigo: o primeiro saldo é o atual.
      expect(carteira.disponivelCentavos).toBe(saldos[0]);
      expect(carteira.disponivelCentavos).toBeGreaterThan(0);
      expect(extrato.every((l) => l.beneficiario === b)).toBe(true);
      expect(conferencia.carteiras.find((c) => c.beneficiario === b)?.confere).toBe(true);
    }
  });

  it('a ficha da venda mostra a distribuição pela regra guardada nela', async () => {
    const ficha = await obterDistribuicaoVenda(MASTER, MARIA_VENDA, AGORA);
    expect(ficha).not.toBeNull();
    const d = ficha?.distribuicao;
    expect(d?.regra.versao).toBe('demonstracao-1');
    expect((d?.floxhubBrutoCentavos ?? 0) + (d?.casa365BrutoCentavos ?? 0)).toBe(d?.valorBrutoCentavos);
    expect(d?.floxhubBrutoCentavos).toBe(4500 * (d?.meses ?? 0));
  });
});

describe('contas administrativas fora das vendas (acesso unificado)', () => {
  it('nenhuma distribuição pertence a conta administrativa ou ADM Master', async () => {
    const assinantesIds = new Set(assinantes.map((a) => a.id));
    const usuariosEquipe = new Set<string>([IDS.usuarioAdminDemo, IDS.usuarioMasterDemo]);
    const distribuicoes = await listarDistribuicoes(MASTER, {}, AGORA);
    expect(distribuicoes.length).toBeGreaterThan(0);
    expect(distribuicoes.every((d) => assinantesIds.has(d.assinanteId))).toBe(true);
    expect(assinantes.filter((a) => usuariosEquipe.has(a.usuarioId))).toEqual([]);
  });
});

describe('escopo de cada operador (seção 24)', () => {
  it('cada um vê só a própria carteira; o ADM Master consulta as duas', async () => {
    expect(beneficiarioProprio(MASTER)).toBe('floxhub');
    expect(beneficiarioProprio(FINANCEIRO)).toBe('casa365');
    expect(beneficiarioProprio(CARLA)).toBeNull();
    expect(carteirasVisiveis(MASTER)).toEqual(['floxhub', 'casa365']);
    expect(carteirasVisiveis(FINANCEIRO)).toEqual(['casa365']);
    await semPermissao(obterCarteira(FINANCEIRO, 'floxhub', AGORA));
    await semPermissao(listarExtrato(FINANCEIRO, 'floxhub', {}, AGORA));
    await semPermissao(obterRecebimentosFuturos(FINANCEIRO, 'floxhub', AGORA));
    await semPermissao(obterSaque(FINANCEIRO, 'saque-demo-1', AGORA));
    await semPermissao(listarSaques(FINANCEIRO, { beneficiario: null }, AGORA));
    expect((await listarSaques(FINANCEIRO, { beneficiario: 'casa365' }, AGORA)).every((s) => s.beneficiarioId === 'casa365')).toBe(true);
  });

  it('Coordenação acompanha a distribuição, mas não abre carteira, não saca e não vê o painel da FloxHub', async () => {
    expect((await listarDistribuicoes(CARLA, {}, AGORA)).length).toBeGreaterThan(0);
    await semPermissao(obterCarteira(CARLA, 'casa365', AGORA));
    await semPermissao(prepararSaque(CARLA, AGORA));
    await semPermissao(obterPainelSplit(CARLA, 'floxhub', ANO, AGORA));
    await semPermissao(listarRegras(CARLA, AGORA));
    await semPermissao(listarRegras(FINANCEIRO, AGORA));
  });

  it('ninguém pede saque da carteira da outra empresa', async () => {
    await semPermissao(solicitarSaque(FINANCEIRO, { beneficiario: 'floxhub', valorCentavos: 5000, chave: 'fin-flox' }, AGORA));
    await semPermissao(solicitarSaque(MASTER, { beneficiario: 'casa365', valorCentavos: 5000, chave: 'master-365' }, AGORA));
    expect(await repositorios.split.listarSaques()).toHaveLength(3);
  });
});

describe('saques simulados (seções 18 e 19)', () => {
  it('pedido válido reduz o saldo, é idempotente, é registrado e conclui no prazo', async () => {
    const antes = (await obterCarteira(FINANCEIRO, 'casa365', AGORA)).carteira;
    const preparo = await prepararSaque(FINANCEIRO, AGORA);
    expect(preparo.beneficiario.id).toBe('casa365');
    expect(preparo.disponivelCentavos).toBe(antes.disponivelCentavos);
    const s1 = await solicitarSaque(FINANCEIRO, { beneficiario: 'casa365', valorCentavos: 10000, chave: 'duplo-clique' }, AGORA);
    const s2 = await solicitarSaque(FINANCEIRO, { beneficiario: 'casa365', valorCentavos: 10000, chave: 'duplo-clique' }, AGORA);
    expect(s2.id).toBe(s1.id);
    expect(s1.situacao).toBe('em_processamento');
    expect(await repositorios.split.listarSaques()).toHaveLength(4);
    const depois = (await obterCarteira(FINANCEIRO, 'casa365', AGORA)).carteira;
    expect(depois.disponivelCentavos).toBe(antes.disponivelCentavos - 10000);
    expect(depois.emProcessamentoCentavos).toBe(10000);
    const operacoes = await repositorios.administracao.listarOperacoes();
    expect(operacoes.filter((o) => o.modulo === 'saques' && o.acao === 'criar')).toHaveLength(1);
    const historico = await repositorios.split.listarHistorico();
    expect(historico.filter((h) => h.acao === 'saque_solicitado')).toHaveLength(1);
    const concluido = await obterSaque(FINANCEIRO, s1.id, new Date('2026-12-07T15:00:00.000Z'));
    expect(concluido?.situacao).toBe('concluido');
    expect((await obterCarteira(FINANCEIRO, 'casa365', new Date('2026-12-07T15:00:00.000Z'))).carteira.transferidoCentavos).toBe(antes.transferidoCentavos + 10000);
  });

  it('valor acima do saldo ou abaixo do mínimo é recusado com mensagem clara e nada é gravado', async () => {
    const { disponivelCentavos } = await prepararSaque(MASTER, AGORA);
    await expect(solicitarSaque(MASTER, { beneficiario: 'floxhub', valorCentavos: disponivelCentavos + 1, chave: 'acima' }, AGORA)).rejects.toThrow('maior que o saldo disponível');
    await expect(solicitarSaque(MASTER, { beneficiario: 'floxhub', valorCentavos: 500, chave: 'abaixo' }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    expect(await repositorios.split.listarSaques()).toHaveLength(3);
  });
});

describe('extrato exportado (seção 16)', () => {
  it('exige exportar carteira, usa só as colunas escolhidas e fica registrado', async () => {
    const r = await exportarExtrato(FINANCEIRO, 'casa365', {}, ['data', 'tipo', 'entrada', 'saldo'], 'todos os lançamentos', AGORA);
    const [cabecalho] = r.conteudo.split(/\r?\n/);
    expect(cabecalho).toBe('\ufeff"Data";"Tipo";"Entrada";"Saldo disponível"');
    const operacoes = await repositorios.administracao.listarOperacoes();
    expect(operacoes.filter((o) => o.modulo === 'carteira' && o.acao === 'exportar')).toHaveLength(1);
    await semPermissao(exportarExtrato(FINANCEIRO, 'floxhub', {}, ['data'], 'teste', AGORA));
    await semPermissao(exportarExtrato(CARLA, 'casa365', {}, ['data'], 'teste', AGORA));
    await expect(exportarExtrato(FINANCEIRO, 'casa365', {}, [], 'teste', AGORA)).rejects.toMatchObject({ motivo: 'dados_invalidos' });
  });
});

describe('versões da regra de split (seção 3)', () => {
  const nova = { versao: 'reajuste-teste', valorMesFloxhubCentavos: 5000, vigenteDesde: '2026-12-10', tarifas: { modalidade: 'unica' as const, responsavel: 'casa365' as const, rateioFloxhubBp: 5000, porForma: { pix: 'a_definir' as const, cartao: 'a_definir' as const }, porTipo: {} }, observacao: 'Reajuste de demonstração para os testes' };

  it('só o ADM Master cria, nunca com data retroativa, e a criação fica registrada', async () => {
    await semPermissao(criarRegra(FINANCEIRO, nova, AGORA));
    await semPermissao(criarRegra(CARLA, nova, AGORA));
    await expect(criarRegra(MASTER, { ...nova, vigenteDesde: '2026-12-01' }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    const criada = await criarRegra(MASTER, nova, AGORA);
    expect(criada.vigenteAte).toBeNull();
    const regras = await listarRegras(MASTER, AGORA);
    expect(regras.map((r) => [r.versao, r.situacao, r.vigenteAte])).toEqual([
      ['reajuste-teste', 'programada', null],
      ['demonstracao-1', 'vigente', '2026-12-09'],
    ]);
    expect((await regraParaSimular(FINANCEIRO, AGORA)).versao).toBe('demonstracao-1');
    expect((await regraParaSimular(FINANCEIRO, new Date('2026-12-10T15:00:00.000Z'))).versao).toBe('reajuste-teste');
    expect((await repositorios.administracao.listarOperacoes()).filter((o) => o.modulo === 'split' && o.acao === 'criar')).toHaveLength(1);
  });

  it('vendas antigas mantêm a versão delas e a venda nova guarda a versão vigente no dia', async () => {
    const antes = await obterDistribuicaoVenda(MASTER, MARIA_VENDA, AGORA);
    await criarRegra(MASTER, nova, AGORA);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-11T15:00:00.000Z'));
    const p = await iniciarPagamento({ assinanteId: '11000000-0000-4000-8000-000000000002', planoId: IDS.planoTrimestral, operacao: 'renovacao', metodo: 'cartao', parcelas: 1, chaveIdempotencia: 'p13-regra-nova' });
    expect(p.condicoes.regraFinanceiraVersao).toBe('reajuste-teste');
    await pagarComCartao('11000000-0000-4000-8000-000000000002', p.id, 'aprovado');
    const agora = new Date('2026-12-11T16:00:00.000Z');
    const novaVenda = await obterDistribuicaoVenda(MASTER, p.vendaId ?? p.id, agora);
    expect(novaVenda?.distribuicao.regra.versao).toBe('reajuste-teste');
    expect(novaVenda?.distribuicao.floxhubBrutoCentavos).toBe(5000 * 3);
    const depois = await obterDistribuicaoVenda(MASTER, MARIA_VENDA, agora);
    expect(depois?.distribuicao.regra.versao).toBe(antes?.distribuicao.regra.versao);
    expect(depois?.distribuicao.floxhubBrutoCentavos).toBe(antes?.distribuicao.floxhubBrutoCentavos);
  });
});

describe('simulador não grava nada (seção 12)', () => {
  it('simular não cria venda, lançamento, saque nem registro', async () => {
    const antes = { vendas: (await listarDistribuicoes(FINANCEIRO, {}, AGORA)).length, operacoes: (await repositorios.administracao.listarOperacoes()).length, historico: (await repositorios.split.listarHistorico()).length };
    const regra = await regraParaSimular(FINANCEIRO, AGORA);
    const r = simular(FINANCEIRO, { valorCentavos: 30000, meses: 3, metodo: 'pix', parcelas: 1, descontoCentavos: 0, tarifa: null, responsabilidade: regra.tarifas, valorMesFloxhubCentavos: regra.valorMesFloxhubCentavos, hoje: '2026-12-05' });
    expect(r.parcelas[0]?.floxhubCentavos).toBe(13500);
    expect({ vendas: (await listarDistribuicoes(FINANCEIRO, {}, AGORA)).length, operacoes: (await repositorios.administracao.listarOperacoes()).length, historico: (await repositorios.split.listarHistorico()).length }).toEqual(antes);
    expect(() => simular(null, { valorCentavos: 1, meses: 1, metodo: 'pix', parcelas: 1, descontoCentavos: 0, tarifa: null, responsabilidade: regra.tarifas, valorMesFloxhubCentavos: 4500, hoje: '2026-12-05' })).toThrow();
  });
});

describe('beneficiários e provedor (seções 5, 6 e 23)', () => {
  it('alteração cadastral só pelo ADM Master, com motivo, e registrada no histórico', async () => {
    const atual = (await repositorios.split.listarBeneficiarios()).find((x) => x.id === 'casa365');
    if (!atual) throw new Error('beneficiário ausente');
    const mudanca = { nomeFantasia: '365 (nome de teste)', contatoEmail: atual.contatoEmail, contatoTelefone: atual.contatoTelefone, statusCadastral: atual.statusCadastral };
    await semPermissao(alterarBeneficiario(FINANCEIRO, 'casa365', mudanca, 'Atualização de teste', AGORA));
    await expect(alterarBeneficiario(MASTER, 'casa365', mudanca, 'curto', AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    await expect(alterarBeneficiario(MASTER, 'casa365', { ...mudanca, nomeFantasia: atual.nomeFantasia }, 'Nenhuma mudança de fato', AGORA)).rejects.toThrow('Nada foi alterado');
    const b = await alterarBeneficiario(MASTER, 'casa365', mudanca, 'Atualização cadastral de demonstração', AGORA);
    expect(b.nomeFantasia).toBe('365 (nome de teste)');
    expect((await repositorios.split.listarHistorico()).some((h) => h.alvoId === 'casa365')).toBe(true);
    const ficha = await obterBeneficiario(MASTER, 'casa365', AGORA);
    expect(JSON.stringify(ficha)).not.toMatch(/senha|token|segredo/i);
  });

  it('provedor: só registra a verificação, sem campos de credencial', async () => {
    await semPermissao(obterGateway(FINANCEIRO));
    const { config } = await obterGateway(MASTER);
    expect(Object.keys(config).join(' ')).not.toMatch(/chave|token|senha|segredo|secret|api/i);
    await expect(salvarGateway(MASTER, { provedorEmAvaliacao: config.provedorEmAvaliacao, capacidades: config.capacidades }, 'curto', AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    await salvarGateway(MASTER, { provedorEmAvaliacao: config.provedorEmAvaliacao, capacidades: config.capacidades }, 'Verificação de documentação registrada', AGORA);
    expect((await repositorios.administracao.listarOperacoes()).filter((o) => o.modulo === 'integracoes')).toHaveLength(1);
  });
});

describe('relatórios do split (seção 25)', () => {
  const split = (Object.keys(RELATORIOS) as TipoRelatorio[]).filter((t) => RELATORIOS[t].grupo === 'split');

  it('os 10 relatórios geram para o ADM Master com aviso gerencial', async () => {
    expect(split).toHaveLength(10);
    for (const t of split) {
      const r = await gerarRelatorio(MASTER, t, { periodo: { chave: 'personalizado', ...ANO } }, AGORA);
      expect(r.aviso, t).toMatch(/Não é documento contábil nem fiscal/);
      expect(r.colunas.length, t).toBeGreaterThan(1);
    }
  });

  it('a equipe financeira do 365 vê só a própria empresa nos extratos e saques', async () => {
    for (const t of ['spl_extratos', 'spl_saques', 'spl_recebimentos'] as const) {
      const r = await gerarRelatorio(FINANCEIRO, t, { periodo: { chave: 'personalizado', ...ANO } }, AGORA);
      expect(r.linhas.length, t).toBeGreaterThan(0);
      expect(r.linhas.every((l) => l.celulas.empresa === '365 Todo Santo Dia'), t).toBe(true);
    }
  });

  it('Coordenação, com relatórios negados, não gera relatórios do split', async () => {
    await semPermissao(gerarRelatorio(CARLA, 'spl_distribuicao', { periodo: { chave: 'personalizado', ...ANO } }, AGORA));
  });
});
