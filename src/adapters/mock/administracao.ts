/**
 * Administração 365 simulada (PROMPT 09). Monta a base da gestão a partir da mesma base do
 * aplicativo (contas, assinaturas, pagamentos e eventos) e guarda neste aparelho o que a equipe
 * faz: chamados, etiquetas, segmentos, observações, ações de acesso e o registro de operações.
 * Nada é enviado, cobrado ou liberado de verdade. Fase 2: servidor, com autorização no banco.
 */
import * as semente from '@/mocks/administracao';
import * as dados from '@/mocks/dados';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { AcaoAcesso, AtribuicaoEtiqueta, BaseAdministrativa, Chamado, Etiqueta, InteracaoChamado, ObservacaoAdministrativa, RegistroAdministrativo, RegistroCRM, Segmento, Usuario } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { podeEncaminhar, transicaoPermitida } from '@/utils/suporte';
import type { AcessosRepository, AdministracaoRepository, CrmRepository, MudancaChamado, SuporteRepository } from '../contratos';
import { assinaturasSimuladas, carregarBase, contasLocais } from './baseLocal';
import { todosOsEventos, todosOsPagamentos } from './comercial';
import { fichasAtuais, funcoesAtuais } from './governanca';
import { esperar } from './latencia';

const acessosLocais = criarRepositorioLocal<{ em: string }>('demo_ultimo_acesso', { sincronizar: false });
const chamadosLocais = criarRepositorioLocal<Chamado>('demo_chamados', { sincronizar: false });
const etiquetasLocais = criarRepositorioLocal<Etiqueta>('demo_etiquetas', { sincronizar: false });
const atribuicoesLocais = criarRepositorioLocal<AtribuicaoEtiqueta & { ativa: boolean }>('demo_atribuicoes', { sincronizar: false });
const segmentosLocais = criarRepositorioLocal<Segmento & { excluido?: boolean }>('demo_segmentos', { sincronizar: false });
const observacoesLocais = criarRepositorioLocal<ObservacaoAdministrativa>('demo_observacoes', { sincronizar: false });
const acoesLocais = criarRepositorioLocal<AcaoAcesso>('demo_acoes_acesso', { sincronizar: false });
const operacoesLocais = criarRepositorioLocal<RegistroAdministrativo>('demo_registros_admin', { sincronizar: false });

const agoraIso = () => new Date().toISOString();

async function ler<T>(repo: { listar: () => Promise<Array<{ id: string; dados: T }>> }): Promise<Array<{ id: string; dados: T }>> {
  try {
    return await repo.listar();
  } catch {
    return []; // Sem IndexedDB: só os dados de demonstração.
  }
}

/** Semente com as versões locais por cima, pelo mesmo id. */
async function mesclar<T extends { id: string }>(sementes: T[], repo: { listar: () => Promise<Array<{ id: string; dados: T }>> }): Promise<T[]> {
  const mapa = new Map(sementes.map((s) => [s.id, s]));
  for (const r of await ler(repo)) mapa.set(r.id, r.dados);
  return [...mapa.values()];
}

const chaveAtribuicao = (assinanteId: string, etiquetaId: string) => `${assinanteId}:${etiquetaId}`;

async function listarChamados(): Promise<Chamado[]> {
  return (await mesclar(semente.chamadosSemente, chamadosLocais)).sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}

async function listarAtribuicoes(): Promise<AtribuicaoEtiqueta[]> {
  const mapa = new Map(semente.atribuicoesSemente.map((a) => [chaveAtribuicao(a.assinanteId, a.etiquetaId), { ...a, ativa: true }]));
  for (const r of await ler(atribuicoesLocais)) mapa.set(r.id, r.dados);
  return [...mapa.values()].filter((a) => a.ativa).map((a) => ({ assinanteId: a.assinanteId, etiquetaId: a.etiquetaId, em: a.em, por: a.por }));
}

async function listarSegmentos(): Promise<Segmento[]> {
  return (await mesclar<Segmento & { excluido?: boolean }>(semente.segmentosSemente, segmentosLocais)).filter((s) => !s.excluido);
}

