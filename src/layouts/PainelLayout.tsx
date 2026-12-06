/**
 * Layout dos painéis (Ambientes 02 e 03). Um único layout com variação por ambiente:
 * menu verde para a Administração 365, grafite para o ADM Master (DESIGN_SYSTEM 7.2 e 7.3).
 */
import { Suspense, useState } from 'react';
import { LogOut, Menu, ShieldCheck } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import logo from '@/assets/logotipo-365-256.webp';
import { IndicadorConexao } from '@/components/feedback/IndicadorConexao';
import { Botao } from '@/components/ui/Botao';
import { Carregando } from '@/components/ui/Carregando';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { ehDesenvolvimento } from '@/config/ambiente';
import { CATALOGO_ROTAS, type EntradaCatalogo } from '@/config/rotas';
import { useSessao } from '@/contexts/SessaoContext';
import { useAmbienteVisual } from '@/hooks/useAmbienteVisual';
import { pode, type ContextoAutorizacao } from '@/services/permissoes';
import { cx } from '@/utils/classes';
import { PularParaConteudo } from './AppLayout';

type AmbientePainel = 'admin' | 'master';

const NOME_AMBIENTE: Record<AmbientePainel, string> = {
  admin: 'Administração 365 Todo Santo Dia',
  master: 'ADM Master FloxHub',
};

/** Itens do menu: rotas do catálogo permitidas ao perfil, agrupadas. */
function montarMenu(ambienteSessao: AmbientePainel, autorizacao: ContextoAutorizacao | null) {
  const ambientes: Array<EntradaCatalogo['ambiente']> = ambienteSessao === 'master' ? ['master', 'admin'] : ['admin'];
  const permitidas = CATALOGO_ROTAS.filter(
    (r) =>
      ambientes.includes(r.ambiente) &&
      (r.situacao === 'fundacao' || ehDesenvolvimento) &&
      (!r.modulo || pode(autorizacao, r.modulo, 'visualizar')),
  );
  const grupos = new Map<string, EntradaCatalogo[]>();
  for (const r of permitidas) {
    const nome = r.ambiente === 'admin' && ambienteSessao === 'master' ? `Administração 365 · ${r.grupo}` : (r.grupo ?? 'Geral');
    grupos.set(nome, [...(grupos.get(nome) ?? []), r]);
  }
  return [...grupos.entries()];
}

function ConteudoMenu({ ambiente, aoNavegar }: { ambiente: AmbientePainel; aoNavegar?: () => void }) {
  const { autorizacao } = useSessao();
  const grupos = montarMenu(ambiente, autorizacao);
  return (
    <div className="flex h-full flex-col gap-6 bg-menu px-3 py-5 text-menu-texto">
      <div className="flex items-center gap-3 px-2">
        <img src={logo} alt="" width={44} height={44} className="rounded-total" />
        <div className="flex flex-col">
          <span className="text-admin-legenda sobretitulo text-menu-ativo">{ambiente === 'master' ? 'Controle integral' : 'Painel administrativo'}</span>
          <span className="flex items-center gap-1.5 text-admin-corpo font-semibold leading-tight">
            {ambiente === 'master' && <ShieldCheck aria-hidden size={16} className="shrink-0 text-menu-ativo" />}
            {NOME_AMBIENTE[ambiente]}
          </span>
        </div>
      </div>
      <nav aria-label="Menu do painel" className="flex flex-col gap-5 overflow-y-auto">
        {grupos.map(([grupo, rotas]) => (
          <div key={grupo} className="flex flex-col gap-1">
            <p className="px-3 text-admin-legenda sobretitulo text-menu-texto/80">{grupo}</p>
            <ul className="flex flex-col gap-0.5">
              {rotas.map((r) =>
                r.situacao === 'fundacao' ? (
                  <li key={r.id}>
                    <NavLink
                      to={r.caminho}
                      end={r.caminho === '/admin' || r.caminho === '/master'}
                      onClick={aoNavegar}
                      className={({ isActive }) =>
                        cx(
                          'flex min-h-10 items-center rounded-pequeno border-l-[3px] px-3 text-admin-corpo foco-visivel transicao-rapida',
                          isActive ? 'border-menu-ativo bg-menu-texto/10 font-semibold text-menu-ativo' : 'border-transparent hover:bg-menu-texto/5',
                        )
                      }
                    >
                      {r.titulo}
                    </NavLink>
                  </li>
                ) : (
                  <li key={r.id} className="flex min-h-10 items-center justify-between gap-2 px-3 text-admin-corpo text-menu-texto/60" title={`Previsto no PROMPT ${r.prompt}`}>
                    {r.titulo}
                    <span className="rounded-total border border-current px-2 text-admin-legenda">Previsto</span>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

export function PainelLayout({ ambiente }: { ambiente: AmbientePainel }) {
  const { sessao, sair } = useSessao();
  // O ADM Master mantém sua identificação mesmo dentro dos módulos da Administração 365.
  const visual: AmbientePainel = sessao?.perfil === 'master' ? 'master' : ambiente;
  useAmbienteVisual(visual);
  const [menuAberto, setMenuAberto] = useState(false);
  const navegar = useNavigate();

  const encerrar = async () => {
    await sair();
    void navegar('/entrar', { replace: true });
  };

  return (
    <div className="flex min-h-dvh bg-fundo text-texto">
      <PularParaConteudo />
      <aside className="hidden w-66 shrink-0 notebook:block">
        <div className="sticky top-0 h-dvh">
          <ConteudoMenu ambiente={visual} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="camada-cabecalho sticky top-0 flex min-h-16 items-center justify-between gap-4 border-b border-borda bg-superficie px-4 tablet:px-8">
          <div className="flex items-center gap-3">
            <Botao variante="secundario" tamanho="admin" icone={Menu} onClick={() => setMenuAberto(true)} className="notebook:hidden">
              Menu
            </Botao>
            <p className="text-admin-corpo font-semibold text-texto-secundario max-tablet:sr-only">{NOME_AMBIENTE[visual]}</p>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-admin-corpo">
              <span className="sr-only">Conectado como </span>
              <span className="font-semibold">{sessao?.usuario.nome}</span>
            </p>
            <Botao variante="secundario" tamanho="admin" icone={LogOut} onClick={() => void encerrar()}>
              Sair
            </Botao>
          </div>
        </header>
        <IndicadorConexao variante="admin" />
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-painel flex-1 px-4 py-8 tablet:px-8 focus:outline-none">
          <Suspense fallback={<Carregando />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <Dialogo aberto={menuAberto} aoFechar={() => setMenuAberto(false)} titulo="Menu" variante="gaveta" lado="esquerda" tamanho="admin">
        <div className="-mx-5 -my-4 h-full">
          <ConteudoMenu ambiente={visual} aoNavegar={() => setMenuAberto(false)} />
        </div>
      </Dialogo>
    </div>
  );
}
