/**
 * CSV para exportações administrativas (PROMPT 09, seção 37): separador ";", marca UTF-8 para
 * o Excel em pt-BR reconhecer os acentos e proteção contra fórmula (célula que começa com
 * "=", "+", "-" ou "@" ganha um apóstrofo, para não ser executada pela planilha).
 */
export interface ColunaCsv<T> {
  chave: string;
  titulo: string;
  valor: (item: T) => string | number | null;
}

const BOM = String.fromCharCode(0xfeff);
const FORMULA = /^[=+\-@\t\r]/;

export function celulaCsv(v: string | number | null): string {
  const texto = v === null ? '' : String(v);
  const seguro = FORMULA.test(texto) ? `'${texto}` : texto;
  return `"${seguro.replaceAll('"', '""')}"`;
}

export function gerarCsvTabela<T>(colunas: ColunaCsv<T>[], itens: T[]): string {
  const linhas = [colunas.map((c) => celulaCsv(c.titulo)).join(';'), ...itens.map((i) => colunas.map((c) => celulaCsv(c.valor(i))).join(';'))];
  return `${BOM}${linhas.join('\r\n')}\r\n`;
}
