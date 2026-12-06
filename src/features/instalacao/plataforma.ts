/** Detecção aproximada do aparelho para mostrar as instruções certas primeiro. */
export type Plataforma = 'android' | 'iphone' | 'computador';

export function detectarPlataforma(agente: string = navigator.userAgent, pontosToque: number = navigator.maxTouchPoints): Plataforma {
  if (/android/i.test(agente)) return 'android';
  // iPadOS se apresenta como Mac, mas tem tela de toque.
  if (/iphone|ipad|ipod/i.test(agente) || (/macintosh/i.test(agente) && pontosToque > 1)) return 'iphone';
  return 'computador';
}

/** Já aberto como aplicativo instalado (confirmação técnica do navegador). */
export function abertoComoAplicativo(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}
