/**
 * PROMPT 11 · Automações e relacionamento sobre os dados da demonstração: fila idempotente,
 * duplicidade barrada, renovação cancelando avisos, preferências respeitadas, avisos na central
 * do assinante e nenhum texto de mensagem guardado na fila.
 */
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { administradores, funcoes, IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { salvarPreferencia } from '@/storage/preferenciasLocais';
import { ErroEditorial } from '@/types/erros';
import { chavePreferenciasNotificacao, notificacoesPadrao } from '@/utils/preferenciasNotificacao';
import { iniciarPagamento, pagarComCartao } from './comercial';
import { registrarAlteracaoPreferencia } from './conta';
import { carregarBaseAdministrativa, type Operador } from './gestao';
import {
  alterarStatusAutomacao,
  alterarStatusModelo,
  automacaoEmBranco,
  composicaoDoPublico,
  criarEnvioAvulso,
  diagnosticarComunicacoes,
  duplicarAutomacao,
  listarAutomacoes,
  listarEnviosAvulsos,
  listarFila,
  obterModelo,
  obterPainelComunicacoes,
  processarFilaAgora,
  programarEnvioAvulso,
  salvarAutomacao,
  salvarCanal,
  salvarModelo,
} from './relacionamento';

const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: administradores.find((a) => a.id === IDS.administradorDemo) ?? null, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};
const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const MARIA = IDS.assinanteDemo;
const ANA = '11000000-0000-4000-8000-000000000002'; // ativa, vence em 05/01/2027, sem renovação automática
const AGORA = new Date('2026-12-05T15:00:00.000Z'); // meio-dia em Recife
const semPermissao = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'sem_permissao' });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
});

describe('fila e execução (seções 12, 13 e 20)', () => {
  it('processar de novo não duplica: a mesma chave nunca entra duas vezes', async () => {
    const r1 = await processarFilaAgora(MASTER, AGORA);
    expect(r1.novos).toBeGreaterThan(0);
    const r2 = await processarFilaAgora(MASTER, AGORA);
    expect(r2.novos).toBe(0);
    expect(r2.jaNaFila).toBe(r1.novos + r1.duplicidadesImpedidas);
    const fila = await listarFila(MASTER);
    expect(new Set(fila.map((i) => i.chave)).size).toBe(fila.length);
  });

  it('homilia dominical: aviso todo domingo às 8h de Recife, só para quem tem acesso', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const homilias = await listarFila(MASTER, { automacaoId: 'aut-homilia' });
    expect(homilias.length).toBeGreaterThan(0);
    expect(homilias.some((i) => i.evento.referencia === 'homilia:2026-12-06' && i.evento.em === '2026-12-06T11:00:00.000Z')).toBe(true);
    for (const i of homilias) expect(new Date(i.evento.em).getUTCDay()).toBe(0);
  });

  it('a mesma mensagem por dois gatilhos da mesma contratação sai uma vez só', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const daMaria = (await listarFila(MASTER)).filter((i) => i.destinatarioId === MARIA);
    const liberado = daMaria.find((i) => i.automacaoId === 'aut-acesso-liberado');
    const boasVindas = daMaria.find((i) => i.automacaoId === 'aut-boas-vindas-app');
    expect(liberado?.status).toBe('executado_simulacao');
    expect(boasVindas?.status).toBe('duplicidade_impedida');
  });

  it('o canal do aplicativo cria o aviso na central do assinante', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const item = (await listarFila(MASTER)).find((i) => i.destinatarioId === MARIA && i.automacaoId === 'aut-acesso-liberado');
    const avisos = await repositorios.notificacoes.listar(IDS.usuarioAssinanteDemo);
    const aviso = avisos.find((n) => n.id === item?.notificacaoId);
    expect(aviso).toBeTruthy();
    expect(aviso?.titulo).not.toMatch(/\{\{|—/);
    expect(aviso?.corpo).not.toMatch(/\{\{|—/);
  });

  it('e-mail fica aguardando o envio pelo servidor, com os valores das variáveis', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const email = (await listarFila(MASTER)).find((i) => i.canal === 'email' && i.status === 'pendente');
    expect(email?.resultado).toMatch(/Aguardando envio pelo servidor/);
    expect(email?.notificacaoId).toBeNull();
    expect(email?.evento.email?.parametros.length).toBeGreaterThan(0);
    for (const p of email?.evento.email?.parametros ?? []) expect(p.texto).not.toMatch(/\{\{|—/);
  });

  it('a fila guarda só referências, nunca o texto montado ou dados íntimos', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const fila = await repositorios.relacionamento.listarFila();
    const chaves = new Set(fila.flatMap((i) => Object.keys(i)));
    for (const proibida of ['texto', 'titulo', 'corpo', 'diario', 'humor', 'email', 'telefone']) expect(chaves.has(proibida)).toBe(false);
  });

  it('falha temporária simulada tenta de novo e para no limite de tentativas', async () => {
    const email = (await repositorios.relacionamento.listarCanais()).find((c) => c.id === 'email');
    if (!email) throw new Error('canal ausente');
    await salvarCanal(MASTER, { ...email, simularFalha: true, maxTentativas: 2, intervaloMinutos: 5 });
    await processarFilaAgora(MASTER, AGORA);
    const pendente = (await listarFila(MASTER)).find((i) => i.canal === 'email' && i.status === 'pendente');
    expect(pendente).toMatchObject({ tentativas: 1 });
    await processarFilaAgora(MASTER, new Date(AGORA.getTime() + 10 * 60_000));
    const depois = (await listarFila(MASTER)).find((i) => i.id === pendente?.id);
    expect(depois).toMatchObject({ status: 'falhou', tentativas: 2 });
  });
});

describe('renovação e regularização (seções 15, 16 e 23)', () => {
  it('a renovação cancela os avisos de vencimento que deixaram de valer', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const antes = (await listarFila(MASTER)).filter((i) => i.destinatarioId === ANA && i.evento.gatilho === 'vencimento_proximo');
    expect(antes.length).toBeGreaterThan(0);
    expect(antes.every((i) => i.status === 'programado')).toBe(true);
    const p = await iniciarPagamento({ assinanteId: ANA, planoId: IDS.planoTrimestral, operacao: 'renovacao', metodo: 'cartao', parcelas: 1, chaveIdempotencia: 'teste-renovacao-ana' });
    const { resultado } = await pagarComCartao(ANA, p.id, 'aprovado');
    expect(resultado).toBe('aprovado');
    const depois = (await listarFila(MASTER)).filter((i) => i.destinatarioId === ANA && i.evento.gatilho === 'vencimento_proximo');
    expect(depois.every((i) => i.status === 'cancelado' && /renovada/.test(i.motivo ?? ''))).toBe(true);
  });
});

