/**
 * Carrega dados de um serviço com estados explícitos (carregando, sucesso, erro).
 * Proporcional à Fase 1; substituível por biblioteca de cache se a Fase 2 exigir.
 */
import { useCallback, useEffect, useState, type DependencyList } from 'react';

export type EstadoConsulta<T> =
  | { situacao: 'carregando'; dados: T | null; erro: null }
  | { situacao: 'sucesso'; dados: T; erro: null }
  | { situacao: 'erro'; dados: T | null; erro: unknown };

const mesmasDependencias = (a: DependencyList, b: DependencyList) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

export function useConsulta<T>(buscar: () => Promise<T>, dependencias: DependencyList) {
  const [estado, setEstado] = useState<EstadoConsulta<T>>({ situacao: 'carregando', dados: null, erro: null });
  const [tentativa, setTentativa] = useState(0);
  const [anteriores, setAnteriores] = useState(dependencias);

  // Mudou o pedido: volta para "carregando" durante a renderização, sem efeito em cascata.
  if (!mesmasDependencias(anteriores, dependencias)) {
    setAnteriores(dependencias);
    setEstado((atual) => ({ situacao: 'carregando', dados: atual.dados, erro: null }));
  }

  useEffect(() => {
    let ativo = true;
    buscar()
      .then((dados) => ativo && setEstado({ situacao: 'sucesso', dados, erro: null }))
      .catch((erro: unknown) => ativo && setEstado((atual) => ({ situacao: 'erro', dados: atual.dados, erro })));
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dependências declaradas por quem chama
  }, [...dependencias, tentativa]);

  const recarregar = useCallback(() => {
    setEstado((atual) => ({ situacao: 'carregando', dados: atual.dados, erro: null }));
    setTentativa((t) => t + 1);
  }, []);

  return { ...estado, recarregar };
}
