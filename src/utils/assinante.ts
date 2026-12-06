import type { NumeroAssinante } from '@/types';

const PADRAO = /^365-[1-9]\d{7}$/;

/** Valida o formato 365-XXXXXXXX (RN-01.2, RN-01.7). Não verifica unicidade (backend na Fase 2). */
export function ehNumeroAssinanteValido(valor: string): valor is NumeroAssinante {
  return PADRAO.test(valor);
}

/** 8 dígitos aleatórios com o primeiro diferente de zero, via gerador criptográfico. */
export function digitosAleatorios(): string {
  const valores = crypto.getRandomValues(new Uint32Array(8));
  return Array.from(valores, (v, i) => (i === 0 ? 1 + (v % 9) : v % 10)).join('');
}

/**
 * Gera um número público novo (RN-01.2). Aleatório, não sequencial e sem relação com
 * plano ou data. Tenta de novo se já existir. Na Fase 2 isto acontece no servidor (RN-01.3).
 */
export function gerarNumeroPublico(jaExiste: (numero: string) => boolean, sortear: () => string = digitosAleatorios, tentativas = 20): NumeroAssinante {
  for (let i = 0; i < tentativas; i += 1) {
    const numero = `365-${sortear()}`;
    if (ehNumeroAssinanteValido(numero) && !jaExiste(numero)) return numero;
  }
  throw new Error('Não foi possível gerar um número de assinante único.');
}
