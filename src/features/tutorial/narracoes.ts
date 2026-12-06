/**
 * Áudios da narração do tutorial, por etapa. Vazio até existirem gravações autorizadas
 * (PD-089). Não usar voz sintética nem imitar o Padre Alex. Quando uma etapa não tem
 * áudio, o botão "Ouvir esta explicação" não aparece. Cada gravação precisa de legenda
 * (WebVTT) para quem não ouve bem (WCAG 1.2.1).
 */
export interface Narracao {
  audio: string;
  legendas: string;
}

export const NARRACOES: Partial<Record<string, Narracao>> = {};
