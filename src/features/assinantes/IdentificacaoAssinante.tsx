import { Copy } from 'lucide-react';
import type { AssinanteResumo } from '@/services/assinantes';
import { useAvisos } from '@/components/feedback/Avisos';
import { Avatar } from '@/components/ui/Avatar';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { SITUACAO_ASSINATURA } from '@/features/assinaturas/situacao';
import { formatarData, formatarMesAno } from '@/utils/formatacao';

/** Identificação do assinante (DESIGN_COMPONENTES seção 4). Sempre a foto do próprio assinante. */
export function IdentificacaoAssinante({ resumo }: { resumo: AssinanteResumo }) {
  const { mostrar } = useAvisos();
  const { assinante, assinatura, plano } = resumo;
  const situacao = assinatura ? SITUACAO_ASSINATURA[assinatura.situacao] : null;

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(assinante.numeroPublico);
      mostrar({ tom: 'sucesso', mensagem: 'Número copiado.' });
    } catch {
      mostrar({ tom: 'erro', mensagem: 'Não foi possível copiar. Anote o número exibido na tela.' });
    }
  };

  return (
    <section aria-label="Seus dados de assinante" className="flex flex-col gap-4 rounded-grande border border-borda bg-card p-5">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar nome={assinante.nome} fotoUrl={assinante.fotoUrl} tamanho={96} decorativo />
        <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1 wrap-break-word">
          <p className="font-titulo text-titulo-destaque font-semibold">{assinante.nome}</p>
          <p className="text-apoio text-texto-secundario">Assinante desde {formatarMesAno(assinante.dataIngresso)}</p>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-3 border-t border-divisor pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-texto-secundario">Número de assinante</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <span className="font-semibold numeros-tabulares">{assinante.numeroPublico}</span>
            <button type="button" onClick={() => void copiar()} className="inline-flex items-center gap-1.5 rounded-medio px-2 font-semibold text-link foco-visivel toque-minimo">
              <Copy aria-hidden size={18} /> Copiar
            </button>
          </dd>
        </div>
        {plano && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-texto-secundario">Plano</dt>
            <dd className="font-semibold">{plano.nome}</dd>
          </div>
        )}
        {situacao && assinatura && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-texto-secundario">Situação</dt>
              <dd>
                <SeloStatus tom={situacao.tom}>{situacao.texto}</SeloStatus>
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-texto-secundario">Válida até</dt>
              <dd className="font-semibold numeros-tabulares">{formatarData(assinatura.vencimento)}</dd>
            </div>
          </>
        )}
      </dl>
    </section>
  );
}
