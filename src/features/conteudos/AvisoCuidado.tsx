import { Info } from 'lucide-react';
import { Link } from 'react-router';

/**
 * Orientação discreta e fácil de achar (RF-064, RF-124). Não substitui acompanhamento
 * profissional e não é atendimento psicológico.
 */
export function AvisoCuidado() {
  return (
    <p className="flex items-start gap-2 text-apoio text-texto-secundario">
      <Info aria-hidden size={18} className="mt-0.5 shrink-0 text-destaque" />
      <span>
        Estes conteúdos são de acolhimento e reflexão. Não substituem acompanhamento médico ou psicológico.{' '}
        <Link to="/app/apoio" className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
          Quando procurar ajuda
        </Link>
      </span>
    </p>
  );
}
