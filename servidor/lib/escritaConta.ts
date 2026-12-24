/**
 * Escritas administrativas em tabelas de conta, planos, assinaturas, pagamentos,
 * notificações e fila. Hoje essas tabelas só dão leitura ao navegador: a operação
 * legítima passa pelo servidor, que confere a permissão e usa a chave de serviço.
 */
import { aplicarAcaoAcesso } from './acessoExcepcional';
import { ambienteAsaas, confirmarEstornoSandbox, consultarCobranca, estornarPagamento, localizarCobrancaPorCheckout } from './asaas';
import { clienteServidor } from './clienteServidor';
import { exigirPermissaoNoServidor, MODULOS_EXCLUSIVOS_DO_MASTER, MODULOS_SEMPRE_ATIVOS } from './autorizacaoAdministrativa';
import { montarCondicoesDoCheckout, PLANO_GRATIS, operacaoDoCheckout, type MetodoCheckout, type PlanoParaCheckout } from './checkout';
import { assinanteDaConta, type ContaAutenticada } from './conta';
import { ofertaAutomaticaDoPix, preverCupom, regraSplitVigente } from './cupom';
import { salvarDadosDaConta } from './dadosDaConta';
import { removerDaColecao, salvarColecao } from './escritaColecoes';
import { ErroApi } from './erros';
import { aplicarSituacaoExterna } from './pagamentoConfirmacao';
import { cancelarRecorrencias } from './recorrencia';

type Dados = Record<string, unknown>;

const txt = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const objetos = (v: unknown): Dados[] => (Array.isArray(v) ? v.filter((x): x is Dados => !!x && typeof x === 'object' && !Array.isArray(x)) : []);

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível concluir a operação agora.', { causa: error });
}

export interface OperacaoConta {
  modulo: string;
  acoes: string[];
}

/** Operações aceitas e a permissão que cada uma exige, igual ao serviço da SPA. */
export const OPERACOES_CONTA: Record<string, OperacaoConta> = {
  acesso_aplicar: { modulo: 'acessos', acoes: ['autorizar'] },
  perfil_dados: { modulo: 'assinantes', acoes: ['editar'] },
  perfil_foto: { modulo: 'assinantes', acoes: ['editar'] },
  plano_salvar: { modulo: 'planos', acoes: ['visualizar'] },
  plano_descartar_futura: { modulo: 'planos', acoes: ['aprovar'] },
  planos_aplicar_futuras: { modulo: 'planos', acoes: ['visualizar'] },
  planos_item: { modulo: 'planos', acoes: ['gerenciar'] },
  assinatura_cancelar: { modulo: 'assinaturas', acoes: ['visualizar'] },
  assinatura_renovacao: { modulo: 'assinaturas', acoes: ['visualizar'] },
  pagamento_atualizar: { modulo: 'transacoes', acoes: ['gerenciar'] },
  pagamento_reembolso: { modulo: 'reembolsos', acoes: ['criar'] },
  pagamento_reembolso_decidir: { modulo: 'reembolsos', acoes: ['aprovar'] },
  reembolso_historico: { modulo: 'reembolsos', acoes: ['criar', 'aprovar'] },
  notificacao_registrar: { modulo: 'notificacoes', acoes: ['criar'] },
  fila_salvar: { modulo: 'automacoes', acoes: ['gerenciar'] },
  modulos_desativados_salvar: { modulo: 'governanca', acoes: ['gerenciar'] },
};

const ordenados = (v: unknown) => JSON.stringify([...(Array.isArray(v) ? (v as string[]) : [])].sort());
const condicoesComerciaisMudaram = (antes: Dados, depois: Dados): boolean =>
  num(antes.preco_centavos) !== num(depois.precoCentavos) ||
  num(antes.meses) !== num(depois.meses) ||
  txt(antes.cobranca) !== txt(depois.cobranca) ||
  ordenados(antes.metodos) !== ordenados(depois.metodos) ||
  num(antes.parcelas_maximas) !== num(depois.parcelasMaximas);
