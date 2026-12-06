/** Funções e administradores. Usado pela autorização demonstrativa (services/permissoes). */
import { repositorios } from '@/adapters';

export const listarFuncoes = () => repositorios.administracao.listarFuncoes();
