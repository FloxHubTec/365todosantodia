/**
 * Conta do próprio usuário (PROMPT 08, seções 7 e 37): dados pessoais, senha, exportação e
 * pedido de exclusão. Diário, planner e registros emocionais têm exportação própria e nunca
 * saem por aqui sem a pessoa pedir.
 */
import { repositorios } from '@/adapters';
import { provedorDados } from '@/config/ambiente';
import type { DadosPessoais } from '@/adapters/contratos';
import type { CanalComunicacao, RegistroConsentimento, Sessao } from '@/types';
import { VERSAO_TEXTO_PREFERENCIAS } from '@/utils/preferenciasNotificacao';

export type { DadosPessoais, SolicitacaoExclusao } from '@/adapters/contratos';

export const atualizarDadosPessoais = (usuarioId: string, dados: DadosPessoais) => repositorios.assinantes.atualizarDados(usuarioId, dados);
/** Nas contas reais, o e-mail é também a entrada no aplicativo: trocar pede a senha atual. */
export const trocaDeEmailPedeSenha = () => provedorDados === 'supabase';
export const alterarSenha = (usuarioId: string, atual: string, nova: string) => repositorios.autenticacao.alterarSenha(usuarioId, atual, nova);
export const obterSolicitacaoExclusao = (usuarioId: string) => repositorios.privacidade.obterSolicitacaoExclusao(usuarioId);
export const solicitarExclusao = (usuarioId: string) => repositorios.privacidade.solicitarExclusao(usuarioId);
export const desistirExclusao = (usuarioId: string) => repositorios.privacidade.desistirExclusao(usuarioId);

/**
 * Cópia dos dados da conta, assinatura, pagamentos e uso, em JSON legível. Sem senha, sem
 * dados de cartão e sem registros íntimos (esses têm exportação no próprio diário).
 */
export async function montarExportacaoConta(sessao: Sessao, titularId: string): Promise<string> {
  const [assinatura, pagamentos, eventos, favoritos, progresso, participacoes, praticas] = await Promise.all([
    sessao.assinante ? repositorios.assinaturas.obterAtual(sessao.assinante.id) : Promise.resolve(null),
    sessao.assinante ? repositorios.pagamentos.listar(sessao.assinante.id) : Promise.resolve([]),
    sessao.assinante ? repositorios.assinaturas.listarEventos(sessao.assinante.id) : Promise.resolve([]),
    repositorios.uso.listarFavoritos(titularId),
    repositorios.uso.listarProgresso(titularId),
    repositorios.uso.listarParticipacoes(titularId),
    repositorios.uso.listarPraticas(titularId),
  ]);
  const { usuario, assinante } = sessao;
  const copia = {
    geradoEm: new Date().toISOString(),
    aviso: 'Cópia demonstrativa gerada neste aparelho. Diário, planner e registros emocionais têm exportação própria em Meu Diário.',
    conta: { nome: usuario.nome, email: usuario.email, telefone: usuario.telefone, criadaEm: usuario.criadoEm },
    assinante: assinante ? { numero: assinante.numeroPublico, desde: assinante.dataIngresso } : null,
    assinatura: assinatura && { situacao: assinatura.situacao, inicio: assinatura.inicio, vencimento: assinatura.vencimento, renovacaoAutomatica: assinatura.recorrente, condicoes: assinatura.condicoes && { ...assinatura.condicoes, regraFinanceiraVersao: undefined } },
    pagamentos: pagamentos.map((p) => ({ codigo: p.codigo, operacao: p.operacao, plano: p.condicoes.planoNome, valorCentavos: p.valorCentavos, metodo: p.metodo, parcelas: p.parcelas, situacao: p.situacao, criadoEm: p.criadoEm, confirmadoEm: p.confirmadoEm })),
    historicoAssinatura: eventos.map((e) => ({ tipo: e.tipo, em: e.em })),
    favoritos,
    progresso,
    participacoes,
    praticas,
  };
  return JSON.stringify(copia, null, 2);
}

/**
 * Cada mudança em Preferências de notificações fica registrada com a versão do texto que a pessoa
 * viu (PROMPT 11, seção 21). A escolha vale pela preferência guardada; o registro é o histórico.
 */
export async function registrarAlteracaoPreferencia(assinanteId: string, categoria: string, canal: CanalComunicacao, ligado: boolean, agora: Date = new Date()): Promise<boolean> {
  const r: RegistroConsentimento = { id: `cons-${assinanteId}-${agora.getTime()}-${categoria}-${canal}`, assinanteId, categoria, canal, ligado, em: agora.toISOString(), origem: 'aplicativo', versaoTexto: VERSAO_TEXTO_PREFERENCIAS };
  try {
    await repositorios.relacionamento.registrarConsentimento(r);
    return true;
  } catch {
    return false;
  }
}
