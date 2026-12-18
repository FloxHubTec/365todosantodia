import { useMemo } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { ProvedorAvisos } from '@/components/feedback/Avisos';
import { clienteConsulta } from '@/lib/consulta';
import { ProvedorConexao } from '@/contexts/ConexaoContext';
import { ProvedorPreferencias } from '@/contexts/PreferenciasContext';
import { ProvedorSessao } from '@/contexts/SessaoContext';
import { definicoesRotas } from '@/routes/rotas';
import { LimiteErro } from './LimiteErro';

export function App() {
  const roteador = useMemo(() => createBrowserRouter(definicoesRotas), []);
  return (
    <LimiteErro>
      <ProvedorPreferencias>
        <ProvedorConexao>
          <ProvedorSessao>
            <ProvedorAvisos>
              <QueryClientProvider client={clienteConsulta}>
                <RouterProvider router={roteador} />
              </QueryClientProvider>
            </ProvedorAvisos>
          </ProvedorSessao>
        </ProvedorConexao>
      </ProvedorPreferencias>
    </LimiteErro>
  );
}
