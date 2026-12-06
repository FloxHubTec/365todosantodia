import { Link } from 'react-router';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { ListaNotificacoes } from './ListaNotificacoes';

/** Acesso rápido aos avisos novos, a partir do cabeçalho. O histórico completo fica em A17. */
export function GavetaNotificacoes({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  return (
    <Dialogo aberto={aberto} aoFechar={aoFechar} titulo="Avisos" variante="gaveta">
      <ListaNotificacoes filtro={(n) => !n.lidaEm} aoAbrir={aoFechar} />
      <p className="mt-6">
        <Link to="/app/avisos" onClick={aoFechar} className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
          Ver todos os avisos
        </Link>
      </p>
    </Dialogo>
  );
}
