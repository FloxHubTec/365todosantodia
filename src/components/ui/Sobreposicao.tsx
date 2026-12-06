/**
 * Modal e gaveta com o elemento nativo <dialog>: o navegador prende o foco, torna o resto
 * inerte e fecha com Esc. O foco volta ao elemento que abriu (DESIGN_SYSTEM 8.1).
 */
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from '@/utils/classes';
import { Botao, BotaoIcone } from './Botao';

export interface DialogoProps {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  descricao?: string;
  children?: ReactNode;
  /** Botões de ação, à direita no desktop e empilhados no celular. */
  acoes?: ReactNode;
  variante?: 'modal' | 'gaveta';
  /** Lado da gaveta. */
  lado?: 'direita' | 'esquerda';
  tamanho?: 'app' | 'admin';
}

export function Dialogo({ aberto, aoFechar, titulo, descricao, children, acoes, variante = 'modal', lado = 'direita', tamanho = 'app' }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const origem = useRef<HTMLElement | null>(null);
  const idTitulo = useId();
  const idDescricao = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) {
      origem.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialogo.showModal();
    } else if (!aberto && dialogo.open) {
      dialogo.close();
    }
  }, [aberto]);

  const aoEncerrar = () => {
    origem.current?.focus();
    if (aberto) aoFechar();
  };

  // O clique no véu é um atalho complementar. Pelo teclado, Esc (evento cancel nativo)
  // e o botão Fechar cumprem a mesma função.
  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      aria-describedby={descricao ? idDescricao : undefined}
      onClose={aoEncerrar}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      onClick={(e) => e.target === ref.current && aoFechar()}
      className={cx(
        'max-h-dvh bg-superficie text-texto shadow-elevacao-3 backdrop:bg-veu',
        variante === 'modal' && 'm-auto w-full max-w-lg rounded-destaque max-tablet:mb-0 max-tablet:rounded-b-none max-tablet:max-w-none',
        variante === 'gaveta' && 'h-dvh w-full max-w-md',
        variante === 'gaveta' && (lado === 'direita' ? 'ml-auto mr-0' : 'mr-auto ml-0'),
      )}
    >
      <div className={cx('flex max-h-dvh flex-col', variante === 'gaveta' && 'h-full')}>
        <header className="flex items-start justify-between gap-3 border-b border-divisor px-5 py-4">
          <div className="flex flex-col gap-1">
            <h2 id={idTitulo} className={cx('font-titulo font-semibold', tamanho === 'app' ? 'text-titulo-secao' : 'text-admin-titulo-secao font-texto')}>
              {titulo}
            </h2>
            {descricao && (
              <p id={idDescricao} className="text-texto-secundario">
                {descricao}
              </p>
            )}
          </div>
          <BotaoIcone icone={X} rotulo="Fechar" tamanho={tamanho} onClick={aoFechar} />
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {acoes && <footer className="flex flex-col-reverse gap-3 border-t border-divisor px-5 py-4 tablet:flex-row tablet:justify-end pb-area-segura">{acoes}</footer>}
      </div>
    </dialog>
  );
}

export interface DialogoConfirmacaoProps {
  aberto: boolean;
  aoFechar: () => void;
  aoConfirmar: () => void;
  titulo: string;
  mensagem: string;
  /** Verbo específico: "Excluir registro", nunca só "Sim". */
  textoConfirmar: string;
  /** Verbo específico: "Manter registro", nunca só "Não". */
  textoCancelar: string;
  critico?: boolean;
  carregando?: boolean;
  tamanho?: 'app' | 'admin';
}

export function DialogoConfirmacao({ aberto, aoFechar, aoConfirmar, titulo, mensagem, textoConfirmar, textoCancelar, critico, carregando, tamanho = 'app' }: DialogoConfirmacaoProps) {
  const t = tamanho === 'app' ? 'app' : 'admin';
  return (
    <Dialogo
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={titulo}
      tamanho={tamanho}
      acoes={
        <>
          <Botao variante="secundario" tamanho={t} onClick={aoFechar}>
            {textoCancelar}
          </Botao>
          <Botao variante={critico ? 'critico' : 'primario'} tamanho={t} onClick={aoConfirmar} carregando={carregando}>
            {textoConfirmar}
          </Botao>
        </>
      }
    >
      <p>{mensagem}</p>
    </Dialogo>
  );
}
