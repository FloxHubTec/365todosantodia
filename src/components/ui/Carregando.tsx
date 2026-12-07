import { LoaderCircle } from 'lucide-react';
import { cx } from '@/utils/classes';

/**
 * Indicador de carregamento com texto (anunciado aos leitores de tela). `sobreClaro` para uso
 * dentro de superfície clara, onde as cores do tema escuro não teriam contraste.
 */
export function Carregando({ texto = 'Carregando...', className, sobreClaro }: { texto?: string; className?: string; sobreClaro?: boolean }) {
  return (
    <div role="status" className={cx('flex items-center justify-center gap-3 py-8', sobreClaro ? 'text-texto-sobre-claro' : 'text-texto-secundario', className)}>
      <LoaderCircle aria-hidden size={24} className={cx('animate-spin', sobreClaro ? 'text-destaque-sobre-claro' : 'text-destaque')} />
      <span>{texto}</span>
    </div>
  );
}

/** Bloco com a forma do conteúdo. Sem brilho animado; pulso lento desligado com movimento reduzido. */
export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={cx('animate-pulse rounded-medio bg-esqueleto', className)} />;
}

/** Lista de esqueletos dentro de um contêiner ocupado. */
export function EsqueletoLista({ linhas = 3, rotulo = 'Carregando conteúdo' }: { linhas?: number; rotulo?: string }) {
  return (
    <div aria-busy="true" aria-label={rotulo} role="status" className="flex flex-col gap-3">
      {Array.from({ length: linhas }, (_, i) => (
        <Esqueleto key={i} className="h-20 w-full" />
      ))}
    </div>
  );
}
