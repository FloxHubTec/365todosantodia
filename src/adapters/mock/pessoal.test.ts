import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDS } from '@/mocks/dados';
import * as acervo from '@/mocks/pessoal';
import { estadoTecnicoLocal } from '@/services/diagnostico';
import { fecharBanco } from '@/storage/bancoLocal';
import { listarPendentes } from '@/storage/filaSincronizacao';
import type { RegistroDiario, Tarefa } from '@/types';
import { diagnosticoMock, usoMock } from './conteudos';
import { diarioMock, plannerMock } from './pessoal';

const MARIA = IDS.assinanteDemo;
const OUTRA = 'outra-pessoa';
const contexto = { jornadasAtivas: [], planoId: null };
const registro = (id: string, texto: string): RegistroDiario => ({ id, tipo: 'livre', titulo: null, texto, data: '2026-12-06', pergunta: null, vinculo: null, criadoEm: '2026-12-06T09:00:00-03:00', atualizadoEm: '2026-12-06T09:00:00-03:00' });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-06T09:00:00-03:00'));
});
afterEach(() => vi.useRealTimers());

describe('registros pessoais no aparelho (PROMPT 07)', () => {
  it('a demonstração é gravada uma vez e só para a conta de demonstração', async () => {
    expect(await diarioMock.registros.listar(MARIA)).toHaveLength(5);
    expect(await diarioMock.registros.listar(MARIA)).toHaveLength(5);
    expect(await plannerMock.tarefas.listar(MARIA)).toHaveLength(7);
    expect(await diarioMock.registros.listar(OUTRA)).toEqual([]);
    expect(await plannerMock.metas.listar(OUTRA)).toEqual([]);
  });

  it('isolamento: o que uma pessoa salva nunca aparece para outra', async () => {
    await diarioMock.registros.salvar(OUTRA, registro('r1', 'Texto da outra pessoa'));
    expect((await diarioMock.registros.listar(MARIA)).map((r) => r.id)).not.toContain('r1');
    await diarioMock.salvarRascunho(MARIA, { chave: 'novo', registroId: null, tipo: 'livre', titulo: '', texto: 'rascunho', data: '2026-12-06', pergunta: null, vinculo: null, atualizadoEm: '' });
    expect(await diarioMock.obterRascunho(OUTRA, 'novo')).toBeNull();
    expect((await diarioMock.obterRascunho(MARIA, 'novo'))?.texto).toBe('rascunho');
  });

  it('salvar de novo atualiza sem duplicar; vários registros no mesmo dia', async () => {
    await diarioMock.registros.salvar(OUTRA, registro('r1', 'primeira'));
    await diarioMock.registros.salvar(OUTRA, registro('r1', 'editada'));
    await diarioMock.registros.salvar(OUTRA, registro('r2', 'outra do mesmo dia'));
    const lista = await diarioMock.registros.listar(OUTRA);
    expect(lista.map((r) => r.texto).sort()).toEqual(['editada', 'outra do mesmo dia']);
    await diarioMock.registros.excluir(OUTRA, 'r1');
    expect(await diarioMock.registros.listar(OUTRA)).toHaveLength(1);
  });

  it('a pergunta do dia fica estável e guarda o texto exibido', async () => {
    const primeira = await diarioMock.obterPerguntaDoDia(OUTRA, '2026-12-06', contexto);
    expect(primeira?.perguntaId).toBe('perg-advento');
    // Mudança editorial depois: a atribuição do dia não muda.
    const original = acervo.perguntasDiario.find((p) => p.id === 'perg-advento');
    const textoOriginal = original?.texto;
    if (original) original.texto = 'Texto revisado pela administração';
    const segunda = await diarioMock.obterPerguntaDoDia(OUTRA, '2026-12-06', contexto);
    if (original && textoOriginal) original.texto = textoOriginal;
    expect(segunda).toEqual(primeira);
    expect(segunda?.texto).toBe(textoOriginal);
    // No dia seguinte, outra pergunta (o tema não se repete).
    expect((await diarioMock.obterPerguntaDoDia(OUTRA, '2026-12-07', contexto))?.perguntaId).toBe('perg-1');
  });

  it('humor: uma só base; a demonstração não sobrescreve escolha da pessoa', async () => {
    await usoMock.salvarHumor(MARIA, { data: '2026-12-05', humor: 'muito_bem', registradoEm: 'agora' });
    const lista = await usoMock.listarHumores(MARIA);
    expect(lista.find((h) => h.data === '2026-12-05')?.humor).toBe('muito_bem');
    expect(lista).toHaveLength(7);
    expect(await usoMock.listarHumores(OUTRA)).toEqual([]);
  });

  it('anotação de aula vira registro do diário com a origem', async () => {
    await usoMock.salvarAnotacao(OUTRA, { etapaId: 'aula-familia-1', texto: 'Ouvir até o fim', atualizadoEm: '2026-12-06T09:00:00-03:00', vinculo: { jornadaId: 'jor-serie-familia', etapaId: 'aula-familia-1', conteudoId: null, titulo: 'Série: aula', rota: '/app/escola/aulas/aula-familia-1' } });
    await usoMock.salvarAnotacao(OUTRA, { etapaId: 'aula-familia-1', texto: 'Ouvir até o fim, com calma', atualizadoEm: '2026-12-06T10:00:00-03:00' });
    const [r] = await diarioMock.registros.listar(OUTRA);
    expect(r).toMatchObject({ tipo: 'aula', texto: 'Ouvir até o fim, com calma', vinculo: { jornadaId: 'jor-serie-familia' } });
    expect((await usoMock.obterAnotacao(OUTRA, 'aula-familia-1'))?.texto).toBe('Ouvir até o fim, com calma');
  });

  it('a fila de sincronização e o diagnóstico nunca guardam o texto', async () => {
    await diarioMock.registros.salvar(OUTRA, registro('r1', 'segredo do diário'));
    await plannerMock.tarefas.salvar(OUTRA, { ...(acervo.sementeDemonstracao.tarefas[0] as Tarefa), id: 't1', titulo: 'tarefa íntima' });
    await diagnosticoMock.registrar({ tipo: 'falha_salvamento_local', assinanteId: OUTRA, planoId: null, conteudoId: null, jornadaId: null, codigo: 'diario_salvar', online: true, ocorridaEm: 'agora' });
    const tudo = JSON.stringify([await listarPendentes(), await diagnosticoMock.listar(OUTRA), await estadoTecnicoLocal()]);
    expect(tudo).not.toMatch(/segredo|íntima/);
    const estado = await estadoTecnicoLocal();
    expect(estado.armazenamentoDisponivel).toBe(true);
    expect(estado.operacoesPendentes).toBeGreaterThan(0);
    expect(Object.keys(estado).sort()).toEqual(['armazenamentoDisponivel', 'online', 'operacoesPendentes', 'verificadoEm', 'versaoAplicacao']);
  });

  it('modelos e perguntas não publicados não chegam ao assinante', async () => {
    expect((await plannerMock.listarModelos()).map((m) => m.id)).not.toContain('mod-rascunho');
    expect(await diarioMock.obterPergunta('perg-rascunho')).toBeNull();
    expect(await plannerMock.listarCategoriasMeta()).toContain('Finanças pessoais');
  });
});
