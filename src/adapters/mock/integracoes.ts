/**
 * Integrações simuladas: nada sai do aparelho e nenhum segredo real é guardado.
 * A gravação fica só na memória da sessão, com a mesma dica curta do servidor.
 */
import type { IntegracaoCredenciais } from '@/types';
import type { IntegracoesRepository } from '../contratos';
import { esperar } from './latencia';

interface Guardada {
  dica: string | null;
  atualizadoEm: string;
  atualizadoPor: string;
}

const guardadas = new Map<string, Guardada>();

const CATALOGO: Array<Omit<IntegracaoCredenciais, 'campos'> & { campos: Array<Omit<IntegracaoCredenciais['campos'][number], 'origem' | 'dica' | 'atualizadoEm' | 'atualizadoPor'>> }> = [
  {
    chave: 'asaas',
    nome: 'Asaas',
    finalidade: 'Cobranças PIX e cartão, recorrência, split e saques.',
    teste: true,
    campos: [
      { campo: 'base_url', rotulo: 'Ambiente da API', obrigatorio: false, ajuda: 'Sandbox e Produção têm contas e chaves próprias. Use a chave do mesmo ambiente.', opcoes: [{ valor: 'https://api-sandbox.asaas.com/v3', rotulo: 'Sandbox (testes)' }, { valor: 'https://api.asaas.com/v3', rotulo: 'Produção' }], valorAtual: 'https://api-sandbox.asaas.com/v3' },
      { campo: 'api_key', rotulo: 'Chave de API', obrigatorio: true, dicaModo: 'inicio' as const, ajuda: 'Use a chave do ambiente escolhido acima.' },
      { campo: 'webhook_token', rotulo: 'Token do webhook', obrigatorio: false, ajuda: 'Token combinado no painel do Asaas.' },
      { campo: 'split_fixo_centavos', rotulo: 'Valor fixo do split (centavos)', obrigatorio: false, ajuda: 'Valor inteiro em centavos.' },
    ],
  },
  {
    chave: 'mercado_pago',
    nome: 'Mercado Pago',
    finalidade: 'Alternativa de provedor de pagamento em avaliação.',
    teste: false,
    campos: [
      { campo: 'access_token', rotulo: 'Token de acesso', obrigatorio: false, ajuda: null },
      { campo: 'public_key', rotulo: 'Chave pública', obrigatorio: false, ajuda: null },
    ],
  },
  {
    chave: 'email',
    nome: 'E-mail',
    finalidade: 'Recuperação de senha, recibos e comunicações via Resend.',
    teste: true,
    campos: [
      { campo: 'api_key', rotulo: 'Chave de API do Resend', obrigatorio: true, ajuda: null },
      { campo: 'remetente', rotulo: 'Remetente', obrigatorio: true, ajuda: 'Com domínio autenticado.' },
    ],
  },
  {
    chave: 'whatsapp',
    nome: 'WhatsApp',
    finalidade: 'Avisos e relacionamento pelo número oficial da Meta.',
    teste: true,
    campos: [
      { campo: 'access_token', rotulo: 'Token de acesso', obrigatorio: true, ajuda: null },
      { campo: 'phone_number_id', rotulo: 'Identificador do número', obrigatorio: true, ajuda: null },
      { campo: 'waba_id', rotulo: 'Identificador da conta comercial (WABA)', obrigatorio: true, ajuda: 'Conta do WhatsApp Business que reúne os modelos aprovados.' },
      { campo: 'app_secret', rotulo: 'Segredo do aplicativo', obrigatorio: false, ajuda: 'Usado para conferir a assinatura dos avisos do webhook.' },
      { campo: 'webhook_verify_token', rotulo: 'Token de verificação do webhook', obrigatorio: false, ajuda: null },
      { campo: 'api_version', rotulo: 'Versão da API', obrigatorio: false, ajuda: 'Por exemplo v21.0.' },
    ],
  },
  {
    chave: 'webhooks',
    nome: 'Webhooks',
    finalidade: 'Assinatura e reprocessamento dos avisos recebidos.',
    teste: false,
    campos: [{ campo: 'segredo', rotulo: 'Segredo de assinatura', obrigatorio: false, ajuda: null }],
  },
  {
    chave: 'push',
    nome: 'Notificações push',
    finalidade: 'Avisos no aparelho com permissão da pessoa.',
    teste: false,
    campos: [
      { campo: 'chave_publica', rotulo: 'Chave pública', obrigatorio: false, ajuda: null },
      { campo: 'chave_privada', rotulo: 'Chave privada', obrigatorio: false, ajuda: null },
    ],
  },
  {
    chave: 'monitoramento',
    nome: 'Monitoramento',
    finalidade: 'Erros e desempenho medidos no servidor, sem dados pessoais.',
    teste: false,
    campos: [{ campo: 'dsn', rotulo: 'Endereço do serviço (DSN)', obrigatorio: false, ajuda: null }],
  },
];

export const integracoesMock: IntegracoesRepository = {
  async listar() {
    const itens: IntegracaoCredenciais[] = CATALOGO.map((servico) => ({
      ...servico,
      campos: servico.campos.map((campo) => {
        const guardada = guardadas.get(`${servico.chave}:${campo.campo}`);
        return {
          ...campo,
          origem: guardada ? ('banco' as const) : ('nao_configurada' as const),
          dica: guardada?.dica ?? null,
          atualizadoEm: guardada?.atualizadoEm ?? null,
          atualizadoPor: guardada?.atualizadoPor ?? null,
        };
      }),
    }));
    return esperar(itens);
  },

  async salvar(entrada) {
    guardadas.set(`${entrada.servico}:${entrada.campo}`, {
      dica: entrada.valor.length >= 12 ? entrada.valor.slice(-4) : null,
      atualizadoEm: new Date().toISOString(),
      atualizadoPor: 'ADM Master (demonstração)',
    });
    await esperar(undefined);
  },

  async remover(entrada) {
    guardadas.delete(`${entrada.servico}:${entrada.campo}`);
    await esperar(undefined);
  },

  async testar() {
    return esperar({ ok: false, mensagem: 'Na demonstração não há conexão com serviços externos.' });
  },

  async sincronizarModelosWhatsapp() {
    return esperar({
      modelos: [],
      total: 0,
      truncado: false,
      aviso: 'Na demonstração não há conexão com a Meta: nenhum modelo do WhatsApp é consultado.',
    });
  },

  async criarModeloWhatsapp() {
    return esperar({ ok: false, mensagem: 'Na demonstração não há conexão com a Meta: nenhum modelo é enviado.' });
  },

  async verificarModeloWhatsapp() {
    return esperar({ encontrado: false, aviso: 'Na demonstração não há conexão com a Meta: nenhuma situação é consultada.' });
  },

  async enviarTesteWhatsapp() {
    return esperar({ ok: false, mensagem: 'Na demonstração não há conexão com a Meta: nenhuma mensagem é enviada.' });
  },

  async enviarTesteEmail() {
    return esperar({ ok: false, mensagem: 'Na demonstração não há conexão com o Resend: nenhum e-mail é enviado.' });
  },
};
