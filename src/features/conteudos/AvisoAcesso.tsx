import { useEffect } from 'react';
import { Clock, Lock } from 'lucide-react';
import { BotaoLink } from '@/components/ui/Botao';
import { useSessao } from '@/contexts/SessaoContext';
import { registrarOcorrencia } from '@/services/diagnostico';
import type { SituacaoAcesso } from '@/services/elegibilidade';
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { formatarDiaMes } from '@/utils/formatacao';

interface Props {
  acesso: Exclude<SituacaoAcesso, { situacao: 'liberado' }>;
  /** "este conteúdo", "esta série", "esta travessia". */
  item: string;
  conteudoId?: string;
  jornadaId?: string;
}

/**
 * Explicação clara quando algo não está aberto (PROMPT 06, seção 26): sem bloqueio confuso,
 * sem pressão comercial, e com a próxima ação possível. Etapa bloqueada não é erro.
 */
export function AvisoAcesso({ acesso, item, conteudoId, jornadaId }: Props) {
  const { titularId: assinanteId, assinatura, planoAcesso } = useSessao();
  const planoId = assinatura?.planoId ?? null;
  const gratis = planoAcesso === PLANO_GRATIS;
  useEffect(() => {
    // Para o diagnóstico do Master: "um material não aparece no plano contratado".
    if (acesso.situacao === 'outro_plano' && assinanteId && !gratis) registrarOcorrencia({ tipo: 'acesso_fora_do_plano', assinanteId, planoId, conteudoId, jornadaId, codigo: 'plano' });
  }, [acesso.situacao, assinanteId, gratis, planoId, conteudoId, jornadaId]);

  const Item = item.charAt(0).toUpperCase() + item.slice(1);
  const [Icone, titulo, texto] =
    acesso.situacao === 'outro_plano'
      ? gratis
        ? [Lock, 'Disponível para assinantes', `${Item} não faz parte dos 3 dias grátis. Com um plano, você abre todos os conteúdos.`]
        : [Lock, 'Disponível em outro plano', `${Item} está disponível em outro plano. Veja quais planos incluem este conteúdo.`]
      : acesso.situacao === 'indisponivel'
        ? [Clock, 'Temporariamente indisponível', `${Item} está fora do ar por um tempo. Tente de novo mais tarde.`]
        : acesso.situacao === 'antes_do_periodo'
          ? [Clock, `Começa em ${formatarDiaMes(acesso.inicio)}`, `${Item} acontece num período próprio. As etapas abrem a partir dessa data.`]
          : [Clock, 'Esta edição foi encerrada', `O período terminou em ${formatarDiaMes(acesso.fim)}. Uma nova edição aparece aqui quando for publicada.`];
  return (
    <div className="flex flex-col items-start gap-3 rounded-grande border border-borda bg-card p-5">
      <p className="inline-flex items-center gap-2 font-semibold">
        <Icone aria-hidden size={20} className="shrink-0 text-destaque" /> {titulo}
      </p>
      <p className="text-texto-secundario">{texto}</p>
      {acesso.situacao === 'outro_plano' && (
        <div className="flex flex-wrap gap-3">
          <BotaoLink to="/app/planos" variante="secundario" tamanho="compacto">
            {gratis ? 'Quero contratar' : 'Conhecer os planos'}
          </BotaoLink>
          <BotaoLink to="/app/perfil/assinatura" variante="terciario" tamanho="compacto">
            Ver minha assinatura
          </BotaoLink>
        </div>
      )}
    </div>
  );
}
