/**
 * PROMPT 09: fluxos da gestão sobre os adaptadores simulados e as permissões verificadas nas
 * ações (seção 39). Coordenação 365 (Carla) e ADM Master usam as mesmas funções das telas.
 */
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { repositoriosMock as repo } from '@/adapters/mock/index';
import { administradores, assinantes, funcoes, IDS, usuarios } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import type { Plano, Sessao } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { resolverPeriodo } from '@/utils/periodos';
import { buscarNoPainel } from './buscaAdmin';
import { aplicarAcaoAcesso, exportarCRM, listarObservacoes, obterFicha, salvarObservacao, type Operador } from './gestao';
import { carregarCatalogoAdmin, mudarSituacaoPlano, salvarPlano, vincularItem } from './gestaoPlanos';
import { gerarRelatorio } from './relatorios';
import { abrirPedidoDeAjuda, atualizarChamado, listarMeusPedidos, obterChamadoAdmin, responderPedido } from './suporte';

const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: administradores.find((a) => a.id === IDS.administradorDemo) ?? null, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};
const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const MARIA = IDS.assinanteDemo;
const maria = assinantes.find((a) => a.id === MARIA);
const sessaoMaria: Sessao = {
  usuario: usuarios.find((u) => u.id === maria?.usuarioId) ?? (usuarios[0] as Sessao['usuario']),
  perfil: 'assinante',
  assinante: maria ?? null,
  administrador: null,
  iniciadaEm: new Date().toISOString(),
  demonstrativa: true,
};
const DEBORA = assinantes.find((a) => a.nome === 'Débora Freitas')?.id ?? '';
const semPermissao = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'sem_permissao' });
const invalido = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'dados_invalidos' });
const ano = { periodo: resolverPeriodo('ano') };

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});

describe('planos: um só catálogo para gestão e aplicativo (seções 18 a 20)', () => {
  const mensal = async () => (await repo.planos.obterCatalogo(IDS.planoMensal))?.atual as Plano;

  it('novo preço vira nova versão e o aplicativo passa a mostrar o novo valor', async () => {
    const antes = await mensal();
    const r = await salvarPlano(MASTER, { ...antes, precoCentavos: antes.precoCentavos + 1000 }, null);
    expect(r.atual.versao).toBe(antes.versao + 1);
    expect(r.versoes[0]).toMatchObject({ versao: antes.versao, plano: { precoCentavos: antes.precoCentavos } });
    expect((await repo.planos.listar()).find((p) => p.id === IDS.planoMensal)?.precoCentavos).toBe(antes.precoCentavos + 1000);
  });

  it('versão futura não muda o preço de hoje; texto não cria versão', async () => {
    const antes = await mensal();
    const r = await salvarPlano(MASTER, { ...antes, precoCentavos: 9990 }, new Date(Date.now() + 30 * 86_400_000).toISOString());
    expect(r.atual.precoCentavos).toBe(antes.precoCentavos);
    expect(r.futura?.plano).toMatchObject({ versao: antes.versao + 1, precoCentavos: 9990 });
    const texto = await salvarPlano(MASTER, { ...antes, descricao: 'Descrição revisada do plano mensal.' }, null);
    expect(texto.atual.versao).toBe(antes.versao);
  });

  it('desativar tira de venda sem cancelar quem já assina', async () => {
    await mudarSituacaoPlano(MASTER, IDS.planoMensal, 'desativar');
    expect((await repo.planos.listar()).find((p) => p.id === IDS.planoMensal)?.ativo).toBe(false);
    const ficha = await obterFicha(MASTER, MARIA);
    expect(ficha?.registro.assinatura?.situacao).toBe((await repo.assinaturas.obterAtual(MARIA))?.situacao);
  });

  it('o vínculo feito na matriz é o mesmo que o aplicativo usa para liberar', async () => {
    const { itens } = await carregarCatalogoAdmin(MASTER);
    const item = itens.find((i) => i.tipo === 'conteudo' && !i.bloqueado && i.planosAutorizados.length === 0);
    if (!item) throw new Error('acervo sem item livre');
    const todos = (await repo.planos.listar()).map((p) => p.id);
    await vincularItem(MASTER, item, IDS.planoMensal, false, todos);
    const conteudo = await repo.conteudos.obter(item.id, { incluirNaoPublicados: true } as never);
    expect(conteudo?.planosAutorizados).toEqual(todos.filter((id) => id !== IDS.planoMensal));
    const bloqueado = itens.find((i) => i.bloqueado);
    if (bloqueado) await semPermissao(vincularItem(MASTER, bloqueado, IDS.planoMensal, false, todos));
  });

  it('Coordenação 365 vê os planos, mas não muda preço, benefícios nem situação', async () => {
    const antes = await mensal();
    await expect(carregarCatalogoAdmin(CARLA)).resolves.toBeDefined();
    await semPermissao(salvarPlano(CARLA, { ...antes, precoCentavos: 1 }, null));
    await semPermissao(mudarSituacaoPlano(CARLA, IDS.planoMensal, 'arquivar'));
  });
});

