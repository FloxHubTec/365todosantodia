/**
 * Registra cobranças e eventos externos para conciliação.
 * Nunca recalcula o histórico: cada parcela fica com o valor que o provedor informou.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';
import { converterReaisParaCentavos } from './asaas';

export interface RegistroExterno {
  idExterno: string;
  parcela: number;
  valorCentavos: number;
  liquidacaoCentavos: number | null;
  tarifaCentavos: number | null;
  situacaoExterna: string;
}

export async function registrarExternos(registros: RegistroExterno[]): Promise<{ inseridos: number; repetidos: number }> {
  const cliente = clienteServidor();
  let inseridos = 0;
  let repetidos = 0;
  for (const registro of registros) {
    const { data, error } = await cliente
      .from('conciliacao_registros')
      .upsert(
        {
          id_externo: registro.idExterno,
          parcela: registro.parcela,
          valor_centavos: registro.valorCentavos,
          liquidacao_centavos: registro.liquidacaoCentavos,
          tarifa_centavos: registro.tarifaCentavos,
          situacao_externa: registro.situacaoExterna,
        },
        { onConflict: 'id_externo,parcela', ignoreDuplicates: true },
      )
      .select('id')
      .maybeSingle();
    if (error) throw new ErroApi('INTERNO', 'Não foi possível registrar a conciliação.', { causa: error });
    if (data) inseridos++;
    else repetidos++;
  }
  return { inseridos, repetidos };
}

/**
 * Taxa real de um aviso de pagamento: valor cobrado menos o líquido informado pelo Asaas.
 * O split não entra na conta, porque o Asaas o calcula depois do líquido.
 * Só o recebimento marca a parcela como liquidada; a confirmação já traz a taxa.
 */
export function taxaDoPagamento(
  idExterno: string,
  evento: string,
  pagamento: { value?: number; netValue?: number; status?: string; installmentNumber?: number | null } | undefined,
): RegistroExterno | null {
  if (evento !== 'PAYMENT_CONFIRMED' && evento !== 'PAYMENT_RECEIVED') return null;
  const valor = converterReaisParaCentavos(pagamento?.value);
  const liquido = converterReaisParaCentavos(pagamento?.netValue);
  if (valor === null || liquido === null || liquido > valor) return null;
  return {
    idExterno,
    parcela: pagamento?.installmentNumber ?? 1,
    valorCentavos: valor,
    liquidacaoCentavos: evento === 'PAYMENT_RECEIVED' ? liquido : null,
    tarifaCentavos: valor - liquido,
    situacaoExterna: pagamento?.status ?? evento,
  };
}

/** Guarda a taxa da parcela. O recebimento atualiza; a confirmação atrasada não desfaz o recebimento. */
export async function registrarTaxaDoPagamento(registro: RegistroExterno): Promise<void> {
  if (registro.liquidacaoCentavos === null) {
    await registrarExternos([registro]);
    return;
  }
  const { error } = await clienteServidor()
    .from('conciliacao_registros')
    .upsert(
      {
        id_externo: registro.idExterno,
        parcela: registro.parcela,
        valor_centavos: registro.valorCentavos,
        liquidacao_centavos: registro.liquidacaoCentavos,
        tarifa_centavos: registro.tarifaCentavos,
        situacao_externa: registro.situacaoExterna,
        conciliado_em: new Date().toISOString(),
      },
      { onConflict: 'id_externo,parcela' },
    );
  if (error) throw new ErroApi('INTERNO', 'Não foi possível registrar a taxa do pagamento.', { causa: error });
}

/** Compara o valor interno com o externo por parcela e aponta divergência. */
export async function conciliar(): Promise<{ conferidos: number; divergencias: number }> {
  const cliente = clienteServidor();
  const { data: externos, error } = await cliente.from('conciliacao_registros').select('*');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a conciliação.', { causa: error });

  // Parcelas do mesmo cartão somam até o total da venda; no PIX o valor precisa ser igual.
  const somaPorExterno = new Map<string, number>();
  for (const e of externos ?? []) somaPorExterno.set(e.id_externo, (somaPorExterno.get(e.id_externo) ?? 0) + Number(e.valor_centavos));

  let divergencias = 0;
  for (const externo of externos ?? []) {
    const { data: interno } = await cliente
      .from('pagamentos_gateway')
      .select('valor_centavos, metodo')
      .eq('id_externo', externo.id_externo)
      .maybeSingle();
    const soma = somaPorExterno.get(externo.id_externo) ?? 0;
    const divergente = !interno || (interno.metodo === 'cartao' ? soma > Number(interno.valor_centavos) : soma !== Number(interno.valor_centavos));
    if (divergente) divergencias++;
    await cliente
      .from('conciliacao_registros')
      .update({ divergencia: divergente ? 'valor ou pagamento não encontrado' : null })
      .eq('id', externo.id);
  }

  await registrarEvento({
    categoria: 'financeiro',
    acao: 'conciliacao_executada',
    ator: { id: '', nome: 'servidor', perfil: 'sistema' },
    detalhe: 'Conciliação por parcela concluída.',
    dados: { conferidos: (externos ?? []).length, divergencias },
  });
  return { conferidos: (externos ?? []).length, divergencias };
}
