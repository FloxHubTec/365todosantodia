import type { Sessao } from './sessao';

/** Modalidade de entrada. Fase 1 só usa e-mail e senha; as demais dependem da Fase 2 (PD-011). */
export type ModalidadeEntrada = 'email_senha' | 'telefone_codigo' | 'link_magico';

export interface CredenciaisEntrada {
  modalidade: 'email_senha';
  email: string;
  senha: string;
  /** Falso: a sessão termina ao fechar o navegador. */
  manterConectado: boolean;
}

export interface DadosCadastro {
  nome: string;
  email: string;
  /** Só dígitos, com DDD. */
  telefone: string;
  senha: string;
  aceitouTermos: boolean;
  cienciaPrivacidade: boolean;
  /** Opcional, nunca marcado por padrão. */
  aceitaComunicacoes: boolean;
  /** Veio pela página dos 3 dias grátis. */
  periodoGratis?: boolean;
}

/** Registro de aceite com a versão do documento (RF-010). */
export interface AceiteDocumento {
  documento: 'termos_uso' | 'politica_privacidade';
  versao: string;
  tipo: 'aceite' | 'ciencia';
  em: string;
}

export interface SolicitacaoRecuperacao {
  /** Fase 1: nada é enviado. Fase 2: e-mail enviado pelo Supabase Auth. */
  simulada: boolean;
  /** Só na simulação. Vazio quando o link chega por e-mail. */
  codigoDemonstracao: string;
}

export interface ResultadoRestauracao {
  sessao: Sessao | null;
  /** Havia sessão guardada, mas ela não vale mais (conta inexistente ou dado corrompido). */
  invalida: boolean;
}
