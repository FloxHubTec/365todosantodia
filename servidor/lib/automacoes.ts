/**
 * Fila de comunicações no servidor.
 *
 * O canal do aplicativo grava o aviso na central. O WhatsApp envia pela Cloud API
 * da Meta só com modelo aprovado e credenciais no cofre; sem elas, o item continua
 * pendente. O e-mail sai pelo Resend com o modelo guardado e os valores da fila;
 * sem credenciais, também continua pendente. Todos exigem consentimento da pessoa.
 * Nunca se guarda diário, humor ou inferência sensível.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import { lerModeloEmailDaFila, problemaNoDestino, renderizarComValores, variaveisUsadas } from './emailModelos';
import { ErroApi } from './erros';
import { enviarEmail, enviarWhatsapp } from './mensageria';

export interface ItemFila {
  chave: string;
  automacaoId: string | null;
  automacaoVersao: number;
  automacaoNome: string;
  destinatarioId: string;
  canal: 'app' | 'email' | 'whatsapp';
  modeloId: string | null;
  evento: Record<string, unknown>;
  programadaPara: string;
}

export function validarItemFila(item: Partial<ItemFila>): string | null {
  if (typeof item.chave !== 'string' || !/^[\w:.-]{8,200}$/.test(item.chave)) return 'chave';
  if (typeof item.destinatarioId !== 'string' || !/^[\w-]{36}$/.test(item.destinatarioId)) return 'destinatario';
  if (item.canal !== 'app' && item.canal !== 'email' && item.canal !== 'whatsapp') return 'canal';
  if (typeof item.programadaPara !== 'string' || Number.isNaN(Date.parse(item.programadaPara))) return 'data';
  if (!item.evento || typeof item.evento !== 'object' || Array.isArray(item.evento)) return 'evento';
  const texto = JSON.stringify(item.evento);
  if (/[—–]/.test(texto)) return 'evento';
  if (texto.length > 4000) return 'evento';
  return null;
}

export async function enfileirar(itens: ItemFila[], por: string): Promise<{ aceitos: number; repetidos: number; recusados: number }> {
  if (itens.length > 200) throw new ErroApi('DADOS_INVALIDOS', 'Envie a fila em lotes menores.');
  const cliente = clienteServidor();
  const resultado = { aceitos: 0, repetidos: 0, recusados: 0 };

  for (const item of itens) {
    if (validarItemFila(item)) {
      resultado.recusados++;
      continue;
    }
    const { data: existente } = await cliente
      .from('execucoes_automacao')
      .select('id')
      .eq('destinatario_id', item.destinatarioId)
      .eq('chave', item.chave)
      .maybeSingle();
    if (existente) {
      resultado.repetidos++;
      continue;
    }
    const { error } = await cliente.from('execucoes_automacao').insert({
      chave: item.chave,
      automacao_id: item.automacaoId,
      automacao_versao: item.automacaoVersao,
      automacao_nome: item.automacaoNome,
      destinatario_id: item.destinatarioId,
      canal: item.canal,
      modelo_id: item.modeloId,
      evento: item.evento,
      programada_para: item.programadaPara,
      status: item.canal === 'app' ? 'programado' : 'pendente',
    });
    if (error) {
      resultado.recusados++;
      continue;
    }
    resultado.aceitos++;
  }

  await registrarEvento({
    categoria: 'automacoes',
    acao: 'fila_enviada',
    ator: { id: '', nome: por, perfil: 'sistema' },
    detalhe: 'Lote da fila de automações recebido.',
    dados: { aceitos: resultado.aceitos, repetidos: resultado.repetidos, recusados: resultado.recusados },
  });
  return resultado;
}

/** Telefone do cadastro no formato da Meta: código do país e só dígitos. */
export function telefoneParaWhatsapp(bruto: string | null | undefined): string | null {
  const digitos = (bruto ?? '').replace(/\D/g, '');
  if (!digitos) return null;
  // Brasil: DDD e número (10 ou 11 dígitos) recebem o código do país.
  const comPais = digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos;
  return /^\d{10,15}$/.test(comPais) ? comPais : null;
}

export interface PedidoWhatsappDaFila {
  modelo: string;
  idioma: string;
  formato: 'posicional' | 'nomeado';
  parametros: Array<{ nome: string; texto: string }>;
}

