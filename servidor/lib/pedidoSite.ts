/**
 * Compra direta na página de vendas, sem cadastro prévio.
 *
 * A página envia só plano, nome, e-mail, forma de pagamento e, no PIX, o CPF.
 * Preço, desconto, parcelas e repasse são decididos aqui. O pedido fica em
 * `pedidos_site` e nada é liberado até o Asaas confirmar: só então nascem a conta,
 * o pagamento e a assinatura, e sai o e-mail "Acesse sua compra".
 *
 * Todas as etapas depois do pagamento podem ser repetidas sem duplicar efeito.
 */
import { createHmac } from 'node:crypto';
import { consultarAutorizacaoPix, criarAutorizacaoPix, criarCheckout, criarLinkCartao, criarCobrancaPix, consultarCobranca, localizarCobrancaDoCartao, obterQrCodePix, resolverCliente } from './asaas';
import { exigirVariavel } from './ambiente';
import { registrarEvento } from './auditoria';
import { montarCondicoesDoCheckout, operacaoDoCheckout, type MetodoCheckout, type PlanoParaCheckout } from './checkout';
import { clienteServidor } from './clienteServidor';
import { origemPermitida, PAGINA_DE_VENDAS } from './cors';
import { ofertaAutomaticaDoPix, preverCupom, regraSplitVigente } from './cupom';
import { somenteDigitos, validarCpfCnpj } from './documento';
import { ErroApi } from './erros';
import { planoDoCheckout } from './escritaConta';
import { assinanteDoUsuario, contaPeloEmail, emailExato, enviarBoasVindasDeVolta, estaVoltando } from './liberacaoCompra';
import { verificarLimite } from './limitacao';
import { registrar } from './log';
import { aplicarPagamentoConfirmado } from './pagamentoConfirmacao';
import { registrarRecorrencia, vincularRecorrencia } from './recorrencia';
import { anotarRepasseDevido, repasseDaVenda } from './repasse';

type Dados = Record<string, unknown>;

export const PLANOS_DO_SITE = { mensal: 1, trimestral: 3, anual: 12 } as const;
export type ChavePlano = keyof typeof PLANOS_DO_SITE;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Muita gente no celular divide o mesmo endereço de internet: o limite é folgado. */
const PEDIDOS_POR_ORIGEM = 20;
const PEDIDOS_POR_EMAIL = 8;
const JANELA_DO_LIMITE_MS = 15 * 60_000;
const INTERVALO_DE_CONFERENCIA_MS = 15_000;
const PAGAS = ['CONFIRMED', 'RECEIVED'];

const ehTodoMes = (pedido: Dados): boolean => (pedido.condicoes as Dados | null)?.renovacaoAutomatica === true;

/** Mesmo dia do mês seguinte, ou o último dia quando ele não existe. */
export function umMesDepois(dia: string): string {
  const [ano, mes, d] = dia.split('-').map(Number) as [number, number, number];
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ano, mes, Math.min(d, ultimo))).toISOString().slice(0, 10);
}

const hojeNoBrasil = (agora: Date): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(agora);

const referencia = (pedidoId: string): string => `site:${pedidoId}`;

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível concluir o pedido agora. Tente novamente.', { causa: error });
}

export interface PedidoValidado {
  chave: string;
  plano: ChavePlano;
  nome: string;
  email: string;
  metodo: MetodoCheckout;
  cpfCnpj: string | null;
  /** Cartão pelo link de pagamento, que não exige endereço. */
  semEndereco: boolean;
  /** Cobrança todo mês, até a pessoa cancelar. Só no plano Mensal. */
  todoMes: boolean;
  cupom: string;
  valorExibido: number;
}

export function validarPlano(valor: unknown): ChavePlano {
  if (typeof valor !== 'string' || !Object.hasOwn(PLANOS_DO_SITE, valor)) throw new ErroApi('DADOS_INVALIDOS', 'Escolha um plano para continuar.');
  return valor as ChavePlano;
}

export function validarCupom(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim().toUpperCase().slice(0, 40) : '';
}

