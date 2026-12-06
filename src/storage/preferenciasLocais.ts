/**
 * Armazenamento simples para preferências NÃO sensíveis (ARQUITETURA seção 5).
 * Proibido guardar aqui: credenciais, tokens, dados financeiros, diário ou dados pessoais.
 */
const PREFIXO = '365tsd.v1.';

function armazenamento(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null; // Bloqueado pelo navegador (modo privado ou política do usuário).
  }
}

export function lerPreferencia<T>(chave: string, validar: (valor: unknown) => valor is T): T | null {
  try {
    const bruto = armazenamento()?.getItem(PREFIXO + chave);
    if (bruto == null) return null;
    const valor: unknown = JSON.parse(bruto);
    return validar(valor) ? valor : null;
  } catch {
    return null;
  }
}

/** Retorna falso quando não foi possível salvar, para a interface avisar sem quebrar. */
export function salvarPreferencia(chave: string, valor: unknown): boolean {
  try {
    const s = armazenamento();
    if (!s) return false;
    s.setItem(PREFIXO + chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function removerPreferencia(chave: string): void {
  try {
    armazenamento()?.removeItem(PREFIXO + chave);
  } catch {
    /* sem armazenamento disponível: nada a remover */
  }
}