/** Lê e valida o que a automação preparou para o WhatsApp. Nada é confiado sem formato. */
export function lerPedidoWhatsapp(evento: Record<string, unknown>): PedidoWhatsappDaFila | null {
  const bruto = evento.whatsapp as { modelo?: unknown; idioma?: unknown; formato?: unknown; parametros?: unknown } | undefined;
  if (!bruto) return null;
  if (typeof bruto.modelo !== 'string' || !/^[a-z0-9_]{1,512}$/.test(bruto.modelo)) return null;
  if (typeof bruto.idioma !== 'string' || !/^[a-z]{2,3}(_[A-Z]{2})?$/.test(bruto.idioma)) return null;
  if (!Array.isArray(bruto.parametros) || bruto.parametros.length > 10) return null;
  const parametros: Array<{ nome: string; texto: string }> = [];
  for (const p of bruto.parametros as Array<{ nome?: unknown; texto?: unknown }>) {
    if (typeof p?.nome !== 'string' || !/^[a-z0-9_]{1,64}$/.test(p.nome)) return null;
    if (typeof p.texto !== 'string' || p.texto.length > 1024) return null;
    parametros.push({ nome: p.nome, texto: p.texto });
  }
  return { modelo: bruto.modelo, idioma: bruto.idioma, formato: bruto.formato === 'posicional' ? 'posicional' : 'nomeado', parametros };
}

export interface PedidoEmailDaFila {
  modelo: string;
  parametros: Array<{ nome: string; texto: string }>;
}

/** Lê e valida o que a automação preparou para o e-mail. Nada é confiado sem formato. */
export function lerPedidoEmail(evento: Record<string, unknown>): PedidoEmailDaFila | null {
  const bruto = evento.email as { modelo?: unknown; parametros?: unknown } | undefined;
  if (!bruto) return null;
  if (typeof bruto.modelo !== 'string' || bruto.modelo.length < 1 || bruto.modelo.length > 120) return null;
  if (!Array.isArray(bruto.parametros) || bruto.parametros.length > 20) return null;
  const parametros: Array<{ nome: string; texto: string }> = [];
  for (const p of bruto.parametros as Array<{ nome?: unknown; texto?: unknown }>) {
    if (typeof p?.nome !== 'string' || !/^[a-z0-9_]{1,64}$/.test(p.nome)) return null;
    if (typeof p?.texto !== 'string' || p.texto.length > 1024) return null;
    parametros.push({ nome: p.nome, texto: p.texto });
  }
  return { modelo: bruto.modelo, parametros };
}

