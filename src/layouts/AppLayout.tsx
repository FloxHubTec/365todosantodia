/**
 * Layout do aplicativo do assinante (Ambiente 01). Mobile-first, coluna central de até
 * 35 rem em telas maiores, navegação inferior fixa com ícone e texto.
 */
import { Suspense, useState } from 'react';
import { Bell, BookOpen, Compass, House, User, type LucideIcon } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import { IndicadorConexao } from '@/components/feedback/IndicadorConexao';
import { Avatar } from '@/components/ui/Avatar';
import { Carregando } from '@/components/ui/Carregando';
import { ProvedorBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { GavetaNotificacoes } from '@/features/notificacoes/GavetaNotificacoes';
import { AvisoPrevia } from '@/features/previa/AvisoPrevia';
import { FaixaSessaoSuporte } from '@/features/suporte/FaixaSessaoSuporte';
import { AvisoAtualizacao } from '@/features/pwa/AvisoAtualizacao';
import { ProvedorNotificacoes, useNotificacoes } from '@/features/notificacoes/NotificacoesContext';
import { MiniPlayer } from '@/features/player/MiniPlayer';
import { ProvedorPlayer, usePlayer } from '@/features/player/ProvedorPlayer';
import { useLembretesNoAplicativo } from '@/features/planner/useLembretesNoAplicativo';
import { useAmbienteVisual } from '@/hooks/useAmbienteVisual';
import { useSincronizacaoAutomatica } from '@/hooks/useSincronizacaoAutomatica';
import { cx } from '@/utils/classes';

const ITENS: Array<{ para: string; texto: string; icone: LucideIcon }> = [
  { para: '/app/hoje', texto: 'Hoje', icone: House },
  { para: '/app/explorar', texto: 'Explorar', icone: Compass },
  { para: '/app/diario', texto: 'Diário', icone: BookOpen },
  { para: '/app/perfil', texto: 'Perfil', icone: User },
];

export function PularParaConteudo() {
  return (
    <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 camada-dica rounded-medio bg-primaria px-4 py-3 font-semibold text-texto-sobre-primaria">
      Pular para o conteúdo
    </a>
  );
}

export function AppLayout() {
  useAmbienteVisual('assinante');
  useSincronizacaoAutomatica();
  return (
    <ProvedorBibliotecaPessoal>
      <ProvedorPlayer>
        <ProvedorNotificacoes>
          <EstruturaApp />
        </ProvedorNotificacoes>
      </ProvedorPlayer>
    </ProvedorBibliotecaPessoal>
  );
}

function EstruturaApp() {
  useLembretesNoAplicativo();
  const { sessao } = useSessao();
  const { naoLidas } = useNotificacoes();
  const { atual } = usePlayer();
  const [avisosAbertos, setAvisosAbertos] = useState(false);
  const nome = sessao?.assinante?.nome ?? sessao?.usuario.nome ?? '';

  return (
    <div className="flex min-h-dvh flex-col bg-fundo text-texto">
      <PularParaConteudo />
      <AvisoPrevia />
      <FaixaSessaoSuporte />
      <AvisoAtualizacao />
      <header className="camada-cabecalho sticky top-0 border-b border-divisor bg-fundo pt-area-segura">
        <div className="mx-auto flex w-full max-w-app items-center justify-between gap-3 px-5 py-2 celular:px-6">
          <Link to="/app/hoje" className="flex items-baseline gap-2 rounded-medio foco-visivel toque-minimo">
            <span className="sr-only">365 Todo Santo Dia, voltar ao início</span>
            <span aria-hidden className="font-titulo text-titulo-destaque font-semibold">365</span>
            <span aria-hidden className="text-destaque">·</span>
            <span aria-hidden className="sobretitulo whitespace-nowrap text-legenda text-destaque">Todo Santo Dia</span>
          </Link>
          <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAvisosAbertos(true)}
            aria-label={naoLidas > 0 ? `Avisos, ${naoLidas} ${naoLidas === 1 ? 'novo' : 'novos'}` : 'Avisos'}
            className="relative inline-flex items-center gap-2 rounded-medio px-2 font-semibold text-destaque foco-visivel pressionavel toque-minimo hover:bg-card"
          >
            <Bell aria-hidden size={24} strokeWidth={1.75} />
            <span className="text-apoio max-celular:sr-only">Avisos</span>
            {naoLidas > 0 && (
              <span aria-hidden className="absolute left-4 top-1 inline-flex min-w-5 items-center justify-center rounded-total bg-primaria px-1 text-legenda font-semibold leading-5 text-texto-sobre-primaria numeros-tabulares">
                {naoLidas}
              </span>
            )}
          </button>
          <Link to="/app/perfil" className="inline-flex toque-minimo items-center justify-center rounded-total foco-visivel pressionavel">
            <span className="sr-only">Meu Perfil</span>
            {/* Sempre a foto do próprio titular ou as iniciais (RF-185). */}
            <Avatar nome={nome} fotoUrl={sessao ? (sessao.assinante ? sessao.assinante.fotoUrl : sessao.usuario.fotoUrl) : null} tamanho={40} decorativo />
          </Link>
          </div>
        </div>
      </header>

      <IndicadorConexao />

      <main id="conteudo" tabIndex={-1} className={cx('mx-auto w-full max-w-app flex-1 px-5 pt-6 celular:px-6 focus:outline-none', atual ? 'espaco-mini-player' : 'pb-32')}>
        <Suspense fallback={<Carregando />}>
          <Outlet />
        </Suspense>
      </main>

      {/* O áudio vive no ProvedorPlayer, fora das páginas (DT-020): continua na navegação interna. */}
      <MiniPlayer />

      <nav aria-label="Navegação principal" className="camada-navegacao fixed inset-x-0 bottom-0 border-t border-divisor bg-fundo-secundario pb-area-segura">
        <ul className="mx-auto grid max-w-app grid-cols-4">
          {ITENS.map(({ para, texto, icone: Icone }) => (
            <li key={para}>
              <NavLink
                to={para}
                className={({ isActive }) =>
                  cx(
                    'relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2 text-center foco-visivel pressionavel',
                    isActive ? 'text-destaque' : 'text-texto-secundario hover:text-texto',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span aria-hidden className="absolute inset-x-6 top-0 h-[3px] rounded-b-total bg-destaque" />}
                    <Icone aria-hidden size={24} strokeWidth={isActive ? 2 : 1.75} fill={isActive ? 'currentColor' : 'none'} fillOpacity={isActive ? 0.18 : 0} />
                    <span className={cx('text-legenda leading-tight', isActive ? 'font-semibold' : 'font-normal')}>{texto}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <GavetaNotificacoes aberto={avisosAbertos} aoFechar={() => setAvisosAbertos(false)} />
    </div>
  );
}
