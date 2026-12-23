/**
 * Fotografias padrão das capas, por tema. A capa escolhida na administração sempre vence; estas
 * cobrem o que ainda não tem capa própria, inclusive conteúdos novos. Arquivos em `public/capas`,
 * em dois tamanhos (o `-p` é o das listas). Autores e licenças em `creditosFotos.ts`.
 */
import type { AreaExplorar, Conteudo, Jornada, ModuloConteudo } from '@/types';
import { useCategorias } from './useAcervo';

export type TamanhoCapa = 'grande' | 'pequena';

const POR_CATEGORIA: Record<string, string> = {
  ansiedade: 'ansiedade',
  autoconhecimento: 'autoconhecimento',
  autoestima: 'autoestima',
  'cansaco-emocional': 'cansaco',
  cansaco: 'cansaco',
  culpa: 'culpa',
  fe: 'fe',
  'fe-no-cotidiano': 'fe',
  identidade: 'identidade',
  'limites-saudaveis': 'limites',
  perdao: 'perdao',
  recomecos: 'recomecos',
  relacionamentos: 'relacionamentos',
  'familia-e-relacionamentos': 'relacionamentos',
  solidao: 'solidao',
  oracoes: 'amanhecer',
  'conteudos-espirituais': 'boas-vindas',
  'livros-e-materiais': 'livro-e-oculos',
  'ferramentas-para-a-rotina': 'caderno',
};

/** Reflexões sem tema próprio (como as da jornada de 30 dias) alternam entre paisagens. */
const REFLEXOES = ['reflexao-lago', 'reflexao-aguas', 'reflexao-serra', 'reflexao-folhas', 'reflexao-rosa', 'reflexao-praia', 'caminho-na-mata', 'autoconhecimento', 'fe'];

const POR_AREA: Record<string, string> = {
  '/app/travessias': 'caminho-na-mata',
  '/app/escola': 'cafe-e-caderno',
  '/app/explorar/biblioteca/audios': 'gaita',
  '/app/explorar/biblioteca/videos': 'camera',
  '/app/explorar/biblioteca/leituras': 'livro-aberto',
  '/app/explorar/biblioteca/ferramentas': 'caderno',
  '/app/explorar/biblioteca/ebooks': 'livro-e-oculos',
};

const endereco = (nome: string, tamanho: TamanhoCapa) => `/capas/${nome}${tamanho === 'pequena' ? '-p' : ''}.webp`;

/** Sempre a mesma foto para o mesmo conteúdo. */
const alternar = (id: string) => REFLEXOES[[...id].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) % 9973, 0) % REFLEXOES.length] as string;

export function capaDoConteudo(c: Pick<Conteudo, 'id' | 'capaUrl' | 'pratica'>, slugCategoria: string | undefined, tamanho: TamanhoCapa): string {
  if (c.capaUrl) return c.capaUrl;
  if (c.pratica === 'oracao_manha') return endereco('amanhecer', tamanho);
  if (c.pratica === 'oracao_noite') return endereco('entardecer', tamanho);
  return endereco((slugCategoria && POR_CATEGORIA[slugCategoria]) || alternar(c.id), tamanho);
}

const POR_MODULO: Record<ModuloConteudo, string> = { espiritualidade: 'caminho-na-mata', mente: 'autoconhecimento', pausa: 'cansaco', escola: 'cafe-e-caderno', explorar: 'caminho-na-mata' };

export const capaDaJornada = (j: Pick<Jornada, 'capaUrl' | 'modulo'>, tamanho: TamanhoCapa = 'grande'): string => j.capaUrl ?? endereco(POR_MODULO[j.modulo], tamanho);

/** Área criada pela administração com outro destino continua com o ícone. */
export const capaDaArea = (a: Pick<AreaExplorar, 'destino'>): string | null => (POR_AREA[a.destino] ? endereco(POR_AREA[a.destino] as string, 'pequena') : null);

/** Nome escrito na capa do e-book; nos demais formatos a capa é só a fotografia. */
export const nomeNaCapa = (c: Pick<Conteudo, 'tipoMidia' | 'titulo'>): string | undefined => (c.tipoMidia === 'pdf' ? c.titulo.replace(/^e-?book:\s*/i, '') : undefined);

/** Capa de um conteúdo. Enquanto as categorias carregam, devolve null e a tela mostra o ícone. */
export function useCapaDe() {
  const { dados, situacao } = useCategorias();
  return (c: Pick<Conteudo, 'id' | 'capaUrl' | 'pratica' | 'categoriaId'>, tamanho: TamanhoCapa): string | null => {
    if (!dados && situacao === 'carregando' && !c.capaUrl && !c.pratica) return null;
    return capaDoConteudo(c, dados?.find((cat) => cat.id === c.categoriaId)?.slug, tamanho);
  };
}
