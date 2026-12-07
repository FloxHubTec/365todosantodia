/**
 * Gráfico de barras administrativo (PROMPT 09, seção 10). HTML simples, sem biblioteca: cada
 * valor é um link para os registros que o formam, e a mesma informação existe em tabela.
 * Sem 3D, sem degradê e sem animação decorativa.
 */
import { useId, useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import { Link } from 'react-router';
import { Botao } from '@/components/ui/Botao';
import { Esqueleto } from '@/components/ui/Carregando';
import { EstadoVazio } from '@/components/ui/Estados';
import { Tabela } from '@/components/ui/Tabela';
import { cx } from '@/utils/classes';
import { formatarNumero } from '@/utils/formatacao';
import type { PontoSerie } from '@/utils/indicadores';

const CORES = ['bg-grafico-1', 'bg-grafico-2', 'bg-grafico-3', 'bg-grafico-4', 'bg-grafico-5', 'bg-grafico-6'] as const;

interface Props {
  titulo: string;
  /** Período ou data de referência mostrados junto do título. */
  periodo: string;
  /** Unidade no plural: "pessoas", "renovações", "pedidos". */
  unidade: string;
  /** O que cada barra representa, em uma frase (legenda). */
  legenda: string;
  pontos: PontoSerie[] | null;
  /** Cores por categoria (distribuições); séries no tempo usam uma cor só. */
  categorico?: boolean;
  carregando?: boolean;
}

export function GraficoBarras({ titulo, periodo, unidade, legenda, pontos, categorico, carregando }: Props) {
  const [tabela, setTabela] = useState(false);
  const idTitulo = useId();
  const maximo = Math.max(1, ...(pontos ?? []).map((p) => p.valor));
  const vazio = !carregando && (!pontos || pontos.every((p) => p.valor === 0));
  const texto = (p: PontoSerie) => `${formatarNumero(p.valor)} ${unidade}`;

  return (
    <section aria-labelledby={idTitulo} className="flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id={idTitulo} className="text-admin-subtitulo font-semibold">
            {titulo}
          </h3>
          <p className="text-admin-legenda text-texto-apoio">{periodo}</p>
        </div>
        {!vazio && !carregando && (
          <Botao tamanho="adminPequeno" variante="secundario" icone={tabela ? BarChart3 : Table2} aria-pressed={tabela} onClick={() => setTabela((t) => !t)}>
            {tabela ? 'Ver em gráfico' : 'Ver em tabela'}
          </Botao>
        )}
      </div>
      <p className="text-admin-legenda text-texto-secundario">
        {legenda} Unidade: {unidade}. Selecione um valor para ver os registros.
      </p>
      {carregando ? (
        <div className="flex flex-col gap-2" aria-label={`Carregando ${titulo.toLowerCase()}`} role="status">
          <Esqueleto className="h-6 w-full" />
          <Esqueleto className="h-6 w-3/4" />
          <Esqueleto className="h-6 w-1/2" />
        </div>
      ) : vazio || !pontos ? (
        <EstadoVazio titulo="Nenhum registro neste período" descricao="Mude o período ou os filtros para ver outros dados." nivelTitulo={3} className="py-6" />
      ) : tabela ? (
        <Tabela
          legenda={titulo}
          colunas={[
            { chave: 'rotulo', titulo: 'Item', cabecalhoLinha: true, render: (p) => p.rotulo },
            { chave: 'valor', titulo: `Quantidade (${unidade})`, alinhamento: 'direita', render: (p) => (p.para && p.valor > 0 ? <Link to={p.para} className="font-semibold text-link underline underline-offset-4 foco-visivel">{formatarNumero(p.valor)}</Link> : formatarNumero(p.valor)) },
          ]}
          itens={pontos}
          chaveItem={(p) => p.rotulo}
          vazio={null}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {pontos.map((p, i) => (
            <li key={p.rotulo} className="grid grid-cols-[minmax(6rem,10rem)_1fr_auto] items-center gap-3 text-admin-corpo">
              <span className="truncate text-texto-secundario" title={p.rotulo}>
                {p.rotulo}
              </span>
              <span aria-hidden className="h-6 rounded-pequeno bg-fundo-secundario">
                {/* Largura proporcional ao valor: dado, não decoração. */}
                <span className={cx('block h-full rounded-pequeno', categorico ? CORES[i % CORES.length] : CORES[0])} style={{ width: `${(p.valor / maximo) * 100}%` }} />
              </span>
              {p.para && p.valor > 0 ? (
                <Link to={p.para} aria-label={`${p.rotulo}: ${texto(p)}. Ver registros`} className="inline-flex min-h-10 items-center justify-end rounded-pequeno px-1 font-semibold numeros-tabulares text-link underline underline-offset-4 foco-visivel">
                  {formatarNumero(p.valor)}
                </Link>
              ) : (
                <span className="px-1 text-right numeros-tabulares">
                  <span className="sr-only">{p.rotulo}: </span>
                  {formatarNumero(p.valor)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