async function montarBase(): Promise<BaseAdministrativa> {
  const [base, contas, acessos, eventos, pagamentos, chamados, etiquetas, atribuicoes, segmentos, acoes] = await Promise.all([
    carregarBase(),
    ler(contasLocais),
    ler(acessosLocais),
    todosOsEventos(),
    todosOsPagamentos(),
    listarChamados(),
    mesclar(semente.etiquetasSemente, etiquetasLocais),
    listarAtribuicoes(),
    listarSegmentos(),
    ler(acoesLocais),
  ]);
  const acessoPorUsuario = new Map(acessos.map((a) => [a.id, a.dados.em]));
  const aceitePorUsuario = new Map(contas.map((c) => [c.id, c.dados.aceitaComunicacoes]));
  const registros: RegistroCRM[] = base.assinantes.flatMap((assinante) => {
    const usuario = base.usuarios.find((u) => u.id === assinante.usuarioId);
    if (!usuario || usuario.tipo !== 'assinante') return [];
    const assinatura = base.assinaturas.get(assinante.id) ?? null;
    const local = acessoPorUsuario.get(usuario.id);
    const conhecido = semente.ultimosAcessos[assinante.id] ?? null;
    return [
      {
        assinante,
        email: usuario.email,
        telefone: usuario.telefone,
        cadastradoEm: usuario.criadoEm,
        situacaoConta: usuario.situacao,
        assinatura,
        plano: base.planos.find((p) => p.id === assinatura?.planoId) ?? null,
        ultimoAcessoEm: [local, conhecido].filter((d): d is string => !!d).sort().at(-1) ?? null,
        aceitaComunicacoes: aceitePorUsuario.get(usuario.id) ?? semente.aceitesComunicacao[assinante.id] ?? false,
      },
    ];
  });
  return {
    registros,
    planos: base.planos,
    eventos,
    pagamentos,
    chamados,
    etiquetas,
    atribuicoes,
    segmentos,
    acoesAcesso: acoes.map((a) => a.dados).sort((a, b) => b.em.localeCompare(a.em)),
  };
}

export const administracaoMock: AdministracaoRepository = {
  // Fichas e funções vêm da governança (PROMPT 14): o que o ADM Master muda vale aqui.
  obterAdministrador: async (usuarioId) => esperar((await fichasAtuais()).find((f) => f.administrador.usuarioId === usuarioId)?.administrador ?? null),
  listarFuncoes: async () => esperar(await funcoesAtuais()),
  listarAdministradores: async () =>
    esperar(
      (await fichasAtuais())
        .filter((f) => !f.arquivado)
        .map((f) => {
          const usuario: Usuario = dados.usuarios.find((u) => u.id === f.administrador.usuarioId) ?? {
            id: f.administrador.usuarioId,
            tipo: 'administrador',
            nome: f.nome,
            email: f.email,
            telefone: f.telefone,
            situacao: f.administrador.situacao,
            fotoUrl: f.fotoUrl,
            criadoEm: f.criadoEm,
          };
          return { administrador: f.administrador, usuario };
        }),
    ),
  carregarBase: async () => esperar(await montarBase()),
  async registrarOperacao(registro) {
    const id = crypto.randomUUID();
    await operacoesLocais.salvar(id, { ...registro, id, em: agoraIso() });
  },
  listarOperacoes: async () => esperar((await ler(operacoesLocais)).map((r) => r.dados).sort((a, b) => b.em.localeCompare(a.em))),
  async registrarAcesso(usuarioId) {
    try {
      await acessosLocais.salvar(usuarioId, { em: agoraIso() });
    } catch {
      // Sem armazenamento local o acesso só não fica registrado; a entrada segue normal.
    }
  },
};

/* CRM */

