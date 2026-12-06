import { User } from 'lucide-react';
import { iniciais } from '@/utils/formatacao';
import { cx } from '@/utils/classes';

interface Props {
  nome: string;
  fotoUrl?: string | null;
  tamanho?: 40 | 56 | 96;
  /** Verdadeiro quando o nome já aparece ao lado: o avatar fica decorativo. */
  decorativo?: boolean;
}

const TAMANHOS = { 40: 'size-10 text-apoio', 56: 'size-14 text-titulo-destaque', 96: 'size-24 text-saudacao' } as const;

/** Foto do próprio usuário ou iniciais. Nunca usar foto de autor como foto de assinante (RF-185). */
export function Avatar({ nome, fotoUrl, tamanho = 56, decorativo }: Props) {
  const classe = cx('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-total bg-verde-600', TAMANHOS[tamanho]);
  if (fotoUrl) {
    return <img src={fotoUrl} alt={decorativo ? '' : `Foto de ${nome}`} className={cx(classe, 'object-cover')} width={tamanho} height={tamanho} />;
  }
  const letras = iniciais(nome);
  return (
    <span className={cx(classe, 'font-titulo font-semibold text-dourado')} role={decorativo ? undefined : 'img'} aria-label={decorativo ? undefined : nome} aria-hidden={decorativo || undefined}>
      {letras || <User aria-hidden size={tamanho / 2} />}
    </span>
  );
}
