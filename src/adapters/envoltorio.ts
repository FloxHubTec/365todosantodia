/** Envelope que substitui alguns métodos sem perder os demais do repositório. */
export function sobrescrever<T extends object>(original: T, substituicoes: Partial<T>): T {
  return new Proxy(original, {
    get(destino, propriedade, receptor) {
      if (propriedade in substituicoes) return (substituicoes as Record<PropertyKey, unknown>)[propriedade];
      const valor = Reflect.get(destino, propriedade, receptor);
      // Não usar bind: o repositório sob demanda já é um proxy que resolve o `this`.
      return valor;
    },
    has(destino, propriedade) {
      return propriedade in substituicoes || Reflect.has(destino, propriedade);
    },
  });
}
