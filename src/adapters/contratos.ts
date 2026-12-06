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
  Assinante,
  Assinatura,
  Autor,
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

export interface FiltroConteudos {
  modulo?: ModuloConteudo;
  categoriaId?: string;
  ids?: string[];
}

/** Acervo publicado. Fase 2: Supabase, alimentado pela gestão de conteúdos (PROMPT 10). */
export interface ConteudosRepository {
  listar(filtro: FiltroConteudos): Promise<Conteudo[]>;
  obter(id: string): Promise<Conteudo | null>;
  listarAutores(): Promise<Autor[]>;
  listarJornadas(modulo?: ModuloConteudo): Promise<Jornada[]>;
  obterJornada(slug: string): Promise<Jornada | null>;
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
  listarFavoritos(assinanteId: string): Promise<string[]>;
  definirFavorito(assinanteId: string, conteudoId: string, favorito: boolean): Promise<void>;
  listarProgresso(assinanteId: string): Promise<ProgressoConteudo[]>;
  salvarProgresso(assinanteId: string, progresso: ProgressoConteudo): Promise<void>;
  listarPraticas(assinanteId: string): Promise<PraticaRealizada[]>;
  registrarPratica(assinanteId: string, pratica: PraticaRealizada): Promise<void>;
  obterHumor(assinanteId: string, data: DataCivil): Promise<RegistroHumor | null>;
  salvarHumor(assinanteId: string, registro: RegistroHumor): Promise<void>;
}

/** Arquivos baixados ficam só no aparelho. Fase 2: URL assinada e validade (PD-060). */
export interface DownloadsRepository {
  listar(assinanteId: string): Promise<DownloadConteudo[]>;
  baixar(assinanteId: string, conteudo: Conteudo, opcoes: { aoProgresso: (fracao: number) => void; sinal: AbortSignal }): Promise<DownloadConteudo>;
  obterArquivo(assinanteId: string, conteudoId: string): Promise<Blob | null>;
  remover(assinanteId: string, conteudoId: string): Promise<void>;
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
}
