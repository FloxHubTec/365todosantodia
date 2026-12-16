/**
 * Auditoria no servidor. Eventos são somente inseridos: o banco recusa
 * alteração e exclusão. Se o registro falhar, a operação crítica falha junto.
 */
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

export interface EventoAuditoria {
  categoria: string;
  acao: string;
  ator: { id: string; nome: string; perfil: string };
  alvoUsuarioId?: string | null;
  sessaoSuporteId?: string | null;
  resultado?: 'sucesso' | 'falha';
  origem?: string;
  detalhe?: string;
  dados?: Record<string, unknown>;
}

/** Evento de sistema não tem ator humano: o id vazio vira null na coluna UUID. */
export function idDoAtor(id: string): string | null {
  return id || null;
}

export async function registrarEvento(evento: EventoAuditoria): Promise<void> {
  const { error } = await clienteServidor()
    .from('eventos_auditoria')
    .insert({
      categoria: evento.categoria,
      acao: evento.acao,
      ator_usuario_id: idDoAtor(evento.ator.id),
      ator_nome: evento.ator.nome,
      perfil: evento.ator.perfil,
      alvo_usuario_id: evento.alvoUsuarioId ?? null,
      sessao_suporte_id: evento.sessaoSuporteId ?? null,
      resultado: evento.resultado ?? 'sucesso',
      origem: evento.origem ?? 'servidor',
      detalhe: evento.detalhe ?? null,
      dados: evento.dados ?? {},
    });
  if (error) {
    throw new ErroApi('INTERNO', 'Não foi possível registrar a operação na auditoria.', { causa: error });
  }
}
