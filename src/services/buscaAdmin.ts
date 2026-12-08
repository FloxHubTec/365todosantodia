/**
 * Busca global do painel (PROMPT 09, seção 38). Local, sem inteligência artificial externa.
 * Só procura nas áreas que o perfil pode ver e nunca em registros privados.
 */
import { repositorios } from '@/adapters';
import { CATALOGO_ROTAS } from '@/config/rotas';
import { correspondeBusca } from '@/utils/crm';
import { normalizar } from '@/utils/texto';
import { pode } from './permissoes';
import type { Operador } from './gestao';

export type GrupoBusca = 'Assinantes' | 'Planos' | 'Pedidos de ajuda' | 'Pagamentos' | 'Áreas do painel';

export interface ResultadoBuscaAdmin {
  grupo: GrupoBusca;
  id: string;
  titulo: string;
  detalhe: string;
  para: string;
}

const LIMITE_POR_GRUPO = 8;

export async function buscarNoPainel(op: Operador | null, termo: string): Promise<ResultadoBuscaAdmin[]> {
  const t = normalizar(termo);
  if (!op || t.length < 2) return [];
  const ctx = op.ctx;
  const resultados: ResultadoBuscaAdmin[] = [];
  const base = await repositorios.administracao.carregarBase();

  if (pode(ctx, 'assinantes', 'visualizar')) {
    const abreFicha = pode(ctx, 'crm', 'visualizar');
    resultados.push(
      ...base.registros
        .filter((r) => correspondeBusca(base, r, termo, { permitirIdTecnico: op.perfil === 'master' }))
        .slice(0, LIMITE_POR_GRUPO)
        .map((r) => ({
          grupo: 'Assinantes' as const,
          id: r.assinante.id,
          titulo: r.assinante.nome,
          detalhe: `${r.assinante.numeroPublico} · ${r.plano?.nome ?? 'Sem plano'}`,
          para: abreFicha ? `/admin/assinantes/${r.assinante.id}` : `/admin/assinantes?busca=${encodeURIComponent(r.assinante.numeroPublico)}`,
        })),
    );
  }
  if (pode(ctx, 'planos', 'visualizar'))
    resultados.push(...base.planos.filter((p) => normalizar(p.nome).includes(t)).map((p) => ({ grupo: 'Planos' as const, id: p.id, titulo: p.nome, detalhe: `Versão ${p.versao}`, para: `/admin/planos/${p.id}` })));
  if (pode(ctx, 'suporte', 'visualizar')) {
    const porId = new Map(base.registros.map((r) => [r.assinante.id, r.assinante.nome]));
    resultados.push(
      ...base.chamados
        .filter((c) => normalizar(c.numero).includes(t.replace(/\s/g, '')) || normalizar(c.assunto).includes(t))
        .slice(0, LIMITE_POR_GRUPO)
        .map((c) => ({ grupo: 'Pedidos de ajuda' as const, id: c.id, titulo: `${c.numero}: ${c.assunto}`, detalhe: porId.get(c.assinanteId) ?? '', para: `/admin/suporte/${c.id}` })),
    );
  }
  // Código de transação leva à ficha da pessoa, sem abrir dados financeiros protegidos.
  if (pode(ctx, 'financeiro', 'visualizar') && pode(ctx, 'crm', 'visualizar') && t.length >= 6) {
    const porId = new Map(base.registros.map((r) => [r.assinante.id, r.assinante.nome]));
    resultados.push(
      ...base.pagamentos
        .filter((p) => normalizar(p.codigo).includes(t.replace(/\s/g, '')))
        .slice(0, LIMITE_POR_GRUPO)
        .map((p) => ({ grupo: 'Pagamentos' as const, id: p.id, titulo: p.codigo, detalhe: porId.get(p.assinanteId) ?? '', para: `/admin/assinantes/${p.assinanteId}?secao=financeiro` })),
    );
  }
  const ambientes = op.perfil === 'master' ? ['admin', 'master'] : ['admin'];
  resultados.push(
    ...CATALOGO_ROTAS.filter((r) => ambientes.includes(r.ambiente) && r.situacao !== 'planejada' && !r.caminho.includes(':') && (!r.modulo || pode(ctx, r.modulo, r.acao ?? 'visualizar')) && normalizar(r.titulo).includes(t)).map((r) => ({
      grupo: 'Áreas do painel' as const,
      id: r.id,
      titulo: r.titulo,
      detalhe: r.grupo ?? '',
      para: r.caminho,
    })),
  );
  return resultados;
}
