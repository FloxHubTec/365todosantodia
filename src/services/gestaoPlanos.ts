/**
 * Gestão de planos e benefícios (PROMPT 09, seções 18 a 20). Usa o mesmo catálogo do
 * aplicativo: o que muda aqui aparece em "Planos" e na liberação dos conteúdos.
 * Preços aprovados pela responsável em 17/12/2026 (PD-135); o marcador ilustrativo continua
 * ligado só no modo simulado, onde os valores são de demonstração.
 */
import { PLANO_GRATIS, planosPagos } from '@/utils/acessoInstitucional';
import { repositorios } from '@/adapters';
import type { Id, ItemVinculavel, Plano, PlanoCatalogo } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { formatarData, formatarMoeda } from '@/utils/formatacao';
import { alertasDoCatalogo, camposComerciaisAlterados, permissaoNecessaria, ROTULO_CAMPO } from '@/utils/planos';
import { exigir, registrarOperacao, type Operador } from './gestao';

export interface ResumoCatalogo {
  catalogo: PlanoCatalogo[];
  itens: ItemVinculavel[];
  alertas: string[];
  /** Assinaturas por plano e versão contratada (condições congeladas). */
  porVersao: Map<Id, Map<number, number>>;
}

export async function carregarCatalogoAdmin(op: Operador | null): Promise<ResumoCatalogo> {
  exigir(op, 'planos', 'visualizar');
  const [catalogo, itens, base] = await Promise.all([repositorios.planos.listarCatalogo(), repositorios.planos.listarItensVinculaveis(), repositorios.administracao.carregarBase()]);
  const porVersao = new Map<Id, Map<number, number>>();
  for (const r of base.registros) {
    const a = r.assinatura;
    if (!a || a.situacao === 'pendente') continue;
    const versao = a.condicoes?.planoVersao ?? 1;
    const mapa = porVersao.get(a.planoId) ?? new Map<number, number>();
    mapa.set(versao, (mapa.get(versao) ?? 0) + 1);
    porVersao.set(a.planoId, mapa);
  }
  return { catalogo, itens, alertas: alertasDoCatalogo(catalogo.map((r) => r.atual), itens), porVersao };
}

/**
 * Salva o plano verificando cada permissão envolvida: criar, editar textos, alterar preço e
 * condições (aprovar) e benefícios (gerenciar). Mudança comercial vira nova versão.
 */
export async function salvarPlano(op: Operador | null, plano: Plano, aPartirDe: string | null): Promise<PlanoCatalogo> {
  exigir(op, 'planos', 'visualizar');
  const existente = await repositorios.planos.obterCatalogo(plano.id);
  if (!existente) exigir(op, 'planos', 'criar');
  else {
    exigir(op, 'planos', 'editar');
    for (const acao of permissaoNecessaria(camposComerciaisAlterados(existente.atual, plano))) exigir(op, 'planos', acao);
    if (existente.atual.ativo !== plano.ativo || !!existente.atual.arquivadoEm !== !!plano.arquivadoEm) exigir(op, 'planos', 'aprovar');
  }
  const resultado = await repositorios.planos.salvar(plano, { aPartirDe, alteradaPor: op.autor.nome });
  const campos = existente ? camposComerciaisAlterados(existente.atual, plano) : [];
  const detalhe = !existente
    ? `Plano criado: ${formatarMoeda(plano.precoCentavos)} por ${plano.meses} meses`
    : campos.length
      ? `Nova versão ${resultado.futura ? `${resultado.futura.plano.versao}, a partir de ${formatarData(resultado.futura.aPartirDe)}` : resultado.atual.versao}: ${campos.map((c) => ROTULO_CAMPO[c]).join(', ')}`
      : 'Textos ou situação comercial alterados, sem nova versão';
  await registrarOperacao(op, 'planos', existente ? 'editar' : 'criar', { tipo: 'plano', id: plano.id, rotulo: plano.nome }, detalhe);
  return resultado;
}

export type MudancaSituacaoPlano = 'ativar' | 'desativar' | 'arquivar' | 'restaurar';

/** Desativar ou arquivar não cancela assinaturas existentes (seção 20). */
export async function mudarSituacaoPlano(op: Operador | null, id: Id, mudanca: MudancaSituacaoPlano): Promise<PlanoCatalogo> {
  exigir(op, 'planos', 'aprovar');
  const registro = await repositorios.planos.obterCatalogo(id);
  if (!registro) throw new ErroAcesso('desconhecido');
  const p = registro.atual;
  const novo: Plano =
    mudanca === 'ativar'
      ? { ...p, ativo: true, arquivadoEm: null }
      : mudanca === 'desativar'
        ? { ...p, ativo: false }
        : mudanca === 'arquivar'
          ? { ...p, ativo: false, arquivadoEm: new Date().toISOString() }
          : { ...p, arquivadoEm: null };
  const resultado = await repositorios.planos.salvar(novo, { aPartirDe: null, alteradaPor: op.autor.nome });
  await registrarOperacao(op, 'planos', mudanca, { tipo: 'plano', id, rotulo: p.nome }, `Situação comercial: ${mudanca}`);
  return resultado;
}

export async function descartarVersaoFutura(op: Operador | null, id: Id, nome: string): Promise<void> {
  exigir(op, 'planos', 'aprovar');
  await repositorios.planos.descartarVersaoFutura(id);
  await registrarOperacao(op, 'planos', 'descartar_versao_futura', { tipo: 'plano', id, rotulo: nome }, 'Versão futura descartada antes de entrar em vigor');
}

/** Inclui ou retira o item deste plano, mantendo os demais planos que já o liberam. */
export async function vincularItem(op: Operador | null, item: ItemVinculavel, planoId: Id, incluir: boolean, todosOsPlanos: Id[]): Promise<void> {
  exigir(op, 'planos', 'gerenciar');
  if (item.bloqueado) throw new ErroAcesso('sem_permissao');
  // Lista vazia significa "todos os planos": retirar um deles passa a listar os demais.
  const gratis = item.planosAutorizados.includes(PLANO_GRATIS);
  if (planoId === PLANO_GRATIS) {
    // E-book nunca entra no período grátis; o servidor também recusa.
    if (incluir && item.formato === 'E-book') throw new ErroAcesso('sem_permissao');
    await repositorios.planos.definirPlanosDoItem(item, [...planosPagos(item.planosAutorizados), ...(incluir ? [PLANO_GRATIS] : [])]);
    await registrarOperacao(op, 'planos', incluir ? 'incluir_beneficio' : 'retirar_beneficio', { tipo: 'plano', id: planoId, rotulo: item.titulo }, incluir ? 'Liberado no período grátis' : 'Retirado do período grátis');
    return;
  }
  todosOsPlanos = planosPagos(todosOsPlanos);
  const pagos = planosPagos(item.planosAutorizados);
  const atuais = pagos.length === 0 ? todosOsPlanos : pagos;
  const novos = incluir ? [...new Set([...atuais, planoId])] : atuais.filter((id) => id !== planoId);
  if (!incluir && novos.length === 0) throw new ErroAcesso('dados_invalidos');
  const final = todosOsPlanos.every((id) => novos.includes(id)) ? [] : novos;
  await repositorios.planos.definirPlanosDoItem(item, [...final, ...(gratis ? [PLANO_GRATIS] : [])]);
  await registrarOperacao(op, 'planos', incluir ? 'incluir_beneficio' : 'retirar_beneficio', { tipo: 'plano', id: planoId, rotulo: item.titulo }, final.length === 0 ? 'Liberado em todos os planos' : `Liberado em ${final.length} plano(s)`);
}
