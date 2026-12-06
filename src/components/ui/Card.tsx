import type { HTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cx } from '@/utils/classes';

export type VarianteCard = 'padrao' | 'claro' | 'plano';

const VARIANTES: Record<VarianteCard, string> = {
  padrao: 'bg-card border border-borda text-texto',
  /** Superfície marfim (pergunta de hoje). Use texto-sobre-claro e destaque-sobre-claro dentro. */
  claro: 'bg-superficie-clara text-texto-sobre-claro',
  plano: 'bg-transparent border border-borda text-texto',
};

interface Base {
  variante?: VarianteCard;
  densidade?: 'app' | 'admin';
  className?: string;
  children: ReactNode;
}

const classes = (variante: VarianteCard, densidade: 'app' | 'admin') =>
  cx(VARIANTES[variante], densidade === 'app' ? 'rounded-grande p-5' : 'rounded-grande p-4');

/** Card só quando agrupa uma ação ou um bloco com identidade própria (DESIGN_SYSTEM, princípio 5). */
export function Card({ variante = 'padrao', densidade = 'app', className, children, ...resto }: Base & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx(classes(variante, densidade), className)} {...resto}>
      {children}
    </div>
  );
}

/** Card inteiramente clicável: um único link por card. */
export function CardLink({ variante = 'padrao', densidade = 'app', className, children, ...resto }: Base & Omit<LinkProps, 'children'>) {
  return (
    <Link
      // Sem "block" quando quem usa define o próprio layout (flex, grid): as duas classes juntas conflitam.
      className={cx(classes(variante, densidade), !/(^|\s)(flex|grid|inline-flex)(\s|$)/.test(className ?? '') && 'block', 'pressionavel foco-visivel hover:bg-card-selecionado transicao-rapida', className)}
      {...resto}
    >
      {children}
    </Link>
  );
}
