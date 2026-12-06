/**
 * Contratos de dados (DT-004). Páginas e componentes dependem só destas interfaces.
 * Fase 1: implementação em adapters/mock. Fase 2: Supabase, gateway e mensageria.
 * Os contratos não seguem o formato de nenhum provedor específico.
 */
import type {
  Administrador,
  CredenciaisEntrada,
  DadosCadastro,
  ResultadoRestauracao,
  SolicitacaoRecuperacao,
  AnotacaoAula,
  ArquivoMidia,
  Assinante,
  Assinatura,
  Autor,
  Biblioteca,
  ConsultaBusca,
  EtapaJornada,
  OcorrenciaTecnica,
  ParticipacaoJornada,
  ResultadoBusca,
  TipoFavorito,
  TipoJornada,
  VitrineExplorar,
  Categoria,
  Conteudo,
  DataCivil,
  Distribuicao,
  DownloadConteudo,
  EvangelhoDoDia,
  Funcao,
  Jornada,
  PraticaRealizada,
  ProgressoConteudo,
  RegistroHumor,
  ModuloConteudo,
  AtribuicaoPergunta,
  CategoriaPergunta,
  Habito,
  Id,
  Lembrete,
  Meta,
  ModeloPlanner,
  ObservacaoDia,
  PerguntaDiario,
  RascunhoDiario,
  RegistroDiario,
  Tarefa,
  Notificacao,
  Pagina,
  Paginacao,
  Plano,
  Sessao,
  SituacaoAssinatura,
  Usuario,
} from '@/types';

/**
 * Erros de acesso são lançados como ErroAcesso (types/erros), com motivo e mensagem simples.
 * Fase 2: Supabase Auth implementa este contrato; as telas não mudam.
 */
export interface AutenticacaoAdapter {
  entrar(credenciais: CredenciaisEntrada): Promise<Sessao>;
  /** Cria a conta e já inicia a sessão. Conta criada não significa assinatura ativa. */
  cadastrar(dados: DadosCadastro): Promise<Sessao>;
  /** Não revela se o e-mail tem conta: a resposta é sempre a mesma. */
  solicitarRecuperacao(email: string): Promise<SolicitacaoRecuperacao>;
  redefinirSenha(codigo: string, novaSenha: string): Promise<void>;
  restaurarSessao(): Promise<ResultadoRestauracao>;
  sair(): Promise<void>;
  /** Somente Fase 1: perfis de demonstração e entrada sem senha para testes. */
  listarPerfisDemonstracao(): Promise<Usuario[]>;
  entrarDemonstracao(usuarioId: string): Promise<Sessao>;
}

export interface FiltroAssinantes {
  busca?: string;
  situacao?: SituacaoAssinatura;
  planoId?: string;
}

export interface AssinanteResumo {
  assinante: Assinante;
  email: string;
  telefone: string;
  assinatura: Assinatura | null;
  plano: Plano | null;
}

export interface AssinantesRepository {
  /** A mesma consulta alimenta listas e indicadores (RN-06.5). */
  listar(filtro: FiltroAssinantes, paginacao: Paginacao): Promise<Pagina<AssinanteResumo>>;
  obter(id: string): Promise<AssinanteResumo | null>;
  /** Fase 1: imagem já reduzida, guardada só no aparelho. Fase 2: Supabase Storage. */
  atualizarFoto(assinanteId: string, fotoUrl: string | null): Promise<void>;
}

export interface PlanosRepository {
  listar(): Promise<Plano[]>;
}

export interface AssinaturasRepository {
  obterAtual(assinanteId: string): Promise<Assinatura | null>;
}

export interface AdministracaoRepository {
  obterAdministrador(usuarioId: string): Promise<Administrador | null>;
  listarFuncoes(): Promise<Funcao[]>;
}

export interface NotificacoesRepository {
  /** Mais recentes primeiro. Os contadores de não lidas vêm desta mesma lista (RN-06.5). */
  listar(usuarioId: string): Promise<Notificacao[]>;
  marcarComoLida(id: string): Promise<void>;
  marcarTodasComoLidas(usuarioId: string): Promise<void>;
}

export interface CategoriasRepository {
  listar(modulo?: ModuloConteudo): Promise<Categoria[]>;
}

