import { cloneElement, useId, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactElement } from 'react';

interface PropsGatilho {
  'aria-describedby'?: string;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
  onMouseEnter?: (e: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (e: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
}

interface Props {
  texto: string;
  children: ReactElement<PropsGatilho>;
}

/** Dica complementar ao focar ou passar o mouse. Nunca guarde informação essencial aqui. */
export function Dica({ texto, children }: Props) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const p = children.props;
  const gatilho = cloneElement(children, {
    'aria-describedby': [p['aria-describedby'], id].filter(Boolean).join(' '),
    onFocus: (e) => (setVisivel(true), p.onFocus?.(e)),
    onBlur: (e) => (setVisivel(false), p.onBlur?.(e)),
    onMouseEnter: (e) => (setVisivel(true), p.onMouseEnter?.(e)),
    onMouseLeave: (e) => (setVisivel(false), p.onMouseLeave?.(e)),
    onKeyDown: (e) => (e.key === 'Escape' && setVisivel(false), p.onKeyDown?.(e)),
  });
  return (
    <span className="relative inline-flex">
      {gatilho}
      <span
        id={id}
        role="tooltip"
        className={`camada-dica pointer-events-none absolute bottom-full left-1/2 mb-2 w-max max-w-64 -translate-x-1/2 rounded-pequeno bg-grafite px-3 py-1.5 text-admin-legenda text-marfim shadow-elevacao-2 ${visivel ? 'opacity-100' : 'sr-only opacity-0'}`}
      >
        {texto}
      </span>
    </span>
  );
}
