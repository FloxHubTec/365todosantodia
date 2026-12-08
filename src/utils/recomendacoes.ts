/**
 * Sugestões pessoais (PROMPT 11, seção 11; RN-16.12). Só usa sinais autorizados: o que o plano
 * libera, favoritos e conteúdos começados ou concluídos. Nunca diário, planner, humor, crenças
 * ou qualquer inferência sobre a pessoa. Regra explicável: cada sugestão diz de onde veio.
 */
import type { Categoria, Conteudo, Id, ProgressoConteudo } from '@/types';
import { planoLibera } from './acessoInstitucional';

export interface EntradaRecomendacao {
  /** Conteúdos já visíveis para a pessoa (publicados, fora de coleção). */
  conteudos: Conteudo[];
  categorias: Pick<Categoria, 'id' | 'nome'>[];
  planoId: Id | null;
  favoritos: Id[];
  progresso: ProgressoConteudo[];
  limite?: number;
}

export interface Recomendacao {
  conteudo: Conteudo;
  /** Frase curta mostrada ao assinante. */
  motivo: string;
}

/** Peso de cada sinal: salvar e concluir dizem mais do que começar. */
const PESO = { favorito: 2, concluido: 2, iniciado: 1 } as const;

export function recomendarConteudos(e: EntradaRecomendacao): Recomendacao[] {
  const limite = e.limite ?? 4;
  const porId = new Map(e.conteudos.map((c) => [c.id, c]));
  const tocados = new Set([...e.favoritos, ...e.progresso.map((p) => p.conteudoId)]);
  // Interesse por tema, somado pelos sinais; guarda o sinal mais forte para explicar.
  const interesse = new Map<Id, { peso: number; sinal: 'favorito' | 'ouvido' }>();
  const somar = (c: Conteudo | undefined, peso: number, sinal: 'favorito' | 'ouvido') => {
    if (!c) return;
    for (const cat of [c.categoriaId, ...c.categoriasSecundarias]) {
      const atual = interesse.get(cat);
      interesse.set(cat, { peso: (atual?.peso ?? 0) + peso, sinal: atual?.sinal === 'favorito' || sinal === 'favorito' ? 'favorito' : 'ouvido' });
    }
  };
  for (const id of e.favoritos) somar(porId.get(id), PESO.favorito, 'favorito');
  for (const p of e.progresso) somar(porId.get(p.conteudoId), p.concluidoEm ? PESO.concluido : PESO.iniciado, 'ouvido');
  if (interesse.size === 0) return [];

  const nomes = new Map(e.categorias.map((c) => [c.id, c.nome]));
  const candidatos = e.conteudos
    .filter((c) => !tocados.has(c.id) && !c.somenteEmColecao && !c.indisponivel && planoLibera(c.planosAutorizados, e.planoId))
    .map((c) => {
      const temas = [c.categoriaId, ...c.categoriasSecundarias].filter((id) => interesse.has(id));
      const melhor = temas.sort((a, b) => (interesse.get(b)?.peso ?? 0) - (interesse.get(a)?.peso ?? 0))[0];
      return { c, peso: temas.reduce((s, id) => s + (interesse.get(id)?.peso ?? 0), 0), tema: melhor };
    })
    .filter((x) => x.peso > 0 && x.tema)
    .sort((a, b) => b.peso - a.peso || b.c.dataPublicacao.localeCompare(a.c.dataPublicacao) || a.c.id.localeCompare(b.c.id));

  return candidatos.slice(0, limite).map(({ c, tema }) => {
    const nome = nomes.get(tema as Id);
    const sinal = interesse.get(tema as Id)?.sinal;
    return { conteudo: c, motivo: nome ? (sinal === 'favorito' ? `Do tema ${nome}, que você salvou` : `Do tema ${nome}, que você tem acompanhado`) : 'Parecido com o que você salvou' };
  });
}
