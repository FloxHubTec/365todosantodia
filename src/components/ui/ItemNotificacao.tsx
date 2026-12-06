import { AlarmClock, Bell, BookOpen, BookText, CreditCard, Feather, Headphones, Route, type LucideIcon } from 'lucide-react';
import type { Notificacao, TipoNotificacao } from '@/types';
import { formatarDataHora } from '@/utils/formatacao';
import { cx } from '@/utils/classes';

const ICONES: Record<TipoNotificacao, LucideIcon> = {
  audio_diario: Headphones,
  conteudo: BookOpen,
  reflexao: BookText,
  jornada: Route,
  retiro: Feather,
  lembrete: AlarmClock,
  assinatura: CreditCard,
  sistema: Bell,
};

interface Props {
  notificacao: Notificacao;
  aoAbrir: (n: Notificacao) => void;
}

/** Item da central de notificações. "Não lida" é indicado por ponto e por texto. */
export function ItemNotificacao({ notificacao: n, aoAbrir }: Props) {
  const Icone = ICONES[n.tipo];
  const naoLida = n.lidaEm === null;
  return (
    <button
      type="button"
      onClick={() => aoAbrir(n)}
      className={cx('flex w-full gap-3 rounded-grande p-4 text-left foco-visivel pressionavel hover:bg-card-selecionado', naoLida ? 'bg-card' : 'bg-transparent')}
    >
      <Icone aria-hidden size={24} strokeWidth={1.75} className="mt-0.5 shrink-0 text-destaque" />
      <span className="flex flex-1 flex-col gap-1">
        <span className="flex items-start justify-between gap-2">
          <span className="font-semibold">{n.titulo}</span>
          {naoLida && (
            <span className="mt-2 size-2.5 shrink-0 rounded-total bg-destaque">
              <span className="sr-only">Não lida</span>
            </span>
          )}
        </span>
        <span className="text-apoio text-texto-secundario">{n.corpo}</span>
        <span className="text-legenda text-texto-apoio">{formatarDataHora(n.criadaEm)}</span>
      </span>
    </button>
  );
}