const beneficiosMudaram = (antes: Dados, depois: Dados): boolean =>
  JSON.stringify(antes.beneficios ?? []) !== JSON.stringify(depois.beneficios ?? []);

/** Colunas de `planos` a partir do plano no formato da interface. */
const colunasDoPlano = (p: Dados) => ({
  nome: txt(p.nome),
  descricao: txt(p.descricao),
  meses: num(p.meses) ?? 1,
  preco_centavos: num(p.precoCentavos) ?? 0,
  beneficios: p.beneficios ?? [],
  ativo: p.ativo !== false,
  ilustrativo: p.ilustrativo === true,
  cobranca: txt(p.cobranca) || 'recorrente',
  metodos: Array.isArray(p.metodos) ? p.metodos.filter((m): m is string => typeof m === 'string') : [],
  parcelas_maximas: num(p.parcelasMaximas) ?? 1,
  renovacao: txt(p.renovacao) || null,
  arquivado_em: txt(p.arquivadoEm) || null,
});

/**
 * Aplica as versões futuras cuja data chegou: a versão em vigor é encerrada, a linha de
 * `planos` recebe as condições novas e a versão futura passa a vigente. Idempotente.
 */
async function aplicarPlanosVencidos(): Promise<number> {
  const cliente = clienteServidor();
  const agora = new Date().toISOString();
  const { data: futuras, error } = await cliente
    .from('planos_versoes')
    .select('*')
    .eq('situacao', 'futura')
    .lte('vigente_desde', agora)
    .order('vigente_desde');
  conferir(error);
  let aplicadas = 0;
  for (const v of futuras ?? []) {
    const dados = (v.dados ?? {}) as Dados;
    // Reivindica a linha antes de mexer no plano: duas cargas ao mesmo tempo não aplicam duas vezes.
    const { data: reivindicada, error: erroReivindicar } = await cliente
      .from('planos_versoes')
      .update({ situacao: 'vigente' })
      .eq('id', v.id as string)
      .eq('situacao', 'futura')
      .select('id')
      .maybeSingle();
    conferir(erroReivindicar);
    if (!reivindicada) continue;
    const { error: erroAnterior } = await cliente
      .from('planos_versoes')
      .update({ situacao: 'encerrada', vigente_ate: v.vigente_desde })
      .eq('plano_id', v.plano_id as string)
      .eq('situacao', 'vigente')
      .neq('id', v.id as string);
    conferir(erroAnterior);
    const { error: erroPlano } = await cliente
      .from('planos')
      .update({ ...colunasDoPlano(dados), versao: v.versao, vigente_desde: v.vigente_desde })
      .eq('id', v.plano_id as string);
    conferir(erroPlano);
    aplicadas += 1;
  }
  return aplicadas;
}

/**
 * Permissão da operação. A regra básica vem de OPERACOES_CONTA; salvar plano ainda
 * distingue criar, mudar condições comerciais, benefícios e situação de venda, como
 * o serviço da SPA faz.
 */
