import { ArrowRight, CircleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { formatarNumero } from '@/utils/formatacao';
import { cx } from '@/utils/classes';
import { Esqueleto } from './Carregando';

interface Props {
  titulo: string;
  /** Valor já calculado a partir da mesma consulta da lista de destino (RN-06.5). */
  valor: number | null;
  formatar?: (v: number) => string;
  unidade?: string;
  periodo: string;
  /** Destino do detalhamento. Sem destino, o cartão não é clicável. */
  para?: string;
  carregando?: boolean;
  erro?: boolean;
}

/** Indicador do dashboard (DESIGN_SYSTEM 14.1). Todo indicador relevante leva à lista que o compõe. */
export function CartaoMetrica({ titulo, valor, formatar = formatarNumero, unidade, periodo, para, carregando, erro }: Props) {
  const textoValor = valor === null ? '' : formatar(valor);
  const corpo = (
    <>
      <span className="text-admin-subtitulo font-semibold text-texto-secundario">{titulo}</span>
      {carregando ? (
        <Esqueleto className="h-9 w-24" />
      ) : erro ? (
        <span className="flex items-center gap-2 text-admin-corpo text-erro">
          <CircleAlert aria-hidden size={18} /> Não foi possível carregar
        </span>
      ) : valor === null ? (
        <span className="text-admin-corpo text-texto-apoio">Nenhum dado no período</span>
      ) : (
        <span className="text-admin-metrica font-semibold numeros-tabulares text-texto">
          {textoValor}
          {unidade && <span className="ml-1 text-admin-corpo font-normal text-texto-secundario">{unidade}</span>}
        </span>
      )}
      <span className="text-admin-legenda text-texto-apoio">{periodo}</span>
      {para && (
        <span className="mt-auto flex items-center gap-1 pt-2 text-admin-rotulo font-semibold text-link">
          Ver lista <ArrowRight aria-hidden size={16} />
        </span>
      )}
    </>
  );
  const classe = 'flex min-h-40 flex-col gap-2 rounded-grande border border-borda bg-superficie p-5';
  if (!para || carregando || erro) return <div className={classe}>{corpo}</div>;
  return (
    <Link
      to={para}
      aria-label={`${titulo}: ${textoValor}${unidade ? ` ${unidade}` : ''}, ${periodo}. Ver lista`}
      className={cx(classe, 'shadow-elevacao-1 transicao-rapida hover:border-destaque foco-visivel')}
    >
      {corpo}
    </Link>
  );
}
