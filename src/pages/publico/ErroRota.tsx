import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Botao } from '@/components/ui/Botao';
import { EstadoErro } from '@/components/ui/Estados';
import { ehDesenvolvimento } from '@/config/ambiente';
import NaoEncontradaPublica from './NaoEncontrada';

/**
 * Erro inesperado em uma rota. O usuário vê uma mensagem simples; o detalhe técnico aparece
 * só em desenvolvimento e nunca contém dados sensíveis.
 */
export function ErroRota() {
  const erro = useRouteError();
  if (isRouteErrorResponse(erro) && erro.status === 404) return <NaoEncontradaPublica />;
  return (
    <main id="conteudo" className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6">
      <EstadoErro titulo="Algo não saiu como esperado" descricao="Recarregue a página. Se continuar, tente de novo mais tarde." />
      <div className="flex flex-wrap justify-center gap-3">
        <Botao onClick={() => window.location.reload()}>Recarregar a página</Botao>
        <Botao variante="secundario" onClick={() => window.location.assign('/')}>
          Voltar ao início
        </Botao>
      </div>
      {ehDesenvolvimento && (
        <details className="max-w-xl text-legenda text-texto-apoio">
          <summary>Detalhe técnico (somente desenvolvimento)</summary>
          <pre className="whitespace-pre-wrap">{erro instanceof Error ? erro.message : String(erro)}</pre>
        </details>
      )}
    </main>
  );
}
