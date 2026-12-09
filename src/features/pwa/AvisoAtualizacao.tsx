import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { aoMudarAtualizacao, aplicarAtualizacao, atualizacaoDisponivel } from '@/pwa/registrar';

/**
 * Nova versão do aplicativo (PROMPT 15, seção 23). Só aparece quando a nova versão já está
 * baixada e esperando. Nada é apagado: anotações e registros ficam guardados neste aparelho.
 */
export function AvisoAtualizacao({ variante = 'app' }: { variante?: 'app' | 'admin' }) {
  const [disponivel, setDisponivel] = useState(atualizacaoDisponivel);
  const [depois, setDepois] = useState(false);
  const [aplicando, setAplicando] = useState(false);
  useEffect(() => aoMudarAtualizacao(() => setDisponivel(atualizacaoDisponivel())), []);
  if (!disponivel || depois) return null;
  const t = variante === 'app' ? 'compacto' : 'adminPequeno';
  return (
    <div role="status" className="border-b border-borda bg-fundo-secundario print:hidden">
      <div className={`mx-auto flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2 ${variante === 'app' ? 'max-w-app text-apoio celular:px-6' : 'max-w-painel text-admin-corpo tablet:px-8'}`}>
        <p className="text-texto">
          <strong>Há uma nova versão do 365.</strong> Suas anotações e registros continuam guardados.
        </p>
        <div className="flex flex-wrap gap-2">
          <Botao
            tamanho={t}
            icone={RefreshCw}
            carregando={aplicando}
            onClick={() => {
              if (aplicarAtualizacao()) setAplicando(true);
              else setDepois(true);
            }}
          >
            Atualizar agora
          </Botao>
          <Botao tamanho={t} variante="secundario" onClick={() => setDepois(true)}>
            Depois
          </Botao>
        </div>
      </div>
    </div>
  );
}
