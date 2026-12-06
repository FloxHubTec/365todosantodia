import { lazy, Suspense } from 'react';
import { Navigate, Outlet, type RouteObject } from 'react-router';
import { AppLayout } from '@/layouts/AppLayout';
import { PainelLayout } from '@/layouts/PainelLayout';
import { PublicoLayout } from '@/layouts/PublicoLayout';
import { ErroRota } from '@/pages/publico/ErroRota';
import NaoEncontradaPublica, { NaoEncontrada } from '@/pages/publico/NaoEncontrada';
import { ExigirAmbiente, ExigirModulo } from './guardas';

/** Carrega uma página nomeada sob demanda (uma parte do pacote por tela). */
function sobDemanda<M extends Record<string, unknown>, K extends keyof M>(carregar: () => Promise<M>, nome: K) {
  return lazy(async () => ({ default: (await carregar())[nome] as React.ComponentType }));
}

const Abertura = sobDemanda(() => import('@/pages/publico/Abertura'), 'Abertura');
const Entrar = sobDemanda(() => import('@/pages/publico/Entrar'), 'Entrar');
const Hoje = sobDemanda(() => import('@/pages/assinante/Hoje'), 'Hoje');
const Explorar = sobDemanda(() => import('@/pages/assinante/Explorar'), 'Explorar');
const Diario = sobDemanda(() => import('@/pages/assinante/Diario'), 'Diario');
const Perfil = sobDemanda(() => import('@/pages/assinante/Perfil'), 'Perfil');
const AjustarVisualizacao = sobDemanda(() => import('@/pages/assinante/AjustarVisualizacao'), 'AjustarVisualizacao');
const Painel = sobDemanda(() => import('@/pages/admin/Painel'), 'Painel');
const Assinantes = sobDemanda(() => import('@/pages/admin/Assinantes'), 'Assinantes');
const PainelMaster = sobDemanda(() => import('@/pages/master/PainelMaster'), 'PainelMaster');
const Auditoria = sobDemanda(() => import('@/pages/master/Auditoria'), 'Auditoria');

/**
 * Ferramentas internas: só entram no pacote de desenvolvimento. A condição usa
 * import.meta.env.DEV diretamente para o empacotador descartar o código no build.
 */
const PainelDesenvolvimento = import.meta.env.DEV ? lazy(() => import('@/features/dev/PainelDesenvolvimento')) : null;
const DesignSystem = import.meta.env.DEV ? sobDemanda(() => import('@/pages/dev/DesignSystem'), 'DesignSystem') : null;

function Raiz() {
  return (
    <>
      <Outlet />
      {PainelDesenvolvimento && (
        <Suspense fallback={null}>
          <PainelDesenvolvimento />
        </Suspense>
      )}
    </>
  );
}

const rotasDev: RouteObject[] = DesignSystem
  ? [{ path: 'dev/design-system', element: <Suspense fallback={null}><DesignSystem /></Suspense> }]
  : [];

/** Árvore única de rotas (catálogo descritivo em config/rotas.ts). Exportada para testes. */
export const definicoesRotas: RouteObject[] = [
  {
    element: <Raiz />,
    errorElement: <ErroRota />,
    children: [
      {
        element: <PublicoLayout />,
        children: [
          { index: true, element: <Abertura /> },
          { path: 'entrar', element: <Entrar /> },
          { path: 'login', element: <Navigate to="/entrar" replace /> },
        ],
      },
      {
        path: 'app',
        element: (
          <ExigirAmbiente ambiente="assinante">
            <AppLayout />
          </ExigirAmbiente>
        ),
        children: [
          { index: true, element: <Navigate to="hoje" replace /> },
          { path: 'hoje', element: <Hoje /> },
          { path: 'explorar', element: <Explorar /> },
          { path: 'diario', element: <Diario /> },
          { path: 'perfil', element: <Perfil /> },
          { path: 'perfil/visualizacao', element: <AjustarVisualizacao /> },
          { path: '*', element: <NaoEncontrada variante="app" /> },
        ],
      },
      {
        path: 'admin',
        element: (
          <ExigirAmbiente ambiente="admin">
            <PainelLayout ambiente="admin" />
          </ExigirAmbiente>
        ),
        children: [
          { index: true, element: <ExigirModulo modulo="dashboard"><Painel /></ExigirModulo> },
          { path: 'assinantes', element: <ExigirModulo modulo="assinantes"><Assinantes /></ExigirModulo> },
          { path: '*', element: <NaoEncontrada variante="admin" /> },
        ],
      },
      {
        path: 'master',
        element: (
          <ExigirAmbiente ambiente="master">
            <PainelLayout ambiente="master" />
          </ExigirAmbiente>
        ),
        children: [
          { index: true, element: <PainelMaster /> },
          { path: 'auditoria', element: <ExigirModulo modulo="auditoria"><Auditoria /></ExigirModulo> },
          { path: '*', element: <NaoEncontrada variante="admin" /> },
        ],
      },
      ...rotasDev,
      {
        element: <PublicoLayout />,
        children: [{ path: '*', element: <NaoEncontradaPublica /> }],
      },
    ],
  },
];
