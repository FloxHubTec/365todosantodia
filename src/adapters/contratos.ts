/**
 * Contratos de dados (DT-004). Páginas e componentes dependem só destas interfaces.
 * Fase 1: implementação em adapters/mock. Fase 2: Supabase, gateway e mensageria.
 * Os contratos não seguem o formato de nenhum provedor específico.
 */
import type { PreferenciasNotificacao } from '@/utils/preferenciasNotificacao';
import type {
  AcaoAcesso,
  ConfiguracaoOperacional,
  EventoAuditoria,
  FichaAdministrador,
  PedidoMudancaConta,
  HistoricoGovernanca,
  NovoEventoAuditoria,
  SessaoSuporte,
  Automacao,
  ConfiguracaoCanal,
  ExecucaoAutomacao,
  ModeloMensagem,
  RegistroConsentimento,
  VersaoRelacionamento,
  AlteracaoEditorial,
  ArquivoEnviado,
  AutorEditorial,
  BaseEditorial,
  TipoItemEditorial,
  VersaoEditorial,
  AutorAdministrativo,
  BaseAdministrativa,
  CategoriaChamado,
  Chamado,
  ContextoTecnico,
  DataISO,
  Etiqueta,
  FatorSegundoFator,
  InteracaoChamado,
  MudancaChamado,
  ModuloChave,
  InscricaoSegundoFator,
  ItemVinculavel,
  ObservacaoAdministrativa,
  PlanoCatalogo,
  PrioridadeChamado,
  RegistroAdministrativo,
  Segmento,
  TipoAcaoAcesso,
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
  ConfiguracaoDistribuicao,
  Distribuicao,
  EspacoDistribuicao,
  ExecucaoDistribuicao,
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
  EventoAssinatura,
  AjusteFinanceiro,
  AnaliseConciliacao,
  Beneficiario,
  ConfiguracaoGateway,
  HistoricoSplit,
  RegraSplit,
  Saque,
  Cupom,
  HistoricoFinanceiro,
  OcorrenciaFinanceira,
  RegistroExterno,
  MetodoPagamento,
  OperacaoAssinatura,
  Pagamento,
  Pagina,
  Paginacao,
  Plano,
  Sessao,
  SituacaoAssinatura,
  Usuario,
  EntradaCriarModeloWhatsapp,
  EntradaCredencial,
  EntradaSalvarCredencial,
  EntradaTesteEmail,
  EntradaTesteWhatsapp,
  EntradaVerificarModeloWhatsapp,
  IntegracaoCredenciais,
  ResultadoCriacaoModeloWhatsapp,
  ResultadoSincronizacaoWhatsapp,
  ResultadoTesteEmail,
  ResultadoTesteIntegracao,
  ResultadoTesteWhatsapp,
  ResultadoVerificacaoModeloWhatsapp,
} from '@/types';

/**
 * Erros de acesso são lançados como ErroAcesso (types/erros), com motivo e mensagem simples.
 * Fase 2: Supabase Auth implementa este contrato; as telas não mudam.
 */
/** Fator de segundo fator já inscrito. */
/**
 * Segundo fator (TOTP) no mesmo molde da autenticação. Opcional: só o adaptador
 * real oferece. Na demonstração não existe, e a interface não mostra a seção.
 */
export interface SegundoFatorAdapter {
  listar(): Promise<FatorSegundoFator[]>;
  iniciarInscricao(nome: string): Promise<InscricaoSegundoFator>;
  confirmarInscricao(fatorId: string, codigo: string): Promise<void>;
  remover(fatorId: string): Promise<void>;
  /** Desafio pendente depois da senha, quando a conta tem fator verificado. */
  desafioPendente(): Promise<{ fatorId: string } | null>;
  verificarDesafio(fatorId: string, codigo: string): Promise<void>;
  /** Depois de verificar, monta a sessão da conta. */
  concluirEntrada(): Promise<Sessao>;
}

/** Candidatos da sessão de suporte. */
export interface AlvosSuporte {
  assinantes: Array<{ id: string; nome: string; numero: string; email: string }>;
  administradores: Array<{ id: string; nome: string; email: string; departamento: string }>;
}

/**
 * Sessão de suporte apoiada no servidor real: escopo, prazo e auditoria ficam lá.
 * Só o adaptador real oferece; a demonstração continua com o repositório local.
 */
