import { Link } from 'react-router';
import { BotaoLink } from '@/components/ui/Botao';
import { Alerta } from '@/components/ui/Alerta';
import { useSessao } from '@/contexts/SessaoContext';
import { CONDICOES, explicarCondicao } from './condicoes';

/** Aviso discreto na tela Hoje quando a assinatura pede atenção ou acabou de voltar. */
export function AvisoAssinatura() {
  const { acesso } = useSessao();
  if (!acesso) return null;
  const link = (
    <Link to="/app/perfil/assinatura" className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
      Ver minha assinatura
    </Link>
  );
  if (acesso.condicao === 'periodo_gratis') {
    return (
      <Alerta
        tom="informacao"
        titulo={CONDICOES.periodo_gratis.titulo}
        acao={
          <BotaoLink to="/app/planos" tamanho="compacto">
            Quero contratar
          </BotaoLink>
        }
        className="mb-6"
      >
        {explicarCondicao(acesso)}
      </Alerta>
    );
  }
  if (['proxima_do_vencimento', 'em_atraso', 'cancelada_com_acesso'].includes(acesso.condicao)) {
    return (
      <Alerta tom="atencao" titulo={CONDICOES[acesso.condicao].titulo} acao={link} className="mb-6">
        {explicarCondicao(acesso)}
      </Alerta>
    );
  }
  if (acesso.condicao === 'ativa' && acesso.reativada) {
    return (
      <Alerta tom="sucesso" titulo="Que bom ter você de volta" className="mb-6">
        Sua assinatura foi reativada. Seu número, seu diário e seu histórico continuam os mesmos.
      </Alerta>
    );
  }
  return null;
}
