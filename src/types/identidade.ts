import type { DataISO, Id } from './comum';
import type { PermissaoIndividual } from './permissoes';

export type TipoUsuario = 'assinante' | 'administrador' | 'master';
export type SituacaoUsuario = 'ativo' | 'suspenso';

export interface Usuario {
  id: Id;
  tipo: TipoUsuario;
  nome: string;
  email: string;
  telefone: string;
  situacao: SituacaoUsuario;
  fotoUrl: string | null;
  criadoEm: DataISO;
}

/** Número público do assinante, formato 365-XXXXXXXX (RN-01). Não é credencial. */
export type NumeroAssinante = `365-${string}`;

export interface Assinante {
  id: Id;
  usuarioId: Id;
  numeroPublico: NumeroAssinante;
  nome: string;
  fotoUrl: string | null;
  dataIngresso: DataISO;
  /** CPF ou CNPJ em dígitos, para o pagador no provedor. Dado pessoal. */
  cpfCnpj?: string | null;
}

export interface Administrador {
  id: Id;
  usuarioId: Id;
  situacao: SituacaoUsuario;
  funcaoIds: string[];
  permissoesIndividuais: PermissaoIndividual[];
}
