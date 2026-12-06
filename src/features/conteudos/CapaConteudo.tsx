import type { LucideIcon } from 'lucide-react';
import { cx } from '@/utils/classes';

interface Props {
  /** Somente imagem autorizada. Sem imagem, superfície sólida com o ícone, sem efeitos (DESIGN_SYSTEM 12.2 e 13.3). */
  url: string | null;
  icone: LucideIcon;
  proporcao?: 'quadrada' | 'larga';
  noite?: boolean;
  className?: string;
}

/** Capa sempre decorativa: o título vem logo ao lado, em texto. */
export function CapaConteudo({ url, icone: Icone, proporcao = 'quadrada', noite, className }: Props) {
  const forma = proporcao === 'quadrada' ? 'aspect-square' : 'aspect-video';
  // Largura total por padrão; quem passa uma largura própria (w-16) não pode ter conflito.
  const largura = /(^|\s)w-/.test(className ?? '') ? '' : 'w-full';
  if (url) return <img src={url} alt="" loading="lazy" className={cx(forma, largura, 'rounded-medio object-cover', className)} />;
  return (
    <div aria-hidden className={cx(forma, largura, 'flex items-center justify-center rounded-medio', noite ? 'capa-editorial-noite' : 'capa-editorial', className)}>
      <Icone size={proporcao === 'quadrada' ? 28 : 40} strokeWidth={1.5} className="text-destaque opacity-80" />
    </div>
  );
}
