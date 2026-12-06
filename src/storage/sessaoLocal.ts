/**
 * Guarda só o identificador da sessão DEMONSTRATIVA (Fase 1). Nunca senha nem token.
 * "Manter conectado" usa localStorage; caso contrário, sessionStorage, que some ao fechar o navegador.
 * Na Fase 2 a sessão passa a ser do Supabase Auth (SEGURANCA_E_PRIVACIDADE).
 */
const CHAVE = '365tsd.v1.sessao-demonstrativa';

function armazenamentos(): Storage[] {
  const lista: Storage[] = [];
  try {
    lista.push(window.localStorage);
  } catch {
    /* indisponível */
  }
  try {
    lista.push(window.sessionStorage);
  } catch {
    /* indisponível */
  }
  return lista;
}

export function salvarSessaoLocal(usuarioId: string, manterConectado: boolean): boolean {
  limparSessaoLocal();
  try {
    (manterConectado ? window.localStorage : window.sessionStorage).setItem(CHAVE, JSON.stringify(usuarioId));
    return true;
  } catch {
    return false;
  }
}

export function lerSessaoLocal(): { usuarioId: string | null; corrompida: boolean } {
  for (const s of armazenamentos()) {
    try {
      const bruto = s.getItem(CHAVE);
      if (bruto == null) continue;
      const valor: unknown = JSON.parse(bruto);
      return typeof valor === 'string' && valor ? { usuarioId: valor, corrompida: false } : { usuarioId: null, corrompida: true };
    } catch {
      return { usuarioId: null, corrompida: true };
    }
  }
  return { usuarioId: null, corrompida: false };
}

export function limparSessaoLocal(): void {
  for (const s of armazenamentos()) {
    try {
      s.removeItem(CHAVE);
    } catch {
      /* nada a remover */
    }
  }
}
