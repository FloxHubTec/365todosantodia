/** Repositórios pessoais reais: uso, diário, planner, downloads e diagnóstico. */
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type {
  AnotacaoAula,
  AtribuicaoPergunta,
  CategoriaPergunta,
  DownloadConteudo,
  Habito,
  Id,
  Lembrete,
  Meta,
  ModeloPlanner,
  ObservacaoDia,
  OcorrenciaTecnica,
  ParticipacaoJornada,
  PerguntaDiario,
  PraticaRealizada,
  ProgramacaoPergunta,
  ProgressoConteudo,
  RegistroDiario,
  RegistroHumor,
  RascunhoDiario,
  Tarefa,
} from '@/types';
import type {
  DiarioRepository,
  DiagnosticoRepository,
  DownloadsRepository,
  PlannerRepository,
  UsoRepository,
} from '../contratos';
import {
  clienteSupabase,
  colecaoPessoal,
  listarAdmin,
  listarPessoais,
  obterPessoal,
  removerPessoal,
  salvarPessoal,
  titularDe,
} from './auxiliares';
import { chamarServidor } from './servidor';
import { escolherPergunta } from '@/adapters/mock/motorPerguntas';
import { planoLibera } from '@/utils/acessoInstitucional';

/**
 * Perguntas do Diário e modelos do Planner publicados no painel. Ficam em dados
 * administrativos, sem leitura direta do assinante: o servidor entrega só o que
 * está publicado. Guardado por alguns minutos para não repetir a chamada.
 */
interface MaterialEditorial {
  perguntas: PerguntaDiario[];
  categoriasPergunta: CategoriaPergunta[];
  programacao: ProgramacaoPergunta[];
  modelos: ModeloPlanner[];
  categoriasMeta: string[];
}
let materialGuardado: { valor: Promise<MaterialEditorial>; ate: number } | null = null;
function materialEditorial(): Promise<MaterialEditorial> {
  if (materialGuardado && materialGuardado.ate > Date.now()) return materialGuardado.valor;
  const valor = chamarServidor<MaterialEditorial>(clienteSupabase, '/api/editorial/diario');
  materialGuardado = { valor, ate: Date.now() + 5 * 60_000 };
  valor.catch(() => {
    materialGuardado = null;
  });
  return valor;
}

const arquivos = criarRepositorioLocal<{ tipo: string; conteudo: ArrayBuffer }>('midias_baixadas', { sincronizar: false });
const chaveArquivo = (titular: Id, conteudoId: Id) => `${titular}:${conteudoId}`;

export const usoSupabase: UsoRepository = {
  async listarFavoritos(assinanteId) {
    const itens = await listarPessoais<{ conteudoId: string; criadoEm: string }>('favoritos', assinanteId);
    return itens.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).map((i) => i.conteudoId);
  },
  async definirFavorito(assinanteId, itemId, favorito, tipo = 'conteudo') {
    if (favorito) await salvarPessoal('favoritos', assinanteId, { id: itemId, conteudoId: itemId, tipo, criadoEm: new Date().toISOString() });
    else await removerPessoal('favoritos', assinanteId, itemId);
  },
  listarParticipacoes: (assinanteId) => listarPessoais<ParticipacaoJornada>('participacoes', assinanteId),
  salvarParticipacao: (assinanteId, participacao) => salvarPessoal('participacoes', assinanteId, participacao, participacao.jornadaId),
  async obterAnotacao(assinanteId, etapaId) {
    return (await obterPessoal<AnotacaoAula>('anotacoes', assinanteId, `aula-${etapaId}`)) ?? null;
  },
  async salvarAnotacao(assinanteId, anotacao) {
    await salvarPessoal('anotacoes', assinanteId, anotacao, `aula-${anotacao.etapaId}`);
  },
  listarProgresso: (assinanteId) => listarPessoais<ProgressoConteudo>('progresso', assinanteId),
  salvarProgresso: (assinanteId, progresso) => salvarPessoal('progresso', assinanteId, progresso, progresso.conteudoId),
  listarPraticas: (assinanteId) => listarPessoais<PraticaRealizada>('praticas', assinanteId),
  async registrarPratica(assinanteId, pratica) {
    await salvarPessoal('praticas', assinanteId, pratica, `${pratica.tipo}:${pratica.data}`);
  },
  async obterHumor(assinanteId, data) {
    return (await obterPessoal<RegistroHumor>('humores', assinanteId, data)) ?? null;
  },
  async salvarHumor(assinanteId, registro) {
    await salvarPessoal('humores', assinanteId, registro, registro.data);
  },
  listarHumores: (assinanteId) => listarPessoais<RegistroHumor>('humores', assinanteId),
};

