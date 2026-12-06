import { lazy, Suspense } from 'react';
import { Navigate, useLocation } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoVazio } from '@/components/ui/Estados';
import { useSessao } from '@/contexts/SessaoContext';
import { INICIO_POR_PERFIL } from '@/routes/destinos';

const SeletorPerfilDemo = import.meta.env.DEV
  ? lazy(async () => ({ default: (await import('@/features/dev/SeletorPerfilDemo')).SeletorPerfilDemo }))
  : null;

/**
 * A03 (fundação). O formulário de entrada real chega no PROMPT 04.
 * Em desenvolvimento, oferece os perfis de demonstração; no build de produção esse bloco não existe.
 */
export function Entrar() {
  const { sessao, carregando } = useSessao();
  const local = useLocation();
  const de = (local.state as { de?: string } | null)?.de;
  if (carregando) return <Carregando />;
  if (sessao && !SeletorPerfilDemo) return <Navigate to={de ?? INICIO_POR_PERFIL[sessao.perfil]} replace />;
  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/" />} titulo="Entrar" descricao="Acesse sua conta para continuar." />
      {SeletorPerfilDemo ? (
        <section aria-labelledby="titulo-demo" className="flex flex-col gap-4 rounded-grande border border-dashed border-borda-controle p-5">
          <h2 id="titulo-demo" className="font-semibold">Perfis de demonstração (somente desenvolvimento)</h2>
          <Suspense fallback={<Carregando />}>
            <SeletorPerfilDemo destino={de} />
          </Suspense>
        </section>
      ) : (
        <EstadoVazio titulo="O acesso estará disponível em breve" />
      )}
    </>
  );
}