export function validarPedido(corpo: Dados): PedidoValidado {
  const texto = (campo: string) => (typeof corpo[campo] === 'string' ? (corpo[campo] as string).trim() : '');
  const plano = validarPlano(corpo.plano);
  const nome = texto('nome').replace(/\s+/g, ' ');
  // Nome vai para o e-mail: sem quebras, endereços ou marcação.
  if (nome.length < 5 || nome.length > 120 || !nome.includes(' ') || /[<>@\d]|:\/\/|www\./i.test(nome)) {
    throw new ErroApi('DADOS_INVALIDOS', 'Escreva seu nome e sobrenome.');
  }
  const email = texto('email').toLowerCase();
  if (email.length > 254 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email)) {
    throw new ErroApi('DADOS_INVALIDOS', 'Confira seu e-mail. É por ele que você recebe o acesso.');
  }
  const metodo = texto('metodo');
  if (metodo !== 'pix' && metodo !== 'cartao') throw new ErroApi('DADOS_INVALIDOS', 'Escolha Pix ou cartão.');
  const cpfCnpj = metodo === 'pix' ? somenteDigitos(texto('cpf')) : null;
  if (cpfCnpj !== null && !validarCpfCnpj(cpfCnpj)) throw new ErroApi('DADOS_INVALIDOS', 'Confira o número do CPF.');
  const todoMes = corpo.todoMes === true;
  if (todoMes && plano !== 'mensal') throw new ErroApi('DADOS_INVALIDOS', 'A cobrança todo mês vale só para o plano Mensal.');
  const chave = texto('chave');
  if (!UUID.test(chave) || !Number.isInteger(corpo.valorCentavos)) throw new ErroApi('DADOS_INVALIDOS', 'Atualize a página e tente novamente.');
  return { chave, plano, nome, email, metodo, cpfCnpj, semEndereco: corpo.semEndereco === true, todoMes, cupom: validarCupom(corpo.cupom), valorExibido: corpo.valorCentavos as number };
}

/** Identifica a origem para o limite de pedidos sem guardar o endereço de internet. */
export function origemDaRequisicao(requisicao: Request): string {
  const ip = requisicao.headers.get('x-real-ip') ?? requisicao.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'desconhecida';
  return createHmac('sha256', exigirVariavel('SUPABASE_SERVICE_ROLE_KEY')).update(`pedido-site:${ip}`).digest('hex').slice(0, 32);
}

export function limitarConsultas(requisicao: Request, rota: string, porMinuto: number): void {
  if (!verificarLimite(rota, origemDaRequisicao(requisicao), porMinuto, 60_000).permitido) {
    throw new ErroApi('LIMITE_EXCEDIDO', 'Muitas tentativas seguidas. Espere um minuto e tente de novo.');
  }
}

async function carregarPlano(chave: ChavePlano): Promise<PlanoParaCheckout> {
  const { data, error } = await clienteServidor()
    .from('planos')
    .select('*')
    .eq('meses', PLANOS_DO_SITE[chave])
    .eq('ativo', true)
    .is('arquivado_em', null)
    .order('versao', { ascending: false })
    .limit(1)
    .maybeSingle();
  conferir(error);
  if (!data) throw new ErroApi('DADOS_INVALIDOS', 'Este plano não está disponível agora.');
  return planoDoCheckout(data as Dados);
}

interface Preco {
  valorCentavos: number;
  cupomCodigo: string | null;
  descontoCentavos: number;
  motivo: string | null;
}

