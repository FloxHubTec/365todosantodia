/**
 * PROMPT 11 · Distribuição individualizada sobre os dados da demonstração: Hoje e administração
 * usam os mesmos registros; indicadores batem com os detalhamentos; o simulador não grava nada.
 */
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { administradores, funcoes, IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { ErroEditorial } from '@/types/erros';
import { cadastrarComoNovo, executarAcao, obterHistorico } from './editorial';
import {
  diagnosticarDistribuicao,
  listarDistribuicoes,
  obterAudioDoDia,
  obterCentralDistribuicao,
  obterConfiguracaoMotor,
  processarDistribuicaoDoDia,
  salvarConfiguracaoMotor,
  simularDistribuicao,
  type FiltroDistribuicao,
} from './distribuicao';
import { carregarBaseAdministrativa, type Operador } from './gestao';
import { listarFila } from './relacionamento';

const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: administradores.find((a) => a.id === IDS.administradorDemo) ?? null, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};
const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const MARIA = IDS.assinanteDemo;
const ANA = '11000000-0000-4000-8000-000000000002';
const ANTONIO = '11000000-0000-4000-8000-000000000005'; // acervo inédito esgotado na demonstração
const AGORA = new Date('2026-12-05T15:00:00.000Z');
const PERIODO = { de: '2026-11-29', ate: '2026-12-05' };
const semPermissao = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'sem_permissao' });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});

describe('distribuição individual (seções 2, 3 e 6)', () => {
  it('cada pessoa recebe o próprio áudio; atualizar a página devolve o mesmo', async () => {
    const m1 = await obterAudioDoDia(MARIA, '2026-12-06');
    const m2 = await obterAudioDoDia(MARIA, '2026-12-06');
    expect(m2).toEqual(m1);
    const historicoMaria = (await repositorios.distribuicao.listarHistorico(MARIA)).filter((d) => d.data < '2026-12-06').map((d) => d.conteudoId);
    expect(historicoMaria).not.toContain(m1.conteudoId);
    const ana = await obterAudioDoDia(ANA, '2026-12-06');
    expect(ana.assinanteId).toBe(ANA);
  });

  it('ninguém recebe o mesmo conteúdo duas vezes, em todo o histórico registrado', async () => {
    for (const data of ['2026-12-06', '2026-12-07', '2026-12-08']) for (const id of [MARIA, ANA, ANTONIO]) await obterAudioDoDia(id, data);
    const todas = await repositorios.distribuicao.listarTodas();
    const porPessoa = new Map<string, string[]>();
    for (const d of todas) if (d.conteudoId) porPessoa.set(d.assinanteId, [...(porPessoa.get(d.assinanteId) ?? []), d.conteudoId]);
    for (const lista of porPessoa.values()) expect(new Set(lista).size).toBe(lista.length);
  });

  it('acervo esgotado: registra sem conteúdo, não repete e a central mostra a pessoa', async () => {
    const d = await obterAudioDoDia(ANTONIO, '2026-12-08');
    expect(d).toMatchObject({ conteudoId: null, regra: 'sem_inedito' });
    const central = await obterCentralDistribuicao(MASTER, PERIODO, AGORA);
    expect(central.cobertura.pessoas.find((p) => p.assinanteId === ANTONIO)).toMatchObject({ ineditos: 0, faixa: 'sem' });
    expect(central.cobertura.necessidadeEstimada).toBe(central.configuracao.horizonteDias - (central.cobertura.menorReserva ?? 0));
  });

  it('processar o dia duas vezes não cria segundo áudio para ninguém', async () => {
    const primeira = await processarDistribuicaoDoDia(MASTER, AGORA);
    const total = (await repositorios.distribuicao.listarTodas()).length;
    const segunda = await processarDistribuicaoDoDia(MASTER, AGORA);
    expect(segunda).toMatchObject({ criadas: 0, semConteudo: 0, duplicidadesImpedidas: primeira.elegiveis });
    expect((await repositorios.distribuicao.listarTodas()).length).toBe(total);
    // A tela Hoje lê o mesmo registro.
    const registro = (await repositorios.distribuicao.listarHistorico(MARIA)).find((d) => d.data === '2026-12-05');
    expect(await obterAudioDoDia(MARIA, '2026-12-05')).toEqual(registro);
  });

  it('despublicar um conteúdo entregue torna a entrega interrompida, sem apagar o histórico', async () => {
    const entregue = (await listarDistribuicoes(MASTER, { ...PERIODO, situacao: 'realizada' }))[0];
    expect(entregue?.conteudoId).toBeTruthy();
    await executarAcao(MASTER, 'conteudo', entregue?.conteudoId as string, 'despublicar');
    const depois = await listarDistribuicoes(MASTER, { ...PERIODO, conteudoId: entregue?.conteudoId });
    expect(depois.length).toBeGreaterThan(0);
    expect(depois.every((l) => l.situacao === 'interrompida')).toBe(true);
    const central = await obterCentralDistribuicao(MASTER, PERIODO, AGORA);
    expect(central.indicadores.find((i) => i.chave === 'interrompidas')?.valor).toBe(depois.length);
  });
});

