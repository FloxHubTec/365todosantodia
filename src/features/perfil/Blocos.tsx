/**
 * Blocos do perfil e das telas da conta (PROMPT 08). Um só desenho para listas de atalhos,
 * pares rótulo e valor e indicadores do aplicativo do assinante.
 */
import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export interface Atalho {
  para: string;
  titulo: string;
  descricao?: string;
  icone: LucideIcon;
}

/** Lista de atalhos com ícone, título e descrição, cada linha com toque confortável. */
export function ListaAtalhos({ itens, rotulo }: { itens: Atalho[]; rotulo?: string }) {
  return (
    <ul aria-label={rotulo} className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
      {itens.map(({ para, titulo, descricao, icone: Icone }) => (
        <li key={`${para}-${titulo}`}>
          <Link to={para} className="flex min-h-16 items-center gap-4 rounded-grande px-5 py-3 foco-visivel hover:bg-card-selecionado">
            <Icone aria-hidden size={24} strokeWidth={1.75} className="shrink-0 text-destaque" />
            <span className="flex min-w-0 flex-1 flex-col wrap-break-word">
              <span className="text-titulo-item font-semibold">{titulo}</span>
              {descricao && <span className="text-apoio text-texto-secundario">{descricao}</span>}
            </span>
            <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export interface Dado {
  rotulo: string;
  valor: ReactNode;
}

/**
 * Pares rótulo e valor. Itens falsos são ignorados, para montar listas condicionais.
 * `embutida`: sem moldura própria, para uso dentro de um cartão.
 */
export function ListaDados({ itens, rotulo, embutida = false }: { itens: Array<Dado | false | null>; rotulo?: string; embutida?: boolean }) {
  return (
    <dl aria-label={rotulo} className={embutida ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 gap-3 rounded-grande border border-borda bg-card p-5'}>
      {itens.flatMap((d) =>
        d ? (
          <div key={d.rotulo} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <dt className="text-texto-secundario">{d.rotulo}</dt>
            <dd className="min-w-0 font-semibold wrap-anywhere text-right numeros-tabulares">{d.valor}</dd>
          </div>
        ) : [],
      )}
    </dl>
  );
}

/** Indicador do aplicativo. Leva à lista dos registros que formam o número (RN-06.1). */
export function IndicadorApp({ rotulo, valor, para }: { rotulo: string; valor: number | string; para?: string }) {
  const corpo = (
    <>
      <span className="font-titulo text-titulo-destaque font-semibold numeros-tabulares">{valor}</span>
      <span className="text-apoio text-texto-secundario">{rotulo}</span>
    </>
  );
  const classe = 'flex min-h-24 flex-col justify-between gap-1 rounded-grande border border-borda bg-card p-4';
  if (!para) return <div className={classe}>{corpo}</div>;
  return (
    <Link to={para} aria-label={`${rotulo}: ${valor}. Ver a lista`} className={`${classe} foco-visivel hover:bg-card-selecionado`}>
      {corpo}
      <span aria-hidden className="inline-flex items-center gap-1 text-legenda font-semibold text-link">
        Ver a lista <ChevronRight size={16} />
      </span>
    </Link>
  );
}
