/**
 * Liberação automática de quem compra pelos links de pagamento do Asaas
 * (página de vendas), fora do checkout do aplicativo.
 *
 * Quando um pagamento confirmado chega sem cobrança correspondente no app:
 * 1. busca nome e e-mail do cliente no Asaas;
 * 2. escolhe o plano pelo valor total da compra;
 * 3. cria a conta (ou reaproveita a existente pelo e-mail);
 * 4. registra o pagamento e ativa ou renova a assinatura pela mesma regra do checkout;
 * 5. envia o e-mail com o link para a pessoa criar a própria senha.
 *
 * Idempotente: o pagamento é gravado com o id do Asaas como chave única. Parcelas
 * seguintes de uma compra parcelada não estendem o acesso.
 */
import { chamar } from './asaas';
import { registrarEvento } from './auditoria';
import { operacaoDoCheckout } from './checkout';
import { clienteServidor } from './clienteServidor';
import { origemPermitida } from './cors';
import { ErroApi } from './erros';
import { enviarEmail } from './mensageria';
import { aplicarPagamentoConfirmado } from './pagamentoConfirmacao';

export interface PagamentoExterno {
  id?: string;
  customer?: string;
  value?: number;
  billingType?: string;
  subscription?: string | null;
  installment?: string | null;
  installmentNumber?: number | null;
}

export interface PlanoVenda {
  id: string;
  meses: number;
  precoCentavos: number;
}

type Dados = Record<string, unknown>;

/**
 * Plano pelo total pago. Os preços da página variam com cupom e Pix (anual de
 * R$ 1.000 a R$ 1.188, trimestral de R$ 300 a R$ 329,70, mensal R$ 120), então
 * vale o plano de maior duração cujo preço de tabela, com até 35% de desconto,
 * cabe no valor pago.
 */
export function planoPeloValor(totalCentavos: number, planos: PlanoVenda[]): PlanoVenda | null {
  const ordenados = [...planos].filter((p) => p.meses > 0 && p.precoCentavos > 0).sort((a, b) => b.meses - a.meses);
  for (const p of ordenados) {
    if (totalCentavos >= Math.round(p.precoCentavos * 0.65)) return p;
  }
  return null;
}

/** Só a primeira parcela de uma compra parcelada libera o acesso. */
export function ehParcelaSeguinte(pagamento: PagamentoExterno): boolean {
  return Boolean(pagamento.installment) && typeof pagamento.installmentNumber === 'number' && pagamento.installmentNumber > 1;
}

export function metodoDoPagamento(billingType: string | undefined): 'pix' | 'cartao' {
  return billingType === 'PIX' ? 'pix' : 'cartao';
}

export function textoDoEmail(nome: string, link: string): string {
  const primeiro = nome.trim().split(/\s+/)[0] || 'Olá';
  return [
    `${primeiro}, seja bem-vindo ao 365 Todo Santo Dia.`,
    '',
    'Seu pagamento foi confirmado e o seu acesso ao aplicativo já está liberado.',
    '',
    'Para entrar pela primeira vez, crie a sua senha neste link:',
    link,
    '',
    'Depois, é só entrar no aplicativo com este e-mail e a senha que você criou.',
    '',
    'Com carinho,',
    'Padre Alex',
  ].join('\n');
}

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível liberar o acesso da compra.', { causa: error as Error });
}

async function totalDaCompra(pagamento: PagamentoExterno): Promise<number> {
  const valor = Math.round((pagamento.value ?? 0) * 100);
  if (!pagamento.installment) return valor;
  const parcelamento = await chamar<{ value?: number; paymentValue?: number; installmentCount?: number }>('GET', `/installments/${pagamento.installment}`);
  const porParcelas = Math.round((parcelamento.paymentValue ?? pagamento.value ?? 0) * (parcelamento.installmentCount ?? 1) * 100);
  return Math.max(valor, Math.round((parcelamento.value ?? 0) * 100), porParcelas);
}

/** `_` e `%` são curingas no ilike: sem escapar, um e-mail poderia achar a conta de outra pessoa. */
export const emailExato = (email: string): string => email.replace(/[\\%_]/g, '\\$&');

export async function contaPeloEmail(email: string, nome: string): Promise<{ usuarioId: string; nova: boolean }> {
  const cliente = clienteServidor();
  const { data: existente, error } = await cliente.from('usuarios').select('id').ilike('email', emailExato(email)).maybeSingle();
  conferir(error);
  if (existente) return { usuarioId: existente.id as string, nova: false };

  const { data: criado, error: erroAuth } = await cliente.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { nome, origem: 'compra_asaas' },
  });
  if (erroAuth || !criado.user) {
    // Corrida entre dois avisos do mesmo pagamento: a conta já foi criada pelo outro.
    const { data: outra } = await cliente.from('usuarios').select('id').ilike('email', emailExato(email)).maybeSingle();
    if (outra) return { usuarioId: outra.id as string, nova: false };
    throw new ErroApi('INTERNO', 'Não foi possível criar a conta da compra.', { causa: erroAuth ?? new Error('sem usuário') });
  }
  return { usuarioId: criado.user.id, nova: true };
}

