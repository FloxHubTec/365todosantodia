import { describe, expect, it } from 'vitest';
import { aplicarMudancaChamado, type AutorChamado } from './suporteChamados';

const equipe: AutorChamado = { papel: 'equipe_365', id: 'u-equipe', nome: 'Carla Mendes' };
const floxhub: AutorChamado = { papel: 'floxhub', id: 'u-master', nome: 'Douglas Cuimar' };
const assinante: AutorChamado = { papel: 'assinante', id: 'u-assinante', nome: 'Maria' };
const em = '2026-12-16T15:00:00.000Z';

const chamado = (extra: Record<string, unknown> = {}) => ({
  id: 'c1',
  assinanteId: 'a1',
  status: 'aberto',
  nivel: 'primeiro_nivel',
  prioridade: 'normal',
  responsavel: null,
  resolvidoEm: null,
  encerradoEm: null,
  historico: [] as Array<Record<string, unknown>>,
  ...extra,
});

describe('escrita de chamados no servidor', () => {
  it('a equipe muda a situação permitida e o histórico cresce', () => {
    const antes = chamado();
    const depois = aplicarMudancaChamado(antes, { tipo: 'status', para: 'em_atendimento' }, equipe, em);
    expect(depois.status).toBe('em_atendimento');
    const historico = depois.historico as Array<Record<string, unknown>>;
    expect(historico).toHaveLength(1);
    expect(historico[0]).toMatchObject({ tipo: 'status', statusDe: 'aberto', statusPara: 'em_atendimento', autor: equipe, em });
    expect(antes.status).toBe('aberto');
  });

  it('o assinante não resolve nem atribui: só responde ou reabre', () => {
    expect(() => aplicarMudancaChamado(chamado(), { tipo: 'status', para: 'resolvido' }, assinante, em)).toThrow();
    expect(() => aplicarMudancaChamado(chamado(), { tipo: 'atribuicao', responsavel: null }, assinante, em)).toThrow();
    const reaberto = aplicarMudancaChamado(chamado({ status: 'resolvido' }), { tipo: 'status', para: 'reaberto', texto: 'Continua' }, assinante, em);
    expect(reaberto.status).toBe('reaberto');
  });

  it('a resposta do assinante devolve o pedido para atendimento', () => {
    const depois = aplicarMudancaChamado(chamado({ status: 'aguardando_informacoes' }), { tipo: 'mensagem', texto: 'Segue a informação' }, assinante, em);
    expect(depois.status).toBe('em_atendimento');
    expect(depois.historico).toHaveLength(2);
  });

  it('a equipe classifica o módulo afetado; o assinante não', () => {
    const depois = aplicarMudancaChamado(chamado(), { tipo: 'modulo', modulo: 'planos' }, equipe, em);
    expect(depois.moduloAfetado).toBe('planos');
    expect((depois.historico as Array<Record<string, unknown>>)[0]).toMatchObject({ tipo: 'nota_interna', publica: false });
    expect(() => aplicarMudancaChamado(chamado(), { tipo: 'modulo', modulo: 'planos' }, assinante, em)).toThrow();
    expect(() => aplicarMudancaChamado(chamado(), { tipo: 'modulo', modulo: 'fora do catalogo!' }, equipe, em)).toThrow();
  });

  it('transição inválida e análise técnica fora da FloxHub são recusadas', () => {
    expect(() => aplicarMudancaChamado(chamado(), { tipo: 'status', para: 'aberto' }, equipe, em)).toThrow();
    expect(() => aplicarMudancaChamado(chamado(), { tipo: 'registro_tecnico', categoria: 'analise', texto: 'Detalhe técnico' }, equipe, em)).toThrow();
    const tecnico = aplicarMudancaChamado(chamado({ status: 'encaminhado_floxhub' }), { tipo: 'registro_tecnico', categoria: 'analise', texto: 'Detalhe técnico' }, floxhub, em);
    expect((tecnico.historico as Array<Record<string, unknown>>)[0]).toMatchObject({ tipo: 'registro_tecnico', publica: false });
  });
});
