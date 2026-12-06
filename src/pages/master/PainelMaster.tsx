import { ShieldCheck } from 'lucide-react';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CardLink } from '@/components/ui/Card';
import { MetricasAssinantes } from '@/features/assinantes/MetricasAssinantes';

/** C02 (visualização da fundação). Painel Master completo no PROMPT 14. */
export function PainelMaster() {
  return (
    <>
      <CabecalhoPagina variante="admin" sobretitulo="ADM Master FloxHub" titulo="Painel Master" descricao="Governança, segurança e operação da plataforma." />
      <section aria-labelledby="titulo-operacao" className="mb-8">
        <CabecalhoSecao id="titulo-operacao" variante="admin" titulo="Operação 365" />
        <MetricasAssinantes />
      </section>
      <section aria-labelledby="titulo-governanca">
        <CabecalhoSecao id="titulo-governanca" variante="admin" titulo="Governança" />
        <CardLink to="/master/auditoria" variante="claro" className="flex items-center gap-4">
          <ShieldCheck aria-hidden size={28} strokeWidth={1.75} className="shrink-0 text-primaria" />
          <span className="flex flex-col">
            <span className="font-semibold">Logs e auditoria</span>
            <span className="text-admin-apoio text-texto-secundario">Acesso exclusivo do ADM Master. Não pode ser delegado.</span>
          </span>
        </CardLink>
      </section>
    </>
  );
}
