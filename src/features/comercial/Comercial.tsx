/**
 * Peças comuns de planos, checkout e pagamentos (PROMPT 08). Textos de cobrança, forma de
 * pagamento e renovação saem daqui para que nenhuma tela explique o mesmo de outro jeito.
 */
import { ArrowLeft } from 'lucide-react';
import { BotaoLink } from '@/components/ui/Botao';
import { Card } from '@/components/ui/Card';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { textoDuracao, textoParcelas } from '@/services/comercial';
import { RENOVACAO_AUTOMATICA_DISPONIVEL } from '@/config/comercial';
import type { Centavos, CobrancaPlano, CondicoesContratadas, MetodoPagamento, Plano } from '@/types';
import { formatarMoeda } from '@/utils/formatacao';

/** Como o plano é cobrado, sem confundir parcelamento com renovação (seção 18). */
export function textoCobranca(p: Pick<Plano, 'cobranca' | 'meses' | 'parcelasMaximas'>): string {
  if (p.cobranca === 'recorrente' && !RENOVACAO_AUTOMATICA_DISPONIVEL) return `Pagamento para ${textoDuracao(p.meses)}. Não renova sozinho.`;
  if (p.cobranca === 'recorrente') return `Cobrança ${p.meses === 1 ? 'mensal' : `a cada ${textoDuracao(p.meses)}`}. Só renova sozinha se você ligar a renovação automática.`;
  const parcelado = p.parcelasMaximas > 1 ? `, à vista no PIX ou em até ${p.parcelasMaximas} parcelas no cartão` : '';
  return `Pagamento único para ${textoDuracao(p.meses)}${parcelado}. Não é uma mensalidade e não renova sozinho.`;
}

export function textoFormaPagamento(metodo: MetodoPagamento, parcelas: number, total: Centavos): string {
  if (metodo === 'pix') return `PIX, à vista, ${formatarMoeda(total)}`;
  return `Cartão de crédito, ${textoParcelas(total, parcelas, formatarMoeda)}`;
}

export function textoRenovacao(cobranca: CobrancaPlano, ligada: boolean): string {
  if (ligada) return 'Renova sozinha todo mês. Você pode desligar quando quiser.';
  if (cobranca === 'unica' || !RENOVACAO_AUTOMATICA_DISPONIVEL) return 'Não renova sozinha. Perto do vencimento, você decide se quer renovar.';
  return 'Renovação automática desligada.';
}

/** Valores do plano em linguagem simples: total, duração e, só para comparar, o equivalente por mês. */
export function ValoresPlano({ plano }: { plano: Plano }) {
  const porMes = Math.round(plano.precoCentavos / plano.meses);
  return (
    <div className="flex flex-col gap-1">
      <p>
        <span className="font-titulo text-titulo-destaque font-semibold numeros-tabulares">{formatarMoeda(plano.precoCentavos)}</span>{' '}
        <span className="text-texto-secundario">{plano.cobranca === 'recorrente' ? (plano.meses === 1 ? 'por mês' : `a cada ${textoDuracao(plano.meses)}`) : `por ${textoDuracao(plano.meses)}`}</span>
      </p>
      {plano.meses > 1 && <p className="text-apoio text-texto-secundario numeros-tabulares">Equivale a {formatarMoeda(porMes)} por mês. Valor só para comparar.</p>}
      {plano.parcelasMaximas > 1 && <p className="text-apoio numeros-tabulares">No cartão: até {textoParcelas(plano.precoCentavos, plano.parcelasMaximas, formatarMoeda)}.</p>}
    </div>
  );
}

export function ListaBeneficios({ beneficios, rotulo = 'Benefícios incluídos' }: { beneficios: string[]; rotulo?: string }) {
  return (
    <ul aria-label={rotulo} className="flex list-disc flex-col gap-1.5 pl-6 marker:text-destaque">
      {beneficios.map((b) => (
        <li key={b}>{b}</li>
      ))}
    </ul>
  );
}

/** Resumo do que foi contratado, guardado no momento da contratação (RN-02.11). */
export function resumoCondicoes(c: CondicoesContratadas) {
  return [
    { rotulo: 'Plano', valor: c.planoNome },
    { rotulo: 'Duração', valor: textoDuracao(c.meses) },
    { rotulo: 'Valor contratado', valor: formatarMoeda(c.valorCentavos) },
    { rotulo: 'Forma de pagamento', valor: textoFormaPagamento(c.metodo, c.parcelas, c.valorCentavos) },
  ];
}

/**
 * Imagem ilustrativa no lugar do QR Code. Não segue o padrão de QR Code e não pode ser lida
 * por aplicativo de banco: na Fase 1 nenhuma cobrança real existe (seção 21).
 */
export function QrIlustrativo({ semente }: { semente: string }) {
  const n = 21;
  let h = 0;
  for (const ch of semente) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const celulas: Array<[number, number]> = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      h = (h * 1103515245 + 12345) >>> 0;
      const canto = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
      if (!canto && (h >>> 16) % 3 === 0) celulas.push([x, y]);
    }
  const moldura = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} className="fill-texto" />
      <rect x={x + 1} y={y + 1} width={5} height={5} className="fill-card" />
      <rect x={x + 2} y={y + 2} width={3} height={3} className="fill-texto" />
    </g>
  );
  return (
    <figure className="flex flex-col items-center gap-3">
      <div className="rounded-medio border border-borda bg-card p-3">
        <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="h-48 w-48" role="img" aria-label="Imagem ilustrativa de QR Code. Não serve para pagar.">
          <rect x={-1} y={-1} width={n + 2} height={n + 2} className="fill-card" />
          {moldura(0, 0)}
          {moldura(n - 7, 0)}
          {moldura(0, n - 7)}
          {celulas.map(([x, y]) => (
            <rect key={`${x}.${y}`} x={x} y={y} width={1} height={1} className="fill-texto" />
          ))}
        </svg>
      </div>
      <figcaption>
        <SeloStatus tom="neutro">Demonstração: não serve para pagar</SeloStatus>
      </figcaption>
    </figure>
  );
}

/** Contas da equipe usam o app sem assinatura comercial (RN-02.10): não contratam nem pagam. */
export function SemContratacaoNaEquipe() {
  return (
    <Card className="flex flex-col gap-3">
      <SeloStatus tom="informacao">Acesso da equipe</SeloStatus>
      <p>Sua conta usa o aplicativo com acesso da equipe. Planos, pagamentos e comprovantes não se aplicam a ela, e nenhuma cobrança é feita.</p>
      <BotaoLink to="/app/perfil" variante="secundario" icone={ArrowLeft}>
        Voltar para Meu Perfil
      </BotaoLink>
    </Card>
  );
}
