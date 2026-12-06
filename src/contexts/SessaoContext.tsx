/**
 * Sessão DEMONSTRATIVA (Fase 1). Não autentica ninguém: escolhe um perfil fictício.
 * A Fase 2 troca o adaptador por Supabase Auth mantendo esta interface.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { listarFuncoes } from '@/services/administracao';
import * as autenticacao from '@/services/autenticacao';
import type { ContextoAutorizacao } from '@/services/permissoes';
import type { Funcao, Sessao } from '@/types';

interface ValorSessao {
  sessao: Sessao | null;
  carregando: boolean;
  autorizacao: ContextoAutorizacao | null;
  entrarDemonstracao: (usuarioId: string) => Promise<Sessao>;
  sair: () => Promise<void>;
}

const Contexto = createContext<ValorSessao | null>(null);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [funcoes, setFuncoes] = useState<Funcao[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    Promise.all([autenticacao.restaurarSessao(), listarFuncoes()])
      .then(([restaurada, lista]) => {
        if (!ativo) return;
        setSessao(restaurada);
        setFuncoes(lista);
      })
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  const entrarDemonstracao = useCallback(async (usuarioId: string) => {
    const nova = await autenticacao.entrarDemonstracao(usuarioId);
    setSessao(nova);
    return nova;
  }, []);

  const sair = useCallback(async () => {
    await autenticacao.sair();
    setSessao(null);
  }, []);

  const autorizacao = useMemo<ContextoAutorizacao | null>(
    () => (sessao ? { perfil: sessao.perfil, administrador: sessao.administrador, funcoes } : null),
    [sessao, funcoes],
  );

  const valor = useMemo(
    () => ({ sessao, carregando, autorizacao, entrarDemonstracao, sair }),
    [sessao, carregando, autorizacao, entrarDemonstracao, sair],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): ValorSessao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSessao precisa estar dentro de ProvedorSessao.');
  return valor;
}
