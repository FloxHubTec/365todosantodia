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

export interface DadosDoPagador {
  nome: string;
  cpfCnpj: string;
  email: string | null;
}

/** Nome, documento e e-mail do próprio assinante, conferidos no servidor. */
export async function dadosDoPagador(assinanteId: string): Promise<DadosDoPagador> {
  const cliente = clienteServidor();
  const { data: assinante, error } = await cliente
    .from('assinantes')
    .select('nome, cpf_cnpj, usuario_id')
    .eq('id', assinanteId)
    .maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar seus dados.', { causa: error });
  const documento = (assinante?.cpf_cnpj as string | null | undefined) ?? '';
  if (!documento) throw new ErroApi('DADOS_INVALIDOS', 'Informe seu CPF ou CNPJ em Meus dados antes de pagar.');
  if (!validarCpfCnpj(documento)) throw new ErroApi('DADOS_INVALIDOS', 'O CPF ou CNPJ do seu perfil não é válido. Corrija em Meus dados.');

  const { data: usuario } = await cliente.from('usuarios').select('email').eq('id', assinante?.usuario_id as string).maybeSingle();
  return {
    nome: (assinante?.nome as string | undefined) ?? 'Assinante',
    cpfCnpj: documento,
    email: (usuario?.email as string | undefined) ?? null,
  };
}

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

  const pagador = await dadosDoPagador(assinanteId);
  const idExterno = await resolverCliente(pagador);
  const { error: erroSalvar } = await cliente
    .from('clientes_gateway')
    .upsert({ assinante_id: assinanteId, provedor: 'asaas', id_externo: idExterno }, { onConflict: 'assinante_id,provedor' });
  if (erroSalvar) throw new ErroApi('INTERNO', 'Não foi possível guardar o cliente do pagamento.', { causa: erroSalvar });
  return idExterno;
}

/**
 * Carteira que recebe a parte fixa do split: a cadastrada na beneficiária FloxHub.
 * O valor da credencial foi removido; a fonte é o cadastro, que o Master mantém.
 * Carteira ainda pendente devolve null, e o split não é enviado.
 */
export async function carteiraDaFloxhub(): Promise<string | null> {
  const { data, error } = await clienteServidor().from('beneficiarios').select('wallet_id').eq('id', 'floxhub').maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a carteira da FloxHub.', { causa: error });
  const carteira = ((data?.wallet_id as string | null | undefined) ?? '').trim();
  return carteira && !carteira.toLowerCase().startsWith('pendente') ? carteira : null;
}
