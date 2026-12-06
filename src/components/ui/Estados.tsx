import type { ReactNode } from 'react';
import { CircleAlert, Inbox, type LucideIcon } from 'lucide-react';
import { cx } from '@/utils/classes';
import { Botao } from './Botao';

interface VazioProps {
  titulo: string;
  descricao?: string;
  icone?: LucideIcon;
  acao?: ReactNode;
  className?: string;
  /** Use 1 quando o estado é o conteúdo principal da página (não encontrada, acesso negado). */
  nivelTitulo?: 1 | 2 | 3;
}

export function EstadoVazio({ titulo, descricao, icone: Icone = Inbox, acao, className, nivelTitulo }: VazioProps) {
  const Titulo = nivelTitulo ? (`h${nivelTitulo}` as const) : 'p';
  return (
    <div className={cx('flex flex-col items-center gap-3 px-4 py-12 text-center', className)}>
      <Icone aria-hidden size={48} strokeWidth={1.5} className="text-destaque" />
      <Titulo className="font-titulo text-titulo-destaque font-semibold">{titulo}</Titulo>
      {descricao && <p className="max-w-prose text-texto-secundario">{descricao}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}

interface ErroProps {
  titulo?: string;
  descricao?: string;
  aoTentarNovamente?: () => void;
  tamanho?: 'app' | 'admin';
  className?: string;
}

/** Erro com o que aconteceu e o que fazer. Nunca expõe detalhes técnicos. */
export function EstadoErro({
  titulo = 'Não foi possível carregar',
  descricao = 'Verifique sua conexão e tente de novo em alguns instantes.',
  aoTentarNovamente,
  tamanho = 'app',
  className,
}: ErroProps) {
  return (
    <div role="alert" className={cx('flex flex-col items-center gap-3 px-4 py-12 text-center', className)}>
      <CircleAlert aria-hidden size={48} strokeWidth={1.5} className="text-erro" />
      <p className="font-titulo text-titulo-destaque font-semibold">{titulo}</p>
      <p className="max-w-prose text-texto-secundario">{descricao}</p>
      {aoTentarNovamente && (
        <Botao variante="secundario" tamanho={tamanho === 'app' ? 'compacto' : 'admin'} onClick={aoTentarNovamente} className="mt-2">
          Tentar de novo
        </Botao>
      )}
    </div>
  );
}