export async function exigirPermissaoDaOperacaoConta(conta: ContaAutenticada, operacao: string, dados: Dados): Promise<void> {
  // Checkout é do próprio assinante: não passa por permissão administrativa.
  if (operacao === 'pagamento_iniciar') {
    const assinante = await assinanteDaConta(conta);
    if (!assinante || assinante.id !== txt(dados.assinanteId)) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');
    return;
  }

  // Pedido de reembolso é do próprio pagamento, sem permissão administrativa.
  if (operacao === 'pagamento_reembolso_solicitar') {
    const assinante = await assinanteDaConta(conta);
    if (!assinante) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');
    const { data, error } = await clienteServidor()
      .from('pagamentos')
      .select('id')
      .eq('id', txt(dados.id))
      .eq('assinante_id', assinante.id)
      .maybeSingle();
    conferir(error);
    if (!data) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');
    return;
  }

  // A própria pessoa edita os próprios dados, sem permissão administrativa.
  // As coleções de gestão conferem a permissão por registro, em escritaColecoes.
  if (operacao === 'colecao_salvar' || operacao === 'colecao_remover') return;
  if (operacao === 'perfil_dados' && txt(dados.usuarioId) === conta.usuario.id) return;
  if (operacao === 'perfil_foto') {
    const assinante = await assinanteDaConta(conta);
    if (assinante && assinante.id === txt(dados.assinanteId)) return;
  }

  const regra = OPERACOES_CONTA[operacao];
  if (!regra) throw new ErroApi('DADOS_INVALIDOS', 'Operação desconhecida.');
  await exigirPermissaoNoServidor(conta, regra.modulo, regra.acoes);
  if (operacao !== 'plano_salvar') return;

  const plano = (dados.plano ?? {}) as Dados;
  const { data, error } = await clienteServidor().from('planos').select('*').eq('id', txt(plano.id)).maybeSingle();
  conferir(error);
  if (!data) {
    await exigirPermissaoNoServidor(conta, 'planos', 'criar');
    return;
  }
  const antes = data as Dados;
  await exigirPermissaoNoServidor(conta, 'planos', 'editar');
  if (condicoesComerciaisMudaram(antes, plano)) await exigirPermissaoNoServidor(conta, 'planos', 'aprovar');
  if (beneficiosMudaram(antes, plano)) await exigirPermissaoNoServidor(conta, 'planos', 'gerenciar');
  if (Boolean(antes.ativo) !== (plano.ativo !== false)) await exigirPermissaoNoServidor(conta, 'planos', 'aprovar');
}

async function assinaturaAtual(assinanteId: string): Promise<Dados | null> {
  const { data, error } = await clienteServidor().from('assinaturas').select('*').eq('assinante_id', assinanteId).order('criado_em', { ascending: false }).limit(1).maybeSingle();
  conferir(error);
  return (data as Dados | null) ?? null;
}

export function planoDoCheckout(r: Dados): PlanoParaCheckout {
  return {
    id: txt(r.id),
    nome: txt(r.nome),
    meses: Number(r.meses),
    precoCentavos: Number(r.preco_centavos),
    beneficios: Array.isArray(r.beneficios) ? r.beneficios.filter((b): b is string => typeof b === 'string') : [],
    ativo: r.ativo === true,
    arquivadoEm: (r.arquivado_em as string | null) ?? null,
    versao: Number(r.versao ?? 1),
    cobranca: r.cobranca === 'unica' ? 'unica' : 'recorrente',
    metodos: Array.isArray(r.metodos) ? r.metodos.filter((m): m is string => typeof m === 'string') : [],
    parcelasMaximas: Math.max(1, Number(r.parcelas_maximas ?? 1)),
  };
}

/** Versão da regra de split válida hoje; o pagamento guarda a versão da venda. */
async function versaoRegraVigente(agora: Date): Promise<number> {
  return (await regraSplitVigente(agora.toISOString().slice(0, 10)))?.versao ?? 0;
}

