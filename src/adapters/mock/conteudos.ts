/**
 * Adaptadores simulados do PROMPT 05: acervo, distribuição, uso pessoal e downloads.
 * Uso pessoal e downloads ficam no IndexedDB deste aparelho (DT-045).
 */
import * as engajamentoSemente from '@/mocks/administracao';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { AnotacaoAula, ConfiguracaoDistribuicao, Conteudo, Distribuicao, ExecucaoDistribuicao, DownloadConteudo, Jornada, OcorrenciaTecnica, ParticipacaoJornada, PraticaRealizada, ProgressoConteudo, ReferenciaItem, RegistroHumor, TipoFavorito } from '@/types';
import type { ConteudosRepository, DiagnosticoRepository, DistribuicaoRepository, DownloadsRepository, OpcoesSimulacao, OpcoesVisibilidade, UsoRepository } from '../contratos';
import { planoDoTitular } from './baseLocal';
import { acervoComVinculos } from './catalogo';
import { baseEditorial } from './editorial';
import { esperar } from './latencia';
import { decidirDistribuicao } from './motorDistribuicao';
import { sementesDistribuicao } from './sementeDistribuicao';
import { buscarNoAcervo } from './motorBusca';
import { garantirDemonstracao, listarHumores, registrosDiario } from './pessoal';
import { visivelAoAssinante } from './publicacao';
import { CONFIGURACAO_DISTRIBUICAO_PADRAO, chaveDistribuicao } from '@/utils/distribuicao';
import { dataCivil } from '@/utils/formatacao';

/** Só o que o assinante pode ver hoje; a pré-visualização pede também o restante. */
const visiveis = <T extends Conteudo | Jornada>(lista: T[], { incluirNaoPublicados }: OpcoesVisibilidade = {}) =>
  incluirNaoPublicados ? lista.filter((i) => i.statusEditorial !== 'arquivado') : lista.filter((i) => visivelAoAssinante(i));
/** Acervo com os vínculos de plano definidos pela equipe (PROMPT 09): uma só fonte de elegibilidade. */
const publicados = async (opcoes?: OpcoesVisibilidade) => visiveis((await acervoComVinculos()).conteudos, opcoes);
const jornadasVisiveis = async (opcoes?: OpcoesVisibilidade) => visiveis((await acervoComVinculos()).jornadas, opcoes);

/* Coleções locais. Chaves sempre começam pelo assinante. */
const distribuicoes = criarRepositorioLocal<Distribuicao>('distribuicoes');
const ocorrenciasSemInedito = criarRepositorioLocal<{ assinanteId: string; data: string; espaco: string }>('ocorrencias_sem_inedito');
const favoritos = criarRepositorioLocal<{ assinanteId: string; conteudoId: string; tipo?: TipoFavorito; criadoEm: string }>('favoritos');
const participacoes = criarRepositorioLocal<ParticipacaoJornada & { assinanteId: string }>('participacoes');
/** Anotações privadas: fora da fila de sincronização na Fase 1, nunca em diagnósticos. */
/** Ocorrências técnicas sem conteúdo pessoal, para o ADM Master (PROMPTS 09 e 14). */
const ocorrencias = criarRepositorioLocal<OcorrenciaTecnica>('ocorrencias_tecnicas');
const progressos = criarRepositorioLocal<ProgressoConteudo & { assinanteId: string }>('progresso');
const praticas = criarRepositorioLocal<PraticaRealizada & { assinanteId: string }>('praticas');
/** Privado do titular: nunca aparece em administração, relatórios ou logs (RN-05). */
const humores = criarRepositorioLocal<RegistroHumor & { assinanteId: string }>('humores');
const downloads = criarRepositorioLocal<DownloadConteudo & { assinanteId: string }>('downloads');
/** O arquivo em si: só neste aparelho, fora da fila de sincronização. */
const arquivos = criarRepositorioLocal<{ tipo: string; conteudo: ArrayBuffer }>('midias_baixadas', { sincronizar: false });

