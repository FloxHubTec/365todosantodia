import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';
import { cx } from '@/utils/classes';

interface Props {
  /** Destino quando não há página anterior no histórico (acesso direto pela URL). */
  destinoPadrao: string;
  texto?: string;
  tamanho?: 'app' | 'admin';
}

/** Botão voltar com ícone e texto (DESIGN_SYSTEM 7.1). */
export function BotaoVoltar({ destinoPadrao, texto = 'Voltar', tamanho = 'app' }: Props) {
  const navegar = useNavigate();
  const voltar = () => {
    const indice = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (indice > 0) void navegar(-1);
    else void navegar(destinoPadrao, { replace: true });
  };
  return (
    <button
      type="button"
      onClick={voltar}
      className={cx(
        'inline-flex items-center gap-2 font-semibold text-link rounded-medio pressionavel foco-visivel hover:underline underline-offset-4',
        tamanho === 'app' ? 'toque-minimo pr-3 text-corpo' : 'altura-botao-admin text-admin-corpo',
      )}
    >
      <ArrowLeft aria-hidden size={tamanho === 'app' ? 22 : 18} strokeWidth={1.75} />
      {texto}
    </button>
  );
}