export interface SuporteServidor {
  listarAlvos(): Promise<AlvosSuporte>;
  listarSessoes(): Promise<SessaoSuporte[]>;
  iniciar(pedido: { tipo: 'assinante' | 'administrador'; alvoId: string; motivo: string; chamadoId: string | null }): Promise<SessaoSuporte>;
  encerrar(id: string): Promise<SessaoSuporte | null>;
  prepararQuadro(id: string): Promise<{ registro: SessaoSuporte; identidade: Sessao } | null>;
}

export interface AutenticacaoAdapter {
  entrar(credenciais: CredenciaisEntrada): Promise<Sessao>;
  /** Cria a conta e já inicia a sessão. Conta criada não significa assinatura ativa. */
  cadastrar(dados: DadosCadastro): Promise<Sessao>;
  /** Não revela se o e-mail tem conta: a resposta é sempre a mesma. */
  solicitarRecuperacao(email: string): Promise<SolicitacaoRecuperacao>;
  redefinirSenha(codigo: string, novaSenha: string): Promise<void>;
  restaurarSessao(): Promise<ResultadoRestauracao>;
  sair(): Promise<void>;
  /** Confere a senha atual antes de trocar. A senha nunca é guardada nem registrada. */
  alterarSenha(usuarioId: string, senhaAtual: string, novaSenha: string): Promise<void>;
  /** Somente Fase 1: perfis de demonstração e entrada sem senha para testes. */
  listarPerfisDemonstracao(): Promise<Usuario[]>;
  entrarDemonstracao(usuarioId: string): Promise<Sessao>;
  /**
   * Sessão de suporte (PROMPT 14): monta a identidade de outra conta para leitura, sem senha e sem
   * guardar nada neste aparelho. Fase 2: o servidor emite um acesso de leitura com escopo e prazo.
   */
  identidadeParaSuporte(usuarioId: string): Promise<Sessao | null>;
  /** Segundo fator, quando o provedor real oferece. */
  mfa?: SegundoFatorAdapter;
  /** Sessão de suporte no servidor, quando o provedor real oferece. */
  suporteServidor?: SuporteServidor;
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
  /** Nome, e-mail e telefone da conta. O número de assinante nunca muda (RN-01.4). */
  atualizarDados(usuarioId: string, dados: DadosPessoais): Promise<void>;
}

export interface DadosPessoais {
  nome: string;
  email: string;
  telefone: string;
  /** CPF ou CNPJ em dígitos, necessário para cobranças no provedor. */
  cpfCnpj?: string;
  /** Exigida só para trocar o e-mail de entrada, nas contas reais. */
  senhaAtual?: string;
}

export interface PlanosRepository {
  /** Versão atual de cada plano, à venda ou não; a tela de contratação mostra só os à venda. */
  listar(): Promise<Plano[]>;
  /** Catálogo com versões encerradas e versão futura (PROMPT 09, seção 20). */
  listarCatalogo(): Promise<PlanoCatalogo[]>;
  obterCatalogo(id: Id): Promise<PlanoCatalogo | null>;
  /**
   * Cria ou atualiza. Mudança de condição comercial gera nova versão, agora ou na data
   * informada; assinaturas contratadas não mudam (RN-02.11).
   */
  salvar(plano: Plano, opcoes: { aPartirDe: DataISO | null; alteradaPor: string }): Promise<PlanoCatalogo>;
  descartarVersaoFutura(id: Id): Promise<void>;
  /** Coleções e conteúdos do acervo que podem ser vinculados a planos (seção 19). */
  listarItensVinculaveis(): Promise<ItemVinculavel[]>;
  /** Única fonte dos planos que liberam um item: a mesma da elegibilidade do aplicativo. */
  definirPlanosDoItem(item: { id: Id; tipo: 'conteudo' | 'jornada' }, planoIds: Id[]): Promise<void>;
}

export interface AssinaturasRepository {
  obterAtual(assinanteId: string): Promise<Assinatura | null>;
  /** Começa os 3 dias grátis da própria pessoa, uma única vez. */
  iniciarPeriodoGratis(assinanteId: string): Promise<void>;
  /** A pessoa confirmou que entrou no grupo do WhatsApp do período grátis. */
  confirmarGrupoGratis(assinanteId: string): Promise<void>;
  listarEventos(assinanteId: string): Promise<EventoAssinatura[]>;
  /** Encerra a renovação e marca o cancelamento; o acesso segue até o vencimento (RN-02.3, PD-020). */
  cancelar(assinanteId: string, motivo: string | null): Promise<Assinatura>;
  definirRenovacaoAutomatica(assinanteId: string, ligada: boolean): Promise<Assinatura>;
}

