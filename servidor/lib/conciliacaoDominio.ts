/**
 * Tradução das linhas de `conciliacao_registros` para o formato que o aplicativo usa.
 *
 * A tabela guarda o que o provedor informou por parcela, em colunas próprias
 * (`id_externo`, `parcela`, `valor_centavos`, `liquidacao_centavos`, `tarifa_centavos`,
 * `situacao_externa`, `divergencia`, `conciliado_em`). O aplicativo trabalha com dois
 * formatos de domínio: registro externo por parcela e ocorrência (estorno/chargeback).
 * Antes, a mesma linha crua era devolvida como se fosse os dois, sem casar com nada.
 *
 * O vínculo com o pagamento interno vem de `pagamentos_gateway` (id_externo → pagamento_id)
 * e o do assinante, de `pagamentos` (id → assinante_id). Nada é inventado: sem vínculo,
 * o registro externo usa o identificador do provedor e a ocorrência não é criada.
 */

export interface LinhaConciliacao {
  id: string;
  id_externo: string;
  parcela: unknown;
  valor_centavos: unknown;
  liquidacao_centavos: unknown;
  tarifa_centavos: unknown;
  situacao_externa: unknown;
  divergencia: unknown;
  conciliado_em: unknown;
}

export interface RegistroExternoDoServidor {
  id: string;
  pagamentoId: string;
  parcela: number;
  valorBrutoCentavos: number;
  tarifaCentavos: number;
  valorLiquidoCentavos: number;
  liquidacaoPrevista: string;
  liquidadoEm: string | null;
}

export interface OcorrenciaDoServidor {
  id: string;
  tipo: 'estorno' | 'chargeback';
  pagamentoId: string;
  assinanteId: string;
  valorCentavos: number;
  ocorridaEm: string;
  motivoReportado: string;
  situacao: 'registrado' | 'em_contestacao' | 'contestado' | 'encerrado';
  documentos: string[];
  resultado: string | null;
  idExterno: string | null;
}

const numero = (v: unknown): number => Number(v ?? 0);

/** Dia civil (AAAA-MM-DD) de um instante; a tabela não guarda data de liquidação própria. */
const dia = (v: unknown): string => String(v ?? '').slice(0, 10);

/**
 * Cada linha vira o registro externo da parcela.
 * `conciliado_em` é a data que temos do registro externo, por isso ela é a previsão;
 * só marcamos como liquidado quando o provedor informou um valor de liquidação.
 */
export function registrosExternosDe(linhas: LinhaConciliacao[], pagamentoPorExterno: Map<string, string>): RegistroExternoDoServidor[] {
  return linhas.map((r) => {
    const valor = numero(r.valor_centavos);
    const tarifa = numero(r.tarifa_centavos);
    const liquidado = r.liquidacao_centavos !== null && r.liquidacao_centavos !== undefined;
    const data = dia(r.conciliado_em);
    return {
      id: r.id,
      pagamentoId: pagamentoPorExterno.get(r.id_externo) ?? r.id_externo,
      parcela: numero(r.parcela),
      valorBrutoCentavos: valor,
      tarifaCentavos: tarifa,
      valorLiquidoCentavos: liquidado ? numero(r.liquidacao_centavos) : valor - tarifa,
      liquidacaoPrevista: data,
      liquidadoEm: liquidado ? data : null,
    };
  });
}

/**
 * Só estorno e chargeback são ocorrências. As demais situações do provedor
 * (recebido, confirmado) são registros financeiros normais, não ocorrências.
 * A linha precisa estar ligada a um pagamento e a um assinante conhecidos.
 */
export function ocorrenciasDe(
  linhas: LinhaConciliacao[],
  pagamentoPorExterno: Map<string, string>,
  assinantePorPagamento: Map<string, string>,
): OcorrenciaDoServidor[] {
  const lista: OcorrenciaDoServidor[] = [];
  for (const r of linhas) {
    const situacao = String(r.situacao_externa ?? '').toUpperCase();
    const tipo = situacao.includes('CHARGEBACK') ? 'chargeback' : situacao.includes('REFUND') || situacao.includes('ESTORNO') ? 'estorno' : null;
    if (!tipo) continue;
    const pagamentoId = pagamentoPorExterno.get(r.id_externo);
    const assinanteId = pagamentoId ? assinantePorPagamento.get(pagamentoId) : undefined;
    if (!pagamentoId || !assinanteId) continue;
    lista.push({
      id: r.id,
      tipo,
      pagamentoId,
      assinanteId,
      valorCentavos: numero(r.valor_centavos),
      ocorridaEm: String(r.conciliado_em ?? ''),
      motivoReportado: String(r.divergencia ?? r.situacao_externa ?? ''),
      situacao: situacao.includes('CONTEST') ? 'contestado' : tipo === 'chargeback' ? 'em_contestacao' : 'registrado',
      documentos: [],
      resultado: r.situacao_externa === null || r.situacao_externa === undefined ? null : String(r.situacao_externa),
      idExterno: r.id_externo,
    });
  }
  return lista;
}
