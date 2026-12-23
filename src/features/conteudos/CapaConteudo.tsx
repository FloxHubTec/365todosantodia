import type { LucideIcon } from 'lucide-react';
import { cx } from '@/utils/classes';

interface Props {
  /** Somente imagem autorizada. Sem imagem, superfície sólida com o ícone, sem efeitos (DESIGN_SYSTEM 12.2 e 13.3). */
  url: string | null;
  icone: LucideIcon;
  proporcao?: 'quadrada' | 'larga';
  noite?: boolean;
  /** Nome escrito sobre a capa larga (e-books). Repete o título da página, por isso é decorativo. */
  nome?: string;
  className?: string;
}

/** Capa sempre decorativa: o título vem logo ao lado, em texto. */
export function CapaConteudo({ url, icone: Icone, proporcao = 'quadrada', noite, nome, className }: Props) {
  const forma = proporcao === 'quadrada' ? 'aspect-square' : 'aspect-video';
  // Largura total por padrão; quem passa uma largura própria (w-16) não pode ter conflito.
  const largura = /(^|\s)w-/.test(className ?? '') ? '' : 'w-full';
  if (url && nome && proporcao === 'larga')
    return (
      <div aria-hidden className={cx(forma, largura, 'relative overflow-hidden rounded-medio', className)}>
        <img src={url} alt="" loading="lazy" className="size-full object-cover" />
        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-card px-4 py-3">
          <span className="sobretitulo text-sobretitulo text-destaque">E-book</span>
          <span className="hyphens-auto break-words font-titulo text-titulo-destaque font-semibold">{nome}</span>
        </span>
      </div>
    );
  if (url) return <img src={url} alt="" loading="lazy" className={cx(forma, largura, 'rounded-medio object-cover', className)} />;
  return (
    <div aria-hidden className={cx(forma, largura, 'flex items-center justify-center rounded-medio', noite ? 'capa-editorial-noite' : 'capa-editorial', className)}>
      <Icone size={proporcao === 'quadrada' ? 28 : 40} strokeWidth={1.5} className="text-destaque opacity-80" />
    </div>
  );
}
