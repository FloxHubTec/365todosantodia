/**
 * Avisos temporários (toast). Confirmam ações sem interromper. Nunca são a única forma de
 * mostrar um erro de formulário. Pausam enquanto recebem foco ou o mouse.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { cx } from '@/utils/classes';

type TomAviso = 'sucesso' | 'erro' | 'informacao';

interface Aviso {
  id: number;
  tom: TomAviso;
  mensagem: string;
  acao?: { texto: string; executar: () => void };
}

interface ValorAvisos {
  mostrar: (aviso: Omit<Aviso, 'id'>) => void;
}

const Contexto = createContext<ValorAvisos | null>(null);
const DURACAO_MS = 6000;
const ICONES = { sucesso: CircleCheck, erro: CircleAlert, informacao: Info };
const CORES = { sucesso: 'text-sucesso', erro: 'text-erro', informacao: 'text-informacao' };

export function ProvedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const temporizadores = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const proximoId = useRef(1);

  const remover = useCallback((id: number) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.delete(id);
    setAvisos((lista) => lista.filter((a) => a.id !== id));
  }, []);

  const agendar = useCallback((id: number) => {
    clearTimeout(temporizadores.current.get(id));
    temporizadores.current.set(id, setTimeout(() => remover(id), DURACAO_MS));
  }, [remover]);

  const pausar = useCallback((id: number) => clearTimeout(temporizadores.current.get(id)), []);

  const mostrar = useCallback((aviso: Omit<Aviso, 'id'>) => {
    const id = proximoId.current++;
    setAvisos((lista) => [...lista.slice(-2), { ...aviso, id }]);
    agendar(id);
  }, [agendar]);

  const valor = useMemo(() => ({ mostrar }), [mostrar]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div aria-live="polite" aria-relevant="additions" className="camada-aviso pointer-events-none fixed inset-x-0 bottom-24 flex flex-col items-center gap-2 px-4 notebook:bottom-6">
        {avisos.map((a) => {
          const Icone = ICONES[a.tom];
          return (
            <div
              key={a.id}
              role={a.tom === 'erro' ? 'alert' : 'status'}
              onMouseEnter={() => pausar(a.id)}
              onMouseLeave={() => agendar(a.id)}
              onFocus={() => pausar(a.id)}
              onBlur={() => agendar(a.id)}
              className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-medio border border-borda bg-superficie p-3 pl-4 text-texto shadow-elevacao-2"
            >
              <Icone aria-hidden size={22} className={cx('shrink-0', CORES[a.tom])} />
              <p className="flex-1">{a.mensagem}</p>
              {a.acao && (
                <button
                  type="button"
                  onClick={() => {
                    a.acao?.executar();
                    remover(a.id);
                  }}
                  className="rounded-pequeno px-2 font-semibold text-link underline underline-offset-4 foco-visivel toque-minimo"
                >
                  {a.acao.texto}
                </button>
              )}
              <button type="button" onClick={() => remover(a.id)} aria-label="Fechar aviso" className="inline-flex items-center justify-center rounded-total foco-visivel toque-minimo">
                <X aria-hidden size={20} />
              </button>
            </div>
          );
        })}
      </div>
    </Contexto.Provider>
  );
}

export function useAvisos(): ValorAvisos {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useAvisos precisa estar dentro de ProvedorAvisos.');
  return valor;
}
