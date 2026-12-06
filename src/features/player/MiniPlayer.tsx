import { Pause, Play, X } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { usePlayer } from './ProvedorPlayer';

/**
 * Mini player fixo logo acima da navegação inferior, sem cobri-la. Aparece quando há áudio
 * em andamento e a pessoa está fora do player completo.
 */
export function MiniPlayer() {
  const player = usePlayer();
  const { pathname } = useLocation();
  const atual = player.atual;
  if (!atual || pathname === `/app/ouvir/${atual.id}`) return null;
  const tocando = player.situacao === 'tocando' || player.situacao === 'carregando';
  const pct = player.duracao > 0 ? Math.min(100, (player.posicao / player.duracao) * 100) : 0;
  return (
    <section aria-label="Áudio em reprodução" className="camada-mini-player fixed inset-x-0 acima-navegacao border-t border-borda bg-fundo-secundario shadow-elevacao-2">
      <div aria-hidden className="h-1 bg-card">
        <div className="h-full bg-destaque" style={{ width: `${pct}%` }} />
      </div>
      <div className="mx-auto flex max-w-app items-center gap-2 px-3 py-2">
        <Link to={`/app/ouvir/${atual.id}`} className="flex min-w-0 flex-1 toque-minimo flex-col justify-center rounded-medio px-2 foco-visivel">
          <span className="truncate font-semibold">{atual.titulo}</span>
          <span className="text-legenda text-texto-secundario">{player.situacao === 'erro' ? 'Não foi possível tocar' : 'Abrir o player'}</span>
        </Link>
        <button type="button" onClick={() => (tocando ? player.pausar() : player.ouvir(atual))} className="flex toque-minimo flex-col items-center justify-center rounded-medio px-2 text-legenda font-semibold text-destaque foco-visivel pressionavel hover:bg-card">
          {tocando ? <Pause aria-hidden size={24} fill="currentColor" /> : <Play aria-hidden size={24} fill="currentColor" />}
          {tocando ? 'Pausar' : 'Ouvir'}
        </button>
        <button type="button" onClick={player.encerrar} className="flex toque-minimo flex-col items-center justify-center rounded-medio px-2 text-legenda font-semibold text-texto-secundario foco-visivel pressionavel hover:bg-card">
          <X aria-hidden size={24} />
          Fechar
        </button>
      </div>
    </section>
  );
}