const chave = (...partes: string[]) => partes.join(':');
/** Uma anotação por aula: id estável, salvar de novo atualiza. */
const idAnotacao = (etapaId: string) => `aula-${etapaId}`;
async function doAssinante<T extends { assinanteId: string }>(repo: { listar: () => Promise<Array<{ dados: T }>> }, assinanteId: string): Promise<T[]> {
  return (await repo.listar()).map((r) => r.dados).filter((d) => d.assinanteId === assinanteId);
}
const sem = <T extends { assinanteId: string }>(registro: T): Omit<T, 'assinanteId'> => {
  const { assinanteId, ...resto } = registro;
  void assinanteId;
  return resto;
};


const ehDomingo = (data: string) => new Date(`${data}T12:00:00Z`).getUTCDay() === 0;
export const conteudosMock: ConteudosRepository = {
  listar: async ({ modulo, categoriaId, ids, biblioteca, incluirNaoPublicados }) => {
    const categoriasDoModulo = modulo ? new Set((await baseEditorial()).categorias.filter((c) => c.modulo === modulo).map((c) => c.id)) : null;
    const categorias = (c: Conteudo) => [c.categoriaId, ...c.categoriasSecundarias];
    return esperar(
      (await publicados({ incluirNaoPublicados })).filter(
        (c) =>
          (ids ? ids.includes(c.id) : !c.somenteEmColecao) &&
          (!categoriasDoModulo || categorias(c).some((id) => categoriasDoModulo.has(id))) &&
          (!categoriaId || categorias(c).includes(categoriaId)) &&
          (!biblioteca || c.bibliotecas.includes(biblioteca)),
      ),
    );
  },
  obter: async (id, opcoes) => esperar((await publicados(opcoes)).find((c) => c.id === id) ?? null),
  listarAutores: async () => esperar((await baseEditorial()).autores),
  listarJornadas: async ({ modulo, tipos, incluirNaoPublicados } = {}) =>
    esperar((await jornadasVisiveis({ incluirNaoPublicados })).filter((j) => (!modulo || j.modulo === modulo) && (!tipos || tipos.includes(j.tipo))).sort((a, b) => a.ordem - b.ordem)),
  obterJornada: async (slug, opcoes) => esperar((await jornadasVisiveis(opcoes)).find((j) => j.slug === slug) ?? null),
  obterEtapa: async (etapaId, opcoes) => {
    for (const jornada of await jornadasVisiveis(opcoes)) {
      const etapa = jornada.etapas.find((e) => e.id === etapaId);
      if (etapa) return esperar({ jornada, etapa });
    }
    return esperar(null);
  },
  obterVitrine: async () => {
    const conteudos = new Set((await publicados()).map((c) => c.id));
    const jornadas = new Set((await jornadasVisiveis()).map((j) => j.id));
    const visivel = (r: ReferenciaItem) => (r.tipo === 'conteudo' ? conteudos.has(r.id) : jornadas.has(r.id));
    const v = (await baseEditorial()).vitrine;
    return esperar({
      areas: v.areas.filter((a) => a.ativa).sort((a, b) => a.ordem - b.ordem),
      destaques: v.destaques.filter(visivel),
      recomendados: v.recomendados.filter(visivel),
      novidades: v.novidades.filter(visivel),
    });
  },
  buscar: async (consulta) => {
    const base = await baseEditorial();
    return esperar(buscarNoAcervo({ conteudos: await publicados(), jornadas: await jornadasVisiveis(), categorias: base.categorias.filter((c) => c.ativa), autores: base.autores }, consulta));
  },
  listarMidias: async () => esperar((await baseEditorial()).midias),
  obterEvangelho: async (data) => esperar((await baseEditorial()).evangelhos.find((e) => e.data === data) ?? null),
  listarHomilias: async (ate) =>
    esperar(
      (await baseEditorial()).evangelhos
        .filter((e) => e.data <= ate && e.reflexao && ehDomingo(e.data))
        .sort((a, b) => b.data.localeCompare(a.data)),
    ),
  obterMensagemDoDia: async (data) => {
    const lista = (await baseEditorial()).mensagens;
    const dia = Math.floor(Date.parse(`${data}T00:00:00Z`) / 86_400_000);
    return esperar(lista.length ? (lista[dia % lista.length] ?? null) : null);
  },
  // Na demonstração os arquivos ficam em pasta pública: o endereço é o próprio cadastro.
  urlDoArquivo: async (conteudoId) => {
    const c = (await baseEditorial()).conteudos.find((x) => x.id === conteudoId);
    if (!c?.arquivoUrl) throw new Error('Conteúdo sem arquivo.');
    return esperar({ url: c.arquivoUrl, expiraEmSegundos: 86_400 });
  },
};

