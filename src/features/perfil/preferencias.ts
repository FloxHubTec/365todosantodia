/**
 * Preferências pessoais guardadas no aparelho (Fase 1). Na Fase 2 sincronizam com a conta.
 * Nada aqui envia mensagem ou baixa arquivo sozinho: são escolhas registradas.
 */
import { useState } from 'react';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';

export {
  CANAIS,
  CATEGORIAS_NOTIFICACAO,
  normalizarNotificacoes,
  notificacoesPadrao,
  type Canal,
  type CategoriaNotificacao,
  type PreferenciasNotificacao,
} from '@/utils/preferenciasNotificacao';
import { chavePreferenciasNotificacao, ehNotificacoes, ehObjeto, notificacoesPadrao } from '@/utils/preferenciasNotificacao';

export interface PreferenciasDownload {
  automaticoAudioDiario: boolean;
  somenteWifi: boolean;
  /** Remover arquivos baixados há mais de N dias. Null: nunca remover sozinho. */
  removerAposDias: number | null;
}

export const DOWNLOAD_PADRAO: PreferenciasDownload = { automaticoAudioDiario: false, somenteWifi: true, removerAposDias: null };
const ehDownload = (v: unknown): v is PreferenciasDownload => ehObjeto(v) && typeof v.automaticoAudioDiario === 'boolean' && typeof v.somenteWifi === 'boolean';

/** Preferência por conta neste aparelho, lida uma vez e gravada a cada mudança. */
function usePreferenciaDaConta<T>(chave: string, validar: (v: unknown) => v is T, padrao: () => T) {
  const [valor, setValor] = useState<T>(() => lerPreferencia(chave, validar) ?? padrao());
  const mudar = (novo: T) => {
    setValor(novo);
    return salvarPreferencia(chave, novo);
  };
  return [valor, mudar] as const;
}

export const usePreferenciasNotificacao = (titularId: string) => usePreferenciaDaConta(chavePreferenciasNotificacao(titularId), ehNotificacoes, notificacoesPadrao);
export const usePreferenciasDownload = (titularId: string) => usePreferenciaDaConta(`downloads.${titularId}`, ehDownload, () => DOWNLOAD_PADRAO);

/** O navegador informa o tipo de conexão? Sem isso, "só no Wi-Fi" fica guardado, não aplicado. */
export function conexaoIdentificavel(): boolean {
  const conexao = (navigator as Navigator & { connection?: { type?: string } }).connection;
  return Boolean(conexao && typeof conexao.type === 'string');
}