describe('pedidos de ajuda do aplicativo à FloxHub (seções 27 a 31)', () => {
  it('fluxo completo sem apagar histórico e sem expor nota interna ao assinante', async () => {
    const c = await abrirPedidoDeAjuda(sessaoMaria, MARIA, { assunto: 'O áudio para no meio', descricao: 'O áudio do dia para depois de um minuto.', categoria: 'audio', enviarContexto: true });
    expect(c.numero).toBe('CH-000109');
    expect(c.contextoTecnico?.versaoAplicativo).toBeTruthy();

    await atualizarChamado(CARLA, c.id, { tipo: 'nota_interna', texto: 'Verificar com a FloxHub.' });
    await atualizarChamado(CARLA, c.id, { tipo: 'status', para: 'aguardando_informacoes', texto: 'Qual aparelho você usa?' });
    const respondido = await responderPedido(sessaoMaria, MARIA, c.id, { tipo: 'mensagem', texto: 'Uso um celular Android.' });
    expect(respondido.status).toBe('em_atendimento');

    await invalido(atualizarChamado(CARLA, c.id, { tipo: 'encaminhamento', texto: 'curto' }));
    const encaminhado = await atualizarChamado(CARLA, c.id, { tipo: 'encaminhamento', texto: 'Falha repetida no áudio do dia no Android.' });
    expect(encaminhado).toMatchObject({ status: 'encaminhado_floxhub', nivel: 'floxhub' });
    await expect(atualizarChamado(CARLA, c.id, { tipo: 'status', para: 'em_analise_tecnica', texto: '' })).rejects.toBeInstanceOf(ErroAcesso);
    await atualizarChamado(MASTER, c.id, { tipo: 'status', para: 'em_analise_tecnica', texto: '' });
    const resolvido = await atualizarChamado(MASTER, c.id, { tipo: 'status', para: 'resolvido', texto: 'Corrigimos o carregamento do áudio.' });
    expect(resolvido.resolvidoEm).toBeTruthy();

    const reaberto = await responderPedido(sessaoMaria, MARIA, c.id, { tipo: 'reabrir', texto: 'Voltou a acontecer hoje.' });
    expect(reaberto.status).toBe('reaberto');
    const completo = await obterChamadoAdmin(MASTER, c.id);
    expect(completo?.chamado.historico.length).toBeGreaterThanOrEqual(8);

    const meu = (await listarMeusPedidos(MARIA)).find((x) => x.id === c.id);
    if (!meu) throw new Error('pedido não listado');
    expect(meu.historico.some((i) => i.tipo === 'nota_interna' || i.tipo === 'encaminhamento')).toBe(false);
    expect(meu.contextoTecnico).toBeNull();
    expect(meu.responsavel).toBeNull();
  });

  it('assinante só vê e responde os próprios pedidos', async () => {
    const outro = (await repo.suporte.listar()).find((c) => c.assinanteId !== MARIA);
    if (!outro) throw new Error('semente sem chamado de outra pessoa');
    await semPermissao(responderPedido(sessaoMaria, MARIA, outro.id, { tipo: 'mensagem', texto: 'Olá' }));
    expect((await listarMeusPedidos(MARIA)).every((c) => c.assinanteId === MARIA)).toBe(true);
  });

  it('a equipe vê só a contagem de ocorrências técnicas; o detalhe é da FloxHub (seção 32)', async () => {
    const c = (await repo.suporte.listar())[0];
    if (!c) throw new Error('semente sem chamados');
    const equipe = await obterChamadoAdmin(CARLA, c.id);
    expect(equipe?.ocorrencias).toEqual([]);
    const floxhub = await obterChamadoAdmin(MASTER, c.id);
    expect(floxhub?.totalOcorrencias).toBe(floxhub?.ocorrencias.length);
  });
});

