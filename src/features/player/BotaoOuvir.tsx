import { LoaderCircle, Pause, Play, RotateCcw } from 'lucide-react';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import type { Conteudo } from '@/types';
import { cx } from '@/utils/classes';
import { formatarTempoPlayer } from '@/utils/formatacao';
import { usePlayer } from './ProvedorPlayer';

interface Props {
  conteudo: Conteudo;
  /** Texto antes da primeira reprodução, por exemplo "Ouvir áudio de hoje". */
  textoInicial?: string;
  larguraTotal?: boolean;
  variante?: 'principal' | 'secundario';
}

/**
 * Botão único de ouvir e pausar, com texto que muda conforme a situação: ouvir, pausar,
 * continuar de onde parou ou ouvir de novo. Um toque basta para começar.
 */
export function BotaoOuvir({ conteudo, textoInicial = 'Ouvir', larguraTotal, variante = 'principal' }: Props) {
  const player = usePlayer();
  const { progresso } = useBibliotecaPessoal();
  const ehAtual = player.atual?.id === conteudo.id;
  const tocando = ehAtual && (player.situacao === 'tocando' || player.situacao === 'carregando');
  const salvo = progresso.get(conteudo.id);
  const retomavel = !ehAtual && salvo && !salvo.concluidoEm && salvo.posicaoSegundos > 0;
  const concluido = !tocando && (salvo?.concluidoEm || (ehAtual && player.terminou));

  const [Icone, texto] = tocando
    ? player.situacao === 'carregando'
      ? [LoaderCircle, 'Carregando...']
      : [Pause, 'Pausar']
    : ehAtual && player.situacao === 'pausado' && !player.terminou
      ? [Play, 'Continuar ouvindo']
      : retomavel
        ? [Play, `Continuar de ${formatarTempoPlayer(salvo.posicaoSegundos)}`]
        : concluido
          ? [RotateCcw, 'Ouvir de novo']
          : [Play, textoInicial];

  return (
    <button
      type="button"
      onClick={() => (tocando ? player.pausar() : player.ouvir(conteudo, { doInicio: Boolean(concluido) }))}
      className={cx(
        'inline-flex altura-botao items-center justify-center gap-3 rounded-medio px-6 font-semibold pressionavel foco-visivel transicao-rapida',
        variante === 'principal' ? 'bg-primaria text-texto-sobre-primaria hover:bg-primaria-hover' : 'border-[1.5px] border-borda-controle text-texto hover:bg-card-selecionado',
        larguraTotal && 'w-full',
      )}
    >
      <Icone aria-hidden size={24} strokeWidth={2} className={cx(player.situacao === 'carregando' && tocando && 'animate-spin motion-reduce:animate-none')} fill={Icone === Play ? 'currentColor' : 'none'} />
      {texto}
      <span className="sr-only">: {conteudo.titulo}</span>
    </button>
  );
}
