/**
 * Split na Fase 1 (PROMPT 13). Faz o papel do servidor só para demonstração: regras, beneficiários,
 * saques simulados, configuração prevista do provedor e histórico ficam na base local. Nenhuma
 * transferência, nenhuma chamada externa, nenhuma credencial.
 */
import { REGRA_SPLIT_INICIAL } from '@/config/split';
import { beneficiariosSemente, gatewaySemente, saquesSemente } from '@/mocks/split';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { Beneficiario, ConfiguracaoGateway, HistoricoSplit, RegraSplit, Saque } from '@/types';
import type { SplitRepository } from '../contratos';
import { esperar } from './latencia';

const regras = criarRepositorioLocal<RegraSplit>('demo_regras_split', { sincronizar: false });
const beneficiarios = criarRepositorioLocal<Beneficiario>('demo_beneficiarios', { sincronizar: false });
const saques = criarRepositorioLocal<Saque>('demo_saques', { sincronizar: false });
const gateway = criarRepositorioLocal<ConfiguracaoGateway>('demo_config_gateway', { sincronizar: false });
const historico = criarRepositorioLocal<HistoricoSplit>('demo_historico_split', { sincronizar: false });

async function mesclar<T>(sementes: T[], repo: { listar: () => Promise<Array<{ id: string; dados: T }>> }, id: (t: T) => string): Promise<T[]> {
  const mapa = new Map(sementes.map((s) => [id(s), s]));
  for (const r of await repo.listar().catch(() => [])) mapa.set(r.id, r.dados);
  return [...mapa.values()];
}

/** Versões da regra, da mais antiga à mais recente. Usada também pelo checkout para gravar a versão. */
export async function regrasSplit(): Promise<RegraSplit[]> {
  return (await mesclar([REGRA_SPLIT_INICIAL], regras, (r) => r.versao)).sort((a, b) => a.vigenteDesde.localeCompare(b.vigenteDesde));
}

export const splitMock: SplitRepository = {
  listarRegras: async () => esperar(await regrasSplit()),
  async salvarRegras(lista) {
    for (const r of lista) await regras.salvar(r.versao, r);
    await esperar(undefined);
  },
  listarBeneficiarios: async () => esperar(await mesclar(beneficiariosSemente, beneficiarios, (b) => b.id)),
  async salvarBeneficiario(b) {
    await beneficiarios.salvar(b.id, b);
    await esperar(undefined);
  },
  listarSaques: async () => esperar(await mesclar(saquesSemente, saques, (s) => s.id)),
  async registrarSaque(s) {
    // Como o servidor fará: a mesma chave devolve o pedido já registrado, sem duplicar.
    const existente = (await mesclar(saquesSemente, saques, (x) => x.id)).find((x) => x.chaveIdempotencia === s.chaveIdempotencia);
    if (existente) return esperar(existente);
    await saques.salvar(s.id, s);
    return esperar(s);
  },
  obterGateway: async () => esperar((await gateway.obter('atual').catch(() => null))?.dados ?? gatewaySemente),
  async salvarGateway(c) {
    await gateway.salvar('atual', c);
    await esperar(undefined);
  },
  listarHistorico: async () => esperar((await historico.listar().catch(() => [])).map((r) => r.dados).sort((a, b) => b.em.localeCompare(a.em))),
  async registrarHistorico(h) {
    const registro: HistoricoSplit = { ...h, id: crypto.randomUUID(), em: new Date().toISOString() };
    await historico.salvar(registro.id, registro);
    await esperar(undefined);
  },
};
