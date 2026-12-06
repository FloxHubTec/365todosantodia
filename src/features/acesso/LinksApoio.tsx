import { CircleHelp, Type } from 'lucide-react';
import { Link } from 'react-router';

/** Ajuda e Ajustar visualização, disponíveis em todas as telas de acesso (sem precisar entrar). */
export function LinksApoio() {
  const classe = 'inline-flex items-center gap-2 rounded-medio px-2 font-semibold text-link underline-offset-4 hover:underline foco-visivel toque-minimo';
  return (
    <nav aria-label="Apoio" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-divisor pt-4">
      <Link to="/ajuda" className={classe}>
        <CircleHelp aria-hidden size={20} /> Ajuda com o aplicativo
      </Link>
      <Link to="/visualizacao" className={classe}>
        <Type aria-hidden size={20} /> Ajustar visualização
      </Link>
    </nav>
  );
}
