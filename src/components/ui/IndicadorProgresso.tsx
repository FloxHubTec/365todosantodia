import { cx } from '@/utils/classes';

interface Props {
  /** Valor atual e total, por exemplo etapa 5 de 21. */
  atual: number;
  total: number;
  rotulo: string;
  /** Texto em linguagem natural, por exemplo "Dia 5 de 21". */
  textoValor?: string;
  variante?: 'barra' | 'etapas';
  className?: string;
}

/** Progresso com rótulo visível e valor em texto (nunca só a barra). */
export function IndicadorProgresso({ atual, total, rotulo, textoValor, variante = 'barra', className }: Props) {
  const percentual = total > 0 ? Math.min(100, Math.round((atual / total) * 100)) : 0;
  const texto = textoValor ?? (variante === 'etapas' ? `${atual} de ${total}` : `${percentual}%`);
  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-3 text-apoio">
        <span className="font-semibold">{rotulo}</span>
        <span className="text-texto-secundario numeros-tabulares">{texto}</span>
      </div>
      <div role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={total} aria-valuenow={atual} aria-valuetext={texto} className="h-2 w-full overflow-hidden rounded-total bg-fundo-secundario ring-1 ring-borda">
        <div className="h-full rounded-total bg-destaque transicao-base transition-[width]" style={{ width: `${percentual}%` }} />
      </div>
    </div>
  );
}
