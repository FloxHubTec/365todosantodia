/**
 * Central financeira na Fase 1 (PROMPT 12). Faz o papel do servidor e do provedor de pagamento só
 * para demonstração: o registro externo é calculado dos próprios pagamentos, com as diferenças de
 * semente; estornos e contestações vêm da semente. Nenhuma chamada externa, nenhuma devolução real.
 */
import { cuponsSemente, divergenciasSemente, ocorrenciasSemente } from '@/mocks/financeiro';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { AjusteFinanceiro, AnaliseConciliacao, Cupom, OcorrenciaFinanceira, Pagamento, RegistroExterno } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { cronograma, transicaoPermitida } from '@/utils/financeiro';
import { dataCivil } from '@/utils/formatacao';
import type { FinanceiroRepository } from '../contratos';
import { gravarPagamentoAdministrativo, todosOsPagamentos } from './comercial';
import { listarHistoricoFinanceiro, registrarHistoricoFinanceiro } from './historicoFinanceiro';
import { esperar } from './latencia';

const ajustes = criarRepositorioLocal<AjusteFinanceiro>('demo_ajustes_financeiros', { sincronizar: false });
const analises = criarRepositorioLocal<AnaliseConciliacao>('demo_analises_conciliacao', { sincronizar: false });
const cupons = criarRepositorioLocal<Cupom>('demo_cupons', { sincronizar: false });

const ehContestacaoAberta = (o: OcorrenciaFinanceira) => o.tipo === 'chargeback' && (o.situacao === 'em_contestacao' || o.situacao === 'contestado');

/**
 * Registro do provedor simulado: cada parcela confirmada liquida na data prevista, a não ser que
 * tenha sido estornada ou esteja retida por contestação antes disso.
 */
function registrosExternos(pagamentos: Pagamento[], ocorrencias: OcorrenciaFinanceira[], agora: Date): RegistroExterno[] {
  const hoje = dataCivil(agora);
  const lista: RegistroExterno[] = [];
  for (const p of pagamentos) {
    if (!p.confirmadoEm) continue;
    const divergencia = divergenciasSemente[p.id];
    if (divergencia?.ausente) continue;
    const bloqueios = ocorrencias.filter((o) => o.pagamentoId === p.id && (o.tipo === 'estorno' || ehContestacaoAberta(o))).map((o) => dataCivil(new Date(o.ocorridaEm)));
    const bloqueio = bloqueios.sort()[0] ?? null;
    for (const parcela of cronograma(p)) {
      const primeira = parcela.numero === 1;
      const valor = primeira && divergencia?.valorBrutoCentavos !== undefined ? divergencia.valorBrutoCentavos : parcela.valorCentavos;
      const tarifa = primeira && divergencia?.tarifaCentavos !== undefined ? divergencia.tarifaCentavos : parcela.tarifaEstimadaCentavos;
      const liquida = parcela.liquidacaoPrevista <= hoje && (bloqueio === null || parcela.liquidacaoPrevista < bloqueio);
      lista.push({
        id: `SIM-${p.codigo}-${parcela.numero}`,
        pagamentoId: p.id,
        parcela: parcela.numero,
        valorBrutoCentavos: valor,
        tarifaCentavos: tarifa,
        valorLiquidoCentavos: valor - tarifa,
        liquidacaoPrevista: parcela.liquidacaoPrevista,
        liquidadoEm: liquida ? parcela.liquidacaoPrevista : null,
      });
    }
  }
  return lista;
}

async function mesclar<T>(sementes: T[], repo: { listar: () => Promise<Array<{ id: string; dados: T }>> }, id: (t: T) => string): Promise<T[]> {
  const mapa = new Map(sementes.map((s) => [id(s), s]));
  for (const r of await repo.listar().catch(() => [])) mapa.set(r.id, r.dados);
  return [...mapa.values()];
}

export const financeiroMock: FinanceiroRepository = {
  listarOcorrencias: async () => esperar([...ocorrenciasSemente]),
  listarRegistrosExternos: async (agora) => esperar(registrosExternos(await todosOsPagamentos(), ocorrenciasSemente, agora)),
  listarAjustes: async () => esperar((await ajustes.listar().catch(() => [])).map((r) => r.dados)),
  async registrarAjuste(a) {
    await ajustes.salvar(a.id, a);
    await esperar(undefined);
  },
  listarAnalises: async () => esperar((await analises.listar().catch(() => [])).map((r) => r.dados)),
  async salvarAnalise(a) {
    await analises.salvar(a.vendaId, a);
    await esperar(undefined);
  },
  listarCupons: async () => esperar(await mesclar(cuponsSemente, cupons, (c) => c.id)),
  async salvarCupom(c) {
    await cupons.salvar(c.id, c);
    await esperar(undefined);
  },
  listarHistorico: async () => esperar(await listarHistoricoFinanceiro()),
  async registrarHistorico(h) {
    await registrarHistoricoFinanceiro(h);
    await esperar(undefined);
  },
  async atualizarCobranca(pagamentoId, mudanca) {
    const atual = (await todosOsPagamentos()).find((p) => p.id === pagamentoId);
    if (!atual) throw new ErroAcesso('dados_invalidos');
    // Como o servidor fará: transição incompatível não é gravada (seção 8).
    if (mudanca.situacao && mudanca.situacao !== atual.situacao && !transicaoPermitida(atual.situacao, mudanca.situacao)) throw new ErroAcesso('dados_invalidos');
    return esperar(await gravarPagamentoAdministrativo({ ...atual, ...mudanca }));
  },
};
