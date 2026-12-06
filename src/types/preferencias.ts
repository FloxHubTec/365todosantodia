export type TamanhoTexto = 'normal' | 'grande' | 'extra';

/** Preferências de Ajustar visualização (DESIGN_SYSTEM 8.2). Não sensíveis. */
export interface PreferenciasVisualizacao {
  tamanhoTexto: TamanhoTexto;
  contrasteAmpliado: boolean;
  reduzirAnimacoes: boolean;
}
