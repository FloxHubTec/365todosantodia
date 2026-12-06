/**
 * Fábrica dos registros DEMONSTRATIVOS: valores padrão iguais aos que o cadastro
 * administrativo (PROMPT 10) vai preencher. Mantém os arquivos de dados curtos.
 */
import type { Categoria, Conteudo, EtapaJornada, Jornada } from '@/types';
import { midiaPorId } from './midias';

export const PLANOS = {
  mensal: '30000000-0000-4000-8000-000000000001',
  trimestral: '30000000-0000-4000-8000-000000000003',
  anual: '30000000-0000-4000-8000-000000000012',
} as const;

export const categoria = (modulo: Categoria['modulo'], prefixo: string, itens: Array<[string, string, string | null, string | null]>, paiId: string | null = null): Categoria[] =>
  itens.map(([nome, slug, icone, descricao], i) => ({ id: `cat-${prefixo}-${i + 1}`, modulo, nome, slug, icone, descricao, imagemUrl: null, paiId, ordem: i + 1, ativa: true }));

export type BaseConteudo = Pick<Conteudo, 'id' | 'titulo' | 'descricao' | 'categoriaId'> & Partial<Conteudo> & { midia?: string };

/** Resolve o arquivo pela biblioteca de mídias: nunca há duas cópias do mesmo arquivo. */
export function conteudo({ midia, ...c }: BaseConteudo): Conteudo {
  const arquivo = midia ? midiaPorId(midia) : null;
  const tipoMidia: Conteudo['tipoMidia'] = c.tipoMidia ?? (arquivo?.tipo === 'video' ? 'video' : arquivo?.tipo === 'pdf' ? 'pdf' : arquivo ? 'audio' : 'texto');
  return {
    autorId: 'autor-equipe',
    categoriasSecundarias: [],
    palavrasChave: [],
    tipoMidia,
    midiaId: arquivo?.id ?? null,
    arquivoUrl: arquivo?.url ?? null,
    formato: arquivo?.formato ?? null,
    tamanhoBytes: arquivo?.tamanhoBytes ?? null,
    paginas: arquivo?.paginas ?? null,
    legendas: [],
    capaUrl: null,
    duracaoSegundos: arquivo?.duracaoSegundos ?? null,
    texto: null,
    fonte: null,
    roteiro: null,
    checklist: null,
    pratica: null,
    materiais: [],
    bibliotecas: [],
    somenteEmColecao: false,
    dataProducao: '2024-01-15',
    dataPublicacao: '2024-02-01',
    classificacaoTemporal: 'atemporal',
    dataEspecifica: null,
    janela: null,
    reutilizavel: true,
    espacos: [],
    statusEditorial: 'publicado',
    publicarEm: null,
    planosAutorizados: [],
    permiteDownload: Boolean(arquivo?.permiteDownload),
    validadeAte: null,
    indisponivel: false,
    demonstrativo: true,
    ...c,
  };
}

export type BaseEtapa = Pick<EtapaJornada, 'id' | 'numero' | 'titulo'> & Partial<EtapaJornada>;
export const etapa = (e: BaseEtapa): EtapaJornada => ({
  descricao: null,
  moduloId: null,
  texto: null,
  conteudoIds: [],
  pergunta: null,
  materiais: [],
  liberaEm: null,
  planosAutorizados: [],
  permiteAnotacoes: false,
  ...e,
});

export type BaseJornada = Pick<Jornada, 'id' | 'tipo' | 'modulo' | 'slug' | 'titulo' | 'descricao' | 'finalidade' | 'etapas'> & Partial<Jornada>;
export const jornada = (j: BaseJornada): Jornada => ({
  subtitulo: null,
  autorId: 'autor-equipe',
  apresentadorId: null,
  categoriaId: null,
  capaUrl: null,
  duracaoDias: null,
  duracaoEstimadaMinutos: null,
  modulos: [],
  materiais: [],
  liberacao: { modo: 'imediata', inicioColetivo: null },
  palavrasChave: [],
  planosAutorizados: [],
  janela: null,
  edicao: null,
  acessoAposPeriodo: false,
  statusEditorial: 'publicado',
  publicarEm: null,
  ordem: 1,
  demonstrativo: true,
  ...j,
});
