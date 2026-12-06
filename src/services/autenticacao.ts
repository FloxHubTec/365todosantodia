/**
 * Sessão (Fase 1: demonstrativa, sem senha nem token). Na Fase 2 o adaptador passa a ser
 * Supabase Auth e este serviço mantém a mesma interface para contextos e telas.
 */
import { repositorios } from '@/adapters';

export const listarPerfisDemonstracao = () => repositorios.autenticacao.listarPerfisDemonstracao();
export const entrarDemonstracao = (usuarioId: string) => repositorios.autenticacao.entrarDemonstracao(usuarioId);
export const restaurarSessao = () => repositorios.autenticacao.restaurarSessao();
export const sair = () => repositorios.autenticacao.sair();
