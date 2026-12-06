import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { cx } from '@/utils/classes';

type Tamanho = 'app' | 'admin';
const texto = (t: Tamanho) => (t === 'app' ? 'text-corpo' : 'text-admin-corpo');

export interface CaixaSelecaoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  rotulo: ReactNode;
  descricao?: string;
  tamanho?: Tamanho;
  /** Mensagem junto à caixa, ligada por ARIA. */
  erro?: string;
  obrigatorio?: boolean;
}

/** Checkbox nativo com área de toque de 48 px no app. */
export function CaixaSelecao({ rotulo, descricao, tamanho = 'app', erro, obrigatorio, className, id, ...resto }: CaixaSelecaoProps) {
  const gerado = useId();
  const campoId = id ?? gerado;
  const descritores = [descricao && `${campoId}-desc`, erro && `${campoId}-erro`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('flex items-start gap-3', tamanho === 'app' && 'min-h-12 py-1', className)}>
      <input
        id={campoId}
        type="checkbox"
        aria-describedby={descritores}
        aria-invalid={erro ? true : undefined}
        aria-required={obrigatorio || undefined}
        className="mt-0.5 size-6 shrink-0 accent-destaque foco-visivel cursor-pointer disabled:cursor-not-allowed"
        {...resto}
      />
      <span className="flex flex-col">
        <label htmlFor={campoId} className={cx(texto(tamanho), 'cursor-pointer')}>
          {rotulo}
        </label>
        {descricao && (
          <span id={`${campoId}-desc`} className="text-texto-apoio text-legenda">
            {descricao}
          </span>
        )}
        {erro && (
          <span id={`${campoId}-erro`} className="flex items-start gap-1.5 text-legenda font-semibold text-erro">
            <CircleAlert aria-hidden size={18} className="mt-0.5 shrink-0" />
            {erro}
          </span>
        )}
      </span>
    </div>
  );
}

export interface GrupoOpcoesProps {
  legenda: string;
  nome: string;
  opcoes: Array<{ valor: string; texto: string; descricao?: string }>;
  valor: string;
  aoMudar: (valor: string) => void;
  tamanho?: Tamanho;
  /** "cartao" para escolhas visuais (planos, pagamento). */
  variante?: 'lista' | 'cartao';
}

/** Grupo de opções únicas (radio) com fieldset e legenda. */
export function GrupoOpcoes({ legenda, nome, opcoes, valor, aoMudar, tamanho = 'app', variante = 'lista' }: GrupoOpcoesProps) {
  const base = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={cx('mb-2 font-semibold', texto(tamanho))}>{legenda}</legend>
      {opcoes.map((o) => {
        const id = `${base}-${o.valor}`;
        const selecionado = o.valor === valor;
        return (
          <label
            key={o.valor}
            htmlFor={id}
            className={cx(
              'flex cursor-pointer items-start gap-3',
              tamanho === 'app' && 'min-h-12 py-1',
              variante === 'cartao' && 'rounded-grande border-[1.5px] bg-card p-4 transicao-rapida',
              variante === 'cartao' && (selecionado ? 'border-destaque bg-card-selecionado' : 'border-borda'),
            )}
          >
            <input
              id={id}
              type="radio"
              name={nome}
              value={o.valor}
              checked={selecionado}
              onChange={() => aoMudar(o.valor)}
              className="mt-0.5 size-6 shrink-0 accent-destaque foco-visivel cursor-pointer"
            />
            <span className="flex flex-col">
              <span className={texto(tamanho)}>{o.texto}</span>
              {o.descricao && <span className="text-texto-apoio text-legenda">{o.descricao}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

export interface InterruptorProps {
  rotulo: string;
  descricao?: string;
  ligado: boolean;
  aoMudar: (ligado: boolean) => void;
  tamanho?: Tamanho;
  desabilitado?: boolean;
}

/** Switch com estado também em texto ("Ligado" / "Desligado"), nunca só pela cor. */
export function Interruptor({ rotulo, descricao, ligado, aoMudar, tamanho = 'app', desabilitado }: InterruptorProps) {
  const id = useId();
  return (
    // Com texto ampliado em telas estreitas, o interruptor desce para a linha de baixo.
    <div className={cx('flex flex-wrap items-center justify-between gap-x-4 gap-y-2', tamanho === 'app' && 'min-h-12')}>
      <span className="flex min-w-0 flex-1 basis-36 flex-col">
        <span id={`${id}-rotulo`} className={cx('font-semibold', texto(tamanho))}>
          {rotulo}
        </span>
        {descricao && (
          <span id={`${id}-desc`} className="text-texto-apoio text-legenda">
            {descricao}
          </span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-labelledby={`${id}-rotulo`}
        aria-describedby={descricao ? `${id}-desc` : undefined}
        disabled={desabilitado}
        onClick={() => aoMudar(!ligado)}
        className="flex shrink-0 items-center gap-2 rounded-total foco-visivel toque-minimo disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={cx('text-legenda font-semibold', ligado ? 'text-destaque' : 'text-texto-apoio')}>{ligado ? 'Ligado' : 'Desligado'}</span>
        <span
          aria-hidden
          className={cx(
            'relative inline-block h-8 w-13 rounded-total border-[1.5px] transicao-base transition-colors',
            ligado ? 'border-destaque bg-destaque' : 'border-borda-controle bg-superficie',
          )}
        >
          <span
            className={cx(
              'absolute top-1/2 size-6 -translate-y-1/2 rounded-total transicao-base transition-[left]',
              ligado ? 'left-[calc(100%-1.625rem)] bg-fundo' : 'left-0.5 bg-borda-controle',
            )}
          />
        </span>
      </button>
    </div>
  );
}
