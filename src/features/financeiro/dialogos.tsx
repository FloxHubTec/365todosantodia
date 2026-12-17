/**
 * Diálogos das ações financeiras (PROMPT 12, seções 13, 14 e 19). Toda ação pede justificativa
 * e mostra o efeito antes de confirmar. O reembolso aprovado é executado no provedor de
 * pagamento; ajustes e pedidos registrados pela equipe continuam sem efeito imediato.
 */
import { useState } from 'react';
import { Alerta } from '@/components/ui/Alerta';
import { Campo } from '@/components/ui/Campo';
import { GrupoOpcoes } from '@/components/ui/Escolhas';
import { useOperador } from '@/features/administracao/comum';
import { decidirReembolso, registrarAjuste, solicitarReembolsoEquipe } from '@/services/financeiro';
import type { Centavos, Pagamento } from '@/types';
import { formatarMoeda } from '@/utils/formatacao';
import { centavosDoTexto, DialogoJustificativa, textoDeCentavos } from './comum';

const SEM_EFEITO_REAL = 'Registro em simulação. Nenhum valor é devolvido, cobrado ou transferido, e nada é enviado à pessoa.';

export function DialogoDecisaoReembolso({ pagamento, elegivelCentavos, aoFechar, aoConcluir }: { pagamento: Pagamento; elegivelCentavos: Centavos; aoFechar: () => void; aoConcluir: () => void }) {
  const operador = useOperador();
  const pedido = pagamento.reembolso;
  const sugerido = Math.min(pedido?.valorSolicitadoCentavos ?? elegivelCentavos, elegivelCentavos);
  const [decisao, setDecisao] = useState<'integral' | 'parcial' | 'recusar'>('integral');
  const [valor, setValor] = useState(textoDeCentavos(sugerido));
  const centavos = decisao === 'integral' ? elegivelCentavos : decisao === 'parcial' ? centavosDoTexto(valor) : null;
  const valorInvalido = decisao === 'parcial' && (centavos === null || centavos <= 0 || centavos > elegivelCentavos);

  return (
    <DialogoJustificativa
      titulo="Decidir pedido de reembolso"
      descricao={`Cobrança ${pagamento.codigo}: ${formatarMoeda(pagamento.valorCentavos)} pagos. Elegível para reembolso: ${formatarMoeda(elegivelCentavos)}.`}
      textoConfirmar={decisao === 'recusar' ? 'Recusar pedido' : 'Aprovar reembolso'}
      critico={decisao === 'recusar'}
      invalido={valorInvalido}
      aoFechar={aoFechar}
      aoConfirmar={async (justificativa) => {
        await decidirReembolso(operador, pagamento.id, { aprovar: decisao !== 'recusar', valorCentavos: centavos, justificativa });
        aoConcluir();
      }}
      aviso={
        <Alerta tom="atencao" titulo="Antes de confirmar">
          A aprovação executa o estorno no provedor de pagamento: o valor é devolvido de verdade. Se o pagamento estornado for o que sustenta a assinatura atual, ela é cancelada.
        </Alerta>
      }
    >
      {pedido && (
        <p className="text-admin-corpo text-texto-secundario">
          Motivo informado: {pedido.motivo || 'não informado'}.{pedido.valorSolicitadoCentavos ? ` Valor pedido: ${formatarMoeda(pedido.valorSolicitadoCentavos)}.` : ''}
        </p>
      )}
      <GrupoOpcoes
        legenda="Decisão"
        nome="decisao-reembolso"
        tamanho="admin"
        valor={decisao}
        aoMudar={(v) => setDecisao(v as typeof decisao)}
        opcoes={[
          { valor: 'integral', texto: `Aprovar o valor elegível (${formatarMoeda(elegivelCentavos)})` },
          { valor: 'parcial', texto: 'Aprovar valor parcial' },
          { valor: 'recusar', texto: 'Recusar o pedido' },
        ]}
      />
      {decisao === 'parcial' && <Campo tamanho="admin" rotulo="Valor aprovado (R$)" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} obrigatorio erro={valorInvalido ? `Informe um valor entre R$ 0,01 e ${formatarMoeda(elegivelCentavos)}.` : undefined} />}
    </DialogoJustificativa>
  );
}

export function DialogoPedidoReembolso({ pagamento, elegivelCentavos, aoFechar, aoConcluir }: { pagamento: Pagamento; elegivelCentavos: Centavos; aoFechar: () => void; aoConcluir: () => void }) {
  const operador = useOperador();
  const [valor, setValor] = useState(textoDeCentavos(elegivelCentavos));
  const centavos = centavosDoTexto(valor);
  const invalido = centavos === null || centavos <= 0 || centavos > elegivelCentavos;
  return (
    <DialogoJustificativa
      titulo="Registrar pedido de reembolso"
      descricao={`Para quando a pessoa pede pelo atendimento. Cobrança ${pagamento.codigo}, elegível até ${formatarMoeda(elegivelCentavos)}. O pedido entra em análise; a decisão é outra etapa.`}
      rotulo="Motivo do pedido"
      textoConfirmar="Registrar pedido"
      invalido={invalido}
      aoFechar={aoFechar}
      aoConfirmar={async (motivo) => {
        await solicitarReembolsoEquipe(operador, pagamento.id, centavos ?? 0, motivo);
        aoConcluir();
      }}
      aviso={<Alerta tom="informacao" titulo="Sem efeito imediato">{SEM_EFEITO_REAL}</Alerta>}
    >
      <Campo tamanho="admin" rotulo="Valor pedido (R$)" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} obrigatorio erro={invalido ? `Informe um valor entre R$ 0,01 e ${formatarMoeda(elegivelCentavos)}.` : undefined} />
    </DialogoJustificativa>
  );
}

export function DialogoAjuste({ vendaId, aoFechar, aoConcluir }: { vendaId: string; aoFechar: () => void; aoConcluir: () => void }) {
  const operador = useOperador();
  const [sentido, setSentido] = useState<'credito' | 'debito'>('debito');
  const [valor, setValor] = useState('');
  const centavos = centavosDoTexto(valor);
  const invalido = centavos === null || centavos <= 0;
  return (
    <DialogoJustificativa
      titulo="Registrar ajuste financeiro"
      descricao="O ajuste é um registro novo, ao lado do original, que nunca é editado. Ele entra no líquido da venda e na conciliação."
      rotulo="Motivo do ajuste"
      textoConfirmar="Registrar ajuste"
      invalido={invalido}
      aoFechar={aoFechar}
      aoConfirmar={async (motivo) => {
        await registrarAjuste(operador, { vendaId, valorCentavos: centavos ?? 0, sentido, motivo });
        aoConcluir();
      }}
      aviso={<Alerta tom="atencao" titulo="Ajuste não se desfaz">Para corrigir um ajuste, registre outro no sentido contrário, com o motivo.</Alerta>}
    >
      <GrupoOpcoes
        legenda="Sentido"
        nome="sentido-ajuste"
        tamanho="admin"
        valor={sentido}
        aoMudar={(v) => setSentido(v as typeof sentido)}
        opcoes={[
          { valor: 'debito', texto: 'Débito (reduz o líquido)' },
          { valor: 'credito', texto: 'Crédito (aumenta o líquido)' },
        ]}
      />
      <Campo tamanho="admin" rotulo="Valor (R$)" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} obrigatorio erro={valor && invalido ? 'Informe um valor positivo, por exemplo 2,50.' : undefined} />
    </DialogoJustificativa>
  );
}
