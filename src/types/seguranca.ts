/** Segundo fator (TOTP): dados trocados entre adaptador, serviço e telas. */

/** Fator já inscrito na conta. */
export interface FatorSegundoFator {
  id: string;
  nome: string;
  criadoEm: string;
  verificado: boolean;
}

/** Inscrição em andamento: o QR code e o segredo em texto. */
export interface InscricaoSegundoFator {
  fatorId: string;
  /** SVG do QR code, exibido como imagem. */
  qrCode: string;
  /** Alternativa acessível ao QR code. */
  segredo: string;
}
