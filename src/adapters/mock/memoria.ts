/**
 * Leituras em memória, refeitas a cada gravação: catálogo e base editorial são lidos em quase
 * toda tela. O cache acompanha a instância do IndexedDB (os testes trocam a base entre um caso
 * e outro). Outra aba vê a mudança ao recarregar; na Fase 2 o servidor é a fonte.
 */
export function memorizar<T>(ler: () => Promise<T>, padrao: () => Promise<T> | T) {
  let fabrica: unknown = null;
  let valor: Promise<T> | null = null;
  return {
    obter(): Promise<T> {
      if (!valor || fabrica !== globalThis.indexedDB) {
        fabrica = globalThis.indexedDB;
        valor = ler().catch(() => padrao()); // Sem IndexedDB: segue com os dados de demonstração.
      }
      return valor;
    },
    invalidar() {
      valor = null;
    },
  };
}
