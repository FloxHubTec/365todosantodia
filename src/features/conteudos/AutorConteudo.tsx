import { User } from 'lucide-react';
import type { Autor } from '@/types';

/** Autor do conteúdo (RN-03.6). Visualmente distinto da identificação do assinante. */
export function AutorConteudo({ autor }: { autor: Autor | undefined }) {
  if (!autor) return null;
  return (
    <p className="flex items-center gap-3">
      {autor.fotoUrl ? (
        <img src={autor.fotoUrl} alt="" className="size-10 rounded-total object-cover" width={40} height={40} />
      ) : (
        <span aria-hidden className="inline-flex size-10 items-center justify-center rounded-total border border-borda bg-card">
          <User size={20} strokeWidth={1.75} className="text-texto-secundario" />
        </span>
      )}
      <span className="flex flex-col">
        <span className="font-semibold">{autor.nome}</span>
        <span className="text-legenda text-texto-secundario">Autor</span>
      </span>
    </p>
  );
}
