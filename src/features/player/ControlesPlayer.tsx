import { useId } from 'react';
import { Pause, Play, RotateCcw, RotateCw, Square } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import type { Conteudo } from '@/types';
import { cx } from '@/utils/classes';
import { BarraProgressoAudio } from './BarraProgressoAudio';
import { BotaoOuvir } from './BotaoOuvir';
import { SALTO_SEGUNDOS, usePlayer, VELOCIDADES } from './ProvedorPlayer';

const textoVelocidade = (v: number) => `${String(v).replace('.', ',')}x`;

/** Player completo (A18). Reprodução e pausa em destaque; o resto em segundo plano visual. */
export function ControlesPlayer({ conteudo }: { conteudo: Conteudo }) {
  const player = usePlayer();
  const idVelocidade = useId();
  const ehAtual = player.atual?.id === conteudo.id;

  if (!ehAtual) return <BotaoOuvir conteudo={conteudo} larguraTotal />;

  if (player.situacao === 'erro') {
    const offline = player.erro === 'offline';
    return (
      <Alerta
        tom={offline ? 'informacao' : 'erro'}
        titulo={offline ? 'Disponível quando a internet voltar' : 'Não conseguimos reproduzir este áudio'}
        acao={
          <Botao variante="secundario" tamanho="compacto" onClick={() => player.ouvir(conteudo)}>
            Tentar de novo
          </Botao>
        }
      >
        {offline ? 'Este áudio não foi baixado para ouvir sem internet.' : 'Verifique sua conexão e tente de novo em alguns instantes.'}
      </Alerta>
    );
  }

  const tocando = player.situacao === 'tocando' || player.situacao === 'carregando';
  return (
    <div className="flex flex-col gap-5">
      <BarraProgressoAudio posicao={player.posicao} duracao={player.duracao} aoBuscar={player.buscar} />
      <div className="flex items-center justify-center gap-4 celular:gap-6">
        <button type="button" onClick={() => player.pular(-SALTO_SEGUNDOS)} className="flex toque-minimo flex-col items-center gap-1 rounded-medio px-2 text-legenda font-semibold text-texto foco-visivel pressionavel hover:bg-card-selecionado">
          <RotateCcw aria-hidden size={24} strokeWidth={1.75} />
          Voltar 15 s
        </button>
        <button
          type="button"
          onClick={() => (tocando ? player.pausar() : player.ouvir(conteudo, { doInicio: player.terminou }))}
          className="flex flex-col items-center gap-1 font-semibold foco-visivel rounded-medio"
        >
          <span className={cx('botao-reproduzir inline-flex items-center justify-center rounded-total bg-primaria text-texto-sobre-primaria pressionavel shadow-elevacao-2')}>
            {tocando ? <Pause aria-hidden size={32} fill="currentColor" /> : <Play aria-hidden size={32} fill="currentColor" className="translate-x-0.5" />}
          </span>
          <span>{tocando ? 'Pausar' : player.terminou ? 'Ouvir de novo' : 'Continuar'}</span>
        </button>
        <button type="button" onClick={() => player.pular(SALTO_SEGUNDOS)} className="flex toque-minimo flex-col items-center gap-1 rounded-medio px-2 text-legenda font-semibold text-texto foco-visivel pressionavel hover:bg-card-selecionado">
          <RotateCw aria-hidden size={24} strokeWidth={1.75} />
          Avançar 15 s
        </button>
      </div>
      {player.terminou && <p className="text-center text-texto-secundario" role="status">Você ouviu até o fim.</p>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={idVelocidade} className="text-apoio font-semibold">
            Velocidade
          </label>
          <select
            id={idVelocidade}
            value={player.velocidade}
            onChange={(e) => player.definirVelocidade(Number(e.target.value))}
            className="altura-botao-compacto rounded-medio border-[1.5px] border-borda-controle bg-superficie px-3 text-corpo text-texto foco-visivel"
          >
            {VELOCIDADES.map((v) => (
              <option key={v} value={v}>
                {textoVelocidade(v)}
              </option>
            ))}
          </select>
        </div>
        <Botao variante="terciario" tamanho="compacto" icone={Square} onClick={player.encerrar}>
          Encerrar reprodução
        </Botao>
      </div>
    </div>
  );
}