export const diarioSupabase: DiarioRepository = {
  listarCategoriasPergunta: async () => (await materialEditorial()).categoriasPergunta,
  async obterPerguntaDoDia(assinanteId, data, { jornadasAtivas, planoId, simular = false }) {
    const chave = `${assinanteId}:${data}`;
    if (!simular && assinanteId) {
      const atribuida = await obterPessoal<AtribuicaoPergunta>('diario_atribuicoes', assinanteId, chave);
      if (atribuida) return atribuida;
    }
    const material = await materialEditorial();
    const perguntas = material.perguntas.filter((p) => planoLibera(p.planosAutorizados ?? [], planoId));
    const anteriores = simular || !assinanteId ? [] : await listarPessoais<AtribuicaoPergunta>('diario_atribuicoes', assinanteId);
    const escolha = escolherPergunta({ perguntas, programacao: material.programacao, data, jornadasAtivas, anteriores });
    if (!escolha) return null;
    const atribuicao: AtribuicaoPergunta = {
      data,
      perguntaId: escolha.pergunta.id,
      texto: escolha.pergunta.texto,
      regra: escolha.regra,
      atribuidaEm: new Date().toISOString(),
    };
    if (!simular && assinanteId) await salvarPessoal('diario_atribuicoes', assinanteId, atribuicao, chave);
    return atribuicao;
  },
  async obterPergunta(id) {
    return (await materialEditorial()).perguntas.find((p) => p.id === id) ?? null;
  },
  registros: colecaoPessoal<RegistroDiario>('diario_registros'),
  obterRascunho: (assinanteId, chave) => obterPessoal<RascunhoDiario>('diario_rascunhos', assinanteId, chave),
  salvarRascunho: (assinanteId, rascunho) => salvarPessoal('diario_rascunhos', assinanteId, rascunho, rascunho.chave),
  removerRascunho: (assinanteId, chave) => removerPessoal('diario_rascunhos', assinanteId, chave),
};

export const plannerSupabase: PlannerRepository = {
  tarefas: colecaoPessoal<Tarefa>('planner_tarefas'),
  metas: colecaoPessoal<Meta>('planner_metas'),
  habitos: colecaoPessoal<Habito>('planner_habitos'),
  lembretes: colecaoPessoal<Lembrete>('planner_lembretes'),
  observacoes: colecaoPessoal<ObservacaoDia>('planner_observacoes'),
  listarModelos: async () => (await materialEditorial()).modelos,
  async listarCategoriasMeta() {
    return [...(await materialEditorial()).categoriasMeta].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  },
};

export const downloadsSupabase: DownloadsRepository = {
  listar: (assinanteId) => listarPessoais<DownloadConteudo>('downloads', assinanteId),
  async baixar(assinanteId, conteudo, { aoProgresso, sinal }) {
    if (!conteudo.permiteDownload || !conteudo.arquivoUrl) throw new Error('Download não autorizado para este conteúdo.');
    if (sinal.aborted) throw new Error('Download interrompido.');
    const titular = await titularDe(assinanteId);
    const { data } = await clienteSupabase.from('midias').select('tamanho_bytes').eq('id', conteudo.midiaId ?? '').maybeSingle();
    const pronto: DownloadConteudo = {
      conteudoId: conteudo.id,
      situacao: 'concluido',
      bytes: Number(data?.tamanho_bytes ?? conteudo.tamanhoBytes ?? 0),
      baixadoEm: new Date().toISOString(),
    };
    await salvarPessoal('downloads', assinanteId, pronto, conteudo.id);
    aoProgresso(1);
    void titular;
    return pronto;
  },
  async obterArquivo(assinanteId, conteudoId) {
    const titular = await titularDe(assinanteId);
    const registro = await arquivos.obter(chaveArquivo(titular, conteudoId));
    return registro ? new Blob([registro.dados.conteudo], { type: registro.dados.tipo }) : null;
  },
  async remover(assinanteId, conteudoId) {
    const titular = await titularDe(assinanteId);
    await arquivos.remover(chaveArquivo(titular, conteudoId));
    await removerPessoal('downloads', assinanteId, conteudoId);
  },
};

export const diagnosticoSupabase: DiagnosticoRepository = {
  async registrar(ocorrencia) {
    await salvarPessoal('ocorrencias_tecnicas', ocorrencia.assinanteId, ocorrencia, `${ocorrencia.assinanteId}:${ocorrencia.ocorridaEm}:${ocorrencia.tipo}`);
  },
  listar: (assinanteId) => listarPessoais<OcorrenciaTecnica>('ocorrencias_tecnicas', assinanteId),
  async listarTodas() {
    return listarAdmin<OcorrenciaTecnica>('infraestrutura', 'ocorrencias');
  },
};
