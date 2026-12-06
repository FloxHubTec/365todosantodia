/** Sem acentos, em minúsculas e com espaços únicos: base da busca local (A55). */
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Palavras da busca, sem as muito curtas que só atrapalham ("de", "a"). */
export const palavras = (s: string) => normalizar(s).split(' ').filter((p) => p.length > 1);

/** Tempo de leitura em minutos (200 palavras por minuto), nunca menos de 1. */
export const minutosDeLeitura = (paragrafos: string[]) => Math.max(1, Math.round(paragrafos.join(' ').split(/\s+/).length / 200));

/** Tamanho de arquivo em pt-BR: "4 KB", "1,3 MB". */
export function formatarTamanho(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}