export interface NovoPagamento {
  assinanteId: string;
  planoId: string;
  operacao: OperacaoAssinatura;
  metodo: MetodoPagamento;
  parcelas: number;
  /** A mesma chave devolve o mesmo pagamento: toques repetidos não duplicam. */
  chaveIdempotencia: string;
  /** Código do cupom, quando a pessoa aplicou um. O servidor revalida e decide o desconto. */
  cupomCodigo?: string;
}

/** Prévia do cupom antes de confirmar o pagamento. O valor final é decidido no servidor. */
export interface PreviaCupom {
  valido: boolean;
  motivo: string | null;
  descontoCentavos: number;
  finalCentavos: number;
  /** Código da oferta aplicada sozinha no PIX. */
  codigo?: string;
}

export type ResultadoCartao = 'aprovado' | 'recusado' | 'falha';

/** Cartões fictícios da Fase 1. Nenhum número de cartão é digitado ou guardado. */
export interface CartaoDemonstracao {
  id: ResultadoCartao;
  final: string;
  descricao: string;
}

/**
 * Pagamentos do assinante. Fase 1: simulados no aparelho. Fase 2: o servidor cria a cobrança
 * no provedor e confirma pelo webhook (RN-10.6); as telas não mudam.
 */
export interface CobrancaPix {
  codigo: string;
  imagem: string | null;
  expiraEm: string | null;
  /** O servidor está no Sandbox do provedor: a simulação de pagamento é permitida. */
  sandbox: boolean;
}

export interface PagamentosRepository {
  listar(assinanteId: string): Promise<Pagamento[]>;
  obter(assinanteId: string, id: string): Promise<Pagamento | null>;
  iniciar(pedido: NovoPagamento): Promise<Pagamento>;
  /** Confere o cupom para o plano e devolve o desconto previsto (o servidor revalida ao cobrar). */
  /** Sem código, devolve a oferta automática do PIX, se houver. */
  preverCupom(planoId: string, codigo: string, metodo: MetodoPagamento): Promise<PreviaCupom>;
  /** Código PIX real do servidor; null na demonstração. */
  obterCobrancaPix(assinanteId: string, id: string): Promise<CobrancaPix | null>;
  /** Pergunta ao provedor e aplica a confirmação se já foi pago. */
  verificarPagamento(assinanteId: string, id: string): Promise<Pagamento>;
  /** Endereço do checkout hospedado do cartão; null na demonstração. */
  iniciarCobrancaCartao(assinanteId: string, id: string): Promise<string | null>;
  /** Só no Sandbox: pede ao provedor a confirmação da cobrança. */
  simularPagamentoSandbox(assinanteId: string, id: string): Promise<void>;
  listarCartoesDemonstracao(): Promise<CartaoDemonstracao[]>;
  pagarComCartao(assinanteId: string, id: string, cartao: ResultadoCartao): Promise<{ pagamento: Pagamento; resultado: ResultadoCartao }>;
  /** Somente Fase 1: resposta simulada do banco ao PIX. */
  simularRetornoPix(assinanteId: string, id: string, resultado: 'confirmado' | 'expirado'): Promise<Pagamento>;
  /** Registra o pedido. A análise e a devolução são do PROMPT 12 e da Fase 2. */
  solicitarReembolso(assinanteId: string, id: string, motivo: string | null): Promise<Pagamento>;
}

/**
 * Central financeira (PROMPT 12). Fase 1: o adaptador simulado faz o papel do servidor e do
 * provedor (registro externo, estornos, contestações). Fase 2: consultas e webhooks do provedor
 * escolhido, com as mesmas assinaturas. Nenhuma chamada externa, nenhuma credencial.
 */
