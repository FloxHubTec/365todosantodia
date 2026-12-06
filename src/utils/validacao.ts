/**
 * Validações de formulário com mensagens que dizem o que fazer (DESIGN_SYSTEM 17).
 * Retornam null quando o valor é válido. Na Fase 2 o servidor repete as validações.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const SENHA_MINIMO = 8;

export function validarNome(nome: string): string | null {
  const limpo = nome.trim();
  if (!limpo) return 'Escreva seu nome para continuar.';
  if (limpo.split(/\s+/).length < 2) return 'Escreva seu nome e sobrenome.';
  return null;
}

export function validarEmail(email: string): string | null {
  const limpo = email.trim();
  if (!limpo) return 'Escreva seu e-mail para continuar.';
  if (!EMAIL.test(limpo)) return 'Confira o e-mail. Ele deve ser parecido com nome@exemplo.com.';
  return null;
}

/** Celular brasileiro com DDD: 11 dígitos, o terceiro é 9. */
export function validarCelular(telefone: string): string | null {
  const d = telefone.replace(/\D/g, '');
  if (!d) return 'Escreva seu celular com DDD para continuar.';
  if (d.length !== 11 || d[2] !== '9') return 'Confira o celular. Use o DDD e os 9 dígitos, como (81) 99999-9999.';
  return null;
}

export function validarSenhaNova(senha: string): string | null {
  if (!senha) return 'Crie uma senha para continuar.';
  if (senha.length < SENHA_MINIMO) return `Use pelo menos ${SENHA_MINIMO} caracteres na senha.`;
  return null;
}

/** Máscara progressiva de celular enquanto a pessoa digita: (81) 99999-9999. */
export function mascararCelular(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const normalizarEmail = (email: string) => email.trim().toLowerCase();
