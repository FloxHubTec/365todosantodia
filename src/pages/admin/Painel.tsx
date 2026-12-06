import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Alerta } from '@/components/ui/Alerta';
import { useSessao } from '@/contexts/SessaoContext';
import { MetricasAssinantes } from '@/features/assinantes/MetricasAssinantes';
import { primeiroNome } from '@/utils/formatacao';

/** B04 (visualização da fundação). Dashboard completo no PROMPT 09. */
export function Painel() {
  const { sessao } = useSessao();
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Painel" descricao={`Olá, ${primeiroNome(sessao?.usuario.nome ?? '')}. Este é o resumo da operação.`} />
      <Alerta tom="informacao" titulo="Ambiente de demonstração" className="mb-6">
        Os números abaixo usam dados fictícios.
      </Alerta>
      <MetricasAssinantes />
    </>
  );
}
