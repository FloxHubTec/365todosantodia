import type { TomStatus } from '@/components/ui/SeloStatus';
import type { CondicaoAcesso, SituacaoAcesso } from '@/services/acessoAssinatura';

/** Textos de cada condição de acesso, fonte única para avisos e para Minha assinatura. */
export const CONDICOES: Record<CondicaoAcesso, { titulo: string; tom: TomStatus }> = {
  sem_assinatura: { titulo: 'Você ainda não tem uma assinatura', tom: 'informacao' },
  periodo_gratis: { titulo: 'Você está nos seus 3 dias grátis', tom: 'informacao' },
  periodo_gratis_encerrado: { titulo: 'Seus 3 dias grátis terminaram', tom: 'informacao' },
  aguardando_pagamento: { titulo: 'Sua assinatura aguarda o pagamento', tom: 'informacao' },
  ativa: { titulo: 'Sua assinatura está ativa', tom: 'sucesso' },
  proxima_do_vencimento: { titulo: 'Sua assinatura vence em breve', tom: 'atencao' },
  em_atraso: { titulo: 'O pagamento da sua assinatura está em atraso', tom: 'atencao' },
  cancelada_com_acesso: { titulo: 'Sua assinatura foi cancelada', tom: 'atencao' },
  expirada: { titulo: 'Sua assinatura venceu', tom: 'erro' },
  cancelada: { titulo: 'Sua assinatura foi cancelada', tom: 'neutro' },
  suspensa: { titulo: 'Sua assinatura está suspensa', tom: 'erro' },
};

const diasTexto = (d: number) => (d === 1 ? '1 dia' : `${d} dias`);

/** Explicação curta, sem linguagem de cobrança agressiva (RN-02.10). */
export function explicarCondicao(s: SituacaoAcesso): string {
  switch (s.condicao) {
    case 'sem_assinatura':
      return 'Sua conta está criada. Com uma assinatura, você tem acesso aos áudios, às jornadas e a todos os conteúdos.';
    case 'periodo_gratis':
      return `${(s.diasParaVencer ?? 0) <= 1 ? 'Hoje é o último dia.' : `Faltam ${diasTexto(s.diasParaVencer ?? 0)}, contando com hoje.`} Com um plano, você abre todos os áudios, as jornadas e os e-books.`;
    case 'periodo_gratis_encerrado':
      return 'Que bom que você conheceu o 365. Para continuar, escolha um plano. Sua conta e seu diário continuam guardados.';
    case 'aguardando_pagamento':
      return 'Assim que o pagamento for confirmado, os conteúdos ficam disponíveis.';
    case 'ativa':
      return 'Você tem acesso a todos os conteúdos do seu plano.';
    case 'proxima_do_vencimento':
      return `Ela vence em ${diasTexto(s.diasParaVencer ?? 0)}. Renove para continuar com acesso aos conteúdos.`;
    case 'em_atraso':
      return 'Você continua com acesso por enquanto. Regularize o pagamento para não perder o acesso aos conteúdos.';
    case 'cancelada_com_acesso':
      return `Você continua com acesso até o fim do período já pago, daqui a ${diasTexto(s.diasParaVencer ?? 0)}.`;
    case 'expirada':
      return 'Para voltar a ouvir os áudios e abrir os conteúdos, renove sua assinatura. Seus dados, seu diário e seu número de assinante continuam guardados.';
    case 'cancelada':
      return 'Para voltar a ter acesso aos conteúdos, faça uma nova assinatura. Seus dados, seu diário e seu número de assinante continuam guardados.';
    case 'suspensa':
      return 'Fale com a Ajuda com o aplicativo para entender o que aconteceu.';
  }
}