export interface FinanceiroRepository {
  listarOcorrencias(): Promise<OcorrenciaFinanceira[]>;
  /** O que o provedor informaria sobre cada parcela confirmada na data indicada. */
  listarRegistrosExternos(agora: Date): Promise<RegistroExterno[]>;
  listarAjustes(): Promise<AjusteFinanceiro[]>;
  registrarAjuste(a: AjusteFinanceiro): Promise<void>;
  listarAnalises(): Promise<AnaliseConciliacao[]>;
  salvarAnalise(a: AnaliseConciliacao): Promise<void>;
  listarCupons(): Promise<Cupom[]>;
  salvarCupom(c: Cupom): Promise<void>;
  listarHistorico(): Promise<HistoricoFinanceiro[]>;
  registrarHistorico(h: Omit<HistoricoFinanceiro, 'id' | 'em'>): Promise<void>;
  /** Muda situação ou pedido de reembolso de uma cobrança. Transição incompatível é recusada. */
  atualizarCobranca(pagamentoId: string, mudanca: Pick<Partial<Pagamento>, 'situacao' | 'reembolso'>): Promise<Pagamento>;
}

/**
 * Split, beneficiários, saques e configuração prevista do provedor (PROMPT 13). Fase 1: base local.
 * Fase 2: backend e provedor escolhido, com autorização no servidor e confirmação reforçada nos saques.
 */
export interface SplitRepository {
  listarRegras(): Promise<RegraSplit[]>;
  /** Grava a lista encadeada de versões (a anterior ganha data de fim). Nunca recalcula vendas. */
  salvarRegras(lista: RegraSplit[]): Promise<void>;
  listarBeneficiarios(): Promise<Beneficiario[]>;
  salvarBeneficiario(b: Beneficiario): Promise<void>;
  listarSaques(): Promise<Saque[]>;
  /** A mesma chave de idempotência devolve o pedido já registrado, sem duplicar. */
  registrarSaque(s: Saque): Promise<Saque>;
  obterGateway(): Promise<ConfiguracaoGateway>;
  salvarGateway(c: ConfiguracaoGateway): Promise<void>;
  listarHistorico(): Promise<HistoricoSplit[]>;
  registrarHistorico(h: Omit<HistoricoSplit, 'id' | 'em'>): Promise<void>;
}

/** Pedido de exclusão da conta: diferente de cancelar a assinatura (PROMPT 08, seção 37). */
export interface SolicitacaoExclusao {
  solicitadaEm: string;
  situacao: 'registrada';
}

export interface PrivacidadeRepository {
  obterSolicitacaoExclusao(usuarioId: string): Promise<SolicitacaoExclusao | null>;
  solicitarExclusao(usuarioId: string): Promise<SolicitacaoExclusao>;
  desistirExclusao(usuarioId: string): Promise<void>;
  /** Pedidos de titulares para o ADM Master (PROMPT 14). */
  listarSolicitacoesExclusao(): Promise<Array<{ usuarioId: string; solicitacao: SolicitacaoExclusao }>>;
}

export interface AdministracaoRepository {
  obterAdministrador(usuarioId: string): Promise<Administrador | null>;
  listarFuncoes(): Promise<Funcao[]>;
  listarAdministradores(): Promise<Array<{ administrador: Administrador; usuario: Usuario }>>;
  /**
   * Fotografia da base para a gestão (PROMPT 09). Fase 1: montada neste aparelho. Fase 2:
   * consultas agregadas e paginadas no servidor, com autorização no banco.
   */
  carregarBase(): Promise<BaseAdministrativa>;
  /** Preparação da auditoria (PROMPT 14): o que foi feito, por quem e em quê. Sem conteúdo pessoal. */
  registrarOperacao(registro: Omit<RegistroAdministrativo, 'id' | 'em'>): Promise<void>;
  listarOperacoes(): Promise<RegistroAdministrativo[]>;
  /** Último acesso conhecido da conta (seção 26). */
  registrarAcesso(usuarioId: Id): Promise<void>;
}

/** CRM: etiquetas, segmentos e observações (PROMPT 09, seções 16 e 17). */
export interface CrmRepository {
  salvarEtiqueta(etiqueta: Etiqueta): Promise<void>;
  atribuirEtiqueta(assinanteId: Id, etiquetaId: Id, por: AutorAdministrativo): Promise<void>;
  removerEtiqueta(assinanteId: Id, etiquetaId: Id): Promise<void>;
  salvarSegmento(segmento: Segmento): Promise<void>;
  excluirSegmento(id: Id): Promise<void>;
  listarObservacoes(assinanteId: Id): Promise<ObservacaoAdministrativa[]>;
  /** Alterar guarda o texto anterior em `versoes`: nada some sem registro. */
  salvarObservacao(observacao: Pick<ObservacaoAdministrativa, 'id' | 'assinanteId' | 'texto' | 'categoria' | 'visibilidade' | 'autor'>): Promise<ObservacaoAdministrativa>;
}