const configuracoes = criarRepositorioLocal<ConfiguracaoDistribuicao>('distribuicao_configuracoes');
const execucoes = criarRepositorioLocal<ExecucaoDistribuicao>('distribuicao_execucoes');

async function versoesConfiguracao(): Promise<ConfiguracaoDistribuicao[]> {
  const locais = (await configuracoes.listar().catch(() => [])).map((r) => r.dados);
  return [...locais, CONFIGURACAO_DISTRIBUICAO_PADRAO].sort((a, b) => b.versao - a.versao);
}

/** Decide com a configuração vigente. A mesma chave serve à tela Hoje e ao processamento diário. */
async function decidirDoDia(assinanteId: string, data: string, { simular = false, planoId: planoPrevia, origem = 'acesso' }: OpcoesSimulacao & { origem?: Distribuicao['origem'] } = {}) {
  const espaco = 'audio_do_dia' as const;
  const historico = await distribuicaoMock.listarHistorico(assinanteId);
  const existente = historico.find((d) => d.data === data && d.espaco === espaco);
  if (existente && !simular) return { distribuicao: existente, criada: false };
  const planoId = simular && planoPrevia !== undefined ? planoPrevia : await planoDoTitular(assinanteId);
  const [base, configuracao] = await Promise.all([baseEditorial(), distribuicaoMock.obterConfiguracao()]);
  const decisao = decidirDistribuicao({ assinanteId, data, espaco, planoId, conteudos: await publicados(), historico: simular ? [] : historico, calendario: base.calendarioAudio, configuracao });
  const midiaId = base.conteudos.find((c) => c.id === decisao.conteudoId)?.midiaId;
  const midiaVersao = midiaId ? (base.midias.find((m) => m.id === midiaId)?.versao ?? null) : null;
  const nova: Distribuicao = { assinanteId, data, espaco, conteudoId: decisao.conteudoId, regra: decisao.regra, criadaEm: new Date().toISOString(), midiaVersao, origem, configuracaoVersao: configuracao.versao };
  if (simular) return { distribuicao: nova, criada: false };
  await distribuicoes.salvar(chaveDistribuicao(assinanteId, data, espaco), nova);
  // Ocorrência para a administração (seção 7). Sem dados pessoais além do id.
  if (decisao.regra === 'sem_inedito') await ocorrenciasSemInedito.salvar(chaveDistribuicao(assinanteId, data, espaco), { assinanteId, data, espaco });
  return { distribuicao: nova, criada: true };
}

