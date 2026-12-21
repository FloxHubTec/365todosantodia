/**
 * Preferências de notificação (PROMPT 08, seção 35; PROMPT 11, seção 21). Regras puras usadas
 * pela tela do assinante e pelas automações: o que a pessoa desliga, a automação não ignora.
 */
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
  { id: 'homilia', titulo: 'Homilia dominical', finalidade: 'Avisa todo domingo que a homilia do Padre Alex está disponível.', operacional: false, comercial: false },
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

export const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const ehNotificacoes = (v: unknown): v is PreferenciasNotificacao => ehObjeto(v) && Object.values(v).every((c) => ehObjeto(c));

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

/** Chave da preferência guardada no aparelho (Fase 1). */
export const chavePreferenciasNotificacao = (titularId: string) => `notificacoes.${titularId}`;

/** Versão do texto das preferências mostrado ao assinante, guardada em cada consentimento. */
export const VERSAO_TEXTO_PREFERENCIAS = 'demonstracao-1';
