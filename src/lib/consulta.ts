/**
 * Cache único das leituras da interface.
 *
 * As telas administrativas leem a mesma base em várias rotas e componentes. Sem cache,
 * cada montagem refazia todas as requisições. Aqui a leitura fica guardada por um tempo
 * curto: voltar a uma tela reaproveita o que já veio, e uma gravação invalida o que mudou.
 */
import { QueryClient } from '@tanstack/react-query';

export const clienteConsulta = new QueryClient({
  defaultOptions: {
    queries: {
      // Curto de propósito: dado administrativo muda com frequência, e a gravação
      // também invalida explicitamente.
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

/**
 * Marca as leituras como antigas depois de uma gravação. As consultas montadas buscam de
 * novo em segundo plano; as demais buscam quando a tela voltar a abrir.
 */
export function invalidarConsultas(): void {
  void clienteConsulta.invalidateQueries();
}
