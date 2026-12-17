/**
 * Regras do PROMPT 09: períodos, CRM, indicadores, renovações, cancelamentos, suporte, planos,
 * engajamento e CSV. Usam a base demonstrativa real, montada pelo adaptador, com data fixa.
 */
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { repositoriosMock } from '@/adapters/mock/index';
import { conteudos, jornadas } from '@/mocks/conteudos';
import { chamadosSemente } from '@/mocks/administracao';
import { IDS, planos } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import type { BaseAdministrativa, Chamado, Plano } from '@/types';
import { correspondeBusca, criteriosDaBusca, criteriosNaBusca, etiquetasCalculadas, filtrarRegistros, ordenarRegistros } from './crm';
import { celulaCsv, gerarCsvTabela } from './csv';
import { listarAtividades, resumirEngajamento, ATIVIDADES, type TipoAtividade } from './engajamento';
import { calcularIndicadores, contarMotivos, listarCancelamentos, resumirRenovacoes, serieSituacoes, type FiltroPainel } from './indicadores';
import { descreverPeriodo, resolverPeriodo, ultimosMeses } from './periodos';
import { alertasDoCatalogo, aplicarVersaoFutura, camposComerciaisAlterados, duplicarPlano, permissaoNecessaria, validarPlano } from './planos';
import { aplicarMudancaChamado, calcularMetricasSuporte, filtrarChamados, formatarDuracaoHoras, TRANSICOES, transicaoPermitida } from './suporte';

const AGORA = new Date('2026-12-07T12:00:00-03:00');
const filtro = (extra: Partial<FiltroPainel> = {}): FiltroPainel => ({ periodo: resolverPeriodo('ano', AGORA), ...extra });
let base: BaseAdministrativa;

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  base = await repositoriosMock.administracao.carregarBase();
});

describe('períodos (seção 9)', () => {
  it('cada opção vira datas civis de Recife, inclusivas', () => {
    expect(resolverPeriodo('hoje', AGORA)).toMatchObject({ de: '2026-12-07', ate: '2026-12-07' });
    expect(resolverPeriodo('7d', AGORA)).toMatchObject({ de: '2026-12-01', ate: '2026-12-07' });
    expect(resolverPeriodo('30d', AGORA)).toMatchObject({ de: '2026-11-08', ate: '2026-12-07' });
    expect(resolverPeriodo('mes', AGORA)).toMatchObject({ de: '2026-12-01', ate: '2026-12-07' });
    expect(resolverPeriodo('mes_anterior', AGORA)).toMatchObject({ de: '2026-11-01', ate: '2026-11-30' });
    expect(resolverPeriodo('trimestre', AGORA)).toMatchObject({ de: '2026-10-01', ate: '2026-12-07' });
    expect(resolverPeriodo('ano', AGORA)).toMatchObject({ de: '2026-01-01', ate: '2026-12-07' });
    expect(resolverPeriodo('personalizado', AGORA, { de: '2026-12-10', ate: '2026-12-01' })).toMatchObject({ de: '2026-12-01', ate: '2026-12-10' });
    expect(descreverPeriodo(resolverPeriodo('7d', AGORA))).toBe('Últimos 7 dias, de 01/12/2026 a 07/12/2026');
    expect(ultimosMeses(3, AGORA).map((m) => m.chave)).toEqual(['2026-10', '2026-11', '2026-12']);
  });
});

