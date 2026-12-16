/**
 * Repositório carregado sob demanda (otimização da Fase 1, RELATORIO_OTIMIZACAO_FASE_1).
 * O adaptador é importado na primeira chamada e reaproveitado depois.
 *
 * O proxy também suporta propriedades que são objetos, como `mfa` e
 * `suporteServidor` do autenticador real: cada nível devolve outro proxy, e
 * só a chamada final resolve o módulo.
 */
export function repositorioSobDemanda<T extends object>(carregar: () => Promise<T>): T {
  let modulo: Promise<T> | null = null;
  const obter = () => (modulo ??= carregar());

  function caminho(partes: string[]): unknown {
    const funcao = (...argumentos: unknown[]) =>
      obter().then((moduloCarregado) => {
        let alvo: unknown = moduloCarregado;
        for (const parte of partes) {
          if (alvo === null || typeof alvo !== 'object') {
            throw new TypeError(`Repositório sob demanda sem o membro ${partes.join('.')}.`);
          }
          alvo = (alvo as Record<string, unknown>)[parte];
        }
        if (typeof alvo !== 'function') {
          throw new TypeError(`Repositório sob demanda sem o método ${partes.join('.')}.`);
        }
        return (alvo as (...args: unknown[]) => unknown).apply(alvo, argumentos);
      });
    return new Proxy(funcao, {
      get(_, nome) {
        if (nome === 'then' || typeof nome === 'symbol') return undefined;
        return caminho([...partes, nome]);
      },
    });
  }

  return caminho([]) as T;
}
