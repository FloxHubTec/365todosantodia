/**
 * Governança na Fase 1 (PROMPT 14). Faz o papel do servidor só para demonstração: fichas de
 * administradores, funções, histórico, eventos de auditoria, sessões de suporte e configurações
 * ficam na base local deste aparelho. Histórico e eventos são somente inserção: não há edição nem
 * exclusão. Armazenamento local não garante imutabilidade (seção 21); isso vem na Fase 2.
 */
import { configuracaoSemente, eventosSemente, fichasSemente, funcoesSemente } from '@/mocks/governanca';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { ConfiguracaoOperacional, EventoAuditoria, FichaAdministrador, Funcao, HistoricoGovernanca, ModuloChave, SessaoSuporte } from '@/types';
import type { GovernancaRepository } from '../contratos';
import { situacoesLocais } from './baseLocal';
import { esperar } from './latencia';

const fichas = criarRepositorioLocal<FichaAdministrador>('demo_administradores', { sincronizar: false });
const funcoes = criarRepositorioLocal<Funcao>('demo_funcoes', { sincronizar: false });
const historico = criarRepositorioLocal<HistoricoGovernanca>('demo_historico_governanca', { sincronizar: false });
const eventos = criarRepositorioLocal<EventoAuditoria>('demo_eventos_auditoria', { sincronizar: false });
const sessoes = criarRepositorioLocal<SessaoSuporte>('demo_sessoes_suporte', { sincronizar: false });
const configuracao = criarRepositorioLocal<ConfiguracaoOperacional>('demo_configuracao_operacional', { sincronizar: false });
const modulosDesativados = criarRepositorioLocal<{ desativados: ModuloChave[] }>('demo_modulos_desativados', { sincronizar: false });
/** Mesma coleção que a administração grava ao entrar (último acesso conhecido); aqui só leitura. */
const acessos = criarRepositorioLocal<{ em: string }>('demo_ultimo_acesso', { sincronizar: false });

/** Coleções que continuam gravando durante a sessão de suporte (o próprio registro da sessão). */
export const COLECOES_DA_SESSAO_DE_SUPORTE = ['demo_eventos_auditoria', 'demo_sessoes_suporte'];

async function mesclar<T>(sementes: T[], repo: { listar: () => Promise<Array<{ id: string; dados: T }>> }, id: (t: T) => string): Promise<T[]> {
  const mapa = new Map(sementes.map((s) => [id(s), s]));
  for (const r of await repo.listar().catch(() => [])) mapa.set(r.id, r.dados);
  return [...mapa.values()];
}

/** Fichas atuais (semente com as alterações locais). Usadas pela sessão, pelo `pode` e pelas telas. */
export const fichasAtuais = () => mesclar(fichasSemente, fichas, (f) => f.administrador.id);
export const funcoesAtuais = () => mesclar(funcoesSemente, funcoes, (f) => f.id);

export const governancaMock: GovernancaRepository = {
  listarFichas: async () => esperar(await fichasAtuais()),
  async salvarFicha(f) {
    await fichas.salvar(f.administrador.id, f);
    await esperar(undefined);
  },
  async mudarConta({ usuarioId, acao }) {
    await situacoesLocais.salvar(usuarioId, { situacao: acao === 'liberar' ? 'ativo' : acao === 'suspender' ? 'suspenso' : 'excluido' });
    const ficha = (await fichasAtuais()).find((f) => f.administrador.usuarioId === usuarioId);
    if (ficha) await fichas.salvar(ficha.administrador.id, { ...ficha, arquivado: acao === 'excluir', administrador: { ...ficha.administrador, situacao: acao === 'liberar' ? 'ativo' : 'suspenso' } });
    await esperar(undefined);
  },
  listarFuncoes: async () => esperar(await funcoesAtuais()),
  async salvarFuncao(f) {
    await funcoes.salvar(f.id, f);
    await esperar(undefined);
  },
  listarHistorico: async () => esperar((await historico.listar().catch(() => [])).map((r) => r.dados).sort((a, b) => b.em.localeCompare(a.em))),
  async registrarHistorico(h) {
    const registro: HistoricoGovernanca = { ...h, id: crypto.randomUUID(), em: new Date().toISOString() };
    await historico.salvar(registro.id, registro);
    return esperar(registro);
  },
  listarEventos: async () => esperar(await mesclar(eventosSemente, eventos, (e) => e.id)),
  async registrarEvento(e) {
    const evento: EventoAuditoria = { modulo: null, recurso: null, contexto: null, correlacao: null, assinanteNumero: null, chamadoId: null, ...e, id: crypto.randomUUID(), em: new Date().toISOString(), demonstracao: false };
    await eventos.salvar(evento.id, evento);
    return evento;
  },
  listarSessoesSuporte: async () => esperar((await sessoes.listar().catch(() => [])).map((r) => r.dados).sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm))),
  async salvarSessaoSuporte(s) {
    await sessoes.salvar(s.id, s);
  },
  listarUltimosAcessos: async () => Object.fromEntries((await acessos.listar().catch(() => [])).map((r) => [r.id, r.dados.em])),
  obterConfiguracao: async () => esperar((await configuracao.obter('atual').catch(() => null))?.dados ?? configuracaoSemente),
  async salvarConfiguracao(c) {
    await configuracao.salvar('atual', c);
    await esperar(undefined);
  },
  async obterModulosDesativados() {
    return (await modulosDesativados.obter('principal').catch(() => null))?.dados.desativados ?? [];
  },
  async salvarModulosDesativados({ desativados, motivo, por }) {
    await modulosDesativados.salvar('principal', { desativados });
    const registro: HistoricoGovernanca = {
      id: crypto.randomUUID(),
      em: new Date().toISOString(),
      por,
      acao: 'configuracao_alterada',
      alvo: { tipo: 'configuracao', id: 'modulos', rotulo: 'Módulos da plataforma' },
      motivo,
      detalhe: desativados.length ? `Desativados: ${desativados.join(', ')}` : 'Todos os módulos ativos',
    };
    await historico.salvar(registro.id, registro);
    await esperar(undefined);
  },
};
