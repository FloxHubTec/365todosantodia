import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { LoaderCircle, type LucideIcon } from 'lucide-react';
import { cx } from '@/utils/classes';

export type VarianteBotao = 'primario' | 'secundario' | 'terciario' | 'critico';
export type TamanhoBotao = 'app' | 'compacto' | 'admin' | 'adminPequeno';

interface Aparencia {
  variante?: VarianteBotao;
  tamanho?: TamanhoBotao;
  larguraTotal?: boolean;
}

const VARIANTES: Record<VarianteBotao, string> = {
  primario: 'bg-primaria text-texto-sobre-primaria hover:bg-primaria-hover font-semibold',
  secundario: 'border-[1.5px] border-borda-controle text-texto hover:bg-card-selecionado font-semibold',
  terciario: 'text-link underline underline-offset-4 decoration-1 hover:decoration-2 font-semibold',
  critico: 'bg-erro text-texto-sobre-primaria hover:opacity-90 font-semibold',
};

const TAMANHOS: Record<TamanhoBotao, string> = {
  app: 'altura-botao px-6 text-corpo rounded-medio gap-2',
  compacto: 'altura-botao-compacto px-5 text-corpo rounded-medio gap-2',
  admin: 'altura-botao-admin px-4 text-admin-corpo rounded-pequeno gap-2',
  adminPequeno: 'altura-botao-admin-pequeno px-3 text-admin-rotulo rounded-pequeno gap-1.5',
};

/** Classes de botão reutilizadas por Botao e BotaoLink. */
export function classesBotao({ variante = 'primario', tamanho = 'app', larguraTotal }: Aparencia) {
  return cx(
    'inline-flex items-center justify-center text-center leading-tight pressionavel foco-visivel select-none',
    'disabled:cursor-not-allowed disabled:bg-desabilitado-fundo disabled:text-desabilitado-texto disabled:border-transparent disabled:no-underline',
    VARIANTES[variante],
    TAMANHOS[tamanho],
    larguraTotal && 'w-full',
  );
}

export const tamanhoIcone = (t: TamanhoBotao) => (t === 'admin' || t === 'adminPequeno' ? 18 : 22);

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement>, Aparencia {
  icone?: LucideIcon;
  iconeDireita?: LucideIcon;
  carregando?: boolean;
  /** Texto exibido durante o carregamento, por exemplo "Salvando...". */
  textoCarregando?: string;
  children: ReactNode;
}

export const Botao = forwardRef<HTMLButtonElement, BotaoProps>(function Botao(
  { variante, tamanho = 'app', larguraTotal, icone: Icone, iconeDireita: IconeDireita, carregando, textoCarregando, disabled, className, children, type = 'button', ...resto },
  ref,
) {
  const t = tamanhoIcone(tamanho);
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={cx(classesBotao({ variante, tamanho, larguraTotal }), className)}
      {...resto}
    >
      {carregando ? <LoaderCircle aria-hidden size={t} className="animate-spin" /> : Icone && <Icone aria-hidden size={t} strokeWidth={1.75} />}
      <span>{carregando && textoCarregando ? textoCarregando : children}</span>
      {!carregando && IconeDireita && <IconeDireita aria-hidden size={t} strokeWidth={1.75} />}
    </button>
  );
});

export interface BotaoLinkProps extends LinkProps, Aparencia {
  icone?: LucideIcon;
  /** Ícone depois do texto, para "Próxima aula" e similares. */
  iconeDireita?: LucideIcon;
}

/** Link com aparência de botão (navegação). Para ações, use Botao. */
export function BotaoLink({ variante, tamanho = 'app', larguraTotal, icone: Icone, iconeDireita: IconeDireita, className, children, ...resto }: BotaoLinkProps) {
  return (
    <Link className={cx(classesBotao({ variante, tamanho, larguraTotal }), className)} {...resto}>
      {Icone && <Icone aria-hidden size={tamanhoIcone(tamanho)} strokeWidth={1.75} />}
      <span>{children as ReactNode}</span>
      {IconeDireita && <IconeDireita aria-hidden size={tamanhoIcone(tamanho)} strokeWidth={1.75} />}
    </Link>
  );
}

export interface BotaoIconeProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icone: LucideIcon;
  /** Nome acessível obrigatório. Use apenas para ações universais secundárias. */
  rotulo: string;
  tamanho?: 'app' | 'admin';
}

export const BotaoIcone = forwardRef<HTMLButtonElement, BotaoIconeProps>(function BotaoIcone(
  { icone: Icone, rotulo, tamanho = 'app', className, type = 'button', ...resto },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={rotulo}
      title={rotulo}
      className={cx(
        'inline-flex items-center justify-center rounded-total text-texto hover:bg-card-selecionado pressionavel foco-visivel',
        tamanho === 'app' ? 'toque-minimo' : 'size-10',
        className,
      )}
      {...resto}
    >
      <Icone aria-hidden size={tamanho === 'app' ? 24 : 20} strokeWidth={1.75} />
    </button>
  );
});