describe('indicadores do dashboard (seções 6 a 8)', () => {
  it('todo indicador de pessoas tem o mesmo número da lista que abre', () => {
    for (const i of calcularIndicadores(base, filtro(), AGORA)) {
      if (!i.para?.startsWith('/admin/assinantes')) continue;
      const criterios = criteriosDaBusca(new URL(i.para, 'http://x').searchParams);
      expect(filtrarRegistros(base, criterios, AGORA), i.id).toHaveLength(i.valor);
    }
  });

  it('separa conta, assinatura ativa, vencendo (subconjunto) e sem assinatura sem somar sobreposições', () => {
    const v = Object.fromEntries(calcularIndicadores(base, filtro(), AGORA).map((i) => [i.id, i.valor]));
    expect(v.contas).toBe(base.registros.length);
    expect(v.vencendo).toBeLessThanOrEqual(v.ativas ?? 0);
    expect(v.sem_assinatura).toBeGreaterThanOrEqual(3);
    // As situações não se sobrepõem: somadas, dão o total de contas.
    const rotulos = Object.fromEntries(['ativa', 'em_atraso', 'pendente', 'cancelada', 'expirada', 'suspensa', 'sem_assinatura'].map((s) => [s, s])) as never;
    expect(serieSituacoes(base, filtro(), rotulos, AGORA).reduce((a, p) => a + p.valor, 0)).toBe(v.contas);
  });

  it('contas da equipe nunca entram na base de assinantes (RN-06.6)', () => {
    expect(base.registros.some((r) => r.assinante.usuarioId === IDS.usuarioAdminDemo || r.assinante.usuarioId === IDS.usuarioMasterDemo)).toBe(false);
  });

  it('filtro de situação incoerente zera o indicador sem oferecer lista enganosa', () => {
    const ativas = calcularIndicadores(base, filtro({ situacao: 'cancelada' }), AGORA).find((i) => i.id === 'ativas');
    expect(ativas).toMatchObject({ valor: 0 });
    expect(ativas?.para).toBeUndefined();
  });

  it('eventos respeitam o período; posição não depende dele', () => {
    const hoje = Object.fromEntries(calcularIndicadores(base, filtro({ periodo: resolverPeriodo('hoje', AGORA) }), AGORA).map((i) => [i.id, i.valor]));
    const ano = Object.fromEntries(calcularIndicadores(base, filtro(), AGORA).map((i) => [i.id, i.valor]));
    expect(hoje.ativas).toBe(ano.ativas);
    expect(hoje.renovacoes ?? 0).toBeLessThanOrEqual(ano.renovacoes ?? 0);
  });
});

describe('CRM: busca, filtros e ordenação (seções 11 a 13)', () => {
  const debora = () => base.registros.find((r) => r.assinante.nome === 'Débora Freitas');

  it('busca ignora acento, maiúscula, máscara de telefone e formato do número', () => {
    const r = debora();
    expect(r).toBeDefined();
    if (!r) return;
    expect(correspondeBusca(base, r, '  DEBORA  ')).toBe(true);
    expect(correspondeBusca(base, r, 'freitas')).toBe(true);
    const tel = r.telefone;
    expect(correspondeBusca(base, r, `(${tel.slice(0, 2)}) ${tel.slice(2, 7)}-${tel.slice(7)}`)).toBe(true);
    expect(correspondeBusca(base, r, r.assinante.numeroPublico.replace('-', ' '))).toBe(true);
    expect(correspondeBusca(base, r, r.assinante.numeroPublico.slice(4))).toBe(true);
    expect(correspondeBusca(base, r, 'debora.freitas@')).toBe(true);
    expect(correspondeBusca(base, r, r.assinante.id)).toBe(false);
    expect(correspondeBusca(base, r, r.assinante.id, { permitirIdTecnico: true })).toBe(true);
  });

  it('encontra pela transação relacionada', () => {
    const pagamento = base.pagamentos.find((p) => p.assinanteId === IDS.assinanteDemo);
    const maria = base.registros.find((r) => r.assinante.id === IDS.assinanteDemo);
    if (!pagamento || !maria) throw new Error('semente ausente');
    expect(correspondeBusca(base, maria, pagamento.codigo.toLowerCase())).toBe(true);
  });

  it('filtros se combinam e a URL guarda e recupera os critérios', () => {
    const c = { planoId: IDS.planoMensal, situacao: 'ativa' as const, acesso: 'ultimos_30' as const, comunicacoes: 'aceita' as const, cancelamento: false };
    const lista = filtrarRegistros(base, c, AGORA);
    expect(lista.every((r) => r.assinatura?.planoId === IDS.planoMensal && r.assinatura.situacao === 'ativa' && r.aceitaComunicacoes)).toBe(true);
    expect(criteriosDaBusca(criteriosNaBusca(c))).toEqual(c);
    expect(criteriosDaBusca(new URLSearchParams('situacao=inventada&venceEmDias=12&cadastroDe=ontem'))).toEqual({});
  });

  it('ordena por vencimento deixando quem não tem assinatura no fim', () => {
    const ordenados = ordenarRegistros(base.registros, 'vencimento', 'asc');
    const primeiroSem = ordenados.findIndex((r) => !r.assinatura);
    expect(ordenados.slice(primeiroSem).every((r) => !r.assinatura)).toBe(true);
    const datas = ordenados.slice(0, primeiroSem).map((r) => r.assinatura?.vencimento ?? '');
    expect([...datas].sort()).toEqual(datas);
  });

  it('etiquetas calculadas vêm de regras operacionais', () => {
    const pendente = base.registros.find((r) => r.assinatura?.situacao === 'pendente');
    if (pendente) expect(etiquetasCalculadas(base, pendente, AGORA)).toContain('contratacao_nao_concluida');
    const comChamado = base.registros.find((r) => r.assinante.id === chamadosSemente[0]?.assinanteId);
    if (comChamado) expect(etiquetasCalculadas(base, comChamado, AGORA)).toContain('atendimento_em_andamento');
  });
});

