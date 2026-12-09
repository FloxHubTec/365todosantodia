import { ShieldCheck } from 'lucide-react';
import { useSessao } from '@/contexts/SessaoContext';

/**
 * Faixa fixa da sessão de suporte (PROMPT 14, seção 13): identifica a sessão, quem está sendo
 * visto e que nada é gravado. Só aparece dentro do quadro aberto pelo ADM Master. O retorno ao
 * ADM Master abre fora do quadro.
 */
export function FaixaSessaoSuporte({ variante = 'app' }: { variante?: 'app' | 'admin' }) {
  const { suporte } = useSessao();
  if (!suporte) return null;
  const quem = suporte.alvo.tipo === 'assinante' ? `assinante ${suporte.alvo.rotulo}` : `administrador 365 ${suporte.alvo.rotulo}`;
  return (
    <div role="note" aria-label="Sessão de suporte" className="border-b-2 border-destaque bg-fundo-secundario print:hidden">
      <div className={`mx-auto flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-2 ${variante === 'app' ? 'max-w-app text-apoio celular:px-6' : 'max-w-painel text-admin-corpo tablet:px-8'}`}>
        <p className="flex items-start gap-2 text-texto">
          <ShieldCheck aria-hidden size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-destaque" />
          <span>
            <strong>Sessão de suporte, somente leitura.</strong> Você vê como {quem}. Nada é gravado em nome desta conta e conteúdos privados não aparecem.
          </span>
        </p>
        <a href={`/master/suporte/sessao/${encodeURIComponent(suporte.id)}`} target="_top" className="toque-minimo inline-flex items-center rounded-pequeno font-semibold text-link underline underline-offset-4 foco-visivel">
          Voltar ao ADM Master
        </a>
      </div>
    </div>
  );
}