export const crmMock: CrmRepository = {
  async salvarEtiqueta(etiqueta) {
    const nome = etiqueta.nome.trim();
    if (nome.length < 2 || nome.length > 40) throw new ErroAcesso('dados_invalidos');
    await etiquetasLocais.salvar(etiqueta.id, { ...etiqueta, nome });
  },
  async atribuirEtiqueta(assinanteId, etiquetaId, por) {
    await atribuicoesLocais.salvar(chaveAtribuicao(assinanteId, etiquetaId), { assinanteId, etiquetaId, em: agoraIso(), por, ativa: true });
  },
  async removerEtiqueta(assinanteId, etiquetaId) {
    await atribuicoesLocais.salvar(chaveAtribuicao(assinanteId, etiquetaId), { assinanteId, etiquetaId, em: agoraIso(), por: { id: '', nome: '' }, ativa: false });
  },
  async salvarSegmento(segmento) {
    if (segmento.nome.trim().length < 3) throw new ErroAcesso('dados_invalidos');
    await segmentosLocais.salvar(segmento.id, { ...segmento, nome: segmento.nome.trim(), atualizadoEm: agoraIso() });
  },
  async excluirSegmento(id) {
    const atual = (await listarSegmentos()).find((s) => s.id === id);
    if (atual) await segmentosLocais.salvar(id, { ...atual, excluido: true, atualizadoEm: agoraIso() });
  },
  listarObservacoes: async (assinanteId) =>
    esperar((await mesclar(semente.observacoesSemente, observacoesLocais)).filter((o) => o.assinanteId === assinanteId).sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))),
  async salvarObservacao(o) {
    const texto = o.texto.trim();
    if (texto.length < 3 || texto.length > 1000) throw new ErroAcesso('dados_invalidos');
    const existente = (await mesclar(semente.observacoesSemente, observacoesLocais)).find((x) => x.id === o.id);
    const agora = agoraIso();
    const nova: ObservacaoAdministrativa = existente
      ? { ...existente, texto, categoria: o.categoria, visibilidade: o.visibilidade, alteradaEm: agora, versoes: existente.texto === texto ? existente.versoes : [{ texto: existente.texto, alteradaEm: existente.alteradaEm, autorNome: existente.autor.nome }, ...existente.versoes] }
      : { ...o, texto, criadaEm: agora, alteradaEm: agora, versoes: [] };
    await observacoesLocais.salvar(nova.id, nova);
    return esperar(nova);
  },
};

/* Suporte */

function interacao(m: MudancaChamado, extra: Partial<InteracaoChamado>): InteracaoChamado {
  return { id: crypto.randomUUID(), em: agoraIso(), tipo: 'mensagem', autor: m.autor, texto: null, publica: true, ...extra };
}