/** Pré-visualização administrativa (PROMPTS 10 e 14): as mesmas telas, com rascunhos e programados. */
export interface OpcoesVisibilidade {
  incluirNaoPublicados?: boolean;
}

/**
 * Sem `ids`, conteúdos vinculados só a uma coleção (`somenteEmColecao`) ficam de fora. A
 * categoria e o módulo consideram também as categorias secundárias (um conteúdo, várias áreas).
 */
export interface FiltroConteudos extends OpcoesVisibilidade {
  modulo?: ModuloConteudo;
  categoriaId?: string;
  ids?: string[];
  biblioteca?: Biblioteca;
}

export interface FiltroJornadas extends OpcoesVisibilidade {
  modulo?: ModuloConteudo;
  tipos?: TipoJornada[];
}

/** Acervo publicado. Fase 2: Supabase, alimentado pela gestão de conteúdos (PROMPT 10). */
export interface ConteudosRepository {
  listar(filtro: FiltroConteudos): Promise<Conteudo[]>;
  obter(id: string, opcoes?: OpcoesVisibilidade): Promise<Conteudo | null>;
  listarAutores(): Promise<Autor[]>;
  listarJornadas(filtro?: FiltroJornadas): Promise<Jornada[]>;
  obterJornada(slug: string, opcoes?: OpcoesVisibilidade): Promise<Jornada | null>;
  /** Aula ou etapa pelo id, com a coleção a que pertence. */
  obterEtapa(etapaId: string, opcoes?: OpcoesVisibilidade): Promise<{ jornada: Jornada; etapa: EtapaJornada } | null>;
  /** Composição do Explorar; referências a itens não visíveis já vêm removidas. */
  obterVitrine(): Promise<VitrineExplorar>;
  /** Busca nos metadados publicados. Fase 2: busca do servidor, mesmo contrato. */
  buscar(consulta: ConsultaBusca): Promise<ResultadoBusca[]>;
  /** Biblioteca centralizada de mídias (gestão no PROMPT 10). */
  listarMidias(): Promise<ArquivoMidia[]>;
  /** Somente o Evangelho daquela data. Sem registro, null: nunca outro dia no lugar. */
  obterEvangelho(data: DataCivil): Promise<EvangelhoDoDia | null>;
  obterMensagemDoDia(data: DataCivil): Promise<string | null>;
}

/** Motor de distribuição (RN-04). Fase 1: simulado no aparelho. Fase 2: servidor. */
export interface DistribuicaoRepository {
  /** Idempotente: o mesmo assinante e dia recebem sempre a mesma resposta. */
  obterAudioDoDia(assinanteId: string, data: DataCivil): Promise<Distribuicao>;
  listarHistorico(assinanteId: string): Promise<Distribuicao[]>;
}

/** Uso pessoal do assinante. Humor é privado do titular (RN-05). */
export interface UsoRepository {
  /** Ids de conteúdos e coleções numa lista única, mais recentes primeiro. */
  listarFavoritos(assinanteId: string): Promise<string[]>;
  definirFavorito(assinanteId: string, itemId: string, favorito: boolean, tipo?: TipoFavorito): Promise<void>;
  listarParticipacoes(assinanteId: string): Promise<ParticipacaoJornada[]>;
  salvarParticipacao(assinanteId: string, participacao: ParticipacaoJornada): Promise<void>;
  /** Anotação de aula: registro do diário do tipo `aula` (PROMPT 07). Nunca em administração ou diagnósticos. */
  obterAnotacao(assinanteId: string, etapaId: string): Promise<AnotacaoAula | null>;
  salvarAnotacao(assinanteId: string, anotacao: AnotacaoAula): Promise<void>;
  listarProgresso(assinanteId: string): Promise<ProgressoConteudo[]>;
  salvarProgresso(assinanteId: string, progresso: ProgressoConteudo): Promise<void>;
  listarPraticas(assinanteId: string): Promise<PraticaRealizada[]>;
  registrarPratica(assinanteId: string, pratica: PraticaRealizada): Promise<void>;
  obterHumor(assinanteId: string, data: DataCivil): Promise<RegistroHumor | null>;
  salvarHumor(assinanteId: string, registro: RegistroHumor): Promise<void>;
  /** Todos os registros emocionais da pessoa, para o calendário emocional (PROMPT 07). */
  listarHumores(assinanteId: string): Promise<RegistroHumor[]>;
}

