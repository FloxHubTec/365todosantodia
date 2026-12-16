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

/** Compara o valor interno com o externo por parcela e aponta divergência. */
export async function conciliar(): Promise<{ conferidos: number; divergencias: number }> {
  const cliente = clienteServidor();
  const { data: externos, error } = await cliente.from('conciliacao_registros').select('*');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a conciliação.', { causa: error });

  let divergencias = 0;
  for (const externo of externos ?? []) {
    const { data: interno } = await cliente
      .from('pagamentos_gateway')
      .select('valor_centavos')
      .eq('id_externo', externo.id_externo)
      .maybeSingle();
    const valorExterno = converterReaisParaCentavos(externo.valor_centavos as unknown);
    const divergente = !interno || valorExterno === null || Number(interno.valor_centavos) !== valorExterno;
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