function aplicarMudanca(c: Chamado, m: MudancaChamado): Chamado {
  const ehEquipe = m.autor.papel !== 'assinante';
  const ehFloxhub = m.autor.papel === 'floxhub';
  const mudarStatus = (para: Chamado['status'], texto: string | null, publica = true): Chamado => {
    const agora = agoraIso();
    return {
      ...c,
      status: para,
      resolvidoEm: para === 'resolvido' ? agora : para === 'reaberto' ? null : c.resolvidoEm,
      encerradoEm: para === 'encerrado' ? agora : para === 'reaberto' ? null : c.encerradoEm,
      historico: [...c.historico, interacao(m, { tipo: 'status', statusDe: c.status, statusPara: para, texto, publica })],
    };
  };
  switch (m.tipo) {
    case 'mensagem': {
      const texto = m.texto.trim();
      if (!texto) throw new ErroAcesso('dados_invalidos');
      const comMensagem = { ...c, historico: [...c.historico, interacao(m, { tipo: 'mensagem', texto })] };
      // A resposta do assinante devolve o pedido para a fila de atendimento.
      if (!ehEquipe && c.status === 'aguardando_informacoes') return { ...mudarStatus('em_atendimento', null), historico: [...comMensagem.historico, interacao(m, { tipo: 'status', statusDe: c.status, statusPara: 'em_atendimento' })] };
      return comMensagem;
    }
    case 'registro_tecnico': {
      // Só a FloxHub registra análise técnica; nunca aparece para a pessoa.
      if (!ehFloxhub || m.texto.trim().length < 5) throw new ErroAcesso('dados_invalidos');
      const nomes = { classificacao: 'Classificação', analise: 'Análise', evento: 'Evento técnico relacionado', correcao: 'Correção' } as const;
      return { ...c, historico: [...c.historico, interacao(m, { tipo: 'registro_tecnico', texto: `${nomes[m.categoria]}: ${m.texto.trim()}`, publica: false })] };
    }
    case 'nota_interna':
      if (!ehEquipe || !m.texto.trim()) throw new ErroAcesso('dados_invalidos');
      return { ...c, historico: [...c.historico, interacao(m, { tipo: 'nota_interna', texto: m.texto.trim(), publica: false })] };
    case 'status':
      if (!ehEquipe) {
        // O assinante só reabre o que foi resolvido ou encerrado.
        if (m.para !== 'reaberto' || !['resolvido', 'encerrado'].includes(c.status)) throw new ErroAcesso('sem_permissao');
        return mudarStatus('reaberto', m.texto?.trim() || null);
      }
      if (!transicaoPermitida(c.status, m.para, ehFloxhub)) throw new ErroAcesso('dados_invalidos');
      return mudarStatus(m.para, m.texto?.trim() || null);
    case 'atribuicao':
      if (!ehEquipe) throw new ErroAcesso('sem_permissao');
      return { ...c, responsavel: m.responsavel, historico: [...c.historico, interacao(m, { tipo: 'atribuicao', texto: m.responsavel ? `Responsável: ${m.responsavel.nome}` : 'Sem responsável', publica: false })] };
    case 'encaminhamento':
      if (!ehEquipe || !podeEncaminhar(c) || m.texto.trim().length < 10) throw new ErroAcesso('dados_invalidos');
      return {
        ...c,
        status: 'encaminhado_floxhub',
        nivel: 'floxhub',
        historico: [...c.historico, interacao(m, { tipo: 'encaminhamento', texto: m.texto.trim(), statusDe: c.status, statusPara: 'encaminhado_floxhub', publica: false })],
      };
    case 'prioridade':
      if (!ehEquipe) throw new ErroAcesso('sem_permissao');
      return { ...c, prioridade: m.prioridade, historico: [...c.historico, interacao(m, { tipo: 'nota_interna', texto: `Prioridade alterada para ${m.prioridade}`, publica: false })] };
  }
}

export const suporteMock: SuporteRepository = {
  listar: async () => esperar(await listarChamados()),
  obter: async (id) => esperar((await listarChamados()).find((c) => c.id === id) ?? null),
  async abrir(d) {
    const assunto = d.assunto.trim();
    const descricao = d.descricao.trim();
    if (assunto.length < 3 || assunto.length > 120 || descricao.length < 10 || descricao.length > 2000) throw new ErroAcesso('dados_invalidos');
    const todos = await listarChamados();
    const ultimo = Math.max(100, ...todos.map((c) => Number(c.numero.replace(/\D/g, '')) || 0));
    const agora = agoraIso();
    const id = crypto.randomUUID();
    const novo: Chamado = {
      id,
      numero: `CH-${String(ultimo + 1).padStart(6, '0')}`,
      assinanteId: d.assinanteId,
      assunto,
      descricao,
      categoria: d.categoria,
      canal: d.canal,
      prioridade: d.prioridade,
      status: 'aberto',
      nivel: 'primeiro_nivel',
      responsavel: null,
      abertoEm: agora,
      atualizadoEm: agora,
      resolvidoEm: null,
      encerradoEm: null,
      historico: [{ id: crypto.randomUUID(), em: agora, tipo: 'abertura', autor: d.autor, texto: descricao, statusPara: 'aberto', publica: true }],
      contextoTecnico: d.contextoTecnico,
    };
    await chamadosLocais.salvar(id, novo);
    return esperar(novo);
  },
  async atualizar(id, mudanca) {
    const atual = (await listarChamados()).find((c) => c.id === id);
    if (!atual) throw new ErroAcesso('desconhecido');
    const novo = { ...aplicarMudanca(atual, mudanca), atualizadoEm: agoraIso() };
    await chamadosLocais.salvar(id, novo);
    return esperar(novo);
  },
};

