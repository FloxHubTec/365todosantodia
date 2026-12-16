/** Leitura e validação simples do corpo das requisições. */
import { ErroApi } from './erros';

export async function lerCorpo(requisicao: Request): Promise<Record<string, unknown>> {
  let dados: unknown;
  try {
    dados = await requisicao.json();
  } catch {
    throw new ErroApi('DADOS_INVALIDOS', 'Não foi possível ler os dados enviados.');
  }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new ErroApi('DADOS_INVALIDOS', 'Os dados enviados estão em formato inesperado.');
  }
  return dados as Record<string, unknown>;
}

export function textoObrigatorio(
  corpo: Record<string, unknown>,
  campo: string,
  opcoes: { minimo?: number; maximo?: number } = {},
): string {
  const valor = corpo[campo];
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new ErroApi('DADOS_INVALIDOS', `O campo ${campo} é obrigatório.`);
  }
  const texto = valor.trim();
  if (opcoes.minimo !== undefined && texto.length < opcoes.minimo) {
    throw new ErroApi('DADOS_INVALIDOS', `O campo ${campo} precisa de pelo menos ${opcoes.minimo} caracteres.`);
  }
  if (opcoes.maximo !== undefined && texto.length > opcoes.maximo) {
    throw new ErroApi('DADOS_INVALIDOS', `O campo ${campo} passou do tamanho máximo.`);
  }
  return texto;
}

export function textoOpcional(corpo: Record<string, unknown>, campo: string): string | null {
  const valor = corpo[campo];
  if (valor === undefined || valor === null || valor === '') return null;
  if (typeof valor !== 'string') throw new ErroApi('DADOS_INVALIDOS', `O campo ${campo} está em formato inesperado.`);
  return valor.trim() || null;
}
