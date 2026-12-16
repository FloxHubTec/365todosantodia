/**
 * Teste de conexão das integrações.
 *
 * Usa a credencial em vigor (cofre ou ambiente), chama só um endereço de leitura
 * do provedor e devolve uma frase curta. O corpo da resposta do provedor nunca é
 * lido, guardado ou mostrado, para não expor dados da conta.
 */
import { servicoDoCatalogo } from './catalogoIntegracoes';
import { valoresEfetivos } from './cofre';
import { ErroApi } from './erros';

export interface ResultadoTesteIntegracao {
  ok: boolean;
  mensagem: string;
}

type Resposta = 'ok' | 'recusado' | 'sem_rede';

const TEMPO_LIMITE_MS = 10_000;

async function consultar(url: string, cabecalhos: Record<string, string>): Promise<Resposta> {
  try {
    const resposta = await fetch(url, {
      method: 'GET',
      headers: cabecalhos,
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
    await resposta.body?.cancel().catch(() => undefined);
    return resposta.ok ? 'ok' : 'recusado';
  } catch {
    return 'sem_rede';
  }
}

function explicar(resultado: Resposta, servico: string): ResultadoTesteIntegracao {
  if (resultado === 'ok') return { ok: true, mensagem: `Conexão com ${servico} confirmada.` };
  if (resultado === 'recusado') return { ok: false, mensagem: `${servico} recusou a conexão. Confira a credencial e o ambiente configurado.` };
  return { ok: false, mensagem: `Não foi possível falar com ${servico} agora. Confira a rede do servidor e tente de novo.` };
}

export async function testarConexao(servico: string): Promise<ResultadoTesteIntegracao> {
  const definicao = servicoDoCatalogo(servico);
  if (!definicao) throw new ErroApi('DADOS_INVALIDOS', 'Serviço de integração desconhecido.');

  switch (definicao.teste) {
    case 'asaas': {
      const valores = await valoresEfetivos('asaas', ['base_url', 'api_key']);
      if (!valores.api_key) return { ok: false, mensagem: 'A chave de API do Asaas não está configurada.' };
      const base = (valores.base_url ?? 'https://api-sandbox.asaas.com/v3').replace(/\/+$/, '');
      return explicar(await consultar(`${base}/finance/balance`, { access_token: valores.api_key }), 'o Asaas');
    }
    case 'resend': {
      const valores = await valoresEfetivos('email', ['api_key']);
      if (!valores.api_key) return { ok: false, mensagem: 'A chave de API do Resend não está configurada.' };
      return explicar(await consultar('https://api.resend.com/domains', { Authorization: `Bearer ${valores.api_key}` }), 'o Resend');
    }
    case 'meta': {
      const valores = await valoresEfetivos('whatsapp', ['access_token', 'phone_number_id', 'api_version']);
      if (!valores.access_token || !valores.phone_number_id) {
        return { ok: false, mensagem: 'O token de acesso e o identificador do número precisam estar configurados.' };
      }
      const versao = valores.api_version ?? 'v21.0';
      const url = `https://graph.facebook.com/${encodeURIComponent(versao)}/${encodeURIComponent(valores.phone_number_id)}?fields=display_phone_number,verified_name`;
      return explicar(await consultar(url, { Authorization: `Bearer ${valores.access_token}` }), 'o WhatsApp');
    }
    default:
      return { ok: false, mensagem: 'Este serviço ainda não tem teste de conexão automático.' };
  }
}
