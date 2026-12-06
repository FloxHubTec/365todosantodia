import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '@/utils/classes';

interface PaginaProps {
  titulo: string;
  descricao?: string;
  sobretitulo?: string;
  icone?: LucideIcon;
  acoes?: ReactNode;
  variante?: 'app' | 'admin';
  /** Componente acima do título, por exemplo BotaoVoltar ou TrilhaNavegacao. */
  antes?: ReactNode;
}

/** Título da página (h1). Um por tela. */
export function CabecalhoPagina({ titulo, descricao, sobretitulo, icone: Icone, acoes, variante = 'app', antes }: PaginaProps) {
  const app = variante === 'app';
  return (
    <header className={cx('flex flex-col gap-3', app ? 'mb-8' : 'mb-8')}>
      {antes}
      <div className={cx('flex gap-4', app ? 'flex-col' : 'flex-col notebook:flex-row notebook:items-end notebook:justify-between')}>
        <div className="flex min-w-0 flex-col gap-2">
          {sobretitulo && <p className={cx('sobretitulo text-texto-secundario', app ? 'text-sobretitulo' : 'text-admin-rotulo')}>{sobretitulo}</p>}
          <h1 className={cx('flex items-center gap-3 font-titulo font-semibold', app ? 'text-titulo-tela' : 'text-admin-titulo-pagina')}>
            {Icone && <Icone aria-hidden size={app ? 34 : 28} strokeWidth={1.5} className="shrink-0 text-destaque" />}
            {/* Palavras longas com texto ampliado hifenizam em vez de sair da tela. */}
            <span className="min-w-0 hyphens-auto break-words">{titulo}</span>
          </h1>
          {descricao && <p className={cx('text-texto-secundario max-w-prose', app ? 'text-corpo' : 'text-admin-corpo')}>{descricao}</p>}
        </div>
        {acoes && <div className="flex flex-wrap gap-3">{acoes}</div>}
      </div>
    </header>
  );
}

interface SecaoProps {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  nivel?: 2 | 3;
  variante?: 'app' | 'admin';
  id?: string;
}

export function CabecalhoSecao({ titulo, descricao, acao, nivel = 2, variante = 'app', id }: SecaoProps) {
  const Titulo = nivel === 2 ? 'h2' : 'h3';
  const app = variante === 'app';
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        <Titulo id={id} className={cx('font-semibold', app ? 'font-titulo text-titulo-secao' : 'font-texto text-admin-titulo-secao')}>
          {titulo}
        </Titulo>
        {descricao && <p className={cx('text-texto-secundario', app ? 'text-apoio' : 'text-admin-corpo')}>{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}
