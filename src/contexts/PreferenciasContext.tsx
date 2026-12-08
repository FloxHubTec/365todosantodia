/** Preferências de Ajustar visualização (DESIGN_SYSTEM 8.2), aplicadas em <html>. */
import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { pedidoNaUrl } from '@/services/previa';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import type { PreferenciasVisualizacao } from '@/types';

export const PREFERENCIAS_PADRAO: PreferenciasVisualizacao = {
  tamanhoTexto: 'normal',
  contrasteAmpliado: false,
  reduzirAnimacoes: false,
};

const CHAVE = 'visualizacao';

function ehPreferencias(v: unknown): v is PreferenciasVisualizacao {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    ['normal', 'grande', 'extra'].includes(p.tamanhoTexto as string) &&
    typeof p.contrasteAmpliado === 'boolean' &&
    typeof p.reduzirAnimacoes === 'boolean'
  );
}

interface ValorPreferencias {
  preferencias: PreferenciasVisualizacao;
  atualizar: (mudanca: Partial<PreferenciasVisualizacao>) => void;
  restaurarPadrao: () => void;
  /** Falso quando o navegador não deixou salvar: a escolha vale só nesta visita. */
  persistida: boolean;
}

const Contexto = createContext<ValorPreferencias | null>(null);

export function ProvedorPreferencias({ children }: { children: ReactNode }) {
  const [preferencias, setPreferencias] = useState<PreferenciasVisualizacao>(() => {
    const lidas = lerPreferencia(CHAVE, ehPreferencias) ?? PREFERENCIAS_PADRAO;
    // Pré-visualização com texto ampliado: vale só no quadro da prévia, sem gravar.
    return pedidoNaUrl()?.textoAmpliado ? { ...lidas, tamanhoTexto: 'extra' } : lidas;
  });
  const [persistida, setPersistida] = useState(true);

  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.texto = preferencias.tamanhoTexto;
    raiz.dataset.contraste = preferencias.contrasteAmpliado ? 'ampliado' : 'padrao';
    raiz.dataset.movimento = preferencias.reduzirAnimacoes ? 'reduzido' : 'padrao';
  }, [preferencias]);

  const gravar = useCallback((nova: PreferenciasVisualizacao) => {
    setPreferencias(nova);
    // O quadro da prévia divide o armazenamento com a administração: não altera as preferências dela.
    setPersistida(pedidoNaUrl() ? false : salvarPreferencia(CHAVE, nova));
  }, []);

  const atualizar = useCallback(
    (mudanca: Partial<PreferenciasVisualizacao>) => gravar({ ...preferencias, ...mudanca }),
    [preferencias, gravar],
  );
  const restaurarPadrao = useCallback(() => gravar(PREFERENCIAS_PADRAO), [gravar]);

  const valor = useMemo(() => ({ preferencias, atualizar, restaurarPadrao, persistida }), [preferencias, atualizar, restaurarPadrao, persistida]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function usePreferencias(): ValorPreferencias {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('usePreferencias precisa estar dentro de ProvedorPreferencias.');
  return valor;
}
