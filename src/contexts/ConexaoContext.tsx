/** Monitoramento de conectividade. Um único ouvinte para todo o app. */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { EstadoConexao } from '@/types';

interface ValorConexao {
  estado: EstadoConexao;
  /** Somente desenvolvimento: força o estado offline para validar a interface. */
  simulandoOffline: boolean;
  simularOffline: (ativo: boolean) => void;
}

const Contexto = createContext<ValorConexao | null>(null);

const lerNavegador = () => (typeof navigator === 'undefined' || navigator.onLine ? 'online' : 'offline');

export function ProvedorConexao({ children }: { children: ReactNode }) {
  const [real, setReal] = useState<EstadoConexao>(lerNavegador);
  const [simulandoOffline, simularOffline] = useState(false);

  useEffect(() => {
    const atualizar = () => setReal(lerNavegador());
    window.addEventListener('online', atualizar);
    window.addEventListener('offline', atualizar);
    return () => {
      window.removeEventListener('online', atualizar);
      window.removeEventListener('offline', atualizar);
    };
  }, []);

  const valor = useMemo<ValorConexao>(
    () => ({ estado: simulandoOffline ? 'offline' : real, simulandoOffline, simularOffline }),
    [real, simulandoOffline],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useConexao(): ValorConexao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useConexao precisa estar dentro de ProvedorConexao.');
  return valor;
}