export interface NovoChamado {
  assinanteId: Id;
  assunto: string;
  descricao: string;
  categoria: CategoriaChamado;
  canal: Chamado['canal'];
  prioridade: PrioridadeChamado;
  contextoTecnico: ContextoTecnico | null;
  autor: InteracaoChamado['autor'];
  /** Classificação opcional do módulo afetado (PD-170), preenchida pela equipe. */
  moduloAfetado?: ModuloChave | null;
}

// A mudança do chamado vive em types/administracao.ts para as regras puras usarem sem
// depender da camada de adaptadores; o contrato a reexporta para quem já a importava daqui.
export type { MudancaChamado };

/** Pedidos de ajuda técnica (PROMPT 09, seções 27 a 31). Fase 2: servidor e central de atendimento. */
export interface SuporteRepository {
  listar(): Promise<Chamado[]>;
  obter(id: Id): Promise<Chamado | null>;
  abrir(dados: NovoChamado): Promise<Chamado>;
  atualizar(id: Id, mudanca: MudancaChamado): Promise<Chamado>;
}

export interface PedidoAcaoAcesso {
  assinanteId: Id;
  tipo: TipoAcaoAcesso;
  justificativa: string;
  /** Liberação excepcional e ajuste de vigência: novo fim do acesso. */
  ate: DataISO | null;
  /** Liberação excepcional para quem nunca assinou: plano cujos conteúdos ficam liberados. */
  planoId: Id | null;
  autor: AutorAdministrativo;
}

/** Ações excepcionais de acesso (PROMPT 09, seção 22). Nunca criam pagamento nem receita. */
export interface AcessosRepository {
  listar(assinanteId?: Id): Promise<AcaoAcesso[]>;
  aplicar(pedido: PedidoAcaoAcesso): Promise<AcaoAcesso>;
}

export interface NotificacoesRepository {
  /** Mais recentes primeiro. Os contadores de não lidas vêm desta mesma lista (RN-06.5). */
  listar(usuarioId: string): Promise<Notificacao[]>;
  marcarComoLida(id: string): Promise<void>;
  marcarTodasComoLidas(usuarioId: string): Promise<void>;
  /** Aviso gerado pela fila de automações no canal do aplicativo (PROMPT 11). */
  registrar(notificacao: Notificacao): Promise<void>;
}

/**
 * Automações, modelos, canais, fila e consentimentos (PROMPT 11). Fase 1: no aparelho, sem
 * provedor. Fase 2: servidor, com envio real só depois de aprovação e credenciais oficiais.
 */
export interface RelacionamentoRepository {
  listarAutomacoes(): Promise<Automacao[]>;
  /** Grava e guarda a versão anterior no histórico. */
  salvarAutomacao(automacao: Automacao, por: string): Promise<void>;
  listarVersoesAutomacao(id: string): Promise<VersaoRelacionamento<Automacao>[]>;
  listarModelos(): Promise<ModeloMensagem[]>;
  salvarModelo(modelo: ModeloMensagem, por: string): Promise<void>;
  listarVersoesModelo(id: string): Promise<VersaoRelacionamento<ModeloMensagem>[]>;
  listarCanais(): Promise<ConfiguracaoCanal[]>;
  salvarCanal(canal: ConfiguracaoCanal): Promise<void>;
  listarFila(): Promise<ExecucaoAutomacao[]>;
  salvarItensFila(itens: ExecucaoAutomacao[]): Promise<void>;
  listarConsentimentos(): Promise<RegistroConsentimento[]>;
  registrarConsentimento(registro: RegistroConsentimento): Promise<void>;
  /** Preferências que a pessoa escolheu. Null: nunca mudou, vale o padrão. */
  obterPreferencias(assinanteId: string): Promise<PreferenciasNotificacao | null>;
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
  /** Homilias dominicais: Evangelhos de domingo com reflexão, até a data dada, do mais recente ao mais antigo. */
  listarHomilias(ate: DataCivil): Promise<EvangelhoDoDia[]>;
  obterMensagemDoDia(data: DataCivil): Promise<string | null>;
  /**
   * Endereço para tocar ou abrir o arquivo de um conteúdo. Arquivos da pasta protegida
   * recebem um link temporário do servidor, que confere conta, publicação e plano.
   */
  urlDoArquivo(conteudoId: string): Promise<{ url: string; expiraEmSegundos: number }>;
}

