import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Campo, type CampoProps } from './Campo';

type Props = Omit<CampoProps, 'type' | 'acessorio'>;

/**
 * Senha com botão "Mostrar" ou "Ocultar" em texto. Não bloqueia colar e aceita o
 * preenchimento automático do navegador (autoComplete vem de quem usa).
 */
export const CampoSenha = forwardRef<HTMLInputElement, Props>(function CampoSenha(props, ref) {
  const [visivel, setVisivel] = useState(false);
  return (
    <Campo
      ref={ref}
      {...props}
      type={visivel ? 'text' : 'password'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      acessorio={
        <button
          type="button"
          onClick={() => setVisivel((v) => !v)}
          aria-pressed={visivel}
          aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}
          className="inline-flex items-center gap-1.5 rounded-medio px-3 font-semibold text-link foco-visivel toque-minimo"
        >
          {visivel ? <EyeOff aria-hidden size={20} /> : <Eye aria-hidden size={20} />}
          {visivel ? 'Ocultar' : 'Mostrar'}
        </button>
      }
    />
  );
});
