/**
 * Carrega dados de um serviço com estados explícitos (carregando, sucesso, erro),
 * guardando o resultado em cache.
 *
 * A mesma combinação de tela, parâmetros e busca reaproveita a leitura anterior em vez de
 * pedir tudo de novo a cada montagem. Ao trocar um filtro, a lista anterior continua visível
 * enquanto a nova chega, sem piscar a tela.
 */
import { useCallback, useId, type DependencyList } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { clienteConsulta } from '@/lib/consulta';

export type EstadoConsulta<T> =
  | { situacao: 'carregando'; dados: T | null; erro: null }
  | { situacao: 'sucesso'; dados: T; erro: null }
  | { situacao: 'erro'; dados: T | null; erro: unknown };

/** Resumo curto e estável do texto da busca, para a chave do cache não crescer. */
function resumoDoTexto(texto: string): string {
  let resumo = 5381;
  for (let i = 0; i < texto.length; i++) resumo = ((resumo << 5) + resumo + texto.charCodeAt(i)) | 0;
  return (resumo >>> 0).toString(36);
}

export function useConsulta<T>(buscar: () => Promise<T>, dependencias: DependencyList): EstadoConsulta<T> & { recarregar: () => void } {
  // A posição identifica o ponto de uso (duas leituras diferentes na mesma tela não se
  // confundem) e o texto da busca separa telas que ficam na mesma posição.
  const posicao = useId();
  const consulta = useQuery<T>(
    {
      queryKey: ['consulta', posicao, resumoDoTexto(String(buscar)), ...dependencias],
      // A busca pode usar o sinal para cancelar a rede ao sair da tela. Quem ignora o
      // parâmetro continua funcionando: leituras compartilhadas em cache não são
      // canceladas por um consumidor, para não derrubar a busca de outro.
      queryFn: ({ signal }) => (buscar as (sinal?: AbortSignal) => Promise<T>)(signal),
      placeholderData: keepPreviousData,
    },
    clienteConsulta,
  );

  const { refetch } = consulta;
  const recarregar = useCallback(() => {
    void refetch();
  }, [refetch]);

  if (consulta.isError) return { situacao: 'erro', dados: consulta.data ?? null, erro: consulta.error, recarregar };
  if (consulta.data !== undefined) return { situacao: 'sucesso', dados: consulta.data, erro: null, recarregar };
  return { situacao: 'carregando', dados: null, erro: null, recarregar };
}
