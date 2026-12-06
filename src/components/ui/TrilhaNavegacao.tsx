import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';

export interface ItemTrilha {
  titulo: string;
  para?: string;
}

/** Breadcrumb administrativo. O último item é a página atual. */
export function TrilhaNavegacao({ itens }: { itens: ItemTrilha[] }) {
  return (
    <nav aria-label="Você está em">
      <ol className="flex flex-wrap items-center gap-1 text-admin-rotulo text-texto-secundario">
        {itens.map((item, i) => {
          const ultimo = i === itens.length - 1;
          return (
            <li key={`${item.titulo}-${i}`} className="flex items-center gap-1">
              {item.para && !ultimo ? (
                <Link to={item.para} className="rounded-pequeno text-link underline-offset-4 hover:underline foco-visivel">
                  {item.titulo}
                </Link>
              ) : (
                <span aria-current={ultimo ? 'page' : undefined} className={ultimo ? 'font-semibold text-texto' : undefined}>
                  {item.titulo}
                </span>
              )}
              {!ultimo && <ChevronRight aria-hidden size={14} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
