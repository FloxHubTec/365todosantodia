/** Funções e administradores. Usado pela autorização demonstrativa (services/permissoes). */
import { repositorios } from '@/adapters';

export const listarFuncoes = () => repositorios.administracao.listarFuncoes();

/**
 * Módulos desligados pelo ADM Master, lidos na sessão para o menu e as rotas (PD-168).
 * Falha de leitura vira lista vazia: é o servidor que impede a operação, e a entrada
 * da pessoa não pode depender desta consulta.
 */
export const modulosDesativadosDaSessao = () => repositorios.governanca.obterModulosDesativados().catch(() => []);