export async function executarOperacaoConta(conta: ContaAutenticada, operacao: string, dados: Dados): Promise<unknown> {
  const cliente = clienteServidor();
  switch (operacao) {
    case 'perfil_dados':
      await salvarDadosDaConta(conta, dados);
      return null;
    case 'colecao_salvar':
      await salvarColecao(conta, dados);
      return null;
    case 'colecao_remover':
      await removerDaColecao(conta, dados);
      return null;
    case 'acesso_aplicar':
      return aplicarAcaoAcesso(conta, dados);
    case 'perfil_foto': {
      const { error } = await cliente.from('assinantes').update({ foto_url: txt(dados.fotoUrl) || null }).eq('id', txt(dados.assinanteId));
      conferir(error);
      return null;
    }
    case 'plano_salvar': {
      const p = (dados.plano ?? {}) as Dados;
      const id = txt(p.id);
      const agora = new Date().toISOString();
      const alteradaPor = txt(dados.alteradaPor) || 'equipe';
      const aPartirDe = txt(dados.aPartirDe);
      const { data: existente, error: erroLeitura } = await cliente.from('planos').select('*').eq('id', id).maybeSingle();
      conferir(erroLeitura);
      const antes = (existente ?? null) as Dados | null;

      if (!antes) {
        const plano = { ...p, versao: 1, vigenteDesde: agora };
        const { error } = await cliente.from('planos').upsert({ id, ...colunasDoPlano(plano), versao: 1, vigente_desde: agora });
        conferir(error);
        const { error: erroVersao } = await cliente.from('planos_versoes').insert({
          plano_id: id, versao: 1, dados: plano, vigente_desde: agora, situacao: 'vigente', alterada_por: alteradaPor,
        });
        conferir(erroVersao);
        return null;
      }

      const comercial = condicoesComerciaisMudaram(antes, p);

      // Data futura: guarda a versão programada e mantém a atual em vigor até lá.
      if (comercial && aPartirDe && Date.parse(aPartirDe) > Date.now()) {
        const versao = Number(antes.versao ?? 1) + 1;
        const { error: erroLimpeza } = await cliente.from('planos_versoes').delete().eq('plano_id', id).eq('situacao', 'futura');
        conferir(erroLimpeza);
        const { error } = await cliente.from('planos_versoes').insert({
          plano_id: id, versao, dados: { ...p, versao, vigenteDesde: aPartirDe, arquivadoEm: null }, vigente_desde: aPartirDe, situacao: 'futura', alterada_por: alteradaPor,
        });
        conferir(error);
        return null;
      }

      // Mudança de condição comercial vira nova versão (RN-02.11); o número é do servidor.
      const versao = comercial ? Number(antes.versao ?? 1) + 1 : Number(antes.versao ?? 1);
      const vigenteDesde = comercial ? agora : ((antes.vigente_desde as string | undefined) ?? agora);
      const plano = { ...p, versao, vigenteDesde };
      const { error } = await cliente.from('planos').upsert({ id, ...colunasDoPlano(plano), versao, vigente_desde: vigenteDesde });
      conferir(error);
      if (comercial) {
        const { error: erroAnterior } = await cliente.from('planos_versoes').update({ situacao: 'encerrada', vigente_ate: agora }).eq('plano_id', id).eq('situacao', 'vigente');
        conferir(erroAnterior);
        const { error: erroVersao } = await cliente.from('planos_versoes').insert({
          plano_id: id, versao, dados: plano, vigente_desde: agora, situacao: 'vigente', alterada_por: alteradaPor,
        });
        conferir(erroVersao);
      } else {
        // Texto ou situação comercial mudou sem nova versão: a versão em vigor acompanha.
        const { error: erroAtual } = await cliente.from('planos_versoes').update({ dados: plano }).eq('plano_id', id).eq('situacao', 'vigente');
        conferir(erroAtual);
      }
      return null;
    }
    case 'plano_descartar_futura': {
      const { error } = await cliente.from('planos_versoes').delete().eq('plano_id', txt(dados.id)).eq('situacao', 'futura');
      conferir(error);
      return null;
    }
    case 'planos_aplicar_futuras':
      return { aplicadas: await aplicarPlanosVencidos() };
    case 'planos_item': {
      const item = (dados.item ?? {}) as Dados;
      const tipo = txt(item.tipo);
      if (tipo !== 'conteudo' && tipo !== 'jornada') throw new ErroApi('DADOS_INVALIDOS', 'Tipo de item inválido.');
      const tabela = tipo === 'conteudo' ? 'conteudo_planos' : 'jornada_planos';
      const coluna = tipo === 'conteudo' ? 'conteudo_id' : 'jornada_id';
      const id = txt(item.id);
      const { error } = await cliente.from(tabela).delete().eq(coluna, id);
      conferir(error);
      const planoIds = Array.isArray(dados.planoIds) ? dados.planoIds.filter((x): x is string => typeof x === 'string') : [];
      if (planoIds.length) {
        const { error: erroInsercao } = await cliente.from(tabela).insert(planoIds.map((planoId) => ({ [coluna]: id, plano_id: planoId })));
        conferir(erroInsercao);
      }
      // A etapa da jornada acompanha o áudio dela no período grátis.
      if (tipo === 'conteudo') {
        const { data: etapas, error: erroEtapas } = await cliente.from('etapa_conteudos').select('etapa_id').eq('conteudo_id', id);
        conferir(erroEtapas);
        for (const etapaId of new Set((etapas ?? []).map((e) => String(e.etapa_id)))) {
          const { error: erroRetirar } = await cliente.from('etapa_planos').delete().eq('etapa_id', etapaId).eq('plano_id', PLANO_GRATIS);
          conferir(erroRetirar);
          if (!planoIds.includes(PLANO_GRATIS)) continue;
          const { error: erroEtapa } = await cliente.from('etapa_planos').insert({ etapa_id: etapaId, plano_id: PLANO_GRATIS });
          conferir(erroEtapa);
        }
      }
      return null;
    }
    case 'assinatura_cancelar': {
      const atual = await assinaturaAtual(txt(dados.assinanteId));
      if (!atual) throw new ErroApi('NAO_ENCONTRADO', 'Assinatura não encontrada.');
      // Primeiro a cobrança automática: se o provedor não confirmar, nada aparece como cancelado.
      await cancelarRecorrencias(txt(dados.assinanteId));
      const { error } = await cliente.from('assinaturas').update({ situacao: 'cancelada', cancelada_em: new Date().toISOString() }).eq('id', String(atual.id));
      conferir(error);
      const { error: erroHistorico } = await cliente.from('historico_assinaturas').insert({ assinante_id: txt(dados.assinanteId), tipo: 'cancelamento', motivo: txt(dados.motivo) });
      conferir(erroHistorico);
      return null;
    }
    case 'assinatura_renovacao': {
      const atual = await assinaturaAtual(txt(dados.assinanteId));
      if (!atual) throw new ErroApi('NAO_ENCONTRADO', 'Assinatura não encontrada.');
      // Ligar exige autorizar uma nova cobrança; por aqui só se desliga.
      if (dados.ligada === true) throw new ErroApi('DADOS_INVALIDOS', 'Para ligar a renovação automática, contrate de novo escolhendo a cobrança todo mês.');
      await cancelarRecorrencias(txt(dados.assinanteId));
      return null;
    }
    case 'pagamento_iniciar': {
      const assinanteId = txt(dados.assinanteId);
      const planoId = txt(dados.planoId);
      const metodo = txt(dados.metodo) as MetodoCheckout;
      const parcelas = num(dados.parcelas) ?? 1;
      const chave = txt(dados.chaveIdempotencia);
      let cupomCodigo = txt(dados.cupomCodigo).trim().toUpperCase();
      if (!assinanteId || !planoId || !['pix', 'cartao'].includes(metodo) || !Number.isInteger(parcelas) || parcelas < 1 || chave.length < 16) {
        throw new ErroApi('DADOS_INVALIDOS', 'Confira o plano, a forma de pagamento e as parcelas.');
      }

      // Toques repetidos devolvem o mesmo pedido, nunca criam outro.
      const { data: repetido, error: erroRepetido } = await cliente.from('pagamentos').select('*').eq('chave_idempotencia', chave).maybeSingle();
      conferir(erroRepetido);
      if (repetido) {
        if ((repetido as Dados).assinante_id !== assinanteId) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');
        return repetido;
      }

      const { data: planoLinha, error: erroPlano } = await cliente.from('planos').select('*').eq('id', planoId).maybeSingle();
      conferir(erroPlano);
      if (!planoLinha) throw new ErroApi('DADOS_INVALIDOS', 'Este plano não está disponível agora.');
      const plano = planoDoCheckout(planoLinha as Dados);

      const agora = new Date();
      const atual = await assinaturaAtual(assinanteId);
      const operacao = operacaoDoCheckout(
        atual ? { planoId: txt(atual.plano_id), situacao: txt(atual.situacao), vencimento: (atual.vencimento as string | null) ?? null } : null,
        plano.id,
        agora,
      );

      // Cupom: a tela manda só o código; desconto, valor final e limites são conferidos aqui.
      let descontoCentavos = 0;
      if (cupomCodigo) {
        const previa = await preverCupom(cupomCodigo, plano, assinanteId, agora.toISOString().slice(0, 10), metodo);
        if (!previa.valido) throw new ErroApi('DADOS_INVALIDOS', previa.motivo ?? 'Este cupom não pode ser usado.');
        descontoCentavos = previa.descontoCentavos;
      } else if (metodo === 'pix') {
        const oferta = await ofertaAutomaticaDoPix(plano, assinanteId, agora.toISOString().slice(0, 10));
        if (oferta?.codigo) {
          cupomCodigo = oferta.codigo;
          descontoCentavos = oferta.descontoCentavos;
        }
      }

      const condicoes = {
        ...montarCondicoesDoCheckout(plano, metodo, parcelas, await versaoRegraVigente(agora), agora),
        ...(descontoCentavos > 0 ? { cupomCodigo, cupomDescontoCentavos: descontoCentavos } : {}),
        valorCentavos: plano.precoCentavos - descontoCentavos,
      };

      // Primeira contratação: a assinatura fica pendente do pagamento, sem dar acesso.
      if (!atual && operacao === 'contratacao') {
        const hoje = agora.toISOString().slice(0, 10);
        const { error: erroAssinatura } = await cliente.from('assinaturas').insert({
          assinante_id: assinanteId,
          plano_id: plano.id,
          situacao: 'pendente',
          inicio: hoje,
          vencimento: hoje,
          recorrente: false,
          condicoes,
        });
        conferir(erroAssinatura);
      }

      const id = crypto.randomUUID();
      const { data: criado, error: erroCriacao } = await cliente
        .from('pagamentos')
        .insert({
          id,
          codigo: `PG-${id.slice(0, 8).toUpperCase()}`,
          assinante_id: assinanteId,
          operacao,
          condicoes,
          metodo,
          parcelas,
          valor_centavos: plano.precoCentavos - descontoCentavos,
          situacao: 'aguardando',
          expira_em: metodo === 'pix' ? new Date(agora.getTime() + 30 * 60_000).toISOString() : null,
          chave_idempotencia: chave,
        })
        .select('*')
        .single();
      // Corrida entre duas abas: a chave única vence e a segunda lê o mesmo pedido.
      if (erroCriacao?.code === '23505') {
        const { data: mesmo } = await cliente.from('pagamentos').select('*').eq('chave_idempotencia', chave).maybeSingle();
        if (mesmo) return mesmo;
      }
      conferir(erroCriacao);
      return criado;
    }
    case 'pagamento_atualizar': {
      const mudanca = (dados.mudanca ?? {}) as Dados;
      const { error } = await cliente.from('pagamentos').update({ situacao: mudanca.situacao, reembolso: mudanca.reembolso }).eq('id', txt(dados.id));
      conferir(error);
      return null;
    }
    case 'pagamento_reembolso_solicitar': {
      const id = txt(dados.id);
      const { data: pagamento, error } = await cliente.from('pagamentos').select('*').eq('id', id).maybeSingle();
      conferir(error);
      if (!pagamento) throw new ErroApi('NAO_ENCONTRADO', 'Pagamento não encontrado.');
      if (pagamento.situacao !== 'confirmado') throw new ErroApi('DADOS_INVALIDOS', 'Só é possível pedir reembolso de um pagamento confirmado.');
      if (pagamento.reembolso) return pagamento;
      const motivo = txt(dados.motivo).trim().slice(0, 500);
      const { data: atualizado, error: erroPedido } = await cliente
        .from('pagamentos')
        .update({ reembolso: { solicitadaEm: new Date().toISOString(), motivo: motivo || null, situacao: 'em_analise', origem: 'assinante', valorSolicitadoCentavos: null } })
        .eq('id', id)
        .select('*')
        .single();
      conferir(erroPedido);
      return atualizado;
    }
    case 'pagamento_reembolso_decidir': {
      const id = txt(dados.id);
      const aprovar = dados.aprovar === true;
      const justificativa = txt(dados.justificativa).trim().slice(0, 500);
      if (!justificativa) throw new ErroApi('DADOS_INVALIDOS', 'Informe a justificativa da decisão.');
      const { data: pagamento, error } = await cliente.from('pagamentos').select('*').eq('id', id).maybeSingle();
      conferir(error);
      if (!pagamento) throw new ErroApi('NAO_ENCONTRADO', 'Pagamento não encontrado.');
      const pedido = (pagamento.reembolso ?? null) as Dados | null;
      if (!pedido || pedido.situacao !== 'em_analise') throw new ErroApi('DADOS_INVALIDOS', 'Este pedido já foi decidido ou não existe.');

      const iso = new Date().toISOString();
      const valorPago = num(pagamento.valor_centavos) ?? 0;
      const decididoPor = txt(dados.decididoPor) || 'Equipe';

      if (!aprovar) {
        const reembolso = { ...pedido, situacao: 'recusado', valorAprovadoCentavos: null, decididoEm: iso, decididoPor, justificativa, estorno: null };
        const { data: atualizado, error: erroRecusa } = await cliente.from('pagamentos').update({ reembolso }).eq('id', id).select('*').single();
        conferir(erroRecusa);
        return atualizado;
      }

      const valor = num(dados.valorCentavos) ?? num(pedido.valorSolicitadoCentavos) ?? valorPago;
      if (!Number.isInteger(valor) || valor <= 0 || valor > valorPago) throw new ErroApi('DADOS_INVALIDOS', 'O valor do reembolso é inválido.');

      // O estorno no provedor precisa do id da cobrança (`pay_...`). O pagamento do
      // cartão pode ainda guardar o id do checkout que o originou.
      let idExterno = txt(pagamento.id_externo);
      if (!idExterno.startsWith('pay_')) {
        const { data: gateway, error: erroGateway } = await cliente.from('pagamentos_gateway').select('id_externo').eq('pagamento_id', id).maybeSingle();
        conferir(erroGateway);
        const candidato = txt(gateway?.id_externo);
        idExterno = candidato.startsWith('pay_') ? candidato : candidato ? ((await localizarCobrancaPorCheckout(candidato)) ?? '') : '';
      }
      if (!idExterno.startsWith('pay_')) throw new ErroApi('DADOS_INVALIDOS', 'A cobrança ainda não tem identificação do provedor para estorno.');

      let concluido = false;
      try {
        const estorno = await estornarPagamento(idExterno, valor >= valorPago ? null : valor);
        concluido = estorno.situacao === 'REFUNDED';
      } catch (erroEstorno) {
        // Nada mudou no provedor: o pedido continua em análise para nova tentativa.
        const { error: erroFalha } = await cliente
          .from('pagamentos')
          .update({ reembolso: { ...pedido, estorno: { situacao: 'falhou', idExterno, solicitadoEm: iso, mensagem: 'O provedor recusou o estorno.' } } })
          .eq('id', id);
        conferir(erroFalha);
        throw erroEstorno;
      }

      // No Sandbox o estorno só se completa com a confirmação simulada. Se ela
      // falhar, o webhook do Asaas ainda pode concluir o estado.
      if ((await ambienteAsaas()) === 'sandbox') {
        try {
          await confirmarEstornoSandbox(idExterno);
          concluido = (await consultarCobranca(idExterno)).situacao === 'REFUNDED';
        } catch {
          // segue: o pagamento já foi estornado no provedor
        }
      }

      if (concluido) {
        // O provedor já confirmou: aplica o mesmo efeito do webhook (reembolso e,
        // se for o pagamento vigente, cancelamento da assinatura).
        await aplicarSituacaoExterna(id, 'reembolsado', { valorCentavos: valor, idExterno });
      } else {
        const reembolso = {
          ...pedido,
          situacao: 'aprovado',
          valorAprovadoCentavos: valor,
          decididoEm: iso,
          decididoPor,
          justificativa,
          estorno: { situacao: 'processando', idExterno, solicitadoEm: iso },
        };
        const { error: erroAprovacao } = await cliente.from('pagamentos').update({ reembolso }).eq('id', id);
        conferir(erroAprovacao);
      }
      const { data: atualizado, error: erroLeitura } = await cliente.from('pagamentos').select('*').eq('id', id).single();
      conferir(erroLeitura);
      return atualizado;
    }
    case 'pagamento_reembolso': {
      const { error } = await cliente.from('pagamentos').update({ reembolso: dados.reembolso }).eq('id', txt(dados.id));
      conferir(error);
      return null;
    }
    case 'reembolso_historico': {
      const acao = txt(dados.acao);
      if (!['reembolso_solicitado', 'reembolso_aprovado', 'reembolso_recusado'].includes(acao)) throw new ErroApi('DADOS_INVALIDOS', 'Registro de reembolso inválido.');
      const id = crypto.randomUUID();
      const { error } = await cliente.from('dados_administrativos').insert({
        modulo: 'financeiro',
        colecao: 'historico',
        registro_id: id,
        dados: { id, em: new Date().toISOString(), por: txt(dados.por) || 'Equipe', acao, alvoId: txt(dados.alvoId), de: txt(dados.de) || null, para: txt(dados.para) || null, detalhe: txt(dados.detalhe).slice(0, 1000) },
      });
      conferir(error);
      return null;
    }
    case 'notificacao_registrar': {
      const n = (dados.notificacao ?? {}) as Dados;
      const { error } = await cliente.from('notificacoes').upsert({
        id: txt(n.id),
        usuario_id: txt(n.usuarioId),
        titulo: txt(n.titulo),
        texto: txt(n.corpo),
        destino: txt(n.destino) || null,
        criada_em: txt(n.criadaEm) || new Date().toISOString(),
        lida_em: n.lidaEm ?? null,
      }, { onConflict: 'id' });
      conferir(error);
      return null;
    }
    case 'fila_salvar': {
      const itens = objetos(dados.itens);
      if (itens.length) {
        const { error } = await cliente.from('execucoes_automacao').upsert(itens, { onConflict: 'id' });
        conferir(error);
      }
      return null;
    }
    case 'modulos_desativados_salvar': {
      const desativados = Array.isArray(dados.desativados) ? dados.desativados.filter((m): m is string => typeof m === 'string') : [];
      const invalidos = desativados.filter((m) => MODULOS_EXCLUSIVOS_DO_MASTER.has(m) || MODULOS_SEMPRE_ATIVOS.has(m) || !/^[a-z_]{2,40}$/.test(m));
      if (invalidos.length) throw new ErroApi('DADOS_INVALIDOS', 'Um destes módulos não pode ser desativado.');
      const motivo = txt(dados.motivo).trim();
      if (motivo.length < 10) throw new ErroApi('DADOS_INVALIDOS', 'Explique o motivo em pelo menos 10 caracteres.');
      const por = (dados.por ?? {}) as Dados;
      const agora = new Date().toISOString();
      const registro = { id: 'principal', desativados, motivo, atualizadoEm: agora, atualizadoPor: { id: txt(por.id), nome: txt(por.nome) } };
      const { error } = await cliente.from('dados_administrativos').upsert(
        { modulo: 'governanca', colecao: 'modulos_desativados', registro_id: 'principal', dados: registro },
        { onConflict: 'modulo,colecao,registro_id' },
      );
      conferir(error);
      const { error: erroHistorico } = await cliente.from('dados_administrativos').insert({
        modulo: 'governanca',
        colecao: 'historico',
        registro_id: crypto.randomUUID(),
        dados: {
          id: crypto.randomUUID(),
          em: agora,
          por: registro.atualizadoPor,
          acao: 'configuracao_alterada',
          alvo: { tipo: 'configuracao', id: 'modulos', rotulo: 'Módulos da plataforma' },
          motivo,
          detalhe: desativados.length ? `Desativados: ${desativados.join(', ')}` : 'Todos os módulos ativos',
        },
      });
      conferir(erroHistorico);
      return null;
    }
    default:
      throw new ErroApi('DADOS_INVALIDOS', 'Operação desconhecida.');
  }
}
