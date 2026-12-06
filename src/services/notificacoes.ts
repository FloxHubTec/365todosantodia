import { repositorios } from '@/adapters';

export const listarNotificacoes = (usuarioId: string) => repositorios.notificacoes.listar(usuarioId);
export const marcarNotificacaoComoLida = (id: string) => repositorios.notificacoes.marcarComoLida(id);
export const marcarTodasNotificacoesComoLidas = (usuarioId: string) => repositorios.notificacoes.marcarTodasComoLidas(usuarioId);
