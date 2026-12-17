/**
 * Cliente do assinante no provedor de pagamento.
 *
 * O CPF/CNPJ é lido do cadastro no servidor, nunca do navegador, e o id do
 * cliente (`cus_...`) fica guardado para reutilizar nas próximas cobranças.
 */
import { resolverCliente } from './asaas';
import { clienteServidor } from './clienteServidor';
import { validarCpfCnpj } from './documento';
import { ErroApi } from './erros';

export async function clienteAsaasDoAssinante(assinanteId: string): Promise<string> {
  const cliente = clienteServidor();
  const { data: guardado, error: erroCache } = await cliente
    .from('clientes_gateway')
    .select('id_externo')
    .eq('assinante_id', assinanteId)
    .eq('provedor', 'asaas')
    .maybeSingle();
  if (erroCache) throw new ErroApi('INTERNO', 'Não foi possível consultar o cliente do pagamento.', { causa: erroCache });
  if (guardado?.id_externo) return guardado.id_externo as string;

  const { data: assinante, error: erroAssinante } = await cliente
    .from('assinantes')
    .select('nome, cpf_cnpj, usuario_id')
    .eq('id', assinanteId)
    .maybeSingle();
  if (erroAssinante) throw new ErroApi('INTERNO', 'Não foi possível consultar seus dados.', { causa: erroAssinante });
  const documento = (assinante?.cpf_cnpj as string | null | undefined) ?? '';
  if (!documento) throw new ErroApi('DADOS_INVALIDOS', 'Informe seu CPF ou CNPJ em Meus dados antes de pagar.');
  if (!validarCpfCnpj(documento)) throw new ErroApi('DADOS_INVALIDOS', 'O CPF ou CNPJ do seu perfil não é válido. Corrija em Meus dados.');

  const { data: usuario } = await cliente.from('usuarios').select('email').eq('id', assinante?.usuario_id as string).maybeSingle();
  const idExterno = await resolverCliente({
    cpfCnpj: documento,
    nome: (assinante?.nome as string | undefined) ?? 'Assinante',
    email: (usuario?.email as string | undefined) ?? null,
  });
  const { error: erroSalvar } = await cliente
    .from('clientes_gateway')
    .upsert({ assinante_id: assinanteId, provedor: 'asaas', id_externo: idExterno }, { onConflict: 'assinante_id,provedor' });
  if (erroSalvar) throw new ErroApi('INTERNO', 'Não foi possível guardar o cliente do pagamento.', { causa: erroSalvar });
  return idExterno;
}
