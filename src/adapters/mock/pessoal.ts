/**
 * Adaptadores simulados do PROMPT 07: Meu Diário e Meu Planner. Tudo fica no IndexedDB deste
 * aparelho, numa coleção por tipo, com chave começando pelo assinante: a troca de conta nunca
 * mostra registros de outra pessoa (DT-056). A fila de sincronização guarda só identificadores
 * e versões, nunca o texto. Fase 2: servidor com autorização e criptografia (SEGURANCA 3).
 */
import { IDS } from '@/mocks/dados';
import * as acervo from '@/mocks/pessoal';
import { criarRepositorioLocal, type RepositorioLocal } from '@/storage/repositorioLocal';
import type { AtribuicaoPergunta, Habito, Id, Lembrete, Meta, ObservacaoDia, RascunhoDiario, RegistroDiario, RegistroHumor, Tarefa } from '@/types';
import { planoLibera } from '@/utils/acessoInstitucional';
import type { ColecaoPessoal, DiarioRepository, PlannerRepository } from '../contratos';
import { esperar } from './latencia';
import { baseEditorial } from './editorial';
import { escolherPergunta } from './motorPerguntas';
import { visivelAoAssinante } from './publicacao';

type DoAssinante<T> = T & { assinanteId: Id };
const chave = (...partes: string[]) => partes.join(':');

export const registrosDiario = criarRepositorioLocal<DoAssinante<RegistroDiario>>('diario_registros');
/** Rascunho em andamento: só no aparelho, fora da sincronização. */
const rascunhos = criarRepositorioLocal<DoAssinante<RascunhoDiario>>('diario_rascunhos', { sincronizar: false });
const atribuicoes = criarRepositorioLocal<DoAssinante<AtribuicaoPergunta>>('diario_atribuicoes');
/** Mesma coleção do registro emocional do PROMPT 05 (não é uma segunda base). */
const humores = criarRepositorioLocal<DoAssinante<RegistroHumor>>('humores');
const tarefas = criarRepositorioLocal<DoAssinante<Tarefa>>('planner_tarefas');
const metas = criarRepositorioLocal<DoAssinante<Meta>>('planner_metas');
const habitos = criarRepositorioLocal<DoAssinante<Habito>>('planner_habitos');
const lembretes = criarRepositorioLocal<DoAssinante<Lembrete>>('planner_lembretes');
const observacoes = criarRepositorioLocal<DoAssinante<ObservacaoDia>>('planner_observacoes');
const sementes = criarRepositorioLocal<{ gravadaEm: string }>('sementes_pessoais', { sincronizar: false });

const sem = <T extends { assinanteId: Id }>({ assinanteId, ...resto }: T): Omit<T, 'assinanteId'> => (void assinanteId, resto);

async function doAssinante<T extends { assinanteId: Id }>(repo: RepositorioLocal<T>, assinanteId: Id): Promise<Array<Omit<T, 'assinanteId'>>> {
  return (await repo.listar()).map((r) => r.dados).filter((d) => d.assinanteId === assinanteId).map(sem);
}

/** Registros fictícios só para a conta de demonstração, gravados uma única vez. */
export async function garantirDemonstracao(assinanteId: Id): Promise<void> {
  if (assinanteId !== IDS.assinanteDemo || (await sementes.obter(assinanteId))) return;
  const s = acervo.sementeDemonstracao;
  const gravar = <T extends { id: string }>(repo: RepositorioLocal<DoAssinante<T>>, itens: T[]) => Promise.all(itens.map((i) => repo.salvar(chave(assinanteId, i.id), { ...i, assinanteId })));
  await Promise.all([
    gravar(registrosDiario, s.registros),
    gravar(tarefas, s.tarefas),
    gravar(metas, s.metas),
    gravar(habitos, s.habitos),
    gravar(lembretes, s.lembretes),
    gravar(observacoes, s.observacoes),
    ...s.humores.map(async (h) => {
      if (!(await humores.obter(chave(assinanteId, h.data)))) await humores.salvar(chave(assinanteId, h.data), { ...h, assinanteId });
    }),
    ...s.atribuicoes.map((a) => atribuicoes.salvar(chave(assinanteId, a.data), { ...a, assinanteId })),
  ]);
  await sementes.salvar(assinanteId, { gravadaEm: new Date().toISOString() });
}

