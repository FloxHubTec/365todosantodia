/**
 * O que já tem conteúdo publicado. O menu só leva a áreas com algo dentro: elas somem quando
 * ficam vazias e voltam sozinhas quando a equipe publica, sem alterar código.
 */
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import type { Biblioteca, Conteudo, Jornada, TipoJornada } from '@/types';

export const TIPOS_ESCOLA: TipoJornada[] = ['serie', 'curso', 'treinamento'];

/** Destinos sem regra aqui (diário, planner, orações) aparecem sempre. */
export function destinoTemConteudo(destino: string, conteudos: Conteudo[], jornadas: Jornada[]): boolean {
  const biblioteca = /^\/app\/explorar\/biblioteca\/([a-z]+)$/.exec(destino)?.[1] as Biblioteca | undefined;
  if (biblioteca) return conteudos.some((c) => c.bibliotecas.includes(biblioteca));
  if (destino === '/app/escola') return jornadas.some((j) => TIPOS_ESCOLA.includes(j.tipo));
  if (destino === '/app/travessias') return jornadas.some((j) => j.tipo === 'travessia');
  if (destino === '/app/espiritualidade/retiros') return jornadas.some((j) => j.tipo === 'retiro');
  if (destino === '/app/espiritualidade/exame') return conteudos.some((c) => c.pratica === 'exame_consciencia');
  return true;
}

export const categoriaTemConteudo = (id: string, conteudos: Conteudo[], jornadas: Jornada[]): boolean =>
  conteudos.some((c) => c.categoriaId === id || c.categoriasSecundarias.includes(id)) || jornadas.some((j) => j.categoriaId === id);

/** Enquanto carrega, só os destinos fixos aparecem; se a leitura falhar, nada é escondido. */
export function useComConteudo() {
  const consulta = useConsulta(async () => {
    const [conteudos, jornadas] = await Promise.all([listarConteudos({}), listarJornadas()]);
    return { conteudos, jornadas };
  }, []);
  const { conteudos, jornadas } = consulta.dados ?? { conteudos: [], jornadas: [] };
  const falhou = consulta.situacao === 'erro' && !consulta.dados;
  return {
    pronto: consulta.situacao !== 'carregando' || Boolean(consulta.dados),
    destino: (para: string) => falhou || destinoTemConteudo(para, conteudos, jornadas),
    categoria: (id: string) => falhou || categoriaTemConteudo(id, conteudos, jornadas),
  };
}
