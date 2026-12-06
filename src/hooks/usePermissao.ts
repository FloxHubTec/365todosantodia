import { useCallback } from 'react';
import { useSessao } from '@/contexts/SessaoContext';
import { pode } from '@/services/permissoes';
import type { Acao, Escopo, ModuloChave } from '@/types';

/** Verificação de permissão para componentes. Sempre via services/permissoes. */
export function usePermissao() {
  const { autorizacao } = useSessao();
  return useCallback(
    (modulo: ModuloChave, acao: Acao = 'visualizar', escopo?: Escopo) => pode(autorizacao, modulo, acao, escopo),
    [autorizacao],
  );
}