/**
 * Base editorial compartilhada (PROMPT 10). `obterBase` traz tudo, inclusive o que não está
 * publicado: é leitura administrativa. O aplicativo continua lendo por `conteudos`, `categorias`,
 * `diario` e `planner`, que aplicam as regras de publicação sobre esta mesma base.
 */
export interface EditorialRepository {
  obterBase(): Promise<BaseEditorial>;
  /** Grava o item inteiro. Com `versionarAnterior`, guarda a versão que está sendo substituída. */
  salvar(
    tipo: TipoItemEditorial,
    id: string,
    dados: unknown,
    alteracao: { acao: string; resumo: string; autor: AutorEditorial; versionarAnterior?: { versao: number; dados: unknown } },
  ): Promise<void>;
  /** Exclusão de item nunca publicado e sem vínculos: deixa de existir para todos os ambientes. */
  remover(tipo: TipoItemEditorial, id: string, alteracao: { resumo: string; autor: AutorEditorial }): Promise<void>;
  /** Guarda o arquivo e devolve o endereço definitivo, quando o provedor tem armazenamento remoto. */
  guardarArquivo(midiaId: string, versao: number, arquivo: ArquivoEnviado): Promise<string | null>;
  listarVersoes(tipo: TipoItemEditorial, id: string): Promise<VersaoEditorial<unknown>[]>;
  listarAlteracoes(filtro?: { tipo?: TipoItemEditorial; itemId?: string }): Promise<AlteracaoEditorial[]>;
}

/** Cálculo sem gravação, usado pela pré-visualização (PROMPT 10, seção 21). */
export interface OpcoesSimulacao {
  simular?: boolean;
  planoId?: Id | null;
}

