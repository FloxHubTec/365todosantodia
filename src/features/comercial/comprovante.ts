import { SITUACAO_PAGAMENTO } from '@/features/assinaturas/situacao';
import { textoDuracao } from '@/services/comercial';
import type { Pagamento, Sessao } from '@/types';
import { formatarDataHora, formatarMoeda } from '@/utils/formatacao';
import { textoFormaPagamento } from './Comercial';

/** Texto do comprovante demonstrativo. Sem validade financeira e sem ser nota fiscal (seção 32). */
export function gerarComprovante(p: Pagamento, sessao: Sessao): string {
  return [
    '365 Todo Santo Dia',
    'COMPROVANTE DEMONSTRATIVO DE PAGAMENTO',
    'Documento sem validade financeira. Não é nota fiscal.',
    '',
    `Assinante: ${sessao.usuario.nome}`,
    `Número de assinante: ${sessao.assinante?.numeroPublico ?? ''}`,
    `Identificação da transação: ${p.codigo}`,
    `Plano: ${p.condicoes.planoNome}, ${textoDuracao(p.condicoes.meses)}`,
    `Valor: ${formatarMoeda(p.valorCentavos)}`,
    `Data: ${formatarDataHora(p.confirmadoEm ?? p.criadoEm)}`,
    `Forma de pagamento: ${textoFormaPagamento(p.metodo, p.parcelas, p.valorCentavos)}`,
    `Situação: ${SITUACAO_PAGAMENTO[p.situacao].texto}`,
    '',
    `Gerado neste aparelho em ${formatarDataHora(new Date())}.`,
  ].join('\n');
}
