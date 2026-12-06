import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { Carregando } from '@/components/ui/Carregando';
import { useAmbienteVisual } from '@/hooks/useAmbienteVisual';
import { PularParaConteudo } from './AppLayout';

/** Telas públicas (abertura e acesso) no tema do assinante. */
export function PublicoLayout() {
  useAmbienteVisual('assinante');
  return (
    <div className="flex min-h-dvh flex-col bg-fundo text-texto pt-area-segura pb-area-segura">
      <PularParaConteudo />
      <main id="conteudo" tabIndex={-1} className="mx-auto flex w-full max-w-app flex-1 flex-col px-5 py-10 celular:px-6 focus:outline-none">
        <Suspense fallback={<Carregando />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