describe('gestão de acessos sem pagamento falso (seções 21 e 22)', () => {
  const futuro = () => new Date(Date.now() + 15 * 86_400_000).toISOString();

  it('liberação excepcional exige justificativa e nunca cria pagamento', async () => {
    const pagamentosAntes = (await repo.administracao.carregarBase()).pagamentos.length;
    await invalido(aplicarAcaoAcesso(MASTER, { assinanteId: DEBORA, tipo: 'liberacao_excepcional', justificativa: 'curta', ate: futuro(), planoId: IDS.planoMensal }));
    const acao = await aplicarAcaoAcesso(MASTER, { assinanteId: DEBORA, tipo: 'liberacao_excepcional', justificativa: 'Cortesia aprovada pela coordenação.', ate: futuro(), planoId: IDS.planoMensal });
    expect(acao).toMatchObject({ antes: { situacao: null }, depois: { situacao: 'ativa' } });
    const base = await repo.administracao.carregarBase();
    expect(base.registros.find((r) => r.assinante.id === DEBORA)?.assinatura).toMatchObject({ situacao: 'ativa', origem: 'liberacao_excepcional' });
    expect(base.pagamentos).toHaveLength(pagamentosAntes);
    expect(base.acoesAcesso[0]).toMatchObject({ tipo: 'liberacao_excepcional', autor: { nome: 'Operação FloxHub' } });
  });

  it('suspender e restabelecer ficam registrados; Coordenação 365 não autoriza', async () => {
    await semPermissao(aplicarAcaoAcesso(CARLA, { assinanteId: MARIA, tipo: 'suspensao', justificativa: 'Teste de permissão da equipe.', ate: null, planoId: null }));
    await aplicarAcaoAcesso(MASTER, { assinanteId: MARIA, tipo: 'suspensao', justificativa: 'Uso indevido em análise.', ate: null, planoId: null });
    expect((await repo.assinaturas.obterAtual(MARIA))?.situacao).toBe('suspensa');
    await aplicarAcaoAcesso(MASTER, { assinanteId: MARIA, tipo: 'restabelecimento', justificativa: 'Análise concluída sem problema.', ate: null, planoId: null });
    expect((await repo.assinaturas.obterAtual(MARIA))?.situacao).toBe('ativa');
    expect((await repo.acessos.listar(MARIA)).map((a) => a.tipo)).toEqual(['restabelecimento', 'suspensao']);
  });
});

