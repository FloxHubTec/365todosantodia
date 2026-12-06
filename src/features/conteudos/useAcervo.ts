/** Autores e categorias mudam pouco: uma consulta por sessão do app. */
import { useConsulta } from '@/hooks/useConsulta';
import { listarAutores, listarCategorias } from '@/services/conteudos';
import type { Autor, Categoria } from '@/types';

let autores: Promise<Autor[]> | null = null;
let categorias: Promise<Categoria[]> | null = null;

function lembrar<T>(carregar: () => Promise<T>, ler: () => Promise<T> | null, guardar: (p: Promise<T> | null) => void): Promise<T> {
  const existente = ler();
  if (existente) return existente;
  const nova = carregar().catch((e: unknown) => {
    guardar(null); // falhou: a próxima tentativa consulta de novo
    throw e;
  });
  guardar(nova);
  return nova;
}

export function useAutores() {
  const consulta = useConsulta(() => lembrar(listarAutores, () => autores, (p) => (autores = p)), []);
  return new Map((consulta.dados ?? []).map((a) => [a.id, a]));
}

export function useCategorias() {
  return useConsulta(() => lembrar(listarCategorias, () => categorias, (p) => (categorias = p)), []);
}
