/**
 * PROMPT 14 · Governança, auditoria e sessão de suporte sobre a base da demonstração: só o ADM
 * Master administra; concessão e revogação valem na hora; ninguém eleva privilégios nem altera as
 * próprias permissões; a sessão de suporte é somente leitura na origem e fica registrada.
 */
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { simularPedidoDeSuporte } from '@/adapters/suporte';
import { administradores, assinantes, funcoes, IDS } from '@/mocks/dados';
import { FUNCAO_ATENDIMENTO } from '@/mocks/governanca';
import { fecharBanco } from '@/storage/bancoLocal';
import type { Sessao } from '@/types';
import { ErroEditorial } from '@/types/erros';
import { exportarEventos, listarEventos, obterEvento, obterLinhaDoTempo, registrarEvento } from './auditoria';
import { exigir, type Operador } from './gestao';
import {
  atribuirFuncoes,
  criarAdministrador,
  editarConta,
  definirPermissaoIndividual,
  duplicarFuncao,
  editarAdministrador,
  listarAdministradores,
  listarFuncoes,
  listarContas,
  mudarConta,
  mudarSituacao,
  mudarSituacaoFuncao,
  obterAdministrador,
  obterMatriz,
  revogarPermissaoIndividual,
  salvarFuncao,
  simular,
} from './governanca';
import { pode } from './permissoes';
import { confirmarSuporte, encerrarSessaoSuporte, enderecoDaSessao, iniciarSessaoSuporte, listarAlvos, prepararSessaoDoQuadro } from './sessaoSuporte';

const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: administradores.find((a) => a.id === IDS.administradorDemo) ?? null, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};
const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const AGORA = new Date('2026-12-05T15:00:00.000Z');
const MOTIVO = 'Ajuste de demonstração registrado no teste';
const semPermissao = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'sem_permissao' });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
});
afterEach(() => simularPedidoDeSuporte(null));

/** Contexto de autorização que a sessão da conta montaria agora, a partir da ficha atual. */
async function ctxDe(usuarioId: string) {
  const sessao = (await repositorios.autenticacao.identidadeParaSuporte(usuarioId)) as Sessao;
  return { perfil: sessao.perfil, administrador: sessao.administrador, funcoes: await repositorios.administracao.listarFuncoes() };
}

describe('autoridade exclusiva do ADM Master (seções 5, 6 e 8)', () => {
  it('administrador 365 não lista, não cria e não altera administradores nem funções', async () => {
    await semPermissao(listarAdministradores(CARLA));
    await semPermissao(criarAdministrador(CARLA, { nome: 'Pessoa Teste', email: 'teste@exemplo.invalid', telefone: '', departamento: 'Atendimento', funcaoIds: [] }, MOTIVO));
    await semPermissao(salvarFuncao(CARLA, { nome: 'Função nova', descricao: 'Descrição suficiente', permissoes: [{ modulo: 'dashboard', acao: 'visualizar', escopo: 'todos' }] }, MOTIVO));
    await semPermissao(mudarSituacao(CARLA, 'adm-demo-financeiro', 'suspender', MOTIVO));
  });

  it('lista os administradores com situação, funções e conflitos; arquivados só no filtro próprio', async () => {
    const lista = await listarAdministradores(MASTER);
    expect(lista[0]?.master).toBe(true);
    const julia = lista.find((l) => l.ficha.administrador.id === 'adm-demo-atendimento');
    expect(julia?.situacao).toBe('suspenso');
    expect(julia?.conflitos).toBeGreaterThan(0);
    expect(lista.find((l) => l.ficha.administrador.id === IDS.administradorDemo)?.funcoes.map((f) => f.nome)).toEqual(['Coordenação 365', 'Editorial']);
  });
});

