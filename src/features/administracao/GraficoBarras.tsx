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
  /** Formato do valor (padrão: número). Valores em centavos usam formatarMoeda. */
  formatar?: (valor: number) => string;
}

export function GraficoBarras({ titulo, periodo, unidade, legenda, pontos, categorico, carregando, formatar = formatarNumero }: Props) {
  const [tabela, setTabela] = useState(false);
  const idTitulo = useId();
  const maximo = Math.max(1, ...(pontos ?? []).map((p) => p.valor));
  const vazio = !carregando && (!pontos || pontos.every((p) => p.valor === 0));
  const texto = (p: PontoSerie) => (formatar === formatarNumero ? `${formatarNumero(p.valor)} ${unidade}` : formatar(p.valor));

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
            { chave: 'valor', titulo: formatar === formatarNumero ? `Quantidade (${unidade})` : `Valor (${unidade})`, alinhamento: 'direita', render: (p) => (p.para && p.valor > 0 ? <Link to={p.para} className="font-semibold text-link underline underline-offset-4 foco-visivel">{formatar(p.valor)}</Link> : formatar(p.valor)) },
          ]}
          itens={pontos}
          chaveItem={(p) => p.rotulo}
          vazio={null}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {pontos.map((p, i) => (
            <li key={p.rotulo} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-admin-corpo sm:grid-cols-[minmax(6rem,10rem)_1fr_auto] sm:gap-y-3">
              <span className="truncate text-texto-secundario" title={p.rotulo}>
                {p.rotulo}
              </span>
              {/* No celular a barra vai para a linha de baixo, para o valor em reais caber sem rolagem. */}
              <span aria-hidden className="order-last col-span-2 h-6 rounded-pequeno bg-fundo-secundario sm:order-none sm:col-span-1">
                {/* Largura proporcional ao valor: dado, não decoração. */}
                <span className={cx('block h-full rounded-pequeno', categorico ? CORES[i % CORES.length] : CORES[0])} style={{ width: `${(p.valor / maximo) * 100}%` }} />
              </span>
              {p.para && p.valor > 0 ? (
                <Link to={p.para} aria-label={`${p.rotulo}: ${texto(p)}. Ver registros`} className="inline-flex min-h-10 items-center justify-end rounded-pequeno px-1 font-semibold numeros-tabulares text-link underline underline-offset-4 foco-visivel">
                  {formatar(p.valor)}
                </Link>
              ) : (
                <span className="px-1 text-right numeros-tabulares">
                  <span className="sr-only">{p.rotulo}: </span>
                  {formatar(p.valor)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
