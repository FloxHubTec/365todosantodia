import { useEffect, useRef } from 'react';

/** Leva o foco ao título quando a etapa muda, para leitores de tela anunciarem a nova etapa. */
export function useFocoNoTitulo<T extends HTMLElement>(chave: unknown, ativo = true) {
  const ref = useRef<T>(null);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    if (ativo) ref.current?.focus();
  }, [chave, ativo]);
  return ref;
}
