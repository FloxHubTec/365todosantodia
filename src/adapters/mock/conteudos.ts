/**
 * Adaptadores simulados do PROMPT 05: acervo, distribuição, uso pessoal e downloads.
 * Uso pessoal e downloads ficam no IndexedDB deste aparelho (DT-045).
 */
import * as acervo from '@/mocks/conteudos';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { Distribuicao, DownloadConteudo, PraticaRealizada, ProgressoConteudo, RegistroHumor } from '@/types';
import type { ConteudosRepository, DistribuicaoRepository, DownloadsRepository, UsoRepository } from '../contratos';
import { carregarBase } from './baseLocal';
import { esperar } from './latencia';
import { decidirDistribuicao } from './motorDistribuicao';

const publicados = () => acervo.conteudos.filter((c) => c.statusEditorial === 'publicado');

/* Coleções locais. Chaves sempre começam pelo assinante. */
const distribuicoes = criarRepositorioLocal<Distribuicao>('distribuicoes');
const ocorrenciasSemInedito = criarRepositorioLocal<{ assinanteId: string; data: string; espaco: string }>('ocorrencias_sem_inedito');
const favoritos = criarRepositorioLocal<{ assinanteId: string; conteudoId: string; criadoEm: string }>('favoritos');
const progressos = criarRepositorioLocal<ProgressoConteudo & { assinanteId: string }>('progresso');
const praticas = criarRepositorioLocal<PraticaRealizada & { assinanteId: string }>('praticas');
/** Privado do titular: nunca aparece em administração, relatórios ou logs (RN-05). */
const humores = criarRepositorioLocal<RegistroHumor & { assinanteId: string }>('humores');
const downloads = criarRepositorioLocal<DownloadConteudo & { assinanteId: string }>('downloads');
/** O arquivo em si: só neste aparelho, fora da fila de sincronização. */
const arquivos = criarRepositorioLocal<{ tipo: string; conteudo: ArrayBuffer }>('midias_baixadas', { sincronizar: false });

const chave = (...partes: string[]) => partes.join(':');
async function doAssinante<T extends { assinanteId: string }>(repo: { listar: () => Promise<Array<{ dados: T }>> }, assinanteId: string): Promise<T[]> {
  return (await repo.listar()).map((r) => r.dados).filter((d) => d.assinanteId === assinanteId);
}
const sem = <T extends { assinanteId: string }>(registro: T): Omit<T, 'assinanteId'> => {
  const { assinanteId, ...resto } = registro;
  void assinanteId;
  return resto;
};

export const conteudosMock: ConteudosRepository = {
  listar: ({ modulo, categoriaId, ids }) => {
    const categoriasDoModulo = modulo ? new Set(acervo.categoriasConteudo.filter((c) => c.modulo === modulo).map((c) => c.id)) : null;
    return esperar(
      publicados().filter((c) => (!categoriasDoModulo || categoriasDoModulo.has(c.categoriaId)) && (!categoriaId || c.categoriaId === categoriaId) && (!ids || ids.includes(c.id))),
    );
  },
  obter: (id) => esperar(publicados().find((c) => c.id === id) ?? null),
  listarAutores: () => esperar(acervo.autores),
  listarJornadas: (modulo) => esperar(acervo.jornadas.filter((j) => !modulo || j.modulo === modulo)),
  obterJornada: (slug) => esperar(acervo.jornadas.find((j) => j.slug === slug) ?? null),
  obterEvangelho: (data) => esperar(acervo.evangelhos.find((e) => e.data === data) ?? null),
  obterMensagemDoDia: (data) => {
    const lista = acervo.mensagensAcolhimento;
    const dia = Math.floor(Date.parse(`${data}T00:00:00Z`) / 86_400_000);
    return esperar(lista.length ? (lista[dia % lista.length] ?? null) : null);
  },
};

export const distribuicaoMock: DistribuicaoRepository = {
  async obterAudioDoDia(assinanteId, data) {
    const espaco = 'audio_do_dia' as const;
    const historico = await this.listarHistorico(assinanteId);
    const existente = historico.find((d) => d.data === data && d.espaco === espaco);
    if (existente) return esperar(existente);
    const planoId = (await carregarBase()).assinaturas.get(assinanteId)?.planoId ?? null;
    const decisao = decidirDistribuicao({ assinanteId, data, espaco, planoId, conteudos: publicados(), historico, calendario: acervo.calendarioEditorial });
    const nova: Distribuicao = { assinanteId, data, espaco, conteudoId: decisao.conteudoId, regra: decisao.regra, criadaEm: new Date().toISOString() };
    await distribuicoes.salvar(chave(assinanteId, data, espaco), nova);
    // Sinaliza à administração (Central inteligente, PROMPT 11). Sem dados pessoais além do id.
    if (decisao.regra === 'sem_inedito') await ocorrenciasSemInedito.salvar(chave(assinanteId, data, espaco), { assinanteId, data, espaco });
    return esperar(nova);
  },
  async listarHistorico(assinanteId) {
    const locais = await doAssinante(distribuicoes, assinanteId);
    const chaves = new Set(locais.map((d) => chave(d.data, d.espaco)));
    const semente = acervo.distribuicoesSemente.filter((d) => d.assinanteId === assinanteId && !chaves.has(chave(d.data, d.espaco)));
    return esperar([...semente, ...locais].sort((a, b) => b.data.localeCompare(a.data)));
  },
};

export const usoMock: UsoRepository = {
  async listarFavoritos(assinanteId) {
    const lista = await doAssinante(favoritos, assinanteId);
    return esperar(lista.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).map((f) => f.conteudoId));
  },
  async definirFavorito(assinanteId, conteudoId, favorito) {
    if (favorito) await favoritos.salvar(chave(assinanteId, conteudoId), { assinanteId, conteudoId, criadoEm: new Date().toISOString() });
    else await favoritos.remover(chave(assinanteId, conteudoId));
  },
  async listarProgresso(assinanteId) {
    return esperar((await doAssinante(progressos, assinanteId)).map(sem));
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
    await humores.salvar(chave(assinanteId, registro.data), { ...registro, assinanteId });
  },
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
      const blob = new Blob(partes as BlobPart[], { type: resposta.headers.get('content-type') ?? 'audio/webm' });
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
