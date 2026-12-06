import { Heart } from 'lucide-react';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { cx } from '@/utils/classes';

import type { TipoFavorito } from '@/types';

/** Favoritar com ícone e texto, sempre (CLAUDE.md, acessibilidade). Conteúdos e coleções na mesma lista. */
export function BotaoFavorito({ conteudoId, titulo, tipo = 'conteudo' }: { conteudoId: string; titulo: string; tipo?: TipoFavorito }) {
  const { ehFavorito, alternarFavorito } = useBibliotecaPessoal();
  const ativo = ehFavorito(conteudoId);
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={() => void alternarFavorito(conteudoId, tipo)}
      className={cx(
        'inline-flex altura-botao-compacto items-center gap-2 rounded-medio border-[1.5px] px-4 font-semibold pressionavel foco-visivel transicao-rapida',
        ativo ? 'border-destaque bg-card-selecionado text-destaque' : 'border-borda-controle text-texto hover:bg-card-selecionado',
      )}
    >
      <Heart aria-hidden size={22} strokeWidth={1.75} fill={ativo ? 'currentColor' : 'none'} />
      {ativo ? 'Favorito' : 'Favoritar'}
      <span className="sr-only">: {titulo}</span>
    </button>
  );
}