/** Lista pessoal de um tipo de registro, sempre do próprio titular (RN-05). */
export interface ColecaoPessoal<T extends { id: Id }> {
  listar(assinanteId: Id): Promise<T[]>;
  /** Cria ou atualiza pelo id: salvar de novo nunca duplica. */
  salvar(assinanteId: Id, item: T): Promise<void>;
  excluir(assinanteId: Id, id: Id): Promise<void>;
}

/** Meu Diário (PROMPT 07). Perguntas são editoriais; registros e rascunhos, privados. */
export interface DiarioRepository {
  listarCategoriasPergunta(): Promise<CategoriaPergunta[]>;
  /** A mesma pergunta o dia todo: a escolha é gravada na primeira consulta. */
  obterPerguntaDoDia(assinanteId: Id, data: DataCivil, contexto: { jornadasAtivas: Id[]; planoId: Id | null }): Promise<AtribuicaoPergunta | null>;
  obterPergunta(id: Id): Promise<PerguntaDiario | null>;
  registros: ColecaoPessoal<RegistroDiario>;
  obterRascunho(assinanteId: Id, chave: string): Promise<RascunhoDiario | null>;
  salvarRascunho(assinanteId: Id, rascunho: RascunhoDiario): Promise<void>;
  removerRascunho(assinanteId: Id, chave: string): Promise<void>;
}

/** Meu Planner (PROMPT 07). Modelos e categorias são editoriais; o resto, privado. */
export interface PlannerRepository {
  tarefas: ColecaoPessoal<Tarefa>;
  metas: ColecaoPessoal<Meta>;
  habitos: ColecaoPessoal<Habito>;
  lembretes: ColecaoPessoal<Lembrete>;
  observacoes: ColecaoPessoal<ObservacaoDia>;
  listarModelos(): Promise<ModeloPlanner[]>;
  listarCategoriasMeta(): Promise<string[]>;
}

/** Arquivos baixados ficam só no aparelho. Fase 2: URL assinada e validade (PD-060). */
export interface DownloadsRepository {
  listar(assinanteId: string): Promise<DownloadConteudo[]>;
  baixar(assinanteId: string, conteudo: Conteudo, opcoes: { aoProgresso: (fracao: number) => void; sinal: AbortSignal }): Promise<DownloadConteudo>;
  obterArquivo(assinanteId: string, conteudoId: string): Promise<Blob | null>;
  remover(assinanteId: string, conteudoId: string): Promise<void>;
}

/** Ocorrências técnicas para o diagnóstico futuro do ADM Master (PROMPTS 09 e 14). */
export interface DiagnosticoRepository {
  registrar(ocorrencia: OcorrenciaTecnica): Promise<void>;
  listar(assinanteId: string): Promise<OcorrenciaTecnica[]>;
}

/* Contratos reservados para a Fase 2. Sem implementação na Fase 1. */

export interface ProvedorPagamento {
  criarCobranca(pedido: { assinaturaId: string; metodo: 'pix' | 'cartao'; valorCentavos: number }): Promise<{ idExterno: string; situacao: string }>;
  consultarCobranca(idExterno: string): Promise<{ idExterno: string; situacao: string }>;
}

export interface BeneficiariosRepository {
  listar(): Promise<Array<{ id: string; nomeFantasia: string; situacao: string }>>;
}

export interface AuditoriaRepository {
  /** Somente leitura e somente ADM Master (RN-09). */
  listar(filtro: Record<string, string>, paginacao: Paginacao): Promise<Pagina<{ id: string; ocorridoEm: string; acao: string }>>;
}

export interface ServicoSincronizacao {
  sincronizarPendentes(): Promise<{ enviados: number; falhas: number }>;
}

export interface Repositorios {
  autenticacao: AutenticacaoAdapter;
  assinantes: AssinantesRepository;
  planos: PlanosRepository;
  assinaturas: AssinaturasRepository;
  administracao: AdministracaoRepository;
  notificacoes: NotificacoesRepository;
  categorias: CategoriasRepository;
  conteudos: ConteudosRepository;
  distribuicao: DistribuicaoRepository;
  uso: UsoRepository;
  downloads: DownloadsRepository;
  diagnostico: DiagnosticoRepository;
  diario: DiarioRepository;
  planner: PlannerRepository;
}
