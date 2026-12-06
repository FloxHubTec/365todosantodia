/**
 * Busca local sobre os metadados do acervo (A55, RF-160). Sem inteligência artificial e sem
 * serviço externo. Ignora maiúsculas, acentos e espaços a mais; todas as palavras digitadas
 * precisam aparecer em algum campo. Fase 2: o mesmo contrato chama a busca do servidor.
 */
import type { Autor, Categoria, ConsultaBusca, Conteudo, Jornada, ResultadoBusca, TipoResultadoBusca } from '@/types';
import { normalizar, palavras } from '@/utils/texto';

export interface AcervoBusca {
  conteudos: Conteudo[];
  jornadas: Jornada[];
  categorias: Categoria[];
  autores: Autor[];
}

export function tipoDoConteudo(c: Pick<Conteudo, 'bibliotecas' | 'tipoMidia'>): TipoResultadoBusca {
  if (c.bibliotecas.includes('ferramentas') || c.tipoMidia === 'exercicio') return 'ferramenta';
  if (c.tipoMidia === 'pdf') return 'ebook';
  if (c.tipoMidia === 'video') return 'video';
  if (c.tipoMidia === 'audio') return 'audio';
  return 'texto';
}

export const tipoDaJornada = (j: Pick<Jornada, 'tipo'>): TipoResultadoBusca => (j.tipo === 'travessia' ? 'jornada' : j.tipo === 'retiro' ? 'retiro' : 'serie');

type Campos = Array<[peso: number, texto: string | null | undefined]>;

/** Soma, por palavra, o maior peso entre os campos em que ela aparece. Zero se faltar alguma. */
function pontuar(termo: string, campos: Campos): number {
  const normalizados = campos.filter((c): c is [number, string] => Boolean(c[1])).map(([peso, texto]) => [peso, normalizar(texto)] as const);
  let total = 0;
  for (const p of palavras(termo)) {
    const melhor = Math.max(0, ...normalizados.filter(([, t]) => t.includes(p)).map(([peso]) => peso));
    if (melhor === 0) return 0;
    total += melhor;
  }
  const titulo = normalizados[0]?.[1] ?? '';
  return total + (titulo.includes(normalizar(termo)) ? 10 : 0);
}

const SERIES: Jornada['tipo'][] = ['serie', 'curso', 'treinamento'];

export function buscarNoAcervo(acervo: AcervoBusca, { termo, tipos, ordem = 'relevancia' }: ConsultaBusca): ResultadoBusca[] {
  if (palavras(termo).length === 0) return [];
  const categoria = new Map(acervo.categorias.map((c) => [c.id, c]));
  const autor = new Map(acervo.autores.map((a) => [a.id, a.nome]));
  const nomesCategoria = (id: string | null) => {
    const c = id ? categoria.get(id) : undefined;
    const pai = c?.paiId ? categoria.get(c.paiId) : undefined;
    return [c?.nome, pai?.nome].filter(Boolean).join(' ');
  };
  const colecoesDe = (conteudoId: string) => acervo.jornadas.filter((j) => j.etapas.some((e) => e.conteudoIds.includes(conteudoId)));
  const dataDaJornada = (j: Jornada) =>
    acervo.conteudos
      .filter((c) => j.etapas.some((e) => e.conteudoIds.includes(c.id)))
      .map((c) => c.dataPublicacao)
      .sort()
      .at(-1) ?? '';

  const resultados: ResultadoBusca[] = [];
  for (const c of acervo.conteudos) {
    if (c.somenteEmColecao) continue;
    const colecoes = colecoesDe(c.id);
    const relevancia = pontuar(termo, [
      [6, c.titulo],
      [4, c.palavrasChave.join(' ')],
      [3, [nomesCategoria(c.categoriaId), ...c.categoriasSecundarias.map(nomesCategoria)].join(' ')],
      [3, colecoes.map((j) => j.titulo).join(' ')],
      [2, autor.get(c.autorId)],
      [1, c.descricao],
    ]);
    if (relevancia > 0)
      resultados.push({ tipo: tipoDoConteudo(c), id: c.id, titulo: c.titulo, descricao: c.descricao, contexto: categoria.get(c.categoriaId)?.nome ?? null, relevancia, data: c.dataPublicacao, conteudoId: c.id, jornadaId: null, etapaId: null });
  }
  for (const j of acervo.jornadas) {
    const relevancia = pontuar(termo, [
      [6, j.titulo],
      [4, j.palavrasChave.join(' ')],
      [3, [j.subtitulo, nomesCategoria(j.categoriaId)].join(' ')],
      [2, j.etapas.map((e) => e.titulo).join(' ')],
      [2, autor.get(j.autorId)],
      [1, `${j.descricao} ${j.finalidade}`],
    ]);
    const data = dataDaJornada(j);
    if (relevancia > 0) resultados.push({ tipo: tipoDaJornada(j), id: j.id, titulo: j.titulo, descricao: j.descricao, contexto: null, relevancia, data, conteudoId: null, jornadaId: j.id, etapaId: null });
    if (!SERIES.includes(j.tipo)) continue;
    for (const e of j.etapas) {
      const modulo = j.modulos.find((m) => m.id === e.moduloId)?.titulo;
      const pontos = pontuar(termo, [
        [6, e.titulo],
        [3, j.titulo],
        [2, modulo],
        [1, [e.descricao, ...(e.texto ?? [])].join(' ')],
      ]);
      if (pontos > 0) resultados.push({ tipo: 'aula', id: e.id, titulo: e.titulo, descricao: `Aula ${e.numero} de ${j.titulo}`, contexto: j.titulo, relevancia: pontos, data, conteudoId: null, jornadaId: j.id, etapaId: e.id });
    }
  }

  const filtrados = tipos?.length ? resultados.filter((r) => tipos.includes(r.tipo)) : resultados;
  const porTitulo = (a: ResultadoBusca, b: ResultadoBusca) => a.titulo.localeCompare(b.titulo, 'pt-BR');
  const comparar: Record<NonNullable<ConsultaBusca['ordem']>, (a: ResultadoBusca, b: ResultadoBusca) => number> = {
    relevancia: (a, b) => b.relevancia - a.relevancia || porTitulo(a, b),
    recentes: (a, b) => b.data.localeCompare(a.data) || porTitulo(a, b),
    alfabetica: porTitulo,
  };
  return filtrados.sort(comparar[ordem]);
}
