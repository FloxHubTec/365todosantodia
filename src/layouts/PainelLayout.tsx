/**
 * Layout dos painéis (Ambientes 02 e 03). Um único layout com variação por ambiente:
 * menu verde para a Administração 365, grafite para o ADM Master (DESIGN_SYSTEM 7.2 e 7.3).
 * O menu identifica a função de quem está conectado; o cabeçalho, o ambiente aberto agora.
 * "Voltar ao aplicativo" fica sempre no cabeçalho; os atalhos entre painéis, no menu
 * (diretriz de acesso unificado, seção 7). A sessão é a mesma em todos os ambientes.
 */
import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft, LayoutDashboard, LogOut, Menu, Search, ShieldCheck } from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import logo from '@/assets/logotipo-365-256.webp';
import { IndicadorConexao } from '@/components/feedback/IndicadorConexao';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { Campo } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { ehDesenvolvimento } from '@/config/ambiente';
import { CATALOGO_ROTAS, type EntradaCatalogo } from '@/config/rotas';
import { FaixaSessaoSuporte } from '@/features/suporte/FaixaSessaoSuporte';
import { AvisoAtualizacao } from '@/features/pwa/AvisoAtualizacao';
import { useConsulta } from '@/hooks/useConsulta';
import { registrarEvento } from '@/services/registroAuditoria';
import { obterAvisoEquipe } from '@/services/avisoEquipe';
import { useSessao } from '@/contexts/SessaoContext';
import { useAmbienteVisual } from '@/hooks/useAmbienteVisual';
import { atalhosDeAmbiente, INICIO_APLICATIVO } from '@/routes/destinos';
import { pode, podeAcessarAmbiente, type ContextoAutorizacao } from '@/services/permissoes';
import { cx } from '@/utils/classes';
import { PularParaConteudo } from './AppLayout';

type AmbientePainel = 'admin' | 'master';

const NOME_AMBIENTE: Record<AmbientePainel, string> = {
  admin: 'Administração 365 Todo Santo Dia',
  master: 'ADM Master FloxHub',
};

/** Itens do menu: rotas do catálogo permitidas ao perfil, agrupadas.
 *  Cada painel mostra só as suas rotas. A navegação entre painéis fica em "Outros painéis". */
function montarMenu(ambienteSessao: AmbientePainel, autorizacao: ContextoAutorizacao | null) {
  const permitidas = CATALOGO_ROTAS.filter(
    (r) =>
      r.ambiente === ambienteSessao && r.menu !== false && !r.caminho.includes(':') && (r.situacao !== 'planejada' || ehDesenvolvimento) && (!r.modulo || pode(autorizacao, r.modulo, r.acao ?? 'visualizar')),
  );
  const grupos = new Map<string, EntradaCatalogo[]>();
  for (const r of permitidas) {
    const nome = r.grupo ?? 'Geral';
    grupos.set(nome, [...(grupos.get(nome) ?? []), r]);
  }
  return [...grupos.entries()];
}

/**
 * Busca global no cabeçalho (PROMPT 09, seção 38): leva à página de resultados. Campo a partir
 * do tablet; no celular, um botão abre a página de busca, que tem o próprio campo.
 */
function BuscaCabecalho() {
  const navegar = useNavigate();
  const [termo, setTermo] = useState('');
  return (
    <>
      <BotaoLink to="/admin/busca" variante="secundario" tamanho="admin" icone={Search} className="tablet:hidden">
        Buscar
      </BotaoLink>
      <form
        role="search"
        aria-label="Buscar no painel"
        className="flex items-end gap-2 max-tablet:hidden"
        onSubmit={(e) => {
          e.preventDefault();
          if (termo.trim().length >= 2) void navegar(`/admin/busca?q=${encodeURIComponent(termo.trim())}`);
        }}
      >
        <Campo
          tamanho="admin"
          rotulo="Buscar no painel"
          rotuloOculto
          placeholder="Buscar pessoa, pedido ou plano"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          className="w-56 notebook:w-72"
        />
        <Botao type="submit" tamanho="admin" variante="secundario" icone={Search}>
          Buscar
        </Botao>
      </form>
    </>
  );
}