/** Mesma regra do checkout do app: cupom digitado primeiro; sem ele, a oferta automática do PIX. */
async function precoDoPlano(plano: PlanoParaCheckout, metodo: MetodoCheckout, cupom: string, assinanteId: string | null): Promise<Preco> {
  const hoje = new Date().toISOString().slice(0, 10);
  let motivo: string | null = null;
  if (cupom) {
    const previa = await preverCupom(cupom, plano, assinanteId, hoje, metodo);
    if (previa.valido) return { valorCentavos: previa.finalCentavos, cupomCodigo: cupom, descontoCentavos: previa.descontoCentavos, motivo: null };
    motivo = previa.motivo ?? 'Este cupom não pode ser usado.';
  }
  const oferta = metodo === 'pix' ? await ofertaAutomaticaDoPix(plano, assinanteId, hoje) : null;
  if (oferta?.codigo) return { valorCentavos: oferta.finalCentavos, cupomCodigo: oferta.codigo, descontoCentavos: oferta.descontoCentavos, motivo };
  return { valorCentavos: plano.precoCentavos, cupomCodigo: null, descontoCentavos: 0, motivo };
}

export async function ofertaDoSite(chave: ChavePlano, cupom: string) {
  const plano = await carregarPlano(chave);
  const [pix, cartao] = await Promise.all([precoDoPlano(plano, 'pix', cupom, null), precoDoPlano(plano, 'cartao', cupom, null)]);
  return {
    plano: chave,
    nome: plano.nome,
    precoCentavos: plano.precoCentavos,
    pix: { valorCentavos: pix.valorCentavos },
    cartao: { valorCentavos: cartao.valorCentavos, parcelas: plano.parcelasMaximas },
    cupom: cupom ? { valido: pix.cupomCodigo === cupom || cartao.cupomCodigo === cupom, motivo: cartao.motivo ?? pix.motivo } : null,
  };
}

async function assinanteDoEmail(email: string): Promise<string | null> {
  const { data: usuario, error } = await clienteServidor().from('usuarios').select('id').ilike('email', emailExato(email)).maybeSingle();
  conferir(error);
  if (!usuario) return null;
  const { data, error: erroAssinante } = await clienteServidor().from('assinantes').select('id').eq('usuario_id', usuario.id as string).maybeSingle();
  conferir(erroAssinante);
  return (data?.id as string | undefined) ?? null;
}

async function limitarPedidos(origem: string, email: string): Promise<void> {
  const desde = new Date(Date.now() - JANELA_DO_LIMITE_MS).toISOString();
  const contar = async (coluna: string, valor: string): Promise<number> => {
    const { count, error } = await clienteServidor().from('pedidos_site').select('id', { count: 'exact', head: true }).eq(coluna, valor).gt('criado_em', desde);
    conferir(error);
    return count ?? 0;
  };
  const [daOrigem, doEmail] = await Promise.all([contar('origem_hash', origem), contar('email', email)]);
  if (daOrigem >= PEDIDOS_POR_ORIGEM || doEmail >= PEDIDOS_POR_EMAIL) {
    throw new ErroApi('LIMITE_EXCEDIDO', 'Muitos pedidos seguidos. Espere alguns minutos e tente de novo.');
  }
}

export type RespostaDoPedido =
  | { pedido: string; metodo: 'cartao'; url: string }
  | { pedido: string; metodo: 'pix'; valorCentavos: number; codigo: string; imagem: string | null };

/** Logo depois de criar a cobrança, o Asaas às vezes ainda não tem o código: espera um pouco e pede de novo. */
async function codigoPix(idExterno: string, tentativas = 4): Promise<Awaited<ReturnType<typeof obterQrCodePix>>> {
  try {
    return await obterQrCodePix(idExterno);
  } catch (erro) {
    if (tentativas <= 1) throw erro;
    await new Promise((pronto) => setTimeout(pronto, 1200));
    return codigoPix(idExterno, tentativas - 1);
  }
}

async function respostaDoPedido(pedido: Dados): Promise<RespostaDoPedido> {
  const id = pedido.id as string;
  if (pedido.metodo === 'cartao') return { pedido: id, metodo: 'cartao', url: pedido.link as string };
  const qr = ehTodoMes(pedido) ? await consultarAutorizacaoPix(pedido.id_externo as string) : await codigoPix(pedido.id_externo as string);
  if (!qr.codigo) throw new ErroApi('FALHA_PROVEDOR', 'O código Pix ainda não está disponível.');
  return { pedido: id, metodo: 'pix', valorCentavos: Number(pedido.valor_centavos), codigo: qr.codigo, imagem: qr.imagem };
}