function colecao<T extends { id: string }>(repo: RepositorioLocal<DoAssinante<T>>): ColecaoPessoal<T> {
  return {
    async listar(assinanteId) {
      await garantirDemonstracao(assinanteId);
      return esperar((await doAssinante(repo, assinanteId)) as unknown as T[]);
    },
    async salvar(assinanteId, item) {
      await repo.salvar(chave(assinanteId, item.id), { ...item, assinanteId });
    },
    async excluir(assinanteId, id) {
      await repo.remover(chave(assinanteId, id));
    },
  };
}

const plano = (p: { planosAutorizados: Id[] }, planoId: Id | null) => planoLibera(p.planosAutorizados, planoId);

export const diarioMock: DiarioRepository = {
  listarCategoriasPergunta: async () => esperar((await baseEditorial()).categoriasPergunta),
  async obterPerguntaDoDia(assinanteId, data, { jornadasAtivas, planoId, simular = false }) {
    if (!simular) await garantirDemonstracao(assinanteId);
    const gravada = simular ? undefined : await atribuicoes.obter(chave(assinanteId, data));
    if (gravada) return esperar(sem(gravada.dados));
    const anteriores = simular ? [] : ((await doAssinante(atribuicoes, assinanteId)) as AtribuicaoPergunta[]);
    const base = await baseEditorial();
    const perguntas = base.perguntas.filter((p) => visivelAoAssinante(p) && plano(p, planoId));
    const escolha = escolherPergunta({ perguntas, programacao: base.programacaoPerguntas, data, jornadasAtivas, anteriores });
    if (!escolha) return esperar(null);
    const atribuicao: AtribuicaoPergunta = { data, perguntaId: escolha.pergunta.id, texto: escolha.pergunta.texto, regra: escolha.regra, atribuidaEm: new Date().toISOString() };
    if (simular) return esperar(atribuicao);
    await atribuicoes.salvar(chave(assinanteId, data), { ...atribuicao, assinanteId });
    return esperar(atribuicao);
  },
  obterPergunta: async (id) => esperar((await baseEditorial()).perguntas.find((p) => p.id === id && visivelAoAssinante(p)) ?? null),
  registros: colecao(registrosDiario),
  async obterRascunho(assinanteId, chaveRascunho) {
    const r = await rascunhos.obter(chave(assinanteId, chaveRascunho));
    return esperar(r ? sem(r.dados) : null);
  },
  async salvarRascunho(assinanteId, rascunho) {
    await rascunhos.salvar(chave(assinanteId, rascunho.chave), { ...rascunho, assinanteId });
  },
  async removerRascunho(assinanteId, chaveRascunho) {
    await rascunhos.remover(chave(assinanteId, chaveRascunho));
  },
};

export const plannerMock: PlannerRepository = {
  tarefas: colecao(tarefas),
  metas: colecao(metas),
  habitos: colecao(habitos),
  lembretes: colecao(lembretes),
  observacoes: colecao(observacoes),
  listarModelos: async () => esperar((await baseEditorial()).modelos.filter((m) => visivelAoAssinante(m))),
  listarCategoriasMeta: async () => esperar((await baseEditorial()).categoriasMeta),
};

/** Registro emocional (PROMPT 05) em lista, para o calendário emocional. */
export async function listarHumores(assinanteId: Id): Promise<RegistroHumor[]> {
  await garantirDemonstracao(assinanteId);
  return esperar(((await doAssinante(humores, assinanteId)) as RegistroHumor[]).sort((a, b) => a.data.localeCompare(b.data)));
}