export const distribuicaoMock: DistribuicaoRepository = {
  async obterAudioDoDia(assinanteId, data, opcoes = {}) {
    return esperar((await decidirDoDia(assinanteId, data, opcoes)).distribuicao);
  },
  async distribuir(assinanteId, data) {
    return decidirDoDia(assinanteId, data, { origem: 'processamento' });
  },
  async listarHistorico(assinanteId) {
    const locais = await doAssinante(distribuicoes, assinanteId);
    const chaves = new Set(locais.map((d) => chave(d.data, d.espaco)));
    const semente = sementesDistribuicao().filter((d) => d.assinanteId === assinanteId && !chaves.has(chave(d.data, d.espaco)));
    return esperar([...semente, ...locais].sort((a, b) => b.data.localeCompare(a.data)));
  },
  async listarTodas() {
    const locais = (await distribuicoes.listar().catch(() => [])).map((r) => r.dados);
    const chaves = new Set(locais.map((d) => chaveDistribuicao(d.assinanteId, d.data, d.espaco)));
    const semente = sementesDistribuicao().filter((d) => !chaves.has(chaveDistribuicao(d.assinanteId, d.data, d.espaco)));
    return esperar([...semente, ...locais].sort((a, b) => b.data.localeCompare(a.data) || a.assinanteId.localeCompare(b.assinanteId)));
  },
  listarAcervo: async () => esperar((await acervoComVinculos()).conteudos.filter((c) => c.statusEditorial !== 'arquivado')),
  listarCalendario: async () => esperar((await baseEditorial()).calendarioAudio),
  obterConfiguracao: async () => (await versoesConfiguracao())[0] ?? CONFIGURACAO_DISTRIBUICAO_PADRAO,
  listarConfiguracoes: async () => esperar(await versoesConfiguracao()),
  async salvarConfiguracao(configuracao) {
    await configuracoes.salvar(`v${configuracao.versao}`, configuracao);
    await esperar(undefined);
  },
  listarExecucoes: async () => esperar((await execucoes.listar().catch(() => [])).map((r) => r.dados).sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm))),
  async registrarExecucao(execucao) {
    await execucoes.salvar(execucao.id, execucao);
    await esperar(undefined);
  },
};

export const usoMock: UsoRepository = {
  async listarFavoritos(assinanteId) {
    const lista = await doAssinante(favoritos, assinanteId);
    return esperar(lista.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).map((f) => f.conteudoId));
  },
  async definirFavorito(assinanteId, itemId, favorito, tipo = 'conteudo') {
    if (favorito) await favoritos.salvar(chave(assinanteId, itemId), { assinanteId, conteudoId: itemId, tipo, criadoEm: new Date().toISOString() });
    else await favoritos.remover(chave(assinanteId, itemId));
  },
  async listarParticipacoes(assinanteId) {
    const locais = (await doAssinante(participacoes, assinanteId)).map(sem);
    const ids = new Set(locais.map((p) => p.jornadaId));
    // Engajamento de demonstração das outras pessoas da base (PROMPT 09); o que é deste aparelho prevalece.
    return esperar([...(engajamentoSemente.participacoesSemente[assinanteId] ?? []).filter((p) => !ids.has(p.jornadaId)), ...locais]);
  },
  async salvarParticipacao(assinanteId, participacao) {
    await participacoes.salvar(chave(assinanteId, participacao.jornadaId), { ...participacao, assinanteId });
  },
  async obterAnotacao(assinanteId, etapaId) {
    const r = (await registrosDiario.obter(chave(assinanteId, idAnotacao(etapaId))))?.dados;
    return esperar(r ? ({ etapaId, texto: r.texto, atualizadoEm: r.atualizadoEm, vinculo: r.vinculo ?? undefined } satisfies AnotacaoAula) : null);
  },
  async salvarAnotacao(assinanteId, anotacao) {
    const id = idAnotacao(anotacao.etapaId);
    const anterior = (await registrosDiario.obter(chave(assinanteId, id)))?.dados;
    await registrosDiario.salvar(chave(assinanteId, id), {
      id,
      tipo: 'aula',
      titulo: null,
      texto: anotacao.texto,
      data: anterior?.data ?? dataCivil(),
      pergunta: null,
      vinculo: anotacao.vinculo ?? anterior?.vinculo ?? { jornadaId: null, etapaId: anotacao.etapaId, conteudoId: null, titulo: 'Anotação de aula', rota: null },
      criadoEm: anterior?.criadoEm ?? anotacao.atualizadoEm,
      atualizadoEm: anotacao.atualizadoEm,
      assinanteId,
    });
  },
  async listarProgresso(assinanteId) {
    const locais = (await doAssinante(progressos, assinanteId)).map(sem);
    const ids = new Set(locais.map((p) => p.conteudoId));
    return esperar([...(engajamentoSemente.progressoSemente[assinanteId] ?? []).filter((p) => !ids.has(p.conteudoId)), ...locais]);
  },
  async salvarProgresso(assinanteId, progresso) {
    await progressos.salvar(chave(assinanteId, progresso.conteudoId), { ...progresso, assinanteId });
  },
  async listarPraticas(assinanteId) {
    return esperar((await doAssinante(praticas, assinanteId)).map(sem).sort((a, b) => b.realizadaEm.localeCompare(a.realizadaEm)));
  },
  async registrarPratica(assinanteId, pratica) {
    await praticas.salvar(chave(assinanteId, pratica.tipo, pratica.data), { ...pratica, assinanteId });
  },
  async obterHumor(assinanteId, data) {
    const registro = await humores.obter(chave(assinanteId, data));
    return esperar(registro ? sem(registro.dados) : null);
  },
  async salvarHumor(assinanteId, registro) {
    // A demonstração grava o histórico antes, para não sobrescrever uma escolha da pessoa.
    await garantirDemonstracao(assinanteId);
    await humores.salvar(chave(assinanteId, registro.data), { ...registro, assinanteId });
  },
  listarHumores,
};

