import { FlaskConical } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Identifica claramente o que é simulação na Fase 1 (homologação). Some quando a
 * integração real existir, junto com o fluxo simulado que ele explica.
 */
export function AvisoDemonstracao({ titulo = 'Ambiente de demonstração', children }: { titulo?: string; children: ReactNode }) {
  return (
    <aside className="flex gap-3 rounded-grande border border-dashed border-borda-controle p-4 text-apoio">
      <FlaskConical aria-hidden size={22} className="mt-0.5 shrink-0 text-destaque" />
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{titulo}</p>
        <div className="text-texto-secundario">{children}</div>
      </div>
    </aside>
  );
}