describe('CRM, exportação e registros (seções 11 a 17 e 37)', () => {
  it('Coordenação 365 consulta, mas não exporta; o Master exporta só o filtrado e fica registrado', async () => {
    const pedido = { criterios: { situacao: 'ativa' as const }, colunas: ['numero', 'nome'] as const, selecionados: [], rotulosSituacao: {} };
    await semPermissao(exportarCRM(CARLA, { ...pedido, colunas: [...pedido.colunas] }));
    const csv = await exportarCRM(MASTER, { ...pedido, colunas: [...pedido.colunas], selecionados: [MARIA] });
    expect(csv.quantidade).toBe(1);
    // Cabeçalho e uma linha; o arquivo termina com quebra de linha.
    expect(csv.conteudo.trimEnd().split('\r\n')).toHaveLength(2);
    expect(csv.conteudo).not.toMatch(/@exemplo/);
    const [registro] = await repo.administracao.listarOperacoes();
    expect(registro).toMatchObject({ modulo: 'assinantes', acao: 'exportar', autor: { perfil: 'master' } });
  });

  it('relatórios negados individualmente continuam negados para a Carla', async () => {
    await semPermissao(gerarRelatorio(CARLA, 'base', ano));
    await expect(gerarRelatorio(MASTER, 'base', ano)).resolves.toMatchObject({ definicao: { titulo: expect.any(String) } });
  });

  it('observação muda com histórico; a da FloxHub não aparece para a equipe', async () => {
    const criada = await salvarObservacao(CARLA, { id: 'obs-teste', assinanteId: MARIA, texto: 'Prefere contato pelo aplicativo.', categoria: 'relacionamento', visibilidade: 'equipe' }, true);
    await semPermissao(salvarObservacao(CARLA, { ...criada, texto: 'Texto alterado pela equipe.' }, false));
    const editada = await salvarObservacao(MASTER, { ...criada, texto: 'Prefere contato pelo aplicativo, à tarde.' }, false);
    expect(editada.versoes[0]?.texto).toBe('Prefere contato pelo aplicativo.');
    await semPermissao(salvarObservacao(CARLA, { id: 'obs-floxhub', assinanteId: MARIA, texto: 'Nota técnica.', categoria: 'acesso', visibilidade: 'floxhub' }, true));
    await salvarObservacao(MASTER, { id: 'obs-floxhub', assinanteId: MARIA, texto: 'Nota técnica.', categoria: 'acesso', visibilidade: 'floxhub' }, true);
    expect((await listarObservacoes(CARLA, MARIA)).some((o) => o.visibilidade === 'floxhub')).toBe(false);
    expect((await listarObservacoes(MASTER, MARIA)).some((o) => o.visibilidade === 'floxhub')).toBe(true);
  });

  it('etiqueta removida sai da base; último acesso é o da entrada mais recente', async () => {
    await repo.crm.atribuirEtiqueta(MARIA, 'etq-indicacao', CARLA.autor);
    expect((await repo.administracao.carregarBase()).atribuicoes.some((a) => a.assinanteId === MARIA && a.etiquetaId === 'etq-indicacao')).toBe(true);
    await repo.crm.removerEtiqueta(MARIA, 'etq-indicacao');
    expect((await repo.administracao.carregarBase()).atribuicoes.some((a) => a.assinanteId === MARIA && a.etiquetaId === 'etq-indicacao')).toBe(false);
    const antes = Date.now();
    await repo.administracao.registrarAcesso(DEBORA === '' ? '' : (assinantes.find((a) => a.id === DEBORA)?.usuarioId ?? ''));
    const registro = (await repo.administracao.carregarBase()).registros.find((r) => r.assinante.id === DEBORA);
    expect(Date.parse(registro?.ultimoAcessoEm ?? '')).toBeGreaterThanOrEqual(antes - 1000);
  });

  it('a base da gestão nunca carrega diário nem registro emocional', async () => {
    const usuarioId = maria?.usuarioId ?? '';
    await repo.diario.registros.salvar(MARIA, { id: 'r-privado', tipo: 'livre', titulo: null, texto: 'Texto íntimo que só a Maria lê', data: '2026-12-06', pergunta: null, vinculo: null, criadoEm: '2026-12-06T09:00:00-03:00', atualizadoEm: '2026-12-06T09:00:00-03:00' });
    const base = await repo.administracao.carregarBase();
    expect(JSON.stringify(base)).not.toContain('Texto íntimo');
    expect(Object.keys(base).sort()).toEqual(['acoesAcesso', 'atribuicoes', 'chamados', 'etiquetas', 'eventos', 'pagamentos', 'planos', 'registros', 'segmentos']);
    expect(base.registros.some((r) => r.assinante.usuarioId === usuarioId)).toBe(true);
  });

  it('busca global respeita o perfil: id técnico só para o Master', async () => {
    const debora = await buscarNoPainel(CARLA, 'debora');
    expect(debora.filter((r) => r.grupo === 'Assinantes').map((r) => r.titulo)).toEqual(['Débora Freitas']);
    expect(await buscarNoPainel(CARLA, DEBORA)).toEqual([]);
    expect((await buscarNoPainel(MASTER, DEBORA)).map((r) => r.titulo)).toContain('Débora Freitas');
    expect(await buscarNoPainel(null, 'debora')).toEqual([]);
  });
});
