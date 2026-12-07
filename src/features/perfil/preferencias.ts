/**
 * Preferências pessoais guardadas no aparelho (Fase 1). Na Fase 2 sincronizam com a conta.
 * Nada aqui envia mensagem ou baixa arquivo sozinho: são escolhas registradas.
 */
import { useState } from 'react';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';

export type Canal = 'app' | 'email' | 'whatsapp';

export interface CategoriaNotificacao {
  id: string;
  titulo: string;
  finalidade: string;
  /** Operacional: avisos necessários sobre a conta. Fica ligado no aplicativo. */
  operacional: boolean;
  /** Comercial opcional: sempre começa desligado (PROMPT 08, seção 35). */
  comercial: boolean;
}

export const CATEGORIAS_NOTIFICACAO: CategoriaNotificacao[] = [
  { id: 'audio_diario', titulo: 'Áudio do dia', finalidade: 'Avisa quando o áudio do dia estiver disponível.', operacional: false, comercial: false },
  { id: 'novos_conteudos', titulo: 'Novos conteúdos', finalidade: 'Novas reflexões, orações e materiais.', operacional: false, comercial: false },
  { id: 'novas_aulas', titulo: 'Novas aulas', finalidade: 'Aulas novas nas séries que você acompanha.', operacional: false, comercial: false },
  { id: 'jornadas', titulo: 'Travessias e jornadas', finalidade: 'Lembra da próxima etapa das jornadas que você começou.', operacional: false, comercial: false },
  { id: 'retiros', titulo: 'Retiros', finalidade: 'Abertura de retiros e de novas edições.', operacional: false, comercial: false },
  { id: 'lembretes', titulo: 'Meus lembretes', finalidade: 'Os lembretes que você criou no planner.', operacional: false, comercial: false },
  { id: 'assinatura', titulo: 'Avisos da assinatura', finalidade: 'Pagamento, vencimento e mudanças na sua assinatura.', operacional: true, comercial: false },
  { id: 'renovacao', titulo: 'Renovação', finalidade: 'Aviso antes de uma renovação ou do fim do acesso.', operacional: true, comercial: false },
  { id: 'institucionais', titulo: 'Comunicados do 365', finalidade: 'Mudanças no aplicativo, nos termos ou na privacidade.', operacional: true, comercial: false },
  { id: 'ofertas', titulo: 'Novidades e ofertas', finalidade: 'Campanhas e ofertas do 365. Só se você quiser.', operacional: false, comercial: true },
];

export const CANAIS: Array<{ id: Canal; titulo: string }> = [
  { id: 'app', titulo: 'No aplicativo' },
  { id: 'email', titulo: 'Por e-mail' },
  { id: 'whatsapp', titulo: 'Pelo WhatsApp' },
];

export type PreferenciasNotificacao = Record<string, Record<Canal, boolean>>;

export function notificacoesPadrao(): PreferenciasNotificacao {
  return Object.fromEntries(
    CATEGORIAS_NOTIFICACAO.map((c) => [c.id, { app: !c.comercial, email: c.operacional, whatsapp: false }]),
  );
}

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const ehNotificacoes = (v: unknown): v is PreferenciasNotificacao => ehObjeto(v) && Object.values(v).every((c) => ehObjeto(c));

/** Operacional no aplicativo nunca desliga: é por ali que a pessoa sabe da própria conta. */
export function normalizarNotificacoes(p: PreferenciasNotificacao): PreferenciasNotificacao {
  const padrao = notificacoesPadrao();
  return Object.fromEntries(
    CATEGORIAS_NOTIFICACAO.map((c) => {
      const atual = { ...padrao[c.id], ...p[c.id] } as Record<Canal, boolean>;
      return [c.id, c.operacional ? { ...atual, app: true } : atual];
    }),
  );
}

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

export const usePreferenciasNotificacao = (titularId: string) => usePreferenciaDaConta(`notificacoes.${titularId}`, ehNotificacoes, notificacoesPadrao);
export const usePreferenciasDownload = (titularId: string) => usePreferenciaDaConta(`downloads.${titularId}`, ehDownload, () => DOWNLOAD_PADRAO);

/** O navegador informa o tipo de conexão? Sem isso, "só no Wi-Fi" fica guardado, não aplicado. */
export function conexaoIdentificavel(): boolean {
  const conexao = (navigator as Navigator & { connection?: { type?: string } }).connection;
  return Boolean(conexao && typeof conexao.type === 'string');
}
