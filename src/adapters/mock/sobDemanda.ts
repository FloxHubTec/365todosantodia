/**
 * Repositório carregado sob demanda (otimização da Fase 1, RELATORIO_OTIMIZACAO_FASE_1). O
 * adaptador e as sementes só usados pela administração saem do pacote principal: o módulo é
 * importado na primeira chamada e reaproveitado depois. Serve só para contratos cujos membros
 * são todos métodos assíncronos (o resultado já é uma promessa para quem chama).
 */
export function repositorioSobDemanda<T extends object>(carregar: () => Promise<T>): T {
  let modulo: Promise<T> | null = null;
  const obter = () => (modulo ??= carregar());
  return new Proxy({} as T, {
    get(_, nome) {
      if (nome === 'then') return undefined; // não é uma promessa
      return (...argumentos: unknown[]) =>
        obter().then((r) => {
          const membro = (r as Record<PropertyKey, unknown>)[nome];
          if (typeof membro !== 'function') throw new TypeError(`Repositório sob demanda sem o método ${String(nome)}.`);
          return (membro as (...a: unknown[]) => unknown).apply(r, argumentos);
        });
    },
  });
}