/** Atalhos para o outro painel que a conta pode abrir. "Voltar ao aplicativo" fica no cabeçalho. */
function OutrosPaineis({ atual, aoNavegar }: { atual: AmbientePainel; aoNavegar?: () => void }) {
  const { sessao } = useSessao();
  if (!sessao) return null;
  const atalhos = atalhosDeAmbiente((a) => podeAcessarAmbiente(sessao.perfil, a), atual).filter((a) => a.ambiente !== 'assinante');
  if (atalhos.length === 0) return null;
  return (
    <nav aria-label="Outros painéis" className="flex flex-col gap-1 border-t border-menu-texto/20 pt-4">
      <p className="px-3 text-admin-legenda sobretitulo text-menu-texto/80">Outros painéis</p>
      {atalhos.map(({ ambiente, para, texto }) => {
        const Icone = ambiente === 'master' ? ShieldCheck : LayoutDashboard;
        return (
          <Link key={para} to={para} onClick={aoNavegar} className="flex min-h-10 items-center gap-2 rounded-pequeno px-3 text-admin-corpo foco-visivel transicao-rapida hover:bg-menu-texto/5">
            <Icone aria-hidden size={16} className="shrink-0 text-menu-ativo" />
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}

/** `ambiente`: rotas do painel aberto. `identidade`: quem está logado (o Master mantém o escudo e o nome FloxHub também dentro da Administração 365). */
function ConteudoMenu({ ambiente, identidade, atual, aoNavegar }: { ambiente: AmbientePainel; identidade: AmbientePainel; atual: AmbientePainel; aoNavegar?: () => void }) {
  const { autorizacao } = useSessao();
  const { pathname } = useLocation();
  const grupos = montarMenu(ambiente, autorizacao);
  // Só o item mais específico fica marcado. Sem isso, /admin/financeiro acendia junto com
  // /admin/financeiro/saques e /admin/financeiro/saques/novo, e o menu mostrava dois ou três.
  const caminhoAtivo =
    grupos
      .flatMap(([, rotas]) => rotas.map((r) => r.caminho))
      .filter((c) => pathname === c || pathname.startsWith(`${c}/`))
      .sort((a, b) => b.length - a.length)[0] ?? null;
  return (
    <div className="flex h-full flex-col gap-6 bg-menu px-3 py-5 text-menu-texto">
      <div className="flex items-center gap-3 px-2">
        <img src={logo} alt="" width={44} height={44} className="rounded-total" />
        <div className="flex flex-col">
          <span className="text-admin-legenda sobretitulo text-menu-ativo">{identidade === 'master' ? 'Controle integral' : 'Painel administrativo'}</span>
          <span className="flex items-center gap-1.5 text-admin-corpo font-semibold leading-tight">
            {identidade === 'master' && <ShieldCheck aria-hidden size={16} className="shrink-0 text-menu-ativo" />}
            {NOME_AMBIENTE[identidade]}
          </span>
        </div>
      </div>
      <nav aria-label="Menu do painel" className="flex flex-col gap-5 overflow-y-auto">
        {grupos.map(([grupo, rotas]) => (
          <div key={grupo} className="flex flex-col gap-1">
            <p className="px-3 text-admin-legenda sobretitulo text-menu-texto/80">{grupo}</p>
            <ul className="flex flex-col gap-0.5">
              {rotas.map((r) =>
                r.situacao !== 'planejada' ? (
                  <li key={r.id}>
                    <Link
                      to={r.caminho}
                      onClick={aoNavegar}
                      aria-current={r.caminho === caminhoAtivo ? 'page' : undefined}
                      className={cx(
                        'flex min-h-10 items-center rounded-pequeno border-l-[3px] px-3 text-admin-corpo foco-visivel transicao-rapida',
                        r.caminho === caminhoAtivo ? 'border-menu-ativo bg-menu-texto/10 font-semibold text-menu-ativo' : 'border-transparent hover:bg-menu-texto/5',
                      )}
                    >
                      {r.titulo}
                    </Link>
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
      <OutrosPaineis atual={atual} aoNavegar={aoNavegar} />
    </div>
  );
}

export function PainelLayout({ ambiente }: { ambiente: AmbientePainel }) {
  const { sessao, sair, suporte } = useSessao();
  // O ADM Master mantém sua identificação mesmo dentro dos módulos da Administração 365.
  // O menu, porém, segue o painel aberto: em /admin mostra as rotas administrativas.
  const identidade: AmbientePainel = sessao?.perfil === 'master' ? 'master' : ambiente;
  useAmbienteVisual(identidade);
  const [menuAberto, setMenuAberto] = useState(false);
  const navegar = useNavigate();
  const aviso = useConsulta(() => obterAvisoEquipe(), []);
  useEffect(() => {
    // Abrir um painel conta como navegação na auditoria, uma vez por sessão do navegador.
    if (!sessao || suporte) return;
    const chave = `painel-aberto:${ambiente}:${sessao.usuario.id}`;
    try {
      if (sessionStorage.getItem(chave)) return;
      sessionStorage.setItem(chave, '1');
    } catch {
      return;
    }
    void registrarEvento({ categoria: 'navegacao', acao: 'abrir_painel', responsavel: { id: sessao.usuario.id, nome: sessao.usuario.nome, perfil: sessao.perfil }, resultado: 'sucesso', origem: ambiente === 'master' ? 'adm_master' : 'administracao_365', detalhe: `Abriu ${NOME_AMBIENTE[ambiente]}.` });
  }, [sessao, suporte, ambiente]);

  const encerrar = async () => {
    await sair();
    void navegar('/entrar', { replace: true });
  };

  return (
    <div className="flex min-h-dvh bg-fundo text-texto">
      <PularParaConteudo />
      <aside className="hidden w-66 shrink-0 notebook:block print:hidden">
        <div className="sticky top-0 h-dvh">
          <ConteudoMenu ambiente={ambiente} identidade={identidade} atual={ambiente} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <FaixaSessaoSuporte variante="admin" />
        <AvisoAtualizacao variante="admin" />
        <header className="camada-cabecalho sticky top-0 flex print:hidden min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-borda bg-superficie px-4 py-2 tablet:px-8">
          <div className="flex items-center gap-3">
            <Botao variante="secundario" tamanho="admin" icone={Menu} onClick={() => setMenuAberto(true)} className="notebook:hidden">
              Menu
            </Botao>
            <p className="text-admin-corpo font-semibold text-texto-secundario max-tablet:sr-only">
              <span className="sr-only">Ambiente aberto: </span>
              {NOME_AMBIENTE[ambiente]}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <BuscaCabecalho />
            <p className="text-admin-corpo max-notebook:sr-only">
              <span className="sr-only">Conectado como </span>
              <span className="font-semibold">{sessao?.usuario.nome}</span>
            </p>
            <BotaoLink to={INICIO_APLICATIVO} variante="secundario" tamanho="admin" icone={ArrowLeft}>
              Voltar ao aplicativo
            </BotaoLink>
            {!suporte && (
              <Botao variante="secundario" tamanho="admin" icone={LogOut} onClick={() => void encerrar()}>
                Sair
              </Botao>
            )}
          </div>
        </header>
        <IndicadorConexao variante="admin" />
        {aviso.dados && (
          <div role="note" aria-label="Aviso para a equipe" className="border-b border-borda bg-fundo-secundario px-4 py-2 text-admin-corpo tablet:px-8 print:hidden">
            <span className="font-semibold">Aviso da FloxHub: </span>
            {aviso.dados}
          </div>
        )}
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-painel flex-1 px-4 py-8 tablet:px-8 focus:outline-none">
          <Suspense fallback={<Carregando />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <Dialogo aberto={menuAberto} aoFechar={() => setMenuAberto(false)} titulo="Menu" variante="gaveta" lado="esquerda" tamanho="admin">
        <div className="-mx-5 -my-4 h-full">
          <ConteudoMenu ambiente={ambiente} identidade={identidade} atual={ambiente} aoNavegar={() => setMenuAberto(false)} />
        </div>
      </Dialogo>
    </div>
  );
}
