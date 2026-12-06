import type { TipoUsuario } from '@/types';

/** Página inicial de cada perfil. */
export const INICIO_POR_PERFIL: Record<TipoUsuario, string> = {
  assinante: '/app/hoje',
  administrador: '/admin',
  master: '/master',
};
