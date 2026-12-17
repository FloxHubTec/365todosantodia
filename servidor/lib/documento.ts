/**
 * CPF e CNPJ conferidos no servidor antes de criar o cliente no provedor.
 * Mesma conta de src/utils/documento.ts, sem confiar no navegador.
 */

export const somenteDigitos = (valor: string): string => valor.replace(/\D/g, '');

const digitosIguais = (d: string): boolean => /^(\d)\1+$/.test(d);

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

export function validarCpfCnpj(valor: string): boolean {
  const d = somenteDigitos(valor);
  return d.length === 11 ? validarCpf(d) : d.length === 14 ? validarCnpj(d) : false;
}
