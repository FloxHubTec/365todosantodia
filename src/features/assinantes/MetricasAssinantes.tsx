import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { useConsulta } from '@/hooks/useConsulta';
import { carregarTotaisAssinantes } from '@/services/assinantes';

const PERIODO = 'Situação atual, dados de demonstração';

export function MetricasAssinantes() {
  const consulta = useConsulta(carregarTotaisAssinantes, []);
  const carregando = consulta.situacao === 'carregando';
  const erro = consulta.situacao === 'erro';
  const v = consulta.dados;
  return (
    <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
      <CartaoMetrica titulo="Assinantes" valor={v?.total ?? null} periodo={PERIODO} para="/admin/assinantes" carregando={carregando} erro={erro} />
      <CartaoMetrica titulo="Assinaturas ativas" valor={v?.ativa ?? null} periodo={PERIODO} para="/admin/assinantes?situacao=ativa" carregando={carregando} erro={erro} />
      <CartaoMetrica titulo="Pagamento em atraso" valor={v?.em_atraso ?? null} periodo={PERIODO} para="/admin/assinantes?situacao=em_atraso" carregando={carregando} erro={erro} />
      <CartaoMetrica titulo="Aguardando pagamento" valor={v?.pendente ?? null} periodo={PERIODO} para="/admin/assinantes?situacao=pendente" carregando={carregando} erro={erro} />
    </div>
  );
}
