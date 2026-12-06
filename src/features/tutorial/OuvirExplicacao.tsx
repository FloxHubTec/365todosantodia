import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import type { Narracao } from './narracoes';

/**
 * Narração opcional de uma etapa. Nunca toca sozinha. Só aparece quando há gravação.
 */
export function OuvirExplicacao({ narracao }: { narracao?: Narracao }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [tocando, setTocando] = useState(false);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    const atual = audio.current;
    return () => atual?.pause();
  }, [narracao]);

  if (!narracao) return null;

  const tocar = async () => {
    try {
      await audio.current?.play();
    } catch {
      setFalhou(true);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <audio
        ref={audio}
        src={narracao.audio}
        preload="none"
        onPlay={() => setTocando(true)}
        onPause={() => setTocando(false)}
        onEnded={() => setTocando(false)}
        onError={() => setFalhou(true)}
      >
        <track kind="captions" src={narracao.legendas} srcLang="pt-BR" label="Português" default />
      </audio>
      <div className="flex flex-wrap gap-3">
        {tocando ? (
          <Botao variante="secundario" tamanho="compacto" icone={Pause} onClick={() => audio.current?.pause()}>
            Pausar explicação
          </Botao>
        ) : (
          <Botao variante="secundario" tamanho="compacto" icone={Play} onClick={() => void tocar()}>
            Ouvir esta explicação
          </Botao>
        )}
        <Botao
          variante="terciario"
          tamanho="compacto"
          icone={RotateCcw}
          onClick={() => {
            if (audio.current) audio.current.currentTime = 0;
            void tocar();
          }}
        >
          Ouvir de novo
        </Botao>
      </div>
      {falhou && <p className="text-apoio text-texto-secundario">Não foi possível tocar a explicação agora. O texto acima traz as mesmas informações.</p>}
    </div>
  );
}