export async function criarPedido(entrada: PedidoValidado, origem: string): Promise<RespostaDoPedido> {
  const cliente = clienteServidor();
  // Toque repetido ou volta à página: devolve a mesma cobrança.
  const { data: repetido, error: erroRepetido } = await cliente.from('pedidos_site').select('*').eq('chave_navegador', entrada.chave).maybeSingle();
  conferir(erroRepetido);
  if (repetido) {
    if (!repetido.id_externo || repetido.email !== entrada.email || repetido.metodo !== entrada.metodo) {
      throw new ErroApi('DADOS_INVALIDOS', 'Não foi possível concluir o pedido. Tente novamente.');
    }
    return respostaDoPedido(repetido as Dados);
  }
  await limitarPedidos(origem, entrada.email);

  const plano = await carregarPlano(entrada.plano);
  const preco = await precoDoPlano(plano, entrada.metodo, entrada.cupom, await assinanteDoEmail(entrada.email));
  // Desconto é para uma compra; na cobrança todo mês ele se repetiria para sempre.
  if (entrada.todoMes && preco.cupomCodigo) throw new ErroApi('DADOS_INVALIDOS', 'Este cupom não vale para o plano Mensal.');
  // O valor da tela só serve para comparar: ninguém paga diferente do que viu.
  if (preco.valorCentavos !== entrada.valorExibido) {
    throw new ErroApi('DADOS_INVALIDOS', 'O valor desta oferta mudou. Confira o novo valor antes de continuar.');
  }

  const agora = new Date();
  const parcelas = entrada.metodo === 'cartao' ? plano.parcelasMaximas : 1;
  const regra = await regraSplitVigente(agora.toISOString().slice(0, 10));
  const condicoes = {
    ...montarCondicoesDoCheckout(plano, entrada.metodo, parcelas, regra?.versao ?? 0, agora),
    ...(preco.cupomCodigo ? { cupomCodigo: preco.cupomCodigo, cupomDescontoCentavos: preco.descontoCentavos } : {}),
    valorCentavos: preco.valorCentavos,
    origem: 'pagina_vendas',
    ...(entrada.todoMes ? { cobranca: 'recorrente', renovacaoAutomatica: true } : {}),
  };
  const { data: criado, error: erroCriacao } = await cliente
    .from('pedidos_site')
    .insert({
      chave_navegador: entrada.chave,
      nome: entrada.nome,
      email: entrada.email,
      plano_id: plano.id,
      metodo: entrada.metodo,
      parcelas,
      valor_centavos: preco.valorCentavos,
      condicoes,
      origem_hash: origem,
    })
    .select('*')
    .single();
  conferir(erroCriacao);
  const pedido = criado as Dados;
  const id = pedido.id as string;

  try {
    const repasse = await repasseDaVenda({ id, valorCentavos: preco.valorCentavos, meses: plano.meses });
    let idExterno: string;
    let link: string | null = null;
    const mensal = { pedido_id: id, valor_centavos: preco.valorCentavos, condicoes };
    if (entrada.metodo === 'pix' && entrada.todoMes) {
      const clienteProvedor = await resolverCliente({ nome: entrada.nome, cpfCnpj: entrada.cpfCnpj ?? '', email: entrada.email });
      const autorizacao = await criarAutorizacaoPix({
        contrato: id.replaceAll('-', ''),
        clienteProvedor,
        valorCentavos: preco.valorCentavos,
        proximaCobranca: umMesDepois(hojeNoBrasil(agora)),
        descricao: '365 Todo Santo Dia, mensal',
      });
      idExterno = autorizacao.idExterno;
      await registrarRecorrencia({
        ...mensal,
        metodo: 'pix',
        autorizacao_externa: idExterno,
        assinatura_externa: autorizacao.assinatura,
        conciliacao: autorizacao.conciliacao,
        cliente_externo: clienteProvedor,
      });
      // O Pix automático não aceita a divisão do valor: a parte da FloxHub fica anotada.
      await anotarRepasseDevido(id, repasse.splitValorFixoCentavos, 'O Pix automático não aceita split. O repasse da FloxHub fica a acertar se a venda for paga.');
    } else if (entrada.metodo === 'pix') {
      const clienteProvedor = await resolverCliente({ nome: entrada.nome, cpfCnpj: entrada.cpfCnpj ?? '', email: entrada.email });
      const cobranca = await criarCobrancaPix({
        chaveIdempotencia: referencia(id),
        valorCentavos: preco.valorCentavos,
        vencimento: new Date(agora.getTime() + 86_400_000).toISOString().slice(0, 10),
        descricao: '365 Todo Santo Dia',
        clienteProvedor,
        // O pedido vira pagamento com este mesmo id quando o Asaas confirma.
        pagamentoId: id,
        ...repasse,
      });
      idExterno = cobranca.idExterno;
    } else if (entrada.semEndereco && !entrada.todoMes) {
      const criado = await criarLinkCartao({
        chaveIdempotencia: referencia(id),
        pagamentoId: id,
        valorCentavos: preco.valorCentavos,
        maxParcelas: parcelas,
        descricao: `365 Todo Santo Dia, plano ${plano.nome}`,
        sucessoUrl: `${PAGINA_DE_VENDAS}/obrigado.html?pedido=${id}`,
        splitValorFixoCentavos: repasse.splitValorFixoCentavos,
      });
      idExterno = criado.idExterno;
      link = criado.url;
    } else {
      if (entrada.todoMes) await registrarRecorrencia({ ...mensal, metodo: 'cartao' });
      const checkout = await criarCheckout({
        ...(entrada.todoMes ? { mensalDesde: hojeNoBrasil(agora) } : {}),
        valorCentavos: preco.valorCentavos,
        maxParcelas: parcelas,
        descricao: plano.nome,
        chaveIdempotencia: referencia(id),
        sucessoUrl: `${PAGINA_DE_VENDAS}/obrigado.html?pedido=${id}`,
        canceladoUrl: `${PAGINA_DE_VENDAS}/?plano=${entrada.plano}#planos`,
        expiradoUrl: `${PAGINA_DE_VENDAS}/?plano=${entrada.plano}#planos`,
        pagamentoId: id,
        ...repasse,
      });
      idExterno = checkout.idExterno;
      link = checkout.url;
    }
    const { error } = await cliente.from('pedidos_site').update({ id_externo: idExterno, link }).eq('id', id);
    conferir(error);
    return await respostaDoPedido({ ...pedido, id_externo: idExterno, link });
  } catch (erro) {
    // Sem cobrança, o pedido solta a vaga do cupom. Com cobrança criada, continua valendo.
    await cliente.from('pedidos_site').update({ situacao: 'falhou' }).eq('id', id).is('id_externo', null);
    throw erro;
  }
}