/** Motor de distribuição (RN-04). Fase 1: simulado no aparelho. Fase 2: servidor. */
export interface DistribuicaoRepository {
  /**
   * Idempotente: o mesmo assinante e dia recebem sempre a mesma resposta. `simular` calcula
   * sem gravar (pré-visualização administrativa), com o plano demonstrativo informado.
   */
  obterAudioDoDia(assinanteId: string, data: DataCivil, opcoes?: OpcoesSimulacao): Promise<Distribuicao>;
  /** Processamento diário (PROMPT 11): mesma decisão e mesma chave da tela Hoje; diz se criou. */
  distribuir(assinanteId: string, data: DataCivil): Promise<{ distribuicao: Distribuicao; criada: boolean }>;
  /** Histórico da pessoa, preservado em renovação, troca de plano, cancelamento e reativação (RN-04.8). */
  listarHistorico(assinanteId: string): Promise<Distribuicao[]>;
  /** Administração: todas as distribuições. Só ids e regras, nenhum dado pessoal além do id. */
  listarTodas(): Promise<Distribuicao[]>;
  /** Acervo que o motor avalia (com os vínculos de plano da matriz), sem os arquivados. */
  listarAcervo(): Promise<Conteudo[]>;
  /** Programação do áudio do dia no calendário editorial. */
  listarCalendario(): Promise<Array<{ data: DataCivil; espaco: EspacoDistribuicao; conteudoId: Id }>>;
  /** Configuração vigente do motor (RN-16.2). */
  obterConfiguracao(): Promise<ConfiguracaoDistribuicao>;
  /** Versões da configuração, mais recente primeiro. */
  listarConfiguracoes(): Promise<ConfiguracaoDistribuicao[]>;
  salvarConfiguracao(configuracao: ConfiguracaoDistribuicao): Promise<void>;
  listarExecucoes(): Promise<ExecucaoDistribuicao[]>;
  registrarExecucao(execucao: ExecucaoDistribuicao): Promise<void>;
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
  obterPerguntaDoDia(assinanteId: Id, data: DataCivil, contexto: { jornadasAtivas: Id[]; planoId: Id | null; simular?: boolean }): Promise<AtribuicaoPergunta | null>;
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
  /** Todas as ocorrências, para o monitoramento do ADM Master (PROMPT 14). Só códigos, nunca texto pessoal. */
  listarTodas(): Promise<OcorrenciaTecnica[]>;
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

/**
 * Governança do ADM Master (PROMPT 14): fichas de administradores, funções, histórico, eventos de
 * auditoria, sessões de suporte e configurações. Histórico e eventos só recebem inserções.
 */
export interface GovernancaRepository {
  listarFichas(): Promise<FichaAdministrador[]>;
  salvarFicha(f: FichaAdministrador): Promise<void>;
  /** Suspende, libera ou exclui a conta inteira. Só o ADM Master. */
  mudarConta(p: PedidoMudancaConta): Promise<void>;
  listarFuncoes(): Promise<Funcao[]>;
  salvarFuncao(f: Funcao): Promise<void>;
  listarHistorico(): Promise<HistoricoGovernanca[]>;
  registrarHistorico(h: Omit<HistoricoGovernanca, 'id' | 'em'>): Promise<HistoricoGovernanca>;
  listarEventos(): Promise<EventoAuditoria[]>;
  registrarEvento(e: NovoEventoAuditoria): Promise<EventoAuditoria>;
  listarSessoesSuporte(): Promise<SessaoSuporte[]>;
  salvarSessaoSuporte(s: SessaoSuporte): Promise<void>;
  /** Último acesso conhecido por usuário. */
  listarUltimosAcessos(): Promise<Record<string, string>>;
  obterConfiguracao(): Promise<ConfiguracaoOperacional>;
  salvarConfiguracao(c: ConfiguracaoOperacional): Promise<void>;
  /** Módulos inteiros desligados para a Administração 365 (PD-168). */
  obterModulosDesativados(): Promise<ModuloChave[]>;
  salvarModulosDesativados(entrada: { desativados: ModuloChave[]; motivo: string; por: AutorAdministrativo }): Promise<void>;
}

/**
 * Credenciais das integrações (ADM Master). O valor só sobe, cifrado pelo
 * servidor, e nunca desce: a listagem traz origem, dica e histórico.
 */
export interface IntegracoesRepository {
  listar(): Promise<IntegracaoCredenciais[]>;
  salvar(entrada: EntradaSalvarCredencial): Promise<void>;
  remover(entrada: EntradaCredencial): Promise<void>;
  testar(servico: string): Promise<ResultadoTesteIntegracao>;
  /** Lê os modelos da WABA pela Meta. Só o servidor tem o token do cofre. */
  sincronizarModelosWhatsapp(): Promise<ResultadoSincronizacaoWhatsapp>;
  /** Cria o modelo local na WABA. A Meta analisa antes de aprovar. */
  criarModeloWhatsapp(entrada: EntradaCriarModeloWhatsapp): Promise<ResultadoCriacaoModeloWhatsapp>;
  /** Lê na Meta a situação, o motivo da recusa e a qualidade de um modelo local. */
  verificarModeloWhatsapp(entrada: EntradaVerificarModeloWhatsapp): Promise<ResultadoVerificacaoModeloWhatsapp>;
  /** Envia um modelo para uma assinante, com valores de exemplo, fora da fila das automações. */
  enviarTesteWhatsapp(entrada: EntradaTesteWhatsapp): Promise<ResultadoTesteWhatsapp>;
  /** Envia um modelo de e-mail para um endereço, com valores de exemplo, fora da fila. */
  enviarTesteEmail(entrada: EntradaTesteEmail): Promise<ResultadoTesteEmail>;
}

export interface Repositorios {
  autenticacao: AutenticacaoAdapter;
  integracoes: IntegracoesRepository;
  assinantes: AssinantesRepository;
  planos: PlanosRepository;
  assinaturas: AssinaturasRepository;
  pagamentos: PagamentosRepository;
  financeiro: FinanceiroRepository;
  split: SplitRepository;
  governanca: GovernancaRepository;
  privacidade: PrivacidadeRepository;
  administracao: AdministracaoRepository;
  crm: CrmRepository;
  suporte: SuporteRepository;
  acessos: AcessosRepository;
  notificacoes: NotificacoesRepository;
  relacionamento: RelacionamentoRepository;
  categorias: CategoriasRepository;
  conteudos: ConteudosRepository;
  editorial: EditorialRepository;
  distribuicao: DistribuicaoRepository;
  uso: UsoRepository;
  downloads: DownloadsRepository;
  diagnostico: DiagnosticoRepository;
  diario: DiarioRepository;
  planner: PlannerRepository;
  /** Fila local enviada ao servidor, quando o provedor real oferece. */
  sincronizacao?: ServicoSincronizacao;
}
