/**
 * Contratos de dados (DT-004). Páginas e componentes dependem só destas interfaces.
 * Fase 1: implementação em adapters/mock. Fase 2: Supabase, gateway e mensageria.
 * Os contratos não seguem o formato de nenhum provedor específico.
 */
import type {
  Administrador,
  Assinante,
  Assinatura,
  Categoria,
  Funcao,
  ModuloConteudo,
  Notificacao,
  Pagina,
  Paginacao,
  Plano,
  Sessao,
  SituacaoAssinatura,
  Usuario,
} from '@/types';

export interface AutenticacaoAdapter {
  /** Perfis de demonstração disponíveis (somente Fase 1). */
  listarPerfisDemonstracao(): Promise<Usuario[]>;
  /** Inicia sessão demonstrativa. Não valida credenciais. */
  entrarDemonstracao(usuarioId: string): Promise<Sessao>;
  restaurarSessao(): Promise<Sessao | null>;
  sair(): Promise<void>;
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
  listar(usuarioId: string): Promise<Notificacao[]>;
  marcarComoLida(id: string): Promise<void>;
}

export interface CategoriasRepository {
  listar(modulo?: ModuloConteudo): Promise<Categoria[]>;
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
}
