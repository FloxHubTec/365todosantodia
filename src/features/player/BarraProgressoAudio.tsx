import { useId } from 'react';
import { formatarTempoPlayer } from '@/utils/formatacao';

interface Props {
  posicao: number;
  duracao: number;
  aoBuscar: (segundos: number) => void;
  /** Nome falado do controle. O mesmo componente serve ao áudio e ao vídeo. */
  rotulo?: string;
}

const falado = (s: number) => {
  const total = Math.max(0, Math.floor(s));
  const m = Math.floor(total / 60);
  const seg = total % 60;
  return [m > 0 && `${m} ${m === 1 ? 'minuto' : 'minutos'}`, `${seg} ${seg === 1 ? 'segundo' : 'segundos'}`].filter(Boolean).join(' e ');
};

/** Controle deslizante acessível (setas avançam 5 s). Não é a única forma de navegar: há os botões de 15 s. */
export function BarraProgressoAudio({ posicao, duracao, aoBuscar, rotulo = 'Posição do áudio' }: Props) {
  const id = useId();
  const total = Math.max(duracao, 0);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="sr-only">
        {rotulo}
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={Math.max(1, Math.floor(total))}
        step={5}
        value={Math.min(Math.floor(posicao), Math.floor(total))}
        onChange={(e) => aoBuscar(Number(e.target.value))}
        aria-valuetext={`${falado(posicao)} de ${falado(total)}`}
        className="h-12 w-full cursor-pointer accent-destaque foco-visivel"
      />
      <div className="flex justify-between text-apoio text-texto-secundario numeros-tabulares" aria-hidden>
        <span>{formatarTempoPlayer(posicao)}</span>
        <span>{formatarTempoPlayer(total)}</span>
      </div>
    </div>
  );
}