/* Gestão de acessos */

const DIA_MS = 86_400_000;

export const acessosMock: AcessosRepository = {
  listar: async (assinanteId) => esperar((await ler(acoesLocais)).map((r) => r.dados).filter((a) => !assinanteId || a.assinanteId === assinanteId).sort((a, b) => b.em.localeCompare(a.em))),

  async aplicar({ assinanteId, tipo, justificativa, ate, planoId, autor }) {
    if (justificativa.trim().length < 10) throw new ErroAcesso('dados_invalidos');
    const base = await carregarBase();
    if (!base.assinantes.some((a) => a.id === assinanteId)) throw new ErroAcesso('desconhecido');
    const atual = base.assinaturas.get(assinanteId) ?? null;
    const agora = new Date();
    const futuro = (iso: string | null) => !!iso && Date.parse(iso) > agora.getTime() + DIA_MS / 2;
    const vigente = atual ? Date.parse(atual.vencimento) > agora.getTime() : false;
    let nova = atual;

    switch (tipo) {
      case 'liberacao_excepcional': {
        const plano = base.planos.find((p) => p.id === (planoId ?? atual?.planoId));
        if (!plano || !ate || !futuro(ate)) throw new ErroAcesso('dados_invalidos');
        if (atual && ['ativa', 'em_atraso'].includes(atual.situacao) && vigente) throw new ErroAcesso('dados_invalidos');
        nova = {
          id: atual?.id ?? crypto.randomUUID(),
          assinanteId,
          planoId: plano.id,
          situacao: 'ativa',
          inicio: agora.toISOString(),
          vencimento: ate,
          recorrente: false,
          canceladaEm: null,
          reativadaEm: atual?.reativadaEm ?? null,
          // Sem pagamento: as condições continuam as da última contratação, se houver.
          condicoes: atual?.condicoes ?? null,
          mudancaProgramada: null,
          origem: 'liberacao_excepcional',
        };
        break;
      }
      case 'suspensao':
        if (!atual || atual.situacao === 'suspensa') throw new ErroAcesso('dados_invalidos');
        nova = { ...atual, situacao: 'suspensa', recorrente: false };
        break;
      case 'restabelecimento':
        if (!atual || atual.situacao !== 'suspensa') throw new ErroAcesso('dados_invalidos');
        nova = { ...atual, situacao: vigente ? 'ativa' : 'expirada' };
        break;
      case 'ajuste_vigencia':
        if (!atual || !ate || atual.situacao === 'pendente') throw new ErroAcesso('dados_invalidos');
        nova = { ...atual, vencimento: ate, situacao: ['ativa', 'expirada'].includes(atual.situacao) ? (futuro(ate) ? 'ativa' : 'expirada') : atual.situacao };
        break;
      case 'correcao_situacao': {
        if (!atual) throw new ErroAcesso('dados_invalidos');
        const corrigida = ['ativa', 'em_atraso'].includes(atual.situacao) && !vigente ? 'expirada' : atual.situacao === 'expirada' && vigente ? 'ativa' : null;
        if (!corrigida) throw new ErroAcesso('dados_invalidos');
        nova = { ...atual, situacao: corrigida };
        break;
      }
    }
    if (!nova) throw new ErroAcesso('dados_invalidos');
    await assinaturasSimuladas.salvar(assinanteId, { assinatura: nova });
    const acao: AcaoAcesso = {
      id: crypto.randomUUID(),
      assinanteId,
      tipo,
      justificativa: justificativa.trim(),
      autor,
      em: agora.toISOString(),
      antes: { situacao: atual?.situacao ?? null, vencimento: atual?.vencimento ?? null },
      depois: { situacao: nova.situacao, vencimento: nova.vencimento },
    };
    await acoesLocais.salvar(acao.id, acao);
    return esperar(acao);
  },
};
