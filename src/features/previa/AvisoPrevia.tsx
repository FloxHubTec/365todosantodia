import { Eye } from 'lucide-react';
import { useConsulta } from '@/hooks/useConsulta';
import { listarPlanos } from '@/services/comercial';
import { pedidoDePrevia } from '@/services/previa';

/**
 * Faixa fixa da pré-visualização (PROMPT 10, seção 21): deixa claro que esta não é a
 * experiência publicada e que nada é registrado. Só aparece dentro do quadro da prévia.
 */
export function AvisoPrevia() {
  const pedido = pedidoDePrevia();
  const planos = useConsulta(() => (pedido?.planoId ? listarPlanos() : Promise.resolve([])), [pedido?.planoId]);
  if (!pedido) return null;
  const plano = pedido.planoId ? (planos.dados?.find((p) => p.id === pedido.planoId)?.nome ?? 'plano escolhido') : 'todos os planos';
  return (
    <div role="note" aria-label="Pré-visualização" className="border-b-2 border-destaque bg-fundo-secundario">
      <p className="mx-auto flex w-full max-w-app items-start gap-2 px-5 py-2 text-apoio text-texto celular:px-6">
        <Eye aria-hidden size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-destaque" />
        <span>
          <strong>Pré-visualização da equipe.</strong> Itens ainda não publicados aparecem e nada do que você fizer aqui é registrado. Acesso como: {plano}.
        </span>
      </p>
    </div>
  );
}
