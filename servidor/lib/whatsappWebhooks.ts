/**
 * Recebimento dos avisos do WhatsApp (Meta).
 *
 * Confere o token de verificação e a assinatura X-Hub-Signature-256 com o segredo
 * do aplicativo. Guarda só metadados operacionais: identificador do evento, tipo,
 * situação e nome do modelo. Nunca o texto da mensagem, o telefone ou o conteúdo
 * bruto, para não levar dado íntimo ao banco de administração.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { clienteServidor } from './clienteServidor';
import { obterSegredo } from './cofre';
import { ErroApi } from './erros';
import { verificarLimite } from './limitacao';

/** Verificação do endereço: a Meta envia o modo, o token combinado e o desafio. */
export async function conferirVerificacao(modo: string | null, token: string | null): Promise<void> {
  const esperado = await obterSegredo('whatsapp', 'webhook_verify_token');
  if (modo !== 'subscribe' || !esperado || token !== esperado) {
    throw new ErroApi('NAO_AUTENTICADO', 'Verificação do webhook não autorizada.');
  }
}

/** Assinatura do corpo bruto com o segredo do aplicativo, em tempo constante. */
export async function conferirAssinatura(corpo: string, cabecalho: string | null): Promise<void> {
  const segredo = await obterSegredo('whatsapp', 'app_secret');
  if (!segredo || !cabecalho?.startsWith('sha256=')) {
    throw new ErroApi('NAO_AUTENTICADO', 'Aviso não autorizado.');
  }
  const recebida = Buffer.from(cabecalho.slice('sha256='.length), 'hex');
  const esperada = createHmac('sha256', segredo).update(corpo, 'utf8').digest();
  if (recebida.length !== esperada.length || !timingSafeEqual(recebida, esperada)) {
    throw new ErroApi('NAO_AUTENTICADO', 'Aviso não autorizado.');
  }
  if (!verificarLimite('webhook', 'whatsapp', 300, 60_000).permitido) {
    throw new ErroApi('LIMITE_EXCEDIDO', 'Muitos avisos recebidos.');
  }
}

export interface EventoWhatsapp {
  eventoId: string;
  campo: string;
  tipo: string | null;
  status: string | null;
  modelo: string | null;
  motivo: string | null;
}

const lista = (valor: unknown): Array<Record<string, unknown>> =>
  Array.isArray(valor) ? valor.filter((v): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)) : [];

const texto = (valor: unknown, limite = 200): string | null => (typeof valor === 'string' && valor.trim() ? valor.trim().slice(0, limite) : null);

/**
 * Extrai só o que é operacional. Mensagens recebidas viram identificador e tipo;
 * a situação de entrega, o status; os avisos de modelo, o nome e o motivo.
 */
export function extrairEventos(dados: unknown): EventoWhatsapp[] {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new ErroApi('DADOS_INVALIDOS', 'O aviso recebido não tem o formato esperado.');
  }
  const corpo = dados as { object?: unknown; entry?: unknown };
  if (corpo.object !== 'whatsapp_business_account') return [];

  const eventos: EventoWhatsapp[] = [];
  for (const entrada of lista(corpo.entry)) {
    for (const mudanca of lista(entrada.changes)) {
      const campo = texto(mudanca.field, 80) ?? '';
      const valor = (mudanca.value && typeof mudanca.value === 'object' ? mudanca.value : {}) as Record<string, unknown>;

      if (campo === 'messages') {
        for (const mensagem of lista(valor.messages)) {
          const id = texto(mensagem.id, 200);
          if (id) eventos.push({ eventoId: `msg:${id}`, campo, tipo: texto(mensagem.type, 40), status: 'recebido', modelo: null, motivo: null });
        }
        for (const situacao of lista(valor.statuses)) {
          const id = texto(situacao.id, 200);
          const status = texto(situacao.status, 40);
          if (id && status) eventos.push({ eventoId: `st:${id}:${status}`, campo, tipo: null, status, modelo: null, motivo: null });
        }
        continue;
      }

      if (campo.startsWith('message_template_')) {
        const modelo = texto(valor.message_template_name, 512);
        const idModelo = texto(valor.message_template_id, 200) ?? modelo ?? campo;
        eventos.push({
          eventoId: `tpl:${idModelo}:${texto(valor.event, 60) ?? campo}`,
          campo,
          tipo: null,
          status: texto(valor.event, 60),
          modelo,
          motivo: texto(valor.reason),
        });
        continue;
      }

      // Conta e número: só o identificador público e o tipo do aviso.
      const referencia = texto(valor.phone_number, 40) ?? texto((valor.waba_info as Record<string, unknown> | undefined)?.waba_id, 80) ?? campo;
      eventos.push({
        eventoId: `acc:${campo}:${referencia}:${texto(valor.event, 60) ?? ''}`,
        campo,
        tipo: null,
        status: texto(valor.event, 60),
        modelo: null,
        motivo: null,
      });
    }
  }
  return eventos;
}

/** Grava os metadados pelo identificador do evento, sem duplicar reenvios. */
export async function persistirEventos(dados: unknown): Promise<{ guardados: number; repetidos: number }> {
  const eventos = extrairEventos(dados);
  if (!eventos.length) return { guardados: 0, repetidos: 0 };

  const linhas = eventos.map((e) => ({
    evento_id: e.eventoId,
    campo: e.campo,
    tipo: e.tipo,
    status: e.status,
    modelo: e.modelo,
    motivo: e.motivo,
  }));
  const { data, error } = await clienteServidor()
    .from('whatsapp_eventos')
    .upsert(linhas, { onConflict: 'evento_id', ignoreDuplicates: true })
    .select('evento_id');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível guardar o aviso recebido.', { causa: error });
  const guardados = data?.length ?? 0;
  return { guardados, repetidos: linhas.length - guardados };
}
