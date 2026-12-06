import { useLayoutEffect } from 'react';

export type AmbienteVisual = 'assinante' | 'admin' | 'master';

/** Aplica o tema do ambiente em <html> (tokens.css, camada semântica). */
export function useAmbienteVisual(ambiente: AmbienteVisual) {
  useLayoutEffect(() => {
    document.documentElement.dataset.ambiente = ambiente;
  }, [ambiente]);
}
