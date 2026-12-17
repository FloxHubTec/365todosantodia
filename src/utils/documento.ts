/**
 * CPF e CNPJ do pagador. Só dígitos são guardados; a máscara é só de exibição.
 * O mesmo cálculo existe no servidor (servidor/lib/documento.ts).
 */

export const somenteDigitos = (valor: string): string => valor.replace(/\D/g, '');

function digitosIguais(d: string): boolean {
  return /^(\d)\1+$/.test(d);
}

export function validarCpf(valor: string): boolean {
  const d = somenteDigitos(valor);
  if (d.length !== 11 || digitosIguais(d)) return false;
  for (let t = 9; t < 11; t++) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(d.charAt(i)) * (t + 1 - i);
    const digito = ((soma * 10) % 11) % 10;
    if (Number(d.charAt(t)) !== digito) return false;
  }
  return true;
}

export function validarCnpj(valor: string): boolean {
  const d = somenteDigitos(valor);
  if (d.length !== 14 || digitosIguais(d)) return false;
  const calcular = (base: string): number => {
    const pesos = base.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = base.split('').reduce((total, n, i) => total + Number(n) * (pesos[i] ?? 0), 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return Number(d.charAt(12)) === calcular(d.slice(0, 12)) && Number(d.charAt(13)) === calcular(d.slice(0, 13));
}

/** Mensagem de erro ou null quando está válido (ou vazio, que é aceito no perfil). */
export function validarCpfCnpj(valor: string): string | null {
  const d = somenteDigitos(valor);
  if (!d) return null;
  if (d.length === 11) return validarCpf(d) ? null : 'Este CPF não é válido. Confira os números.';
  if (d.length === 14) return validarCnpj(d) ? null : 'Este CNPJ não é válido. Confira os números.';
  return 'Informe um CPF com 11 dígitos ou um CNPJ com 14 dígitos.';
}

function montar(digitos: string, padrao: string): string {
  let saida = '';
  let i = 0;
  for (const caractere of padrao) {
    if (i >= digitos.length) break;
    if (caractere === '0') {
      saida += digitos.charAt(i);
      i += 1;
    } else {
      saida += caractere;
    }
  }
  return saida;
}

/** Máscara progressiva: CPF até 11 dígitos, CNPJ a partir de 12. */
export function mascararDocumento(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 14);
  return montar(d, d.length <= 11 ? '000.000.000-00' : '00.000.000/0000-00');
}
