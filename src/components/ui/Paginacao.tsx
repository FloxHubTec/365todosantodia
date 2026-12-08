import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatarNumero } from '@/utils/formatacao';
import { Botao } from './Botao';

interface Props {
  pagina: number;
  tamanho: number;
  total: number;
  aoMudar: (pagina: number) => void;
  variante?: 'app' | 'admin';
}

export function Paginacao({ pagina, tamanho, total, aoMudar, variante = 'admin' }: Props) {
  const totalPaginas = Math.max(1, Math.ceil(total / tamanho));
  const inicio = total === 0 ? 0 : (pagina - 1) * tamanho + 1;
  const fim = Math.min(pagina * tamanho, total);
  const t = variante === 'app' ? 'compacto' : 'admin';
  return (
    <nav aria-label="Paginação" className="flex flex-col items-center justify-between gap-3 pt-4 tablet:flex-row">
      <p className="text-admin-rotulo text-texto-secundario" aria-live="polite">
        Mostrando {formatarNumero(inicio)} a {formatarNumero(fim)} de {formatarNumero(total)}
      </p>
      {/* Quebra em linhas com texto ampliado em telas estreitas, sem rolagem lateral. */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Botao variante="secundario" tamanho={t} icone={ChevronLeft} disabled={pagina <= 1} onClick={() => aoMudar(pagina - 1)}>
          Anterior
        </Botao>
        <span className="px-2 text-admin-corpo numeros-tabulares">
          Página {pagina} de {totalPaginas}
        </span>
        <Botao variante="secundario" tamanho={t} iconeDireita={ChevronRight} disabled={pagina >= totalPaginas} onClick={() => aoMudar(pagina + 1)}>
          Próxima
        </Botao>
      </div>
    </nav>
  );
}
