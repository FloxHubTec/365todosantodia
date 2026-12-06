import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { cx } from '@/utils/classes';
import { classesControle, type TamanhoCampo } from './Campo';

interface Props {
  rotulo: string;
  valorInicial?: string;
  /** Chamado ao enviar e ao digitar (com espera de 300 ms). */
  aoBuscar: (termo: string) => void;
  placeholder?: string;
  tamanho?: TamanhoCampo;
  className?: string;
}

export function CampoBusca({ rotulo, valorInicial = '', aoBuscar, placeholder, tamanho = 'app', className }: Props) {
  const id = useId();
  const [termo, setTermo] = useState(valorInicial);
  const primeiro = useRef(true);
  const aoBuscarRef = useRef(aoBuscar);
  useEffect(() => {
    aoBuscarRef.current = aoBuscar;
  }, [aoBuscar]);

  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      return;
    }
    const t = setTimeout(() => aoBuscarRef.current(termo.trim()), 300);
    return () => clearTimeout(t);
  }, [termo]);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    aoBuscarRef.current(termo.trim());
  };

  return (
    <form role="search" onSubmit={enviar} className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={cx('font-semibold', tamanho === 'app' ? 'text-corpo' : 'text-admin-rotulo')}>
        {rotulo}
      </label>
      <div className="relative">
        <Search aria-hidden size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-destaque" />
        <input
          id={id}
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder={placeholder}
          enterKeyHint="search"
          className={cx(classesControle(tamanho, false), 'pl-12 pr-12 [&::-webkit-search-cancel-button]:hidden', tamanho === 'app' && 'rounded-total')}
        />
        {termo && (
          <button
            type="button"
            onClick={() => {
              setTermo('');
              aoBuscarRef.current('');
            }}
            aria-label="Limpar busca"
            className="absolute right-1 top-1/2 inline-flex -translate-y-1/2 items-center justify-center rounded-total text-texto-secundario hover:text-texto foco-visivel toque-minimo"
          >
            <X aria-hidden size={20} />
          </button>
        )}
      </div>
    </form>
  );
}
