import type { TipoUsuario } from '@/types';

/**
 * Destino padrão depois de entrar, para qualquer perfil (diretriz de acesso unificado).
 * Administradores e ADM Master também usam o aplicativo; os painéis são uma área a mais.
 */
export const INICIO_APLICATIVO = '/app/hoje';

/** Página inicial de cada painel administrativo. */
export const INICIO_PAINEL = { admin: '/admin', master: '/master' } as const;

/** Painel mais próximo que o perfil pode abrir (usado ao negar um módulo ou ambiente). */
export function painelDoPerfil(perfil: TipoUsuario): string {
  if (perfil === 'master') return INICIO_PAINEL.master;
  if (perfil === 'administrador') return INICIO_PAINEL.admin;
  return INICIO_APLICATIVO;
}

export type AmbienteNavegacao = 'assinante' | 'admin' | 'master';

const ATALHOS: Array<{ ambiente: AmbienteNavegacao; para: string; texto: string }> = [
  { ambiente: 'assinante', para: INICIO_APLICATIVO, texto: 'Voltar ao aplicativo' },
  { ambiente: 'admin', para: INICIO_PAINEL.admin, texto: 'Acessar painel administrativo 365' },
  { ambiente: 'master', para: INICIO_PAINEL.master, texto: 'Acessar ADM Master' },
];

/**
 * Atalhos para os outros ambientes que a conta pode abrir, sem novo login (diretriz de acesso
 * unificado, seção 7). A verificação de cada destino continua nas guardas de rota.
 */
export function atalhosDeAmbiente(podeAbrir: (ambiente: AmbienteNavegacao) => boolean, atual: AmbienteNavegacao) {
  return ATALHOS.filter((a) => a.ambiente !== atual && podeAbrir(a.ambiente));
}
