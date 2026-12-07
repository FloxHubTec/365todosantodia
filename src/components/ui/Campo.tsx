import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown, CircleAlert, type LucideIcon } from 'lucide-react';
import { cx } from '@/utils/classes';

export type TamanhoCampo = 'app' | 'admin';

interface BaseProps {
  rotulo: string;
  ajuda?: string;
  /** Mensagem de erro clara: diga o que fazer ("Escreva seu nome para continuar."). */
  erro?: string;
  tamanho?: TamanhoCampo;
  /** Oculta o rótulo visualmente mantendo-o para leitores de tela. Evite no app do assinante. */
  rotuloOculto?: boolean;
  /** Mostra "(obrigatório)" junto ao rótulo e informa leitores de tela. */
  obrigatorio?: boolean;
}

interface EnvolturaProps extends BaseProps {
  id: string;
  children: ReactNode;
  className?: string;
}

/** Estrutura comum: rótulo acima, ajuda e erro abaixo, ligados por aria-describedby. */
function Envoltura({ id, rotulo, ajuda, erro, tamanho = 'app', rotuloOculto, obrigatorio, children, className }: EnvolturaProps) {
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={cx(rotuloOculto && 'sr-only', 'font-semibold', tamanho === 'app' ? 'text-corpo' : 'text-admin-rotulo')}>
        {rotulo}
        {obrigatorio && <span className="font-normal text-texto-secundario"> (obrigatório)</span>}
      </label>
      {children}
      {ajuda && (
        <p id={`${id}-ajuda`} className={cx('text-texto-apoio', tamanho === 'app' ? 'text-legenda' : 'text-admin-legenda')}>
          {ajuda}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className={cx('flex items-start gap-1.5 text-erro font-semibold', tamanho === 'app' ? 'text-legenda' : 'text-admin-legenda')}>
          <CircleAlert aria-hidden size={18} className="mt-0.5 shrink-0" />
          {erro}
        </p>
      )}
    </div>
  );
}

const descritores = (id: string, ajuda?: string, erro?: string) =>
  [ajuda && `${id}-ajuda`, erro && `${id}-erro`].filter(Boolean).join(' ') || undefined;

export const classesControle = (tamanho: TamanhoCampo, comErro: boolean) =>
  cx(
    'w-full bg-superficie text-texto border-[1.5px] placeholder:text-texto-apoio foco-visivel transicao-rapida',
    'disabled:bg-desabilitado-fundo disabled:text-desabilitado-texto disabled:cursor-not-allowed',
    comErro ? 'border-erro' : 'border-borda-controle',
    tamanho === 'app' ? 'altura-campo px-4 text-corpo rounded-medio' : 'altura-campo-admin px-3 text-admin-corpo rounded-pequeno',
  );

export interface CampoProps extends BaseProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  icone?: LucideIcon;
  /** Elemento à direita, dentro do campo (por exemplo, mostrar senha). */
  acessorio?: ReactNode;
}

export const Campo = forwardRef<HTMLInputElement, CampoProps>(function Campo(
  { rotulo, ajuda, erro, tamanho = 'app', rotuloOculto, obrigatorio, icone: Icone, acessorio, className, id, ...resto },
  ref,
) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Envoltura id={campoId} rotulo={rotulo} ajuda={ajuda} erro={erro} tamanho={tamanho} rotuloOculto={rotuloOculto} obrigatorio={obrigatorio} className={className}>
      <div className="relative">
        {Icone && <Icone aria-hidden size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-apoio" />}
        <input
          ref={ref}
          id={campoId}
          aria-invalid={erro ? true : undefined}
          aria-required={obrigatorio || undefined}
          aria-describedby={descritores(campoId, ajuda, erro)}
          className={cx(classesControle(tamanho, Boolean(erro)), Icone && 'pl-11', acessorio ? 'pr-28' : null)}
          {...resto}
        />
        {acessorio && <div className="absolute inset-y-0 right-1 flex items-center">{acessorio}</div>}
      </div>
    </Envoltura>
  );
});

export interface AreaTextoProps extends BaseProps, TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const AreaTexto = forwardRef<HTMLTextAreaElement, AreaTextoProps>(function AreaTexto(
  { rotulo, ajuda, erro, tamanho = 'app', rotuloOculto, obrigatorio, className, id, rows = 4, ...resto },
  ref,
) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Envoltura id={campoId} rotulo={rotulo} ajuda={ajuda} erro={erro} tamanho={tamanho} rotuloOculto={rotuloOculto} obrigatorio={obrigatorio} className={className}>
      <textarea
        ref={ref}
        id={campoId}
        rows={rows}
        aria-invalid={erro ? true : undefined}
        aria-required={obrigatorio || undefined}
        aria-describedby={descritores(campoId, ajuda, erro)}
        className={cx(classesControle(tamanho, Boolean(erro)), 'py-3 field-sizing-content min-h-32 resize-y')}
        {...resto}
      />
    </Envoltura>
  );
});

export interface SeletorProps extends BaseProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  opcoes: Array<{ valor: string; texto: string }>;
  /** Primeira opção vazia, por exemplo "Todas as situações". */
  opcaoVazia?: string;
}

/** Seletor nativo: melhor experiência no celular e em leitores de tela. */
export const Seletor = forwardRef<HTMLSelectElement, SeletorProps>(function Seletor(
  { rotulo, ajuda, erro, tamanho = 'app', rotuloOculto, obrigatorio, opcoes, opcaoVazia, className, id, ...resto },
  ref,
) {
  const gerado = useId();
  const campoId = id ?? gerado;
  return (
    <Envoltura id={campoId} rotulo={rotulo} ajuda={ajuda} erro={erro} tamanho={tamanho} rotuloOculto={rotuloOculto} obrigatorio={obrigatorio} className={className}>
      <div className="relative">
        <select
          ref={ref}
          id={campoId}
          aria-invalid={erro ? true : undefined}
          aria-required={obrigatorio || undefined}
          aria-describedby={descritores(campoId, ajuda, erro)}
          className={cx(classesControle(tamanho, Boolean(erro)), 'appearance-none pr-11')}
          {...resto}
        >
          {opcaoVazia !== undefined && <option value="">{opcaoVazia}</option>}
          {opcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden size={20} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-texto-apoio" />
      </div>
    </Envoltura>
  );
});
