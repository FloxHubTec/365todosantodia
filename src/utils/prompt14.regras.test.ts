/**
 * PROMPT 14 · Regras puras de permissão e auditoria: resolução determinística igual ao `pode`,
 * restrições não delegáveis, conflitos, validação de funções e permissões individuais, simulador,
 * classificação e filtros da Central de Logs.
 */
import { describe, expect, it } from 'vitest';
import { MODULOS } from '@/config/modulos';
import { funcoes, IDS } from '@/mocks/dados';
import { pode } from '@/services/permissoes';
import type { Acao, Administrador, EventoAuditoria, ModuloChave, RegistroAdministrativo } from '@/types';
import { categoriaDaOperacao, contarPorCategoria, detalheSeguro, eventoDaOperacao, filtrarEventos, linhaDoTempo } from './auditoria';
import { AREAS_MODULOS, conflitosDoAdministrador, normalizarPermissoes, resolverPermissao, validarFuncao, validarPermissaoIndividual } from './permissoes';
import { simularPermissoes } from './simuladorPermissoes';

const adm = (a: Partial<Administrador> = {}): Administrador => ({ id: 'adm-teste', usuarioId: 'usuario-teste', situacao: 'ativo', funcaoIds: [IDS.funcaoCoordenacao], permissoesIndividuais: [], ...a });
const ctx = (a: Partial<Administrador> = {}) => ({ perfil: 'administrador' as const, administrador: adm(a), funcoes });
const todos = (Object.keys(MODULOS) as ModuloChave[]).flatMap((m) => (['visualizar', 'criar', 'editar', 'excluir', 'publicar', 'agendar', 'aprovar', 'exportar', 'autorizar', 'gerenciar', 'encaminhar', 'despublicar', 'arquivar', 'previsualizar'] as Acao[]).map((a) => [m, a] as const));