export const downloadsMock: DownloadsRepository = {
  async listar(assinanteId) {
    return esperar((await doAssinante(downloads, assinanteId)).map(sem));
  },
  async baixar(assinanteId, conteudo, { aoProgresso, sinal }) {
    const id = chave(assinanteId, conteudo.id);
    const registrar = (d: DownloadConteudo) => downloads.salvar(id, { ...d, assinanteId });
    if (!conteudo.permiteDownload || !conteudo.arquivoUrl) throw new Error('Download não autorizado para este conteúdo.');
    await registrar({ conteudoId: conteudo.id, situacao: 'baixando', bytes: 0, baixadoEm: null });
    try {
      const resposta = await fetch(conteudo.arquivoUrl, { signal: sinal });
      if (!resposta.ok || !resposta.body) throw new Error(`HTTP ${resposta.status}`);
      const total = Number(resposta.headers.get('content-length')) || 0;
      const leitor = resposta.body.getReader();
      const partes: Uint8Array[] = [];
      let recebido = 0;
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        partes.push(value);
        recebido += value.byteLength;
        if (total) aoProgresso(Math.min(recebido / total, 1));
      }
      const blob = new Blob(partes as BlobPart[], { type: resposta.headers.get('content-type') ?? conteudo.formato ?? 'application/octet-stream' });
      await arquivos.salvar(id, { tipo: blob.type, conteudo: await blob.arrayBuffer() });
      const pronto: DownloadConteudo = { conteudoId: conteudo.id, situacao: 'concluido', bytes: blob.size, baixadoEm: new Date().toISOString() };
      await registrar(pronto);
      aoProgresso(1);
      return pronto;
    } catch (erro) {
      const situacao = sinal.aborted ? 'interrompido' : 'falha';
      await registrar({ conteudoId: conteudo.id, situacao, bytes: 0, baixadoEm: null });
      throw erro;
    }
  },
  async obterArquivo(assinanteId, conteudoId) {
    const registro = await arquivos.obter(chave(assinanteId, conteudoId));
    return registro ? new Blob([registro.dados.conteudo], { type: registro.dados.tipo }) : null;
  },
  async remover(assinanteId, conteudoId) {
    await arquivos.remover(chave(assinanteId, conteudoId));
    await downloads.remover(chave(assinanteId, conteudoId));
  },
};

export const diagnosticoMock: DiagnosticoRepository = {
  async registrar(ocorrencia) {
    await ocorrencias.salvar(chave(ocorrencia.assinanteId, ocorrencia.ocorridaEm, ocorrencia.tipo), ocorrencia);
  },
  async listar(assinanteId) {
    return esperar((await doAssinante(ocorrencias, assinanteId)).sort((a, b) => b.ocorridaEm.localeCompare(a.ocorridaEm)));
  },
  async listarTodas() {
    return esperar((await ocorrencias.listar().catch(() => [])).map((r) => r.dados).sort((a, b) => b.ocorridaEm.localeCompare(a.ocorridaEm)));
  },
};