export async function assinanteDoUsuario(usuarioId: string, nome: string): Promise<string> {
  const cliente = clienteServidor();
  const { data, error } = await cliente.from('assinantes').select('id').eq('usuario_id', usuarioId).maybeSingle();
  conferir(error);
  if (data) return data.id as string;
  const { data: criado, error: erroCriacao } = await cliente.from('assinantes').insert({ usuario_id: usuarioId, nome }).select('id').single();
  conferir(erroCriacao);
  return (criado as Dados).id as string;
}

export interface MensagemDeAcesso {
  assunto: string;
  texto: string;
  html?: string;
}

export async function enviarAcesso(
  email: string,
  nome: string,
  nova: boolean,
  chave: string,
  montar?: (link: string) => MensagemDeAcesso,
): Promise<boolean> {
  const cliente = clienteServidor();
  const destino = `${origemPermitida()}/redefinir-senha`;
  const { data, error } = await cliente.auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo: destino } });
  // O app confere o token ao salvar a senha: vale em qualquer aparelho e não se gasta com a prévia do e-mail.
  const token = data?.properties?.hashed_token;
  const link = token ? `${destino}?token_hash=${encodeURIComponent(token)}` : null;
  if (!error && link) {
    const texto = nova
      ? textoDoEmail(nome, link)
      : textoDoEmail(nome, link).replace('Para entrar pela primeira vez, crie a sua senha neste link:', 'Se ainda não tem senha ou esqueceu, crie uma nova neste link:');
    try {
      const enviado = await enviarEmail({ para: email, chaveIdempotencia: chave, ...(montar?.(link) ?? { assunto: 'Seu acesso ao 365 Todo Santo Dia está liberado', texto }) });
      if (enviado) return true;
    } catch {
      // Sem o e-mail próprio, cai no e-mail padrão do Supabase abaixo.
    }
  }
  const { error: erroPadrao } = await cliente.auth.resetPasswordForEmail(email, { redirectTo: destino });
  return !erroPadrao;
}

/**
 * Libera o acesso de uma compra feita fora do app. Retorna true quando tratou o
 * aviso (inclusive quando já estava tratado), false quando não se aplica.
 */
export async function liberarCompraExterna(pagamento: PagamentoExterno): Promise<boolean> {
  const idExterno = pagamento.id;
  const clienteAsaas = pagamento.customer;
  if (!idExterno || !clienteAsaas) return false;
  if (ehParcelaSeguinte(pagamento)) return false;
  const cliente = clienteServidor();

  const { data: jaRegistrado, error: erroRegistro } = await cliente.from('pagamentos').select('id').eq('id_externo', idExterno).maybeSingle();
  conferir(erroRegistro);
  if (jaRegistrado) return true;

  const pessoa = await chamar<{ name?: string; email?: string }>('GET', `/customers/${clienteAsaas}`);
  const email = (pessoa.email ?? '').trim().toLowerCase();
  if (!email || !email.includes('@')) return false;
  const nome = (pessoa.name ?? '').trim() || (email.split('@')[0] ?? 'Assinante');

  const { data: linhasPlanos, error: erroPlanos } = await cliente.from('planos').select('id, meses, preco_centavos').eq('ativo', true).is('arquivado_em', null);
  conferir(erroPlanos);
  const planos = (linhasPlanos ?? []).map((p: Dados) => ({ id: p.id as string, meses: Number(p.meses), precoCentavos: Number(p.preco_centavos) }));
  const total = await totalDaCompra(pagamento);
  const plano = planoPeloValor(total, planos);
  if (!plano) return false;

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
  const operacao = operacaoDoCheckout(
    atual ? { planoId: atual.plano_id as string, situacao: atual.situacao as string, vencimento: (atual.vencimento as string | null) ?? null } : null,
    plano.id,
  );

  const id = crypto.randomUUID();
  const { error: erroPagamento } = await cliente.from('pagamentos').insert({
    id,
    codigo: `PG-${id.slice(0, 8).toUpperCase()}`,
    assinante_id: assinanteId,
    operacao: operacao === 'alteracao' ? 'contratacao' : operacao,
    condicoes: { planoId: plano.id, meses: plano.meses, origem: 'link_asaas', cobranca: pagamento.subscription ? 'recorrente' : 'avulsa' },
    metodo: metodoDoPagamento(pagamento.billingType),
    parcelas: 1,
    valor_centavos: total,
    situacao: 'aguardando',
    id_externo: idExterno,
    chave_idempotencia: `asaas-link:${idExterno}`,
  });
  // Outro aviso do mesmo pagamento chegou primeiro.
  if ((erroPagamento as { code?: string } | null)?.code === '23505') return true;
  conferir(erroPagamento);

  await aplicarPagamentoConfirmado(id);
  const avisado = operacao === 'contratacao' || operacao === 'reativacao' || nova ? await enviarAcesso(email, nome, nova, `acesso:${idExterno}`) : false;

  await registrarEvento({
    categoria: 'pagamento',
    acao: 'acesso_liberado_compra',
    ator: { id: '', nome: 'Asaas', perfil: 'sistema' },
    alvoUsuarioId: usuarioId,
    resultado: 'sucesso',
    detalhe: `Acesso liberado por compra na página de vendas (${plano.meses} meses).`,
    dados: { pagamento_id: id, conta_nova: nova, email_enviado: avisado },
  });
  return true;
}