describe('resolução determinística (seção 7)', () => {
  it('é a mesma do pode para toda combinação de módulo e ação', () => {
    const contextos = [ctx(), ctx({ funcaoIds: [IDS.funcaoFinanceiro, IDS.funcaoEditorial] }), ctx({ situacao: 'suspenso' }), { perfil: 'master' as const, administrador: null, funcoes }, { perfil: 'assinante' as const, administrador: null, funcoes }];
    for (const c of contextos) for (const [m, a] of todos) expect(resolverPermissao(c, m, a).permitida, `${m}:${a}`).toBe(pode(c, m, a));
  });

  it('segue a ordem: não delegável, negação, concessão e função', () => {
    expect(resolverPermissao(ctx(), 'auditoria').motivo).toBe('nao_delegavel');
    expect(resolverPermissao(ctx({ permissoesIndividuais: [{ modulo: 'auditoria', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Tentativa de elevação' }] }), 'auditoria').permitida).toBe(false);
    const negada = ctx({ permissoesIndividuais: [{ modulo: 'assinantes', acao: 'visualizar', escopo: 'todos', tipo: 'negacao', motivo: 'Teste de negação' }, { modulo: 'assinantes', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Teste de concessão' }] });
    expect(resolverPermissao(negada, 'assinantes').motivo).toBe('negacao_individual');
    expect(resolverPermissao(ctx({ funcaoIds: [], permissoesIndividuais: [{ modulo: 'cupons', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Teste de concessão' }] }), 'cupons').motivo).toBe('concessao_individual');
    const porFuncao = resolverPermissao(ctx(), 'assinantes');
    expect(porFuncao.motivo).toBe('funcao');
    expect(porFuncao.funcoes).toContain('Coordenação 365');
    expect(resolverPermissao(ctx({ situacao: 'suspenso' }), 'assinantes').motivo).toBe('administrador_inativo');
    expect(resolverPermissao(ctx(), 'dashboard', 'excluir').motivo).toBe('acao_inexistente');
  });

  it('módulo desativado pelo Master nega mesmo com concessão, e nunca afeta o Master', () => {
    expect(resolverPermissao({ ...ctx(), modulosDesativados: ['assinantes'] }, 'assinantes').motivo).toBe('modulo_desativado');
    const comConcessao = ctx({ permissoesIndividuais: [{ modulo: 'assinantes', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Teste' }] });
    expect(resolverPermissao({ ...comConcessao, modulosDesativados: ['assinantes'] }, 'assinantes').permitida).toBe(false);
    expect(resolverPermissao({ perfil: 'master', administrador: null, funcoes, modulosDesativados: ['assinantes'] }, 'assinantes').permitida).toBe(true);
    expect(resolverPermissao({ ...ctx(), modulosDesativados: ['assinantes'] }, 'planos').permitida).toBe(true);
  });

  it('função arquivada não concede nada', () => {
    const arquivadas = funcoes.map((f) => ({ ...f, ativa: false }));
    expect(resolverPermissao({ perfil: 'administrador', administrador: adm(), funcoes: arquivadas }, 'assinantes').permitida).toBe(false);
  });

  it('a matriz organiza cada módulo uma única vez', () => {
    const modulos = AREAS_MODULOS.flatMap((a) => a.modulos);
    expect(new Set(modulos).size).toBe(modulos.length);
    expect([...modulos].sort()).toEqual((Object.keys(MODULOS) as ModuloChave[]).sort());
    expect(AREAS_MODULOS.find((a) => a.ambiente === 'ADM Master')?.modulos.every((m) => !MODULOS[m].delegavel)).toBe(true);
  });
});

describe('funções e permissões individuais (seções 6 e 8)', () => {
  const valida = { nome: 'Analista de relacionamento', descricao: 'Acompanha comunicações e segmentos.', permissoes: [{ modulo: 'marketing' as const, acao: 'visualizar' as const, escopo: 'todos' as const }] };

  it('aceita função válida e recusa nome repetido, curto, sem descrição ou sem permissão', () => {
    expect(validarFuncao(valida, funcoes)).toEqual([]);
    const campos = (f: typeof valida) => validarFuncao(f, funcoes).map((x) => x.campo);
    expect(campos({ ...valida, nome: 'coordenação 365' })).toEqual(['nome']);
    expect(campos({ ...valida, nome: 'AB' })).toEqual(['nome']);
    expect(campos({ ...valida, descricao: 'curta' })).toEqual(['descricao']);
    expect(campos({ ...valida, permissoes: [] })).toEqual(['permissoes']);
    expect(validarFuncao({ ...valida, id: IDS.funcaoCoordenacao, nome: 'Coordenação 365' }, funcoes)).toEqual([]);
  });

  it('nenhuma função recebe módulo exclusivo do ADM Master, ação inexistente ou escopo inválido', () => {
    for (const modulo of ['governanca', 'auditoria', 'split', 'integracoes', 'infraestrutura', 'config_distribuicao', 'ajustes_financeiros'] as const) {
      const faltas = validarFuncao({ ...valida, permissoes: [{ modulo, acao: 'visualizar', escopo: 'todos' }] }, funcoes);
      expect(faltas.map((f) => f.texto).join(' '), modulo).toMatch(/exclusivo do ADM Master/);
    }
    expect(validarFuncao({ ...valida, permissoes: [{ modulo: 'dashboard', acao: 'excluir', escopo: 'todos' }] }, funcoes)[0]?.texto).toMatch(/não existe/);
    expect(validarFuncao({ ...valida, permissoes: [{ modulo: 'carteira', acao: 'visualizar', escopo: 'todos' }] }, funcoes)[0]?.texto).toMatch(/escopo/);
  });

  it('normaliza permissões repetidas na ordem do catálogo', () => {
    const lista = normalizarPermissoes([
      { modulo: 'vendas', acao: 'exportar', escopo: 'todos' },
      { modulo: 'dashboard', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'vendas', acao: 'exportar', escopo: 'todos' },
    ]);
    expect(lista.map((p) => `${p.modulo}:${p.acao}`)).toEqual(['dashboard:visualizar', 'vendas:exportar']);
  });

  it('ninguém altera as próprias permissões, o ADM Master não recebe individuais e o motivo é obrigatório', () => {
    const p = { modulo: 'cupons' as const, acao: 'visualizar' as const, escopo: 'todos' as const, tipo: 'concessao' as const, motivo: 'Apoio na campanha de Natal' };
    expect(validarPermissaoIndividual(p, { usuarioId: 'eu', perfil: 'administrador' }, 'eu')?.problema).toBe('proprio');
    expect(validarPermissaoIndividual(p, { usuarioId: 'outro', perfil: 'master' }, 'eu')?.problema).toBe('master');
    expect(validarPermissaoIndividual({ ...p, modulo: 'auditoria' }, { usuarioId: 'outro', perfil: 'administrador' }, 'eu')?.problema).toBe('permissao');
    expect(validarPermissaoIndividual({ ...p, motivo: 'curto' }, { usuarioId: 'outro', perfil: 'administrador' }, 'eu')?.problema).toBe('motivo');
    expect(validarPermissaoIndividual(p, { usuarioId: 'outro', perfil: 'administrador' }, 'eu')).toBeNull();
  });
});

describe('conflitos e simulador (seção 9)', () => {
  it('aponta negação que bloqueia função, concessão repetida, função arquivada e suspensão', () => {
    const tipos = conflitosDoAdministrador(
      adm({
        situacao: 'suspenso',
        funcaoIds: [IDS.funcaoCoordenacao, 'funcao-inexistente'],
        permissoesIndividuais: [
          { modulo: 'assinantes', acao: 'visualizar', escopo: 'todos', tipo: 'negacao', motivo: 'Teste de negação' },
          { modulo: 'dashboard', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Teste de concessão' },
          { modulo: 'auditoria', acao: 'visualizar', escopo: 'todos', tipo: 'concessao', motivo: 'Tentativa de elevação' },
        ],
      }),
      funcoes,
    ).map((c) => c.tipo);
    expect(tipos).toEqual(expect.arrayContaining(['administrador_inativo', 'funcao_inexistente', 'negacao_sobre_funcao', 'concessao_redundante', 'permissao_invalida']));
  });

  it('mostra módulos, menu, rotas, escopo financeiro e restrições sem gravar nada', () => {
    const financeiro = simularPermissoes(adm({ funcaoIds: [IDS.funcaoFinanceiro] }), funcoes);
    expect(financeiro.escopoFinanceiro).toBe('Somente a conta 365');
    expect(financeiro.menu.some((m) => m.caminho === '/admin/financeiro/carteira')).toBe(true);
    expect(financeiro.rotas.find((r) => r.caminho === '/admin/financeiro/saques/novo')?.permitida).toBe(true);
    const auditoria = financeiro.areas.flatMap((a) => a.modulos).find((m) => m.modulo === 'auditoria');
    expect(auditoria?.acoes.every((a) => !a.permitida && a.motivo === 'nao_delegavel')).toBe(true);
    expect(financeiro.restricoes.join(' ')).toMatch(/Central de Logs e Auditoria/);
    expect(financeiro.permitidas + financeiro.bloqueadas).toBe(Object.values(MODULOS).reduce((t, m) => t + m.acoes.length, 0));
    const carla = simularPermissoes(adm({ permissoesIndividuais: [{ modulo: 'relatorios', acao: 'visualizar', escopo: 'todos', tipo: 'negacao', motivo: 'Demonstração de negação individual.' }] }), funcoes);
    expect(carla.menu.some((m) => m.titulo === 'Relatórios')).toBe(false);
    expect(carla.restricoes.some((r) => r.startsWith('Negado individualmente'))).toBe(true);
  });
});

describe('Central de Logs e Auditoria (seções 18 a 21)', () => {
  const op = (o: Partial<RegistroAdministrativo>): RegistroAdministrativo => ({ id: 'op-1', em: '2026-12-05T13:00:00.000Z', autor: { id: 'u-carla', nome: 'Carla Mendes', perfil: 'administrador' }, modulo: 'vendas', acao: 'exportar', alvo: { tipo: 'exportacao', id: null, rotulo: 'Vendas (CSV)' }, detalhe: '10 vendas', ...o });

  it('classifica cada registro de operação na categoria certa', () => {
    expect(categoriaDaOperacao('vendas', 'exportar', 'exportacao')).toBe('exportacoes');
    expect(categoriaDaOperacao('saques', 'criar', 'saque')).toBe('saques');
    expect(categoriaDaOperacao('split', 'editar', 'beneficiario')).toBe('beneficiarios');
    expect(categoriaDaOperacao('split', 'criar', 'regra_split')).toBe('split');
    expect(categoriaDaOperacao('governanca', 'gerenciar', 'administrador')).toBe('permissoes');
    expect(categoriaDaOperacao('conteudos', 'publicar', 'relatorio')).toBe('publicacoes');
    expect(categoriaDaOperacao('reembolsos', 'aprovar', 'reembolso')).toBe('financeiro');
    expect(categoriaDaOperacao('automacoes', 'gerenciar', 'automacao')).toBe('automacoes');
    expect(categoriaDaOperacao('assinantes', 'editar', 'assinante')).toBe('administrativa');
  });

  it('o evento da operação mostra o número do assinante, nunca o nome', () => {
    const e = eventoDaOperacao(op({ modulo: 'acessos', acao: 'liberacao_excepcional', alvo: { tipo: 'assinante', id: 'a1', rotulo: 'Maria Aparecida' } }), (id) => (id === 'a1' ? '365-22345678' : null));
    expect(e.assinanteNumero).toBe('365-22345678');
    expect(e.recurso?.rotulo).toBe('365-22345678');
    expect(JSON.stringify(e)).not.toContain('Maria');
    expect(e.origem).toBe('administracao_365');
  });

  const evento = (o: Partial<EventoAuditoria>): EventoAuditoria => ({ ...eventoDaOperacao(op({})), ...o });
  const lista = [
    evento({ id: 'e1', em: '2026-12-01T12:00:00.000Z', categoria: 'autenticacao', acao: 'entrada', resultado: 'falha', contexto: { dispositivo: 'celular', online: true, versao: '0.14.0' } }),
    evento({ id: 'e2', em: '2026-12-02T18:30:00.000Z', categoria: 'exportacoes', correlacao: 'sup-1', chamadoId: 'chamado-101' }),
    evento({ id: 'e3', em: '2026-12-03T09:00:00.000Z', categoria: 'suporte', responsavel: { id: 'u-master', nome: 'Operação FloxHub', perfil: 'master' }, assinanteNumero: '365-22345678', correlacao: 'sup-1' }),
  ];

  it('filtra por pessoa, número, período, horário, categoria, resultado, dispositivo, correlação e chamado', () => {
    const ids = (f: Parameters<typeof filtrarEventos>[1]) => filtrarEventos(lista, f).map((e) => e.id);
    expect(ids({})).toEqual(['e3', 'e2', 'e1']);
    expect(ids({ responsavel: 'carla' })).toEqual(['e2', 'e1']);
    expect(ids({ numero: '22345678' })).toEqual(['e3']);
    expect(ids({ de: '2026-12-02', ate: '2026-12-02' })).toEqual(['e2']);
    expect(ids({ horaDe: '15:00', horaAte: '16:00' })).toEqual(['e2']);
    expect(ids({ categoria: 'autenticacao', resultado: 'falha', dispositivo: 'celular' })).toEqual(['e1']);
    expect(ids({ correlacao: 'sup-1' })).toEqual(['e3', 'e2']);
    expect(ids({ chamado: 'chamado-101' })).toEqual(['e2']);
    expect(linhaDoTempo(lista, 'u-carla').map((e) => e.id)).toEqual(['e1', 'e2']);
    expect(contarPorCategoria(lista).find((c) => c.categoria === 'suporte')?.quantidade).toBe(1);
  });

  it('recusa detalhe com senha, token ou cartão', () => {
    expect(detalheSeguro('Entrada com e-mail e senha.')).toBe(true);
    expect(detalheSeguro('senha: 123456')).toBe(false);
    expect(detalheSeguro('token=abc')).toBe(false);
    expect(detalheSeguro('número do cartão 4111')).toBe(false);
  });
});
