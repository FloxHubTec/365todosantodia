import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { cx } from '@/utils/classes';

export type TomAlerta = 'informacao' | 'sucesso' | 'atencao' | 'erro';

const ICONES = { informacao: Info, sucesso: CircleCheck, atencao: TriangleAlert, erro: CircleAlert };
const CORES = { informacao: 'border-informacao text-informacao', sucesso: 'border-sucesso text-sucesso', atencao: 'border-atencao text-atencao', erro: 'border-erro text-erro' };

interface Props {
  tom: TomAlerta;
  titulo: string;
  children?: ReactNode;
  acao?: ReactNode;
  /** "alert" interrompe o leitor de tela: só para erros que bloqueiam. */
  urgente?: boolean;
  className?: string;
}

export function Alerta({ tom, titulo, children, acao, urgente, className }: Props) {
  const Icone = ICONES[tom];
  return (
    <div role={urgente ? 'alert' : 'status'} className={cx('flex gap-3 rounded-medio border-l-4 bg-card p-4', CORES[tom].split(' ')[0], className)}>
      <Icone aria-hidden size={22} strokeWidth={1.75} className={cx('mt-0.5 shrink-0', CORES[tom].split(' ')[1])} />
      <div className="flex flex-1 flex-col gap-1">
        <p className="font-semibold text-texto">{titulo}</p>
        {children && <div className="text-texto-secundario">{children}</div>}
        {acao && <div className="mt-2">{acao}</div>}
      </div>
    </div>
  );
}