describe('automações: estados, ativação e versões (seção 12)', () => {
  it('ativar exige modelo ativo e vale só daqui para a frente', async () => {
    const modelos = await repositorios.relacionamento.listarModelos();
    const rascunho = modelos.find((m) => m.canal === 'app' && m.status === 'rascunho');
    const ativo = modelos.find((m) => m.canal === 'app' && m.status === 'ativo' && m.categoria === 'financeiro');
    expect(rascunho && ativo).toBeTruthy();
    const nova = await salvarAutomacao(MASTER, { ...automacaoEmBranco(), nome: 'Pagamento confirmado (teste)', objetivo: 'Confirmar o pagamento', responsavel: 'Equipe', gatilho: 'pagamento_confirmado', modeloId: rascunho?.id as string }, AGORA);
    expect(nova).toMatchObject({ status: 'rascunho', versao: 1 });
    await expect(alterarStatusAutomacao(MASTER, nova.id, 'ativar', AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    await salvarAutomacao(MASTER, { ...nova, modeloId: ativo?.id as string }, AGORA);
    const ativa = await alterarStatusAutomacao(MASTER, nova.id, 'ativar', AGORA);
    expect(ativa.ativadaEm).toBe(AGORA.toISOString());
    await processarFilaAgora(MASTER, AGORA);
    // Pagamentos confirmados antes da ativação não disparam.
    expect((await listarFila(MASTER, { automacaoId: nova.id })).length).toBe(0);
  });

  it('desativar cancela o que está na fila e impede novas execuções', async () => {
    await processarFilaAgora(MASTER, AGORA);
    expect((await listarFila(MASTER, { automacaoId: 'aut-venc-7', status: 'programado' })).length).toBeGreaterThan(0);
    await alterarStatusAutomacao(MASTER, 'aut-venc-7', 'desativar', AGORA);
    const itens = await listarFila(MASTER, { automacaoId: 'aut-venc-7' });
    expect(itens.every((i) => i.status === 'cancelado')).toBe(true);
    const r = await processarFilaAgora(MASTER, AGORA);
    expect((await listarFila(MASTER, { automacaoId: 'aut-venc-7' })).length).toBe(itens.length);
    expect(r.novos).toBe(0);
  });

  it('pausar segura a saída; duplicar cria rascunho; arquivada não é editada', async () => {
    await alterarStatusAutomacao(MASTER, 'aut-pag-confirmado', 'pausar', AGORA);
    const copia = await duplicarAutomacao(MASTER, 'aut-pag-confirmado', AGORA);
    expect(copia).toMatchObject({ status: 'rascunho', ativadaEm: null });
    await alterarStatusAutomacao(MASTER, copia.id, 'arquivar', AGORA);
    const arquivada = (await listarAutomacoes(MASTER)).find((l) => l.automacao.id === copia.id)?.automacao;
    await expect(salvarAutomacao(MASTER, { ...(arquivada as NonNullable<typeof arquivada>), nome: 'Outro nome' }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
  });

  it('prazo de renovação é dado da automação, editável e validado', async () => {
    const venc = (await listarAutomacoes(MASTER)).find((l) => l.automacao.id === 'aut-venc-3')?.automacao;
    if (!venc) throw new Error('automação ausente');
    await alterarStatusAutomacao(MASTER, venc.id, 'pausar', AGORA);
    const pausada = (await listarAutomacoes(MASTER)).find((l) => l.automacao.id === venc.id)?.automacao as typeof venc;
    const editada = await salvarAutomacao(MASTER, { ...pausada, prazoDias: -5 }, AGORA);
    expect(editada.prazoDias).toBe(-5);
    await expect(salvarAutomacao(MASTER, { ...editada, prazoDias: 200 }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
  });
});

describe('modelos de mensagem (seção 18)', () => {
  it('valida antes de salvar e guarda a versão anterior', async () => {
    const m = (await repositorios.relacionamento.listarModelos()).find((x) => x.id === 'mod-boas-vindas-app');
    if (!m) throw new Error('modelo ausente');
    await expect(salvarModelo(MASTER, { ...m, texto: 'Olá — {{primeiro_nome}}' }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    await expect(salvarModelo(MASTER, { ...m, texto: 'Olá, {{cpf}}' }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
    const salvo = await salvarModelo(MASTER, { ...m, texto: `${m.texto} Estamos com você.` }, AGORA);
    expect(salvo.versao).toBe(m.versao + 1);
    const { versoes } = await obterModelo(MASTER, m.id);
    expect(versoes[0]).toMatchObject({ versao: m.versao, dados: { texto: m.texto } });
  });

  it('modelo em uso por automação ativa não é desativado', async () => {
    await expect(alterarStatusModelo(MASTER, 'mod-boas-vindas-app', 'desativar', AGORA)).rejects.toThrow(/em uso/);
  });
});

describe('preferências, consentimento e comunicação comercial (seção 21)', () => {
  it('comercial chega só a quem aceitou; a recusa nunca é ignorada', async () => {
    const prefs = notificacoesPadrao();
    salvarPreferencia(chavePreferenciasNotificacao(MARIA), { ...prefs, ofertas: { app: true, email: false, whatsapp: false } });
    const quando = new Date(AGORA.getTime() + 3_600_000).toISOString();
    const aviso = await criarEnvioAvulso(MASTER, { titulo: 'Novidade no 365', texto: 'Oi, {{primeiro_nome}}. Tem novidade no Explorar.', destino: '/app/explorar', segmentoId: null, natureza: 'comercial', programadaPara: quando }, AGORA);
    expect(aviso.status).toBe('ativa');
    await processarFilaAgora(MASTER, new Date(AGORA.getTime() + 2 * 3_600_000));
    const itens = await listarFila(MASTER, { automacaoId: aviso.id });
    const base = await carregarBaseAdministrativa();
    const aceitaram = new Set(base.registros.filter((r) => r.aceitaComunicacoes).map((r) => r.assinante.id));
    expect(itens.find((i) => i.destinatarioId === MARIA)?.status).toBe('executado_simulacao');
    const outros = itens.filter((i) => i.destinatarioId !== MARIA);
    expect(outros.length).toBeGreaterThan(0);
    expect(outros.every((i) => i.status === 'ignorado' && /comerciais/.test(i.motivo ?? ''))).toBe(true);
    expect(aceitaram.has(MARIA)).toBe(true);
  });

  it('cada mudança de preferência fica registrada com a versão do texto', async () => {
    expect(await registrarAlteracaoPreferencia(MARIA, 'ofertas', 'email', true, AGORA)).toBe(true);
    const painel = await obterPainelComunicacoes(MASTER);
    expect(painel.consentimentos[0]).toMatchObject({ assinanteId: MARIA, categoria: 'ofertas', canal: 'email', ligado: true, versaoTexto: 'demonstracao-1' });
    expect(painel.consentimentos[0]?.numero).toMatch(/^365-\d{8}$/);
  });

  it('a composição do público mostra quem recusa antes de qualquer execução', async () => {
    const r = await composicaoDoPublico(MASTER, { gatilho: 'envio_avulso', segmentoId: null, canal: 'app', natureza: 'comercial' }, AGORA);
    expect(r.total).toBe(r.permitem + r.recusam);
    expect(r.recusam).toBe(r.total); // ofertas começam desligadas para todos
    expect((await listarFila(MASTER)).length).toBe(0);
  });
});

describe('indicadores e permissões (seções 20 e 22)', () => {
  it('cada indicador de comunicações é a contagem da lista de destino', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const painel = await obterPainelComunicacoes(MASTER);
    for (const i of painel.indicadores.filter((x) => x.para.startsWith('/admin/automacoes/fila?'))) {
      const status = new URLSearchParams(i.para.split('?')[1]).get('status') as Parameters<typeof listarFila>[1] extends infer F ? F extends { status?: infer S } ? S : never : never;
      expect([i.chave, (await listarFila(MASTER, { status })).length]).toEqual([i.chave, i.valor]);
    }
    const ativas = (await listarAutomacoes(MASTER)).filter((l) => l.automacao.status === 'ativa').length;
    expect(painel.indicadores.find((i) => i.chave === 'ativas')?.valor).toBe(ativas);
  });

  it('a equipe prepara; ativar, processar e mudar canais exige permissão própria', async () => {
    const modelo = (await repositorios.relacionamento.listarModelos()).find((m) => m.canal === 'app' && m.status === 'ativo') as NonNullable<Awaited<ReturnType<typeof repositorios.relacionamento.listarModelos>>[number]>;
    const rascunho = await salvarAutomacao(CARLA, { ...automacaoEmBranco(), nome: 'Preparada pela coordenação', objetivo: 'Teste', responsavel: 'Carla', modeloId: modelo.id }, AGORA);
    expect(rascunho.status).toBe('rascunho');
    await semPermissao(alterarStatusAutomacao(CARLA, rascunho.id, 'ativar', AGORA));
    await semPermissao(processarFilaAgora(CARLA, AGORA));
    const canal = (await repositorios.relacionamento.listarCanais())[0];
    await semPermissao(salvarCanal(CARLA, canal as NonNullable<typeof canal>));
    await semPermissao(diagnosticarComunicacoes(CARLA, MARIA));
    // Aviso avulso sem a ação "agendar" fica em rascunho até alguém programar.
    const aviso = await criarEnvioAvulso(CARLA, { titulo: 'Manutenção', texto: 'O aplicativo passa por ajustes no domingo.', destino: '/app/hoje', segmentoId: null, natureza: 'operacional', programadaPara: new Date(AGORA.getTime() + 86_400_000).toISOString() }, AGORA);
    expect(aviso.status).toBe('rascunho');
    await semPermissao(programarEnvioAvulso(CARLA, aviso.id, true, AGORA));
    await programarEnvioAvulso(MASTER, aviso.id, true, AGORA);
    expect((await listarEnviosAvulsos(MASTER)).find((l) => l.automacao.id === aviso.id)?.automacao.status).toBe('ativa');
  });

  it('e-mail e WhatsApp não podem ser ativados sem provedor', async () => {
    const whatsapp = (await repositorios.relacionamento.listarCanais()).find((c) => c.id === 'whatsapp');
    await expect(salvarCanal(MASTER, { ...(whatsapp as NonNullable<typeof whatsapp>), status: 'ativo' }, AGORA)).rejects.toBeInstanceOf(ErroEditorial);
  });

  it('diagnóstico do Master traz referências e motivos, sem texto de mensagem', async () => {
    await processarFilaAgora(MASTER, AGORA);
    const d = await diagnosticarComunicacoes(MASTER, MARIA);
    expect(d.length).toBeGreaterThan(0);
    expect(d.some((x) => x.status === 'duplicidade_impedida')).toBe(true);
    for (const x of d) expect(Object.keys(x).sort()).toEqual(['atualizadaEm', 'automacao', 'canal', 'gatilho', 'id', 'motivo', 'programadaPara', 'status', 'tentativas']);
  });
});
