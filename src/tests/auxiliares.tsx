import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ProvedorAvisos } from '@/components/feedback/Avisos';
import { ProvedorConexao } from '@/contexts/ConexaoContext';
import { ProvedorPreferencias } from '@/contexts/PreferenciasContext';
import { ProvedorSessao } from '@/contexts/SessaoContext';
import { IDS } from '@/mocks/dados';
import { definicoesRotas } from '@/routes/rotas';
import { salvarPreferencia } from '@/storage/preferenciasLocais';

export type PerfilTeste = 'assinante' | 'administrador' | 'master';

const USUARIO_POR_PERFIL: Record<PerfilTeste, string> = {
  assinante: IDS.usuarioAssinanteDemo,
  administrador: IDS.usuarioAdminDemo,
  master: IDS.usuarioMasterDemo,
};

/** Renderiza o app completo numa rota, com sessão demonstrativa opcional. */
export function renderizarApp(caminho: string, perfil?: PerfilTeste) {
  if (perfil) salvarPreferencia('sessao-demonstrativa', USUARIO_POR_PERFIL[perfil]);
  const roteador = createMemoryRouter(definicoesRotas, { initialEntries: [caminho] });
  const resultado = render(
    <ProvedorPreferencias>
      <ProvedorConexao>
        <ProvedorSessao>
          <ProvedorAvisos>
            <RouterProvider router={roteador} />
          </ProvedorAvisos>
        </ProvedorSessao>
      </ProvedorConexao>
    </ProvedorPreferencias>,
  );
  return { ...resultado, roteador };
}

/** Simula a conectividade do navegador. */
export const ConexaoContexto = {
  ficarOffline() {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
    window.dispatchEvent(new Event('offline'));
  },
  ficarOnline() {
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
    window.dispatchEvent(new Event('online'));
  },
};
