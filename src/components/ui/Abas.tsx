import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '@/utils/classes';

export interface Aba {
  id: string;
  titulo: string;
  conteudo: ReactNode;
}

interface Props {
  rotulo: string;
  abas: Aba[];
  variante?: 'app' | 'admin';
  abaInicial?: string;
}

/** Abas com o padrão ARIA: setas, Home e End movem entre abas. */
export function Abas({ rotulo, abas, variante = 'app', abaInicial }: Props) {
  const base = useId();
  const [ativa, setAtiva] = useState(abaInicial ?? abas[0]?.id);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const mover = (e: KeyboardEvent, indice: number) => {
    const ultimo = abas.length - 1;
    const destino = { ArrowRight: indice === ultimo ? 0 : indice + 1, ArrowLeft: indice === 0 ? ultimo : indice - 1, Home: 0, End: ultimo }[e.key];
    const alvo = destino === undefined ? undefined : abas[destino];
    if (destino === undefined || !alvo) return;
    e.preventDefault();
    setAtiva(alvo.id);
    refs.current[destino]?.focus();
  };

  const app = variante === 'app';
  return (
    <div>
      <div
        role="tablist"
        aria-label={rotulo}
        className={cx('flex gap-1', app ? 'flex-wrap rounded-medio border border-borda bg-fundo-secundario p-1' : 'flex-wrap gap-x-4 gap-y-1 border-b border-divisor')}
      >
        {abas.map((aba, i) => {
          const selecionada = aba.id === ativa;
          return (
            <button
              key={aba.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              id={`${base}-aba-${aba.id}`}
              role="tab"
              type="button"
              aria-selected={selecionada}
              aria-controls={`${base}-painel-${aba.id}`}
              tabIndex={selecionada ? 0 : -1}
              onClick={() => setAtiva(aba.id)}
              onKeyDown={(e) => mover(e, i)}
              className={cx(
                'font-semibold foco-visivel transicao-rapida',
                app
                  ? cx('altura-botao-compacto flex-1 rounded-pequeno px-3 text-apoio', selecionada ? 'bg-card-selecionado text-destaque ring-1 ring-destaque' : 'text-texto-secundario hover:text-texto')
                  : cx('-mb-px altura-botao-admin border-b-2 px-1 text-admin-corpo', selecionada ? 'border-destaque text-destaque' : 'border-transparent text-texto-secundario hover:text-texto'),
              )}
            >
              {aba.titulo}
            </button>
          );
        })}
      </div>
      {abas.map((aba) => (
        <div key={aba.id} id={`${base}-painel-${aba.id}`} role="tabpanel" aria-labelledby={`${base}-aba-${aba.id}`} hidden={aba.id !== ativa} tabIndex={0} className="pt-4 foco-visivel">
          {aba.id === ativa && aba.conteudo}
        </div>
      ))}
    </div>
  );
}
