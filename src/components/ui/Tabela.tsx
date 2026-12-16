import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { Ordenacao } from '@/types';
import { cx } from '@/utils/classes';
import { EsqueletoLista } from './Carregando';
import { EstadoVazio } from './Estados';

export interface ColunaTabela<T, C extends string = string> {
  chave: C;
  titulo: string;
  render: (item: T) => ReactNode;
  /** Números e valores à direita (DESIGN_SYSTEM 14.2). */
  alinhamento?: 'esquerda' | 'direita' | 'centro';
  ordenavel?: boolean;
  /** Primeira coluna vira cabeçalho de linha para leitores de tela. */
  cabecalhoLinha?: boolean;
}

interface Props<T, C extends string> {
  legenda: string;
  colunas: ColunaTabela<T, C>[];
  itens: T[];
  chaveItem: (item: T) => string;
  ordenacao?: Ordenacao<C>;
  aoOrdenar?: (o: Ordenacao<C>) => void;
  carregando?: boolean;
  vazio: ReactNode;
}

const alinhar = { esquerda: 'text-left', direita: 'text-right', centro: 'text-center' } as const;

/** Tabela de dados administrativa: cabeçalho fixo, ordenação com aria-sort e rolagem interna. */
export function Tabela<T, C extends string>({ legenda, colunas, itens, chaveItem, ordenacao, aoOrdenar, carregando, vazio }: Props<T, C>) {
  if (carregando && itens.length === 0) return <EsqueletoLista linhas={5} rotulo={`Carregando ${legenda.toLowerCase()}`} />;
  if (itens.length === 0) {
    // Texto simples vira um estado vazio de verdade; telas que já montam o seu continuam mandando o nó.
    return typeof vazio === 'string' ? (
      <div className="rounded-grande border border-borda bg-superficie">
        <EstadoVazio titulo={vazio} />
      </div>
    ) : (
      <>{vazio}</>
    );
  }

  return (
    // Região rolável precisa de foco para ser rolada pelo teclado (WCAG 2.1.1).
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div role="region" aria-label={legenda} tabIndex={0} className="overflow-x-auto rounded-grande border border-borda bg-superficie foco-visivel">
      <table className="w-full border-collapse text-admin-corpo numeros-tabulares" aria-busy={carregando || undefined}>
        <caption className="sr-only">{legenda}</caption>
        <thead className="sticky top-0 bg-fundo-secundario">
          <tr>
            {colunas.map((c) => {
              const ativa = ordenacao?.campo === c.chave;
              const sentido = ativa ? (ordenacao.direcao === 'asc' ? 'ascending' : 'descending') : 'none';
              const Icone = !ativa ? ArrowUpDown : ordenacao.direcao === 'asc' ? ArrowUp : ArrowDown;
              return (
                <th key={c.chave} scope="col" aria-sort={c.ordenavel ? sentido : undefined} className={cx('border-b border-borda px-4 py-3 text-admin-rotulo font-semibold whitespace-nowrap', alinhar[c.alinhamento ?? 'esquerda'])}>
                  {c.ordenavel && aoOrdenar ? (
                    <button
                      type="button"
                      onClick={() => aoOrdenar({ campo: c.chave, direcao: ativa && ordenacao.direcao === 'asc' ? 'desc' : 'asc' })}
                      className="inline-flex items-center gap-1.5 rounded-pequeno foco-visivel hover:text-destaque"
                    >
                      {c.titulo}
                      <Icone aria-hidden size={14} />
                    </button>
                  ) : (
                    c.titulo
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {itens.map((item) => (
            <tr key={chaveItem(item)} className="border-b border-borda last:border-b-0 hover:bg-fundo">
              {colunas.map((c) => {
                const Celula = c.cabecalhoLinha ? 'th' : 'td';
                return (
                  <Celula key={c.chave} scope={c.cabecalhoLinha ? 'row' : undefined} className={cx('h-12 px-4 py-2 font-normal', alinhar[c.alinhamento ?? 'esquerda'])}>
                    {c.render(item)}
                  </Celula>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
