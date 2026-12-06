/**
 * Termos de uso e política de privacidade. TEXTOS DEMONSTRATIVOS: os documentos oficiais
 * ainda não foram aprovados (PD-013). Não representam compromisso jurídico nem declaram
 * adequação à LGPD. Substituir pelos textos aprovados, com nova versão.
 */
export interface DocumentoLegal {
  titulo: string;
  versao: string;
  secoes: Array<{ titulo: string; texto: string }>;
}

export type TipoDocumento = 'termos' | 'privacidade';

export const DOCUMENTOS: Record<TipoDocumento, DocumentoLegal> = {
  termos: {
    titulo: 'Termos de uso',
    versao: 'demonstracao-0',
    secoes: [
      { titulo: 'Sobre este texto', texto: 'Este é um texto de demonstração. A versão oficial dos termos de uso será publicada aqui antes do lançamento.' },
      { titulo: 'O que o documento oficial vai tratar', texto: 'Regras de uso do aplicativo, responsabilidades, assinatura e pagamentos, conteúdos e direitos autorais, cancelamento e contato.' },
    ],
  },
  privacidade: {
    titulo: 'Política de privacidade',
    versao: 'demonstracao-0',
    secoes: [
      { titulo: 'Sobre este texto', texto: 'Este é um texto de demonstração. A política de privacidade oficial será publicada aqui antes do lançamento.' },
      { titulo: 'O que o documento oficial vai tratar', texto: 'Quais dados são coletados e por quê, como são guardados, com quem podem ser compartilhados, por quanto tempo ficam guardados e como você pode consultar, corrigir ou pedir a exclusão dos seus dados.' },
      { titulo: 'Seu diário', texto: 'O que você escreve no diário e os registros de como se sente são pessoais. Eles não aparecem para a equipe do aplicativo.' },
    ],
  },
};