describe('administradores (seção 5)', () => {
  it('cria convite com validação, histórico e registro de operação', async () => {
    await expect(criarAdministrador(MASTER, { nome: 'AB', email: 'invalido', telefone: '123', departamento: '', funcaoIds: ['nao-existe'] }, 'curto')).rejects.toBeInstanceOf(ErroEditorial);
    await expect(criarAdministrador(MASTER, { nome: 'Outra Carla', email: 'carla.mendes@exemplo.invalid', telefone: '', departamento: 'Coordenação', funcaoIds: [] }, MOTIVO)).rejects.toThrow('Revise');
    const ficha = await criarAdministrador(MASTER, { nome: 'Pedro Lima', email: 'pedro.lima@exemplo.invalid', telefone: '(81) 99000-0006', departamento: 'Atendimento', funcaoIds: [FUNCAO_ATENDIMENTO] }, MOTIVO, AGORA);
    expect(ficha.convite).toBe(true);
    expect(ficha.telefone).toBe('81990000006');
    const detalhe = await obterAdministrador(MASTER, ficha.administrador.id);
    expect(detalhe?.historico.map((h) => h.acao)).toEqual(['administrador_criado']);
    expect((await repositorios.administracao.listarOperacoes()).filter((o) => o.modulo === 'governanca')).toHaveLength(1);
    const ctx = await ctxDe(ficha.administrador.usuarioId);
    expect(pode(ctx, 'suporte', 'visualizar')).toBe(true);
    expect(pode(ctx, 'financeiro', 'visualizar')).toBe(false);
  });

  it('suspender tira o acesso na hora; reativar devolve; arquivar exige suspensão e tira da lista', async () => {
    const id = 'adm-demo-financeiro';
    const usuario = 'usuario-demo-financeiro';
    expect(pode(await ctxDe(usuario), 'carteira', 'visualizar')).toBe(true);
    await expect(mudarSituacao(MASTER, id, 'arquivar', MOTIVO)).rejects.toThrow('Suspenda antes de arquivar');
    await mudarSituacao(MASTER, id, 'suspender', MOTIVO);
    expect(pode(await ctxDe(usuario), 'carteira', 'visualizar')).toBe(false);
    await mudarSituacao(MASTER, id, 'reativar', MOTIVO);
    expect(pode(await ctxDe(usuario), 'carteira', 'visualizar')).toBe(true);
    await mudarSituacao(MASTER, id, 'suspender', MOTIVO);
    await mudarSituacao(MASTER, id, 'arquivar', MOTIVO);
    expect((await listarAdministradores(MASTER)).some((l) => l.ficha.administrador.id === id)).toBe(false);
    expect((await listarAdministradores(MASTER, { situacao: 'arquivado' })).map((l) => l.ficha.administrador.id)).toEqual([id]);
    expect((await obterAdministrador(MASTER, id))?.historico.map((h) => h.acao)).toEqual(['administrador_arquivado', 'administrador_suspenso', 'administrador_reativado', 'administrador_suspenso']);
  });

  it('concede, nega e revoga individualmente; a negação vence a função na hora', async () => {
    const id = IDS.administradorDemo;
    expect(pode(await ctxDe(IDS.usuarioAdminDemo), 'assinantes', 'visualizar')).toBe(true);
    await definirPermissaoIndividual(MASTER, id, { modulo: 'assinantes', acao: 'visualizar', escopo: 'todos', tipo: 'negacao', motivo: 'Afastamento temporário da coordenação' });
    expect(pode(await ctxDe(IDS.usuarioAdminDemo), 'assinantes', 'visualizar')).toBe(false);
    await revogarPermissaoIndividual(MASTER, id, { modulo: 'assinantes', acao: 'visualizar' }, 'Retorno da coordenação ao trabalho');
    expect(pode(await ctxDe(IDS.usuarioAdminDemo), 'assinantes', 'visualizar')).toBe(true);
    await definirPermissaoIndividual(MASTER, id, { modulo: 'cupons', acao: 'gerenciar', escopo: 'todos', tipo: 'concessao', motivo: 'Campanha de Natal com cupons' });
    expect(pode(await ctxDe(IDS.usuarioAdminDemo), 'cupons', 'gerenciar')).toBe(true);
    const historico = (await obterAdministrador(MASTER, id))?.historico.map((h) => h.acao);
    expect(historico).toEqual(['permissao_concedida', 'permissao_revogada', 'permissao_negada']);
  });

  it('impede elevação de privilégio, mudança na própria conta e na conta ADM Master', async () => {
    await expect(definirPermissaoIndividual(MASTER, IDS.administradorDemo, { modulo: 'auditoria', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Tentativa de elevação de privilégio' })).rejects.toThrow('exclusivo do ADM Master');
    await expect(definirPermissaoIndividual(MASTER, IDS.administradorMaster, { modulo: 'cupons', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Conta master não recebe individuais' })).rejects.toThrow();
    await expect(mudarSituacao(MASTER, IDS.administradorMaster, 'suspender', MOTIVO)).rejects.toThrow('Ninguém altera a própria conta');
    await expect(atribuirFuncoes(MASTER, IDS.administradorDemo, ['funcao-inexistente'], MOTIVO)).rejects.toThrow('funções ativas');
    await expect(editarAdministrador(MASTER, IDS.administradorDemo, { nome: 'Carla Mendes', email: 'carla.mendes@exemplo.invalid', telefone: '81990000002', departamento: 'Coordenação' }, MOTIVO)).rejects.toThrow('Nada foi alterado');
  });
});

describe('funções (seções 6 e 7)', () => {
  it('cria, edita com diferença no histórico, duplica e arquiva; arquivar tira a permissão de quem tem', async () => {
    const nova = await salvarFuncao(MASTER, { nome: 'Consultor autorizado', descricao: 'Consulta indicadores e relatórios sem exportar.', permissoes: [{ modulo: 'dashboard', acao: 'visualizar', escopo: 'todos' }] }, MOTIVO);
    const editada = await salvarFuncao(MASTER, { id: nova.id, nome: nova.nome, descricao: nova.descricao, permissoes: [...nova.permissoes, { modulo: 'relatorios', acao: 'visualizar', escopo: 'todos' }] }, MOTIVO);
    expect(editada.permissoes).toHaveLength(2);
    await expect(salvarFuncao(MASTER, { nome: 'Elevação', descricao: 'Tentativa de conceder auditoria.', permissoes: [{ modulo: 'auditoria', acao: 'visualizar', escopo: 'todos' }] }, MOTIVO)).rejects.toBeInstanceOf(ErroEditorial);
    const copia = await duplicarFuncao(MASTER, IDS.funcaoFinanceiro, MOTIVO);
    expect(copia.nome).toBe('Cópia de Financeiro 365');
    expect((await duplicarFuncao(MASTER, IDS.funcaoFinanceiro, MOTIVO)).nome).toBe('Cópia 2 de Financeiro 365');
    expect(pode(await ctxDe('usuario-demo-financeiro'), 'carteira', 'visualizar')).toBe(true);
    await mudarSituacaoFuncao(MASTER, IDS.funcaoFinanceiro, false, MOTIVO);
    expect(pode(await ctxDe('usuario-demo-financeiro'), 'carteira', 'visualizar')).toBe(false);
    expect((await listarFuncoes(MASTER)).some((l) => l.funcao.id === IDS.funcaoFinanceiro)).toBe(false);
    expect((await listarFuncoes(MASTER, true)).find((l) => l.funcao.id === IDS.funcaoFinanceiro)?.funcao.ativa).toBe(false);
    const historico = await repositorios.governanca.listarHistorico();
    expect(historico.find((h) => h.acao === 'funcao_editada')?.detalhe).toMatch(/Entram: Relatórios: Ver/);
  });

  it('matriz e simulador refletem as funções e não gravam nada', async () => {
    const matriz = await obterMatriz(MASTER);
    const financeiro = matriz.funcoes.findIndex((f) => f.id === IDS.funcaoFinanceiro);
    const carteira = matriz.areas.flatMap((a) => a.modulos).find((m) => m.modulo === 'carteira');
    expect(carteira?.acoes.find((a) => a.acao === 'visualizar')?.porFuncao[financeiro]).toBe('conta_365');
    const antes = (await repositorios.governanca.listarHistorico()).length;
    const r = await simular(MASTER, { funcaoIds: [FUNCAO_ATENDIMENTO], individuais: [] });
    expect(r.menu.some((m) => m.caminho === '/admin/suporte')).toBe(true);
    expect((await repositorios.governanca.listarHistorico()).length).toBe(antes);
    await semPermissao(simular(CARLA, { funcaoIds: [], individuais: [] }));
  });
});

describe('Central de Logs e Auditoria (seções 18 a 21)', () => {
  it('só o ADM Master consulta; junta eventos e operações; exportação vira evento', async () => {
    await semPermissao(listarEventos(CARLA, {}));
    await registrarEvento({ categoria: 'autenticacao', acao: 'entrada', responsavel: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes', perfil: 'administrador' }, resultado: 'sucesso', origem: 'aplicativo', detalhe: 'Entrada com e-mail e senha.' });
    await criarAdministrador(MASTER, { nome: 'Pedro Lima', email: 'pedro.lima@exemplo.invalid', telefone: '', departamento: 'Atendimento', funcaoIds: [] }, MOTIVO);
    const todos = await listarEventos(MASTER, {});
    expect(todos.some((e) => e.categoria === 'permissoes' && e.modulo === 'governanca')).toBe(true);
    expect(todos.some((e) => e.demonstracao)).toBe(true);
    expect((await listarEventos(MASTER, { categoria: 'autenticacao', resultado: 'sucesso', demonstracao: undefined } as never)).length).toBeGreaterThan(0);
    const arquivo = await exportarEventos(MASTER, { categoria: 'permissoes' }, 'categoria: alterações de permissões', AGORA);
    expect(arquivo.conteudo.split(/\r?\n/)[0]).toContain('"Categoria"');
    expect((await listarEventos(MASTER, { categoria: 'exportacoes' })).some((e) => e.acao === 'exportar_auditoria')).toBe(true);
    const linha = await obterLinhaDoTempo(MASTER, IDS.usuarioAdminDemo);
    expect(linha.eventos.length).toBeGreaterThan(0);
    expect(linha.eventos.every((e) => e.responsavel.id === IDS.usuarioAdminDemo)).toBe(true);
  });

  it('não grava detalhe com senha, token ou cartão e nenhum evento traz conteúdo íntimo', async () => {
    expect(await registrarEvento({ categoria: 'erros', acao: 'falha', responsavel: { id: null, nome: 'Aplicativo', perfil: 'sistema' }, resultado: 'falha', origem: 'sistema', detalhe: 'senha: 123456' })).toBeNull();
    const texto = JSON.stringify(await listarEventos(MASTER, {}));
    expect(texto).not.toMatch(/senha\s*[:=]|token\s*[:=]|cvv|gratidão de|diário de/i);
  });
});

describe('sessão de suporte (seções 10 a 14)', () => {
  const maria = assinantes[0];

  it('exige ADM Master, motivo e alvo válido; registra início e fim com a mesma correlação', async () => {
    if (!maria) throw new Error('semente sem assinante');
    await semPermissao(iniciarSessaoSuporte(CARLA, { tipo: 'assinante', alvoId: maria.id, motivo: MOTIVO, chamadoId: null }));
    await expect(iniciarSessaoSuporte(MASTER, { tipo: 'assinante', alvoId: maria.id, motivo: 'curto', chamadoId: null })).rejects.toBeInstanceOf(ErroEditorial);
    const alvos = await listarAlvos(MASTER);
    expect(alvos.administradores.some((a) => a.id === IDS.administradorMaster)).toBe(false);
    const s = await iniciarSessaoSuporte(MASTER, { tipo: 'assinante', alvoId: maria.id, motivo: 'Pessoa relata que o áudio do dia não abre', chamadoId: 'chamado-101' }, AGORA);
    expect(s.alvo.numero).toBe(maria.numeroPublico);
    expect(enderecoDaSessao(s, '/master/auditoria')).toBe(`/app/hoje?suporte=${s.id}`);
    expect(enderecoDaSessao(s, '/app/explorar')).toBe(`/app/explorar?suporte=${s.id}`);
    await encerrarSessaoSuporte(MASTER, s.id, AGORA);
    const eventos = await listarEventos(MASTER, { correlacao: s.id });
    expect(eventos.map((e) => e.acao).sort()).toEqual(['sessao_suporte_encerrada', 'sessao_suporte_iniciada']);
    expect(eventos.every((e) => e.chamadoId === 'chamado-101' && e.assinanteNumero === maria.numeroPublico)).toBe(true);
    const detalhe = await obterEvento(MASTER, eventos[0]?.id ?? '');
    expect(detalhe?.relacionados).toHaveLength(1);
  });

  it('o quadro só aceita a conta que abriu a sessão, enquanto vigente; identidade sem senha', async () => {
    if (!maria) throw new Error('semente sem assinante');
    const s = await iniciarSessaoSuporte(MASTER, { tipo: 'assinante', alvoId: maria.id, motivo: 'Conferir conteúdos liberados no plano', chamadoId: null });
    const master = (await repositorios.autenticacao.identidadeParaSuporte(IDS.usuarioMasterDemo)) as Sessao;
    const carla = (await repositorios.autenticacao.identidadeParaSuporte(IDS.usuarioAdminDemo)) as Sessao;
    expect(await prepararSessaoDoQuadro(s.id, carla)).toBeNull();
    expect(await prepararSessaoDoQuadro(s.id, null)).toBeNull();
    const pronta = await prepararSessaoDoQuadro(s.id, master);
    expect(pronta?.identidade.assinante?.id).toBe(maria.id);
    expect(await prepararSessaoDoQuadro(s.id, master, new Date(Date.now() + 5 * 3_600_000))).toBeNull();
    await encerrarSessaoSuporte(MASTER, s.id);
    expect(await prepararSessaoDoQuadro(s.id, master)).toBeNull();
  });

  it('somente leitura na origem: dados íntimos vazios, uso sem gravação, gravação local recusada e ações administrativas bloqueadas', async () => {
    if (!maria) throw new Error('semente sem assinante');
    await repositorios.diario.registros.salvar(maria.id, { id: 'reg-1', tipo: 'livre', titulo: 'Particular', texto: 'Texto íntimo', criadoEm: AGORA.toISOString(), atualizadoEm: AGORA.toISOString() } as never);
    const registrosAntes = (await repositorios.diario.registros.listar(maria.id)).length;
    expect(registrosAntes).toBeGreaterThan(0);
    const s = await iniciarSessaoSuporte(MASTER, { tipo: 'assinante', alvoId: maria.id, motivo: 'Conferir conteúdos liberados no plano', chamadoId: null });
    simularPedidoDeSuporte(s.id);
    confirmarSuporte(s);
    expect(await repositorios.diario.registros.listar(maria.id)).toEqual([]);
    expect(await repositorios.uso.listarHumores(maria.id)).toEqual([]);
    await repositorios.uso.definirFavorito(maria.id, 'cont-pausa-fe', true);
    await expect(repositorios.crm.salvarSegmento({ id: 'seg-x', nome: 'Segmento proibido' } as never)).rejects.toMatchObject({ motivo: 'somente_leitura' });
    expect(() => exigir(MASTER, 'assinantes', 'editar')).toThrow();
    expect(() => exigir(MASTER, 'assinantes', 'visualizar')).not.toThrow();
    await encerrarSessaoSuporte(MASTER, s.id);
    simularPedidoDeSuporte(null);
    expect(await repositorios.uso.listarFavoritos(maria.id)).not.toContain('cont-pausa-fe');
    expect(await repositorios.diario.registros.listar(maria.id)).toHaveLength(registrosAntes);
  });
});

describe('gestão de contas em Usuários (C09)', () => {
  const conta = async (usuarioId: string) => (await listarContas(MASTER)).find((c) => c.usuarioId === usuarioId);
  const contaExistente = async (usuarioId: string) => {
    const achada = await conta(usuarioId);
    if (!achada) throw new Error('conta não encontrada');
    return achada;
  };

  it('cada pessoa aparece uma vez e a conta Master fica protegida', async () => {
    const contas = await listarContas(MASTER);
    expect(new Set(contas.map((c) => c.usuarioId)).size).toBe(contas.length);
    expect(contas.find((c) => c.tipo === 'master')?.alteravel).toBe(false);
    await semPermissao(listarContas(CARLA));
  });

  it('suspende e libera um assinante e alguém da equipe', async () => {
    for (const id of [IDS.usuarioAssinanteDemo, IDS.usuarioAdminDemo]) {
      const alvo = await contaExistente(id);
      await semPermissao(mudarConta(CARLA, alvo, 'suspender', MOTIVO));
      await mudarConta(MASTER, alvo, 'suspender', MOTIVO);
      expect((await conta(id))?.situacao).toBe('suspensa');
      await mudarConta(MASTER, alvo, 'liberar', MOTIVO);
      expect((await conta(id))?.situacao).toBe('ativa');
    }
  });

  it('exclui só com o e-mail certo, e a conta sai da lista', async () => {
    const alvo = await contaExistente(IDS.usuarioAssinanteDemo);
    await expect(mudarConta(MASTER, alvo, 'excluir', MOTIVO, 'outro@exemplo.invalid')).rejects.toBeInstanceOf(ErroEditorial);
    expect(await conta(IDS.usuarioAssinanteDemo)).toBeDefined();
    await mudarConta(MASTER, alvo, 'excluir', MOTIVO, alvo.email);
    expect(await conta(IDS.usuarioAssinanteDemo)).toBeUndefined();
  });

  it('edita nome e telefone de assinante e equipe, sem mexer no e-mail', async () => {
    for (const id of [IDS.usuarioAssinanteDemo, IDS.usuarioAdminDemo]) {
      const alvo = await contaExistente(id);
      await semPermissao(editarConta(CARLA, alvo, { nome: 'Nome Corrigido', telefone: '' }));
      await expect(editarConta(MASTER, alvo, { nome: 'Nome Corrigido', telefone: '123' })).rejects.toBeInstanceOf(ErroEditorial);
      await editarConta(MASTER, alvo, { nome: 'Nome Corrigido', telefone: '(81) 99999-0000' });
      expect(await conta(id)).toMatchObject({ nome: 'Nome Corrigido', telefone: '81999990000', email: alvo.email });
    }
  });
});
