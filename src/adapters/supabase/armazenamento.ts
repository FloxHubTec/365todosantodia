/**
 * Armazenamento da sessão do Supabase.
 *
 * "Manter conectado" escolhe onde a sessão fica: localStorage (padrão) ou
 * sessionStorage (termina ao fechar o navegador). Nada de token é guardado em
 * outro lugar, e o valor nunca é exibido.
 */
import type { SupportedStorage } from '@supabase/supabase-js';

let manterAoFechar = true;

/** Chamado antes de entrar, conforme a escolha da pessoa. */
export function definirManterSessao(manter: boolean): void {
  manterAoFechar = manter;
}

function disponivel(armazenamento: Storage | undefined): Storage | null {
  return armazenamento ?? null;
}

export const armazenamentoSessao: SupportedStorage = {
  getItem(chave) {
    const local = disponivel(typeof window === 'undefined' ? undefined : window.localStorage);
    const sessao = disponivel(typeof window === 'undefined' ? undefined : window.sessionStorage);
    return local?.getItem(chave) ?? sessao?.getItem(chave) ?? null;
  },
  setItem(chave, valor) {
    const local = disponivel(typeof window === 'undefined' ? undefined : window.localStorage);
    const sessao = disponivel(typeof window === 'undefined' ? undefined : window.sessionStorage);
    if (manterAoFechar) {
      local?.setItem(chave, valor);
      sessao?.removeItem(chave);
    } else {
      sessao?.setItem(chave, valor);
      local?.removeItem(chave);
    }
  },
  removeItem(chave) {
    const local = disponivel(typeof window === 'undefined' ? undefined : window.localStorage);
    const sessao = disponivel(typeof window === 'undefined' ? undefined : window.sessionStorage);
    local?.removeItem(chave);
    sessao?.removeItem(chave);
  },
};
