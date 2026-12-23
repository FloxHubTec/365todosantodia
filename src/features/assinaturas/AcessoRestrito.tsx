import { CalendarClock } from 'lucide-react';
import { BotaoLink } from '@/components/ui/Botao';
import { EstadoVazio } from '@/components/ui/Estados';
import type { SituacaoAcesso } from '@/services/acessoAssinatura';
import { CONDICOES, explicarCondicao } from './condicoes';

/** Conteúdo indisponível pela situação da assinatura (A81, versão da fundação). */
export function AcessoRestrito({ acesso }: { acesso: SituacaoAcesso }) {
  return (
    <EstadoVazio
      nivelTitulo={1}
      icone={CalendarClock}
      titulo={CONDICOES[acesso.condicao].titulo}
      descricao={explicarCondicao(acesso)}
      acao={
        acesso.condicao === 'periodo_gratis_encerrado' ? (
          <BotaoLink to="/app/planos">Quero contratar</BotaoLink>
        ) : acesso.condicao === 'sem_assinatura' ? (
          <div className="flex flex-col gap-3">
            <BotaoLink to="/app/planos">Quero contratar</BotaoLink>
            <BotaoLink to="/gratis" variante="secundario">
              Começar meus 3 dias grátis
            </BotaoLink>
          </div>
        ) : (
          <BotaoLink to="/app/perfil/assinatura">Ver minha assinatura</BotaoLink>
        )
      }
    />
  );
}