describe('central de distribuição (seções 8 e 9)', () => {
  it('cada indicador do histórico é a contagem da lista de destino', async () => {
    const central = await obterCentralDistribuicao(MASTER, PERIODO, AGORA);
    const doHistorico = central.indicadores.filter((i) => i.para.startsWith('/admin/editorial/historico?'));
    expect(doHistorico.length).toBe(6);
    for (const i of doHistorico) {
      const q = new URLSearchParams(i.para.split('?')[1]);
      const filtro: FiltroDistribuicao = { de: q.get('de') as string, ate: q.get('ate') as string, situacao: (q.get('situacao') as FiltroDistribuicao['situacao']) ?? null, entregues: q.get('entregues') === '1' };
      const lista = await listarDistribuicoes(MASTER, filtro);
      const pessoas = new Set(lista.map((l) => l.assinanteId)).size;
      expect([i.chave, ['atendidos', 'sem_conteudo'].includes(i.chave) ? pessoas : lista.length]).toEqual([i.chave, i.valor]);
    }
  });

  it('disponíveis e reutilizáveis somam o quadro por categoria; confirmados e projeções ficam separados', async () => {
    const c = await obterCentralDistribuicao(MASTER, PERIODO, AGORA);
    const soma = (k: 'disponiveis' | 'reutilizaveis') => c.cobertura.categorias.reduce((t, x) => t + x[k], 0);
    expect(c.indicadores.find((i) => i.chave === 'disponiveis')?.valor).toBe(soma('disponiveis'));
    expect(c.indicadores.find((i) => i.chave === 'reutilizaveis')?.valor).toBe(soma('reutilizaveis'));
    expect(c.cobertura.diasConfirmados.length + c.cobertura.diasSemProgramacao.length).toBe(c.configuracao.horizonteDias);
    expect(c.cobertura.diasConfirmados.some((d) => c.cobertura.diasSemProgramacao.includes(d))).toBe(false);
  });

  it('filtros do histórico: conteúdo, categoria, plano, assinante, situação e tipo', async () => {
    const todas = await listarDistribuicoes(MASTER, PERIODO);
    const exemplo = todas.find((l) => l.conteudoId && l.categoriaId && l.planoId);
    expect(exemplo).toBeTruthy();
    if (!exemplo) return;
    for (const f of [{ conteudoId: exemplo.conteudoId }, { categoriaId: exemplo.categoriaId }, { planoId: exemplo.planoId }, { busca: exemplo.numero }, { regra: exemplo.regra }] as Partial<FiltroDistribuicao>[]) {
      const lista = await listarDistribuicoes(MASTER, { ...PERIODO, ...f });
      expect(lista.length).toBeGreaterThan(0);
      expect(lista.length).toBeLessThanOrEqual(todas.length);
    }
    expect((await listarDistribuicoes(MASTER, { ...PERIODO, busca: exemplo.numero })).every((l) => l.numero === exemplo.numero)).toBe(true);
  });
});