describe('renovações e cancelamentos (seções 24 e 25)', () => {
  it('taxa de renovação mostra numerador e denominador e não existe sem base', () => {
    const { taxa, realizadas } = resumirRenovacoes(base, filtro(), AGORA);
    expect(taxa.numerador).toBe(realizadas.length);
    expect(taxa.denominador).toBeGreaterThanOrEqual(taxa.numerador);
    const vazio = resumirRenovacoes(base, filtro({ periodo: resolverPeriodo('personalizado', AGORA, { de: '2020-01-01', ate: '2020-01-02' }) }), AGORA);
    expect(vazio.taxa).toEqual({ numerador: 0, denominador: 0, valor: null });
  });

  it('motivo não informado nunca vira motivo inferido', () => {
    const linhas = listarCancelamentos(base, filtro({ periodo: resolverPeriodo('personalizado', AGORA, { de: '2025-01-01', ate: '2026-12-31' }) }), AGORA);
    expect(linhas.length).toBeGreaterThan(0);
    const motivos = contarMotivos(linhas);
    expect(motivos.reduce((a, m) => a + m.quantidade, 0)).toBe(linhas.length);
    for (const m of motivos) expect(['Não informado', 'Não estou usando o aplicativo']).toContain(m.motivo);
  });
});

describe('suporte (seções 28 a 30)', () => {
  it('fluxo de estados: análise técnica só pela FloxHub e nada volta a aberto', () => {
    expect(transicaoPermitida('encaminhado_floxhub', 'em_analise_tecnica', false)).toBe(false);
    expect(transicaoPermitida('encaminhado_floxhub', 'em_analise_tecnica', true)).toBe(true);
    expect(transicaoPermitida('resolvido', 'aberto', true)).toBe(false);
    expect(transicaoPermitida('encerrado', 'reaberto', false)).toBe(true);
  });

  it('tempo médio vem dos eventos registrados; sem resolvidos, não há média', () => {
    const periodo = resolverPeriodo('personalizado', AGORA, { de: '2026-01-01', ate: '2026-12-31' });
    const m = calcularMetricasSuporte(chamadosSemente, periodo);
    const resolvidos = chamadosSemente.filter((c) => c.resolvidoEm);
    expect(m.baseTempoMedio).toBe(resolvidos.length);
    const esperado = resolvidos.reduce((a, c) => a + (Date.parse(c.resolvidoEm ?? '') - Date.parse(c.abertoEm)) / 3_600_000, 0) / resolvidos.length;
    expect(m.tempoMedioResolucaoHoras).toBeCloseTo(esperado);
    expect(calcularMetricasSuporte([], periodo).tempoMedioResolucaoHoras).toBeNull();
    expect(formatarDuracaoHoras(28)).toBe('1 dia e 4 horas');
    expect(formatarDuracaoHoras(0.3)).toBe('menos de 1 hora');
  });

  it('a mudança vale no próprio chamado e o histórico só cresce', () => {
    const chamado = chamadosSemente[0];
    if (!chamado) throw new Error('Semente de chamados vazia');
    const situacaoOriginal = chamado.status;
    const para = TRANSICOES[situacaoOriginal].find((s) => transicaoPermitida(situacaoOriginal, s, true));
    if (!para) throw new Error('Nenhuma transição válida na semente');
    const autor = { papel: 'floxhub' as const, id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' };
    const em = '2026-12-07T15:00:00.000Z';
    const novo = aplicarMudancaChamado(chamado, { tipo: 'status', para, autor }, em);
    expect(novo.status).toBe(para);
    expect(novo.id).toBe(chamado.id);
    expect(novo.historico).toHaveLength(chamado.historico.length + 1);
    expect(novo.historico.at(-1)).toMatchObject({ tipo: 'status', statusDe: situacaoOriginal, statusPara: para, em, autor });
    // O chamado recebido não é alterado no lugar.
    expect(chamado.status).toBe(situacaoOriginal);
    // Nada volta a "aberto", como na tela.
    expect(() => aplicarMudancaChamado(chamado, { tipo: 'status', para: 'aberto', autor }, em)).toThrow();
  });

  it('filtra por grupo de situação, responsável e período de resolução', () => {
    const emAndamento = filtrarChamados(chamadosSemente, { grupoStatus: 'em_andamento' });
    expect(emAndamento.every((c: Chamado) => !['resolvido', 'encerrado'].includes(c.status))).toBe(true);
    expect(filtrarChamados(chamadosSemente, { responsavelId: 'sem' }).every((c) => c.responsavel === null)).toBe(true);
  });

  it('filtra por módulo afetado e por administrador que abriu, e classifica o módulo', () => {
    const base = chamadosSemente.map((c, i) =>
      i === 0 ? { ...c, moduloAfetado: 'planos' as const, abertoPor: { id: 'adm-1', nome: 'Carla' } } : i === 1 ? { ...c, moduloAfetado: 'financeiro' as const } : c,
    );
    expect(filtrarChamados(base, { moduloAfetado: 'planos' })).toHaveLength(1);
    expect(filtrarChamados(base, { abertoPorId: 'adm-1' })).toHaveLength(1);
    expect(filtrarChamados(base, { abertoPorId: 'sem' })).toHaveLength(base.filter((c) => !c.abertoPor).length);

    const autor = { papel: 'equipe_365' as const, id: 'adm-1', nome: 'Carla' };
    const primeiro = chamadosSemente[0] as Chamado;
    const alterado = aplicarMudancaChamado(primeiro, { tipo: 'modulo', modulo: 'planos', autor }, '2026-12-07T15:00:00.000Z');
    expect(alterado.moduloAfetado).toBe('planos');
    expect(alterado.historico.at(-1)).toMatchObject({ tipo: 'nota_interna', publica: false });
    expect(() => aplicarMudancaChamado(primeiro, { tipo: 'modulo', modulo: 'planos', autor: { ...autor, papel: 'assinante' } }, '2026-12-07T15:00:00.000Z')).toThrow();
  });
});

describe('planos (seções 18 a 20)', () => {
  const ANUAL = planos.find((p) => p.id === IDS.planoAnual) as Plano;

  it('preço, duração, cobrança, pagamento, parcelas e benefícios mudam a versão; texto não', () => {
    expect(camposComerciaisAlterados(ANUAL, { ...ANUAL, descricao: 'Outra descrição do plano anual.' })).toEqual([]);
    expect(camposComerciaisAlterados(ANUAL, { ...ANUAL, precoCentavos: 150000, beneficios: ['Outro'] })).toEqual(['precoCentavos', 'beneficios']);
    expect(permissaoNecessaria(['precoCentavos', 'beneficios'])).toEqual(['aprovar', 'gerenciar']);
  });

  it('valida em linguagem simples', () => {
    const erros = validarPlano({ ...ANUAL, id: 'novo', nome: 'mensal', precoCentavos: 0, metodos: ['pix'], parcelasMaximas: 3, beneficios: [' '] }, planos);
    expect(erros).toMatchObject({ nome: 'Já existe um plano com esse nome.', precoCentavos: 'Informe um preço maior que zero.', parcelasMaximas: 'Parcelas só existem no cartão.', beneficios: 'Liste ao menos um benefício.' });
    expect(validarPlano({ ...ANUAL, cobranca: 'recorrente' }, planos).parcelasMaximas).toBe('Plano com cobrança recorrente não é parcelado.');
    expect(validarPlano(ANUAL, planos)).toEqual({});
  });

  it('versão futura só entra em vigor na data, guardando a anterior', () => {
    const registro = { atual: ANUAL, futura: { plano: { ...ANUAL, versao: 2, precoCentavos: 150000 }, aPartirDe: '2027-01-01T03:00:00.000Z', alteradaPor: 'Equipe' }, versoes: [] };
    expect(aplicarVersaoFutura(registro, AGORA)).toBe(registro);
    const depois = aplicarVersaoFutura(registro, new Date('2027-01-02T12:00:00Z'));
    expect(depois.atual).toMatchObject({ versao: 2, precoCentavos: 150000 });
    expect(depois.versoes[0]).toMatchObject({ versao: 1, vigenteAte: '2027-01-01T03:00:00.000Z' });
  });

  it('avisa quando um conteúdo só é liberado em planos fora de venda; cópia nasce fora de venda', () => {
    const fora = planos.map((p) => (p.id === IDS.planoAnual ? { ...p, ativo: false } : p));
    const alertas = alertasDoCatalogo(fora, [{ id: 'x', tipo: 'conteudo', titulo: 'Reflexão exclusiva', formato: 'Leitura', planosAutorizados: [IDS.planoAnual], programado: false, bloqueado: false }]);
    expect(alertas[0]).toMatch(/Reflexão exclusiva/);
    expect(duplicarPlano(ANUAL, 'copia', AGORA)).toMatchObject({ id: 'copia', versao: 1, ativo: false, nome: 'Anual (cópia)' });
  });
});

describe('engajamento autorizado (seção 26)', () => {
  it('cada contagem é o tamanho da lista que a detalha', async () => {
    const entradas = await Promise.all(
      base.registros.map(async (r) => ({ assinanteId: r.assinante.id, progresso: await repositoriosMock.uso.listarProgresso(r.assinante.id), participacoes: await repositoriosMock.uso.listarParticipacoes(r.assinante.id) })),
    );
    const periodo = resolverPeriodo('personalizado', AGORA, { de: '2026-01-01', ate: '2026-12-31' });
    const resumo = resumirEngajamento(entradas, conteudos, jornadas, periodo);
    for (const t of Object.keys(ATIVIDADES) as TipoAtividade[]) expect(resumo.contagens[t], t).toBe(listarAtividades(entradas, conteudos, jornadas, t, periodo).length);
    expect(resumo.contagens.acessados).toBeGreaterThan(0);
    expect(resumo.usuariosAtivos).toBeLessThanOrEqual(base.registros.length);
  });
});

describe('CSV administrativo (seção 37)', () => {
  it('protege contra fórmula, escapa aspas e marca UTF-8 para o Excel', () => {
    expect(celulaCsv('=SOMA(A1)')).toBe(`"'=SOMA(A1)"`);
    expect(celulaCsv('Ana "Nina"')).toBe('"Ana ""Nina"""');
    const csv = gerarCsvTabela([{ chave: 'n', titulo: 'Nome', valor: (x: { n: string }) => x.n }], [{ n: 'Débora' }]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Nome"\r\n"Débora"');
  });
});

describe('preço digitado no editor de planos', () => {
  it('converte para centavos inteiros sem arredondamento de ponto flutuante', async () => {
    const { centavosDoTexto, textoDeCentavos } = await import('./planos');
    expect(centavosDoTexto('49,90')).toBe(4990);
    expect(centavosDoTexto('R$ 1.299,9')).toBe(129990);
    expect(centavosDoTexto('0,29')).toBe(29);
    expect(centavosDoTexto('49')).toBe(4900);
    expect(centavosDoTexto('49.9')).toBeNull();
    expect(centavosDoTexto('abc')).toBeNull();
    expect(textoDeCentavos(4990)).toBe('49,90');
    expect(textoDeCentavos(5)).toBe('0,05');
  });
});
