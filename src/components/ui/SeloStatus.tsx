import { CircleAlert, CircleCheck, CircleDot, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cx } from '@/utils/classes';

export type TomStatus = 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro';

const TONS: Record<TomStatus, { classe: string; icone: LucideIcon }> = {
  sucesso: { classe: 'text-sucesso', icone: CircleCheck },
  atencao: { classe: 'text-atencao', icone: TriangleAlert },
  erro: { classe: 'text-erro', icone: CircleAlert },
  informacao: { classe: 'text-informacao', icone: Info },
  neutro: { classe: 'text-texto-secundario', icone: CircleDot },
};

interface Props {
  tom: TomStatus;
  children: string;
  tamanho?: 'app' | 'admin';
}

/** Selo de status: cor + ícone + texto (nunca só cor). */
export function SeloStatus({ tom, children, tamanho = 'app' }: Props) {
  const { classe, icone: Icone } = TONS[tom];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-total border border-current font-semibold whitespace-nowrap',
        tamanho === 'app' ? 'px-3 py-1 text-legenda' : 'px-2.5 py-0.5 text-admin-legenda',
        classe,
      )}
    >
      <Icone aria-hidden size={tamanho === 'app' ? 16 : 14} strokeWidth={2} />
      {children}
    </span>
  );
}
