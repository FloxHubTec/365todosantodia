/**
 * Acesso do assinante. Fase 1: demonstrativo, sem servidor. Fase 2: Supabase Auth atrás
 * do mesmo contrato (AutenticacaoAdapter); contextos e telas não mudam.
 */
import { repositorios } from '@/adapters';
import type { CredenciaisEntrada, DadosCadastro } from '@/types';

export const entrar = (credenciais: CredenciaisEntrada) => repositorios.autenticacao.entrar(credenciais);
export const cadastrar = (dados: DadosCadastro) => repositorios.autenticacao.cadastrar(dados);
export const solicitarRecuperacao = (email: string) => repositorios.autenticacao.solicitarRecuperacao(email);
export const redefinirSenha = (codigo: string, novaSenha: string) => repositorios.autenticacao.redefinirSenha(codigo, novaSenha);
export const restaurarSessao = () => repositorios.autenticacao.restaurarSessao();
export const sair = () => repositorios.autenticacao.sair();
export const listarPerfisDemonstracao = () => repositorios.autenticacao.listarPerfisDemonstracao();
export const entrarDemonstracao = (usuarioId: string) => repositorios.autenticacao.entrarDemonstracao(usuarioId);
