/**
 * Relacionamento na Fase 1 (PROMPT 11): sementes com as versões locais por cima, pelo mesmo id.
 * Fila, versões e consentimentos ficam no IndexedDB deste aparelho e nunca saem dele. Nenhum
 * provedor de e-mail ou WhatsApp é chamado.
 */
import * as semente from '@/mocks/relacionamento';
import { lerPreferencia } from '@/storage/preferenciasLocais';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { Automacao, ConfiguracaoCanal, ExecucaoAutomacao, ModeloMensagem, RegistroConsentimento, VersaoRelacionamento } from '@/types';
import { chavePreferenciasNotificacao, ehNotificacoes } from '@/utils/preferenciasNotificacao';
import type { RelacionamentoRepository } from '../contratos';
import { esperar } from './latencia';

const automacoes = criarRepositorioLocal<Automacao>('demo_automacoes', { sincronizar: false });
const modelos = criarRepositorioLocal<ModeloMensagem>('demo_modelos_mensagem', { sincronizar: false });
const canais = criarRepositorioLocal<ConfiguracaoCanal>('demo_canais', { sincronizar: false });
const versoes = criarRepositorioLocal<VersaoRelacionamento<unknown> & { tipo: 'automacao' | 'modelo'; itemId: string }>('demo_versoes_relacionamento', { sincronizar: false });
const fila = criarRepositorioLocal<ExecucaoAutomacao>('demo_fila_automacoes', { sincronizar: false });
const consentimentos = criarRepositorioLocal<RegistroConsentimento>('consentimentos');

async function mesclar<T extends { id: string }>(sementes: T[], repo: { listar: () => Promise<Array<{ id: string; dados: T }>> }): Promise<T[]> {
  const mapa = new Map(sementes.map((s) => [s.id, s]));
  for (const r of await repo.listar().catch(() => [])) mapa.set(r.id, r.dados);
  return [...mapa.values()];
}

async function guardarVersao<T extends { id: string; versao: number }>(tipo: 'automacao' | 'modelo', anterior: T | undefined, por: string) {
  if (!anterior) return;
  await versoes.salvar(`${tipo}:${anterior.id}:${anterior.versao}`, { tipo, itemId: anterior.id, versao: anterior.versao, dados: anterior, em: new Date().toISOString(), por });
}

async function listarVersoes<T>(tipo: 'automacao' | 'modelo', id: string): Promise<VersaoRelacionamento<T>[]> {
  const lista = (await versoes.listar().catch(() => [])).map((r) => r.dados).filter((v) => v.tipo === tipo && v.itemId === id);
  return esperar(lista.sort((a, b) => b.versao - a.versao).map(({ versao, dados, em, por }) => ({ versao, dados: dados as T, em, por })));
}

export const relacionamentoMock: RelacionamentoRepository = {
  listarAutomacoes: async () => esperar(await mesclar(semente.automacoesSemente, automacoes)),
  async salvarAutomacao(a, por) {
    const anterior = (await mesclar(semente.automacoesSemente, automacoes)).find((x) => x.id === a.id);
    await guardarVersao('automacao', anterior, por);
    await automacoes.salvar(a.id, a);
    await esperar(undefined);
  },
  listarVersoesAutomacao: (id) => listarVersoes<Automacao>('automacao', id),
  listarModelos: async () => esperar(await mesclar(semente.modelosSemente, modelos)),
  async salvarModelo(m, por) {
    const anterior = (await mesclar(semente.modelosSemente, modelos)).find((x) => x.id === m.id);
    await guardarVersao('modelo', anterior, por);
    await modelos.salvar(m.id, m);
    await esperar(undefined);
  },
  listarVersoesModelo: (id) => listarVersoes<ModeloMensagem>('modelo', id),
  listarCanais: async () => esperar(await mesclar(semente.canaisSemente, canais)),
  async salvarCanal(c) {
    await canais.salvar(c.id, c);
    await esperar(undefined);
  },
  listarFila: async () => esperar((await fila.listar().catch(() => [])).map((r) => r.dados).sort((a, b) => b.programadaPara.localeCompare(a.programadaPara) || a.id.localeCompare(b.id))),
  async salvarItensFila(itens) {
    for (const i of itens) await fila.salvar(i.id, i);
    await esperar(undefined);
  },
  listarConsentimentos: async () => esperar((await consentimentos.listar().catch(() => [])).map((r) => r.dados).sort((a, b) => b.em.localeCompare(a.em))),
  async registrarConsentimento(r) {
    await consentimentos.salvar(r.id, r);
    await esperar(undefined);
  },
  obterPreferencias: async (assinanteId) => esperar(lerPreferencia(chavePreferenciasNotificacao(assinanteId), ehNotificacoes) ?? null),
};
