/**
 * Credenciais das integrações no ADM Master.
 *
 * O valor do segredo nunca chega ao navegador: a tela mostra só a origem, a
 * dica dos últimos caracteres e quem alterou por último.
 */

export type OrigemCredencial = 'banco' | 'ambiente' | 'nao_configurada';

export interface CampoCredencial {
  campo: string;
  rotulo: string;
  obrigatorio: boolean;
  ajuda: string | null;
  origem: OrigemCredencial;
  /** Últimos caracteres, quando o segredo é longo o bastante. Nunca o valor. */
  dica: string | null;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

export interface IntegracaoCredenciais {
  chave: string;
  nome: string;
  finalidade: string;
  /** Se o serviço tem teste de conexão automático. */
  teste: boolean;
  campos: CampoCredencial[];
}

export interface ResultadoTesteIntegracao {
  ok: boolean;
  mensagem: string;
}

export interface EntradaCredencial {
  servico: string;
  campo: string;
  motivo: string;
}

export interface EntradaSalvarCredencial extends EntradaCredencial {
  valor: string;
}
