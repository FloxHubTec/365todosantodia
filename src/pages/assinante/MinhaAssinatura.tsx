import { CircleHelp } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Card } from '@/components/ui/Card';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { CONDICOES, explicarCondicao } from '@/features/assinaturas/condicoes';
import { planos } from '@/mocks/dados';
import { formatarData } from '@/utils/formatacao';

/**
 * A65 Minha assinatura, versão do PROMPT 04: situação, plano, validade e número.
 * Contratar, renovar, trocar e cancelar chegam no PROMPT 08 (checkout demonstrativo).
 */
export function MinhaAssinatura() {
  const { sessao, assinatura, acesso } = useSessao();
  if (!acesso || !sessao?.assinante) return null;
  const condicao = CONDICOES[acesso.condicao];
  const plano = planos.find((p) => p.id === assinatura?.planoId);
  const precisaAgir = !acesso.acessoConteudo || ['proxima_do_vencimento', 'em_atraso'].includes(acesso.condicao);

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil" />} titulo="Minha assinatura" />
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-3">
          <SeloStatus tom={condicao.tom}>{condicao.titulo}</SeloStatus>
          <p>{explicarCondicao(acesso)}</p>
        </Card>

        <dl className="grid grid-cols-1 gap-3 rounded-grande border border-borda bg-card p-5">
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-texto-secundario">Número de assinante</dt>
            <dd className="font-semibold numeros-tabulares">{sessao.assinante.numeroPublico}</dd>
          </div>
          {plano && (
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-texto-secundario">Plano</dt>
              <dd className="font-semibold">{plano.nome}</dd>
            </div>
          )}
          {assinatura && (
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-texto-secundario">{acesso.diasParaVencer !== null && acesso.diasParaVencer <= 0 ? 'Venceu em' : 'Válida até'}</dt>
              <dd className="font-semibold numeros-tabulares">{formatarData(assinatura.vencimento)}</dd>
            </div>
          )}
          {assinatura?.reativadaEm && (
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-texto-secundario">Reativada em</dt>
              <dd className="font-semibold numeros-tabulares">{formatarData(assinatura.reativadaEm)}</dd>
            </div>
          )}
        </dl>
        <p className="text-apoio text-texto-secundario">Seu número de assinante é sempre o mesmo, mesmo que você renove, troque de plano ou volte depois de um tempo.</p>

        {precisaAgir && (
          <>
            <Alerta tom="informacao" titulo="Contratar ou renovar pelo aplicativo">
              Esta opção ainda não está disponível. Se precisar de ajuda com sua assinatura, fale com o suporte.
            </Alerta>
            <AvisoDemonstracao>Os planos e o pagamento demonstrativo chegam numa próxima etapa do projeto. Nenhuma cobrança é feita nesta versão.</AvisoDemonstracao>
          </>
        )}
        <BotaoLink to="/app/ajuda/assinatura" variante="secundario" icone={CircleHelp} larguraTotal>
          Ajuda com a assinatura
        </BotaoLink>
      </div>
    </>
  );
}
