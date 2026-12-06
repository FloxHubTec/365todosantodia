import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ehDesenvolvimento } from '@/config/ambiente';

interface Estado {
  erro: Error | null;
}

/**
 * Última barreira: se algo falhar fora das rotas, mostra uma mensagem simples
 * em vez de tela em branco. Detalhes técnicos só no console de desenvolvimento.
 */
export class LimiteErro extends Component<{ children: ReactNode }, Estado> {
  override state: Estado = { erro: null };

  static getDerivedStateFromError(erro: Error): Estado {
    return { erro };
  }

  override componentDidCatch(erro: Error, info: ErrorInfo) {
    if (ehDesenvolvimento) console.error(erro, info.componentStack);
  }

  override render() {
    if (!this.state.erro) return this.props.children;
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-fundo px-6 text-center text-texto">
        <h1 className="font-titulo text-titulo-tela font-semibold">Algo não saiu como esperado</h1>
        <p className="max-w-leitura text-texto-secundario">Recarregue a página para continuar. Se o problema persistir, procure a ajuda com o aplicativo.</p>
        <button type="button" onClick={() => window.location.reload()} className="altura-botao rounded-medio bg-primaria px-6 font-semibold text-texto-sobre-primaria foco-visivel">
          Recarregar
        </button>
      </main>
    );
  }
}
