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
      acao={<BotaoLink to="/app/perfil/assinatura">Ver minha assinatura</BotaoLink>}
    />
  );
}