describe('simulador (seção 10)', () => {
  it('mostra elegíveis, excluídos com motivo e o selecionado, sem gravar nada', async () => {
    const antes = { todas: (await repositorios.distribuicao.listarTodas()).length, avisos: (await repositorios.notificacoes.listar(IDS.usuarioAssinanteDemo)).length, fila: (await listarFila(MASTER)).length };
    const r = await simularDistribuicao(MASTER, { data: '2026-12-09', assinanteId: MARIA }, AGORA);
    expect(r.pessoa?.assinanteId).toBe(MARIA);
    expect(r.avaliados.some((a) => a.selecionado)).toBe(r.pessoa?.conteudoId !== null);
    expect(r.avaliados.some((a) => a.motivos.includes('ja_recebido'))).toBe(true);
    const segmento = (await carregarBaseAdministrativa()).segmentos[0];
    if (segmento) await simularDistribuicao(MASTER, { data: '2026-12-09', segmentoId: segmento.id }, AGORA);
    await simularDistribuicao(MASTER, { data: '2026-12-09', planoId: IDS.planoMensal }, AGORA);
    const depois = { todas: (await repositorios.distribuicao.listarTodas()).length, avisos: (await repositorios.notificacoes.listar(IDS.usuarioAssinanteDemo)).length, fila: (await listarFila(MASTER)).length };
    expect(depois).toEqual(antes);
    expect((await repositorios.distribuicao.listarHistorico(MARIA)).some((d) => d.data === '2026-12-09')).toBe(false);
  });

  it('aponta insuficiência quando a pessoa não tem inéditos', async () => {
    const r = await simularDistribuicao(MASTER, { data: '2026-12-09', assinanteId: ANTONIO }, AGORA);
    expect(r.pessoa?.conteudoId).toBeNull();
    expect(r.insuficiencias.join(' ')).toMatch(/inédito/);
  });
});

describe('configuração do motor e diagnóstico (seções 2 e 22)', () => {
  it('só o ADM Master altera; cada mudança é uma versão e vale daqui para a frente', async () => {
    await semPermissao(obterConfiguracaoMotor(CARLA));
    await semPermissao(salvarConfiguracaoMotor(CARLA, { modo: 'historico', ordem: 'variado', alertaDias: 10, horizonteDias: 30, motivo: 'Tentativa sem permissão' }));
    const anterior = (await repositorios.distribuicao.listarHistorico(MARIA)).map((d) => ({ ...d }));
    const nova = await salvarConfiguracaoMotor(MASTER, { modo: 'historico', ordem: 'variado', alertaDias: 10, horizonteDias: 30, motivo: 'Teste de nova versão do motor' });
    expect(nova.versao).toBe(2);
    expect((await obterConfiguracaoMotor(MASTER)).map((v) => v.versao)).toEqual([2, 1]);
    const d = await obterAudioDoDia(MARIA, '2026-12-10');
    expect(d.configuracaoVersao).toBe(2);
    const depois = await repositorios.distribuicao.listarHistorico(MARIA);
    for (const a of anterior) expect(depois.find((x) => x.data === a.data)).toEqual(a);
  });

  it('diagnóstico por número: só referências, sem nome', async () => {
    const numero = (await carregarBaseAdministrativa()).registros.find((r) => r.assinante.id === MARIA)?.assinante.numeroPublico as string;
    const d = await diagnosticarDistribuicao(MASTER, numero, AGORA);
    expect(d.pessoa.assinanteId).toBe(MARIA);
    expect((await diagnosticarDistribuicao(MASTER, numero.replace('365-', ''), AGORA)).pessoa.assinanteId).toBe(MARIA);
    expect(JSON.stringify(d)).not.toMatch(/Maria/);
    await semPermissao(diagnosticarDistribuicao(CARLA, numero, AGORA));
    await expect(diagnosticarDistribuicao(MASTER, '00000000', AGORA)).rejects.toBeInstanceOf(ErroEditorial);
  });

  it('a equipe acompanha, mas só quem gerencia processa o dia', async () => {
    await expect(obterCentralDistribuicao(CARLA, PERIODO, AGORA)).resolves.toBeTruthy();
    await semPermissao(processarDistribuicaoDoDia(CARLA, AGORA));
  });
});

describe('identidade do conteúdo (seção 4)', () => {
  it('trocar o material só vira conteúdo novo por ação editorial, com motivo e histórico', async () => {
    await expect(cadastrarComoNovo(MASTER, 'cont-atemp-1', 'curto', '2026-12-05')).rejects.toBeInstanceOf(ErroEditorial);
    const novo = await cadastrarComoNovo(MASTER, 'cont-atemp-1', 'Nova gravação com outra reflexão sobre recomeços', '2026-12-05');
    expect(novo).toMatchObject({ derivadoDe: 'cont-atemp-1', statusEditorial: 'rascunho' });
    expect(novo.id).not.toBe('cont-atemp-1');
    const h = await obterHistorico(MASTER, 'conteudo', novo.id);
    expect(h.alteracoes[0]?.resumo).toMatch(/Nova gravação/);
    // Em rascunho, o motor não entrega.
    const r = await simularDistribuicao(MASTER, { data: '2026-12-09', conteudoId: novo.id }, AGORA);
    expect(r.avaliados.find((a) => a.conteudoId === novo.id)?.motivos).toContain('nao_publicado');
  });
});
