/**
 * Registro de eventos da Central de Logs e Auditoria (PROMPT 14). Módulo leve, usado pela sessão,
 * pelas guardas de rota e pelo layout sem carregar a consulta da auditoria.
 */
import { repositorios } from '@/adapters';
import type { ContextoAuditoria, EventoAuditoria, NovoEventoAuditoria } from '@/types';
import { detalheSeguro } from '@/utils/auditoria';

/** Só o que o aparelho informa agora: tipo de aparelho, conexão e versão. Nada que identifique o aparelho. */
export function contextoAtual(): ContextoAuditoria {
  if (typeof navigator === 'undefined') return { dispositivo: null, online: null, versao: __VERSAO_APLICACAO__ };
  const ua = navigator.userAgent;
  const dispositivo = /iPad|Tablet/i.test(ua) ? 'tablet' : /Mobi|Android|iPhone/i.test(ua) ? 'celular' : 'computador';
  return { dispositivo, online: navigator.onLine, versao: __VERSAO_APLICACAO__ };
}

/**
 * Registra um evento. Nunca quebra a tela: se não der para registrar, segue em silêncio.
 * Detalhe com cara de senha, token ou cartão é recusado antes de gravar.
 */
export async function registrarEvento(e: NovoEventoAuditoria): Promise<EventoAuditoria | null> {
  if (!detalheSeguro(e.detalhe)) return null;
  try {
    return await repositorios.governanca.registrarEvento({ contexto: contextoAtual(), ...e });
  } catch {
    return null;
  }
}