/**
 * E-mail "Acesse sua compra" pelo envio do Supabase, que sai como contato@ e não depende de
 * chave no cofre. O texto é o modelo "Magic link" do painel, que o app não usa para mais
 * nada; a cópia fica em `supabase/modelos-email/acesse-sua-compra.html`.
 *
 * Conta criada no app e ainda sem confirmar o e-mail recebe o link de criar senha: nela, o
 * outro envio apagaria a senha e mandaria só o texto de confirmação.
 */
async function enviarAcessoDaCompra(email: string, usuarioId: string): Promise<boolean> {
  const { auth } = clienteServidor();
  const destino = `${origemPermitida()}/redefinir-senha`;
  const { data } = await auth.admin.getUserById(usuarioId);
  if (data.user?.email_confirmed_at) {
    const { error } = await auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: destino } });
    if (!error) return true;
  }
  const { error } = await auth.resetPasswordForEmail(email, { redirectTo: destino });
  return !error;
}

/** Só pode ser chamada com o pagamento já confirmado pelo Asaas. */
async function liberarPedido(pedido: Dados): Promise<void> {
  const cliente = clienteServidor();
  const id = pedido.id as string;
  const email = pedido.email as string;
  const nome = pedido.nome as string;
  const condicoes = (pedido.condicoes ?? {}) as Dados;

  if (pedido.situacao !== 'pago') {
    const { usuarioId, nova } = await contaPeloEmail(email, nome);
    const assinanteId = await assinanteDoUsuario(usuarioId, nome);
    const { data: atual, error: erroAtual } = await cliente
      .from('assinaturas')
      .select('plano_id, situacao, vencimento')
      .eq('assinante_id', assinanteId)
      .order('criado_em', { ascending: false })
      .limit(1)
      .maybeSingle();
    conferir(erroAtual);
    // Mensalidade automática soma o mês na hora: programar para depois faria a pessoa pagar sem ganhar tempo.
    const operacao = operacaoDoCheckout(
      atual ? { planoId: atual.plano_id as string, situacao: atual.situacao as string, vencimento: (atual.vencimento as string | null) ?? null } : null,
      pedido.plano_id as string,
    );
    const { error: erroPagamento } = await cliente.from('pagamentos').upsert(
      {
        id,
        codigo: `PG-${id.slice(0, 8).toUpperCase()}`,
        assinante_id: assinanteId,
        operacao: ehTodoMes(pedido) && operacao === 'alteracao' ? 'renovacao' : operacao,
        condicoes,
        metodo: pedido.metodo,
        parcelas: pedido.parcelas,
        valor_centavos: pedido.valor_centavos,
        situacao: 'aguardando',
        id_externo: pedido.id_externo,
        chave_idempotencia: referencia(id),
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );
    conferir(erroPagamento);
    const { error: erroGateway } = await cliente.from('pagamentos_gateway').upsert(
      {
        pagamento_id: id,
        id_externo: pedido.id_externo,
        link: pedido.link,
        metodo: pedido.metodo,
        valor_centavos: pedido.valor_centavos,
        situacao: 'confirmado',
        chave_idempotencia: referencia(id),
      },
      { onConflict: 'chave_idempotencia', ignoreDuplicates: true },
    );
    conferir(erroGateway);
    await aplicarPagamentoConfirmado(id);
    if (ehTodoMes(pedido)) await vincularRecorrencia(id, assinanteId);
    const { data: marcado, error: erroPedido } = await cliente
      .from('pedidos_site')
      .update({ situacao: 'pago', pago_em: new Date().toISOString() })
      .eq('id', id)
      .neq('situacao', 'pago')
      .select('id')
      .maybeSingle();
    conferir(erroPedido);
    if (marcado) {
      await registrarEvento({
        categoria: 'pagamento',
        acao: 'acesso_liberado_compra',
        ator: { id: '', nome: 'Asaas', perfil: 'sistema' },
        alvoUsuarioId: usuarioId,
        resultado: 'sucesso',
        detalhe: 'Acesso liberado por compra na página de vendas.',
        dados: { pagamento_id: id, conta_nova: nova },
      });
    }
  }

  // Reivindica o envio: aviso do Asaas e página de obrigado podem chegar juntos.
  const { data: envio, error: erroEnvio } = await cliente
    .from('pedidos_site')
    .update({ acesso_enviado_em: new Date().toISOString() })
    .eq('id', id)
    .is('acesso_enviado_em', null)
    .select('id')
    .maybeSingle();
  conferir(erroEnvio);
  if (!envio) return;
  const { usuarioId } = await contaPeloEmail(email, nome);
  const { data: pago } = await cliente.from('pagamentos').select('assinante_id, operacao').eq('id', id).maybeSingle();
  const voltou = pago?.assinante_id ? await estaVoltando(pago.assinante_id as string, id, pago.operacao as string).catch(() => false) : false;
  const enviado = (voltou && (await enviarBoasVindasDeVolta(email, nome, `volta:${id}`))) || (await enviarAcessoDaCompra(email, usuarioId).catch(() => false));
  if (!enviado) {
    // Devolve para a próxima consulta tentar de novo. O acesso já está liberado.
    await cliente.from('pedidos_site').update({ acesso_enviado_em: null }).eq('id', id);
    registrar('erro', 'acesso_nao_enviado', { pedido_id: id });
  }
}

/** Aviso do Asaas: acha o pedido por qualquer referência conhecida e libera. */
export async function liberarPedidoPorReferencia(referencias: Array<string | null | undefined>): Promise<boolean> {
  const validas = [...new Set(referencias.filter((r): r is string => Boolean(r)))];
  if (!validas.length) return false;
  const cliente = clienteServidor();
  const { data: porCobranca, error } = await cliente.from('pedidos_site').select('*').in('id_externo', validas).limit(1).maybeSingle();
  conferir(error);
  let pedido = porCobranca as Dados | null;
  const proprio = validas.map((r) => (r.startsWith('site:') ? r.slice(5) : '')).find((r) => UUID.test(r));
  if (!pedido && proprio) {
    const { data, error: erroId } = await cliente.from('pedidos_site').select('*').eq('id', proprio).maybeSingle();
    conferir(erroId);
    pedido = data as Dados | null;
  }
  // Sem a cobrança guardada, o aviso não poderia ser ligado ao pagamento depois.
  if (!pedido) return false;
  if (!pedido.id_externo) pedido = { ...pedido, id_externo: validas.find((r) => !r.startsWith('site:')) ?? referencia(pedido.id as string) };
  await liberarPedido(pedido);
  return true;
}

export interface SituacaoDoPedido {
  situacao: 'aguardando' | 'pago';
  plano: string;
  metodo: string;
  valorCentavos: number;
}

/**
 * Consulta da página de obrigado e da tela do PIX. Se o aviso do Asaas demorar,
 * pergunta direto ao provedor, no máximo uma vez a cada intervalo.
 */
export async function situacaoDoPedido(id: string): Promise<SituacaoDoPedido> {
  if (!UUID.test(id)) throw new ErroApi('NAO_ENCONTRADO', 'Pedido não encontrado.');
  const cliente = clienteServidor();
  const { data, error } = await cliente.from('pedidos_site').select('*').eq('id', id).maybeSingle();
  conferir(error);
  if (!data) throw new ErroApi('NAO_ENCONTRADO', 'Pedido não encontrado.');
  const pedido = data as Dados;
  let pago = pedido.situacao === 'pago';

  if ((!pago || !pedido.acesso_enviado_em) && pedido.id_externo) {
    const limite = new Date(Date.now() - INTERVALO_DE_CONFERENCIA_MS).toISOString();
    const { data: vez, error: erroVez } = await cliente
      .from('pedidos_site')
      .update({ conferido_em: new Date().toISOString() })
      .eq('id', id)
      .lt('conferido_em', limite)
      .select('id')
      .maybeSingle();
    conferir(erroVez);
    if (vez) {
      try {
        if (!pago) {
          if (pedido.metodo === 'pix' && ehTodoMes(pedido)) pago = (await consultarAutorizacaoPix(pedido.id_externo as string)).situacao === 'ACTIVE';
          const cobranca = pago ? null : pedido.metodo === 'cartao' ? await localizarCobrancaDoCartao(pedido.id_externo as string, referencia(id)) : ehTodoMes(pedido) ? null : (pedido.id_externo as string);
          pago = pago || (cobranca !== null && PAGAS.includes((await consultarCobranca(cobranca)).situacao));
        }
        if (pago) await liberarPedido(pedido);
      } catch {
        // A consulta é só um reforço: o aviso do Asaas continua sendo a via principal.
        registrar('aviso', 'pedido_site_nao_conferido', { pedido_id: id });
      }
    }
  }
  const condicoes = (pedido.condicoes ?? {}) as Dados;
  return {
    situacao: pago ? 'pago' : 'aguardando',
    plano: typeof condicoes.planoNome === 'string' ? condicoes.planoNome : '365',
    metodo: pedido.metodo as string,
    valorCentavos: Number(pedido.valor_centavos),
  };
}