/** Processa os canais do aplicativo e do WhatsApp. Texto vem do modelo; aqui só se executa. */
export async function processarFila(limite = 50): Promise<{ executados: number; aguardando: number; falhas: number }> {
  const cliente = clienteServidor();
  const agora = new Date().toISOString();
  const { data: itens, error } = await cliente
    .from('execucoes_automacao')
    .select('*')
    .in('canal', ['app', 'whatsapp', 'email'])
    .in('status', ['programado', 'pendente'])
    .lte('programada_para', agora)
    .order('programada_para')
    .limit(limite);
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a fila.', { causa: error });

  let executados = 0;
  let aguardando = 0;
  let falhas = 0;

  for (const item of itens ?? []) {
    // Consentimento: comunicação não operacional só com preferência ligada.
    const { data: assinante } = await cliente
      .from('assinantes')
      .select('id')
      .eq('usuario_id', item.destinatario_id)
      .maybeSingle();
    const evento = item.evento as { natureza?: string } & Record<string, unknown>;
    if (assinante && evento.natureza && evento.natureza !== 'operacional') {
      const { data: consentimento } = await cliente
        .from('registros_consentimento')
        .select('id')
        .eq('assinante_id', assinante.id)
        .eq('canal', item.canal)
        .eq('ligado', true)
        .maybeSingle();
      if (!consentimento) {
        await cliente
          .from('execucoes_automacao')
          .update({ status: 'ignorado', motivo: 'Sem consentimento', atualizada_em: agora })
          .eq('id', item.id);
        aguardando++;
        continue;
      }
    }

    if (item.canal === 'whatsapp') {
      const pedido = lerPedidoWhatsapp(evento);
      if (!pedido) {
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: 'O modelo aprovado e as variáveis não estão prontos.', atualizada_em: agora }).eq('id', item.id);
        falhas++;
        continue;
      }
      const { data: usuario } = await cliente.from('usuarios').select('telefone').eq('id', item.destinatario_id).maybeSingle();
      const para = telefoneParaWhatsapp(usuario?.telefone);
      if (!para) {
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: 'A pessoa não tem telefone válido para o WhatsApp.', atualizada_em: agora }).eq('id', item.id);
        falhas++;
        continue;
      }
      try {
        const idMensagem = await enviarWhatsapp({ para, ...pedido, chaveIdempotencia: item.chave });
        if (!idMensagem) {
          await cliente.from('execucoes_automacao').update({ status: 'pendente', motivo: 'O canal do WhatsApp ainda não tem credenciais no servidor.', atualizada_em: agora }).eq('id', item.id);
          aguardando++;
          continue;
        }
        await cliente
          .from('execucoes_automacao')
          .update({ status: 'executado', resultado: 'Mensagem enviada pelo WhatsApp.', tentativas: Number(item.tentativas ?? 0) + 1, atualizada_em: agora })
          .eq('id', item.id);
        executados++;
      } catch {
        // A resposta do provedor não é guardada.
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: 'O WhatsApp recusou o envio.', atualizada_em: agora }).eq('id', item.id);
        falhas++;
      }
      continue;
    }

    if (item.canal === 'email') {
      const pedido = lerPedidoEmail(evento);
      if (!pedido) {
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: 'O modelo de e-mail e as variáveis não estão prontos.', atualizada_em: agora }).eq('id', item.id);
        falhas++;
        continue;
      }
      const { data: usuario } = await cliente.from('usuarios').select('email').eq('id', item.destinatario_id).maybeSingle();
      const para = typeof usuario?.email === 'string' ? usuario.email.trim() : '';
      const problema = problemaNoDestino(para);
      if (problema) {
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: 'A pessoa não tem e-mail válido para receber.', atualizada_em: agora }).eq('id', item.id);
        falhas++;
        continue;
      }
      const { data: linha } = await cliente
        .from('dados_administrativos')
        .select('dados')
        .eq('modulo', 'automacoes')
        .eq('colecao', 'modelos')
        .eq('registro_id', String(item.modelo_id ?? ''))
        .maybeSingle();
      const leitura = lerModeloEmailDaFila(linha?.dados);
      if (!leitura.ok) {
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: leitura.motivo, atualizada_em: agora }).eq('id', item.id);
        falhas++;
        continue;
      }
      const valores: Record<string, string> = {};
      for (const p of pedido.parametros) valores[p.nome] = p.texto;
      const faltando = variaveisUsadas(`${leitura.modelo.titulo} ${leitura.modelo.texto}`).filter((nome) => !(nome in valores));
      if (faltando.length) {
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: `Falta o dado: ${faltando.join(', ')}.`, atualizada_em: agora }).eq('id', item.id);
        falhas++;
        continue;
      }
      try {
        const idMensagem = await enviarEmail({
          para,
          assunto: renderizarComValores(leitura.modelo.titulo, valores),
          texto: renderizarComValores(leitura.modelo.texto, valores),
          chaveIdempotencia: item.chave,
        });
        if (!idMensagem) {
          await cliente.from('execucoes_automacao').update({ status: 'pendente', motivo: 'O canal de e-mail ainda não tem credenciais no servidor.', atualizada_em: agora }).eq('id', item.id);
          aguardando++;
          continue;
        }
        await cliente
          .from('execucoes_automacao')
          .update({ status: 'executado', resultado: 'E-mail enviado.', tentativas: Number(item.tentativas ?? 0) + 1, atualizada_em: agora })
          .eq('id', item.id);
        executados++;
      } catch {
        // A resposta do provedor não é guardada.
        await cliente.from('execucoes_automacao').update({ status: 'falhou', motivo: 'O e-mail não pôde ser enviado.', atualizada_em: agora }).eq('id', item.id);
        falhas++;
      }
      continue;
    }

    const { data: notificacao, error: erroNotificacao } = await cliente
      .from('notificacoes')
      .insert({
        id: crypto.randomUUID(),
        usuario_id: item.destinatario_id,
        titulo: 'Aviso do 365',
        texto: 'Você tem uma novidade no aplicativo.',
        destino: '/app/hoje',
      })
      .select('id')
      .single();
    if (erroNotificacao || !notificacao) {
      falhas++;
      continue;
    }

    const { error: erroExecucao } = await cliente
      .from('execucoes_automacao')
      .update({
        status: 'executado_simulacao',
        notificacao_id: notificacao.id,
        tentativas: Number(item.tentativas ?? 0) + 1,
        resultado: 'Aviso criado no aplicativo.',
        atualizada_em: agora,
      })
      .eq('id', item.id);
    if (erroExecucao) {
      falhas++;
      continue;
    }
    executados++;
  }

  return { executados, aguardando, falhas };
}
