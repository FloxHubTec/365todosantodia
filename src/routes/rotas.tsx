import { lazy, Suspense, type ComponentType } from 'react';
import { Carregando } from '@/components/ui/Carregando';
import { Navigate, Outlet, type RouteObject } from 'react-router';
import { AppLayout } from '@/layouts/AppLayout';
import { PublicoLayout } from '@/layouts/PublicoLayout';
import { pedidoNaUrl } from '@/services/previa';
import { ErroRota } from '@/pages/publico/ErroRota';
import NaoEncontradaPublica, { NaoEncontrada } from '@/pages/publico/NaoEncontrada';
import { ExigirAcessoConteudo, ExigirAmbiente, ExigirGrupoGratis, ExigirModulo } from './guardas';

/** Carrega uma página nomeada sob demanda (uma parte do pacote por tela). */
// A assinatura de React.lazy exige ComponentType<any>; as props reais seguem tipadas por M[K].
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sobDemanda<M extends Record<K, ComponentType<any>>, K extends keyof M>(carregar: () => Promise<M>, nome: K) {
  return lazy<M[K]>(async () => ({ default: (await carregar())[nome] }));
}

/** Painéis só carregam para quem entra neles: fora do pacote do aplicativo do assinante. */
const PainelLayout = sobDemanda(() => import('@/layouts/PainelLayout'), 'PainelLayout');

const Abertura = sobDemanda(() => import('@/pages/publico/Abertura'), 'Abertura');
const Entrar = sobDemanda(() => import('@/pages/publico/Entrar'), 'Entrar');
const BoasVindas = sobDemanda(() => import('@/pages/publico/BoasVindas'), 'BoasVindas');
const Cadastro = sobDemanda(() => import('@/pages/publico/Cadastro'), 'Cadastro');
const PeriodoGratis = sobDemanda(() => import('@/pages/publico/PeriodoGratis'), 'PeriodoGratis');
const GrupoGratis = sobDemanda(() => import('@/pages/publico/GrupoGratis'), 'GrupoGratis');
const CadastroFoto = sobDemanda(() => import('@/pages/publico/CadastroFoto'), 'CadastroFoto');
const RecuperarSenha = sobDemanda(() => import('@/pages/publico/RecuperarSenha'), 'RecuperarSenha');
const RedefinirSenha = sobDemanda(() => import('@/pages/publico/RedefinirSenha'), 'RedefinirSenha');
const RecuperarAcesso = sobDemanda(() => import('@/pages/publico/RecuperarAcesso'), 'RecuperarAcesso');
const Tutorial = sobDemanda(() => import('@/pages/publico/Tutorial'), 'Tutorial');
const Instalar = sobDemanda(() => import('@/pages/publico/Instalar'), 'Instalar');
const Ajuda = sobDemanda(() => import('@/pages/publico/Ajuda'), 'Ajuda');
const TopicoAjuda = sobDemanda(() => import('@/pages/publico/TopicoAjuda'), 'TopicoAjuda');
const DocumentoLegal = sobDemanda(() => import('@/pages/publico/DocumentoLegal'), 'DocumentoLegal');
const MinhaAssinatura = sobDemanda(() => import('@/pages/assinante/MinhaAssinatura'), 'MinhaAssinatura');
const AlterarFoto = sobDemanda(() => import('@/pages/assinante/AlterarFoto'), 'AlterarFoto');
const GerenciarRenovacao = sobDemanda(() => import('@/pages/assinante/MinhaAssinatura'), 'GerenciarRenovacao');
const CancelarAssinatura = sobDemanda(() => import('@/pages/assinante/MinhaAssinatura'), 'CancelarAssinatura');
const MinhaJornada = sobDemanda(() => import('@/pages/assinante/MinhaJornada'), 'MinhaJornada');
const MeuHistorico = sobDemanda(() => import('@/pages/assinante/MinhaJornada'), 'MeuHistorico');
const MeuProgresso = sobDemanda(() => import('@/pages/assinante/MinhaJornada'), 'MeuProgresso');
const MeusFavoritos = sobDemanda(() => import('@/pages/assinante/MeusConteudos'), 'MeusFavoritos');
const MeusDownloads = sobDemanda(() => import('@/pages/assinante/MeusConteudos'), 'MeusDownloads');
const SemInternet = sobDemanda(() => import('@/pages/assinante/SemInternet'), 'SemInternet');
const Planos = sobDemanda(() => import('@/pages/assinante/Planos'), 'Planos');
const Checkout = sobDemanda(() => import('@/pages/assinante/Checkout'), 'Checkout');
const PagamentoPix = sobDemanda(() => import('@/pages/assinante/Checkout'), 'PagamentoPix');
const PagamentoCartao = sobDemanda(() => import('@/pages/assinante/Checkout'), 'PagamentoCartao');
const ResultadoPagamento = sobDemanda(() => import('@/pages/assinante/Checkout'), 'ResultadoPagamento');
const MeusPagamentos = sobDemanda(() => import('@/pages/assinante/Pagamentos'), 'MeusPagamentos');
const ComprovantePagamento = sobDemanda(() => import('@/pages/assinante/Pagamentos'), 'ComprovantePagamento');
const PedirReembolso = sobDemanda(() => import('@/pages/assinante/Pagamentos'), 'PedirReembolso');
const MeusDados = sobDemanda(() => import('@/pages/assinante/Conta'), 'MeusDados');
const PreferenciasNotificacoes = sobDemanda(() => import('@/pages/assinante/Conta'), 'PreferenciasNotificacoes');
const SegurancaPrivacidade = sobDemanda(() => import('@/pages/assinante/Conta'), 'SegurancaPrivacidade');
const Hoje = sobDemanda(() => import('@/pages/assinante/Hoje'), 'Hoje');
const Explorar = sobDemanda(() => import('@/pages/assinante/Explorar'), 'Explorar');
const Busca = sobDemanda(() => import('@/pages/assinante/Explorar'), 'Busca');
const Biblioteca = sobDemanda(() => import('@/pages/assinante/Explorar'), 'Biblioteca');
const Travessias = sobDemanda(() => import('@/pages/assinante/Explorar'), 'Travessias');
const Escola = sobDemanda(() => import('@/pages/assinante/Escola'), 'Escola');
const ProgressoEscola = sobDemanda(() => import('@/pages/assinante/Escola'), 'ProgressoEscola');
const Leitor = sobDemanda(() => import('@/pages/assinante/Leitor'), 'Leitor');
const Diario = sobDemanda(() => import('@/pages/assinante/Diario'), 'Diario');
const Escrever = sobDemanda(() => import('@/pages/assinante/Diario'), 'Escrever');
const EditarRegistro = sobDemanda(() => import('@/pages/assinante/Diario'), 'EditarRegistro');
const Registro = sobDemanda(() => import('@/pages/assinante/Diario'), 'Registro');
const Reflexoes = sobDemanda(() => import('@/pages/assinante/Diario'), 'Reflexoes');
const CalendarioEmocional = sobDemanda(() => import('@/pages/assinante/Diario'), 'CalendarioEmocional');
const ExportarRegistros = sobDemanda(() => import('@/pages/assinante/Diario'), 'ExportarRegistros');
const PrivacidadeDiario = sobDemanda(() => import('@/pages/assinante/Diario'), 'PrivacidadeDiario');
const FavoritosDiario = sobDemanda(() => import('@/pages/assinante/Diario'), 'FavoritosDiario');
const PlannerPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Planner');
const SemanaPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Semana');
const MesPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Mes');
const TarefasPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Tarefas');
const FormularioTarefaPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'FormularioTarefa');
const MetasPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Metas');
const PaginaMetaPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'PaginaMeta');
const HabitosPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Habitos');
const GratidaoPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Gratidao');
const LembretesPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Lembretes');
const HistoricoPlannerPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'HistoricoPlanner');
const ModelosPagina = sobDemanda(() => import('@/pages/assinante/Planner'), 'Modelos');
const Perfil = sobDemanda(() => import('@/pages/assinante/Perfil'), 'Perfil');
const Avisos = sobDemanda(() => import('@/pages/assinante/Avisos'), 'Avisos');
const ConteudoDetalhe = sobDemanda(() => import('@/pages/assinante/Conteudo'), 'ConteudoDetalhe');
const Ouvir = sobDemanda(() => import('@/pages/assinante/Conteudo'), 'Ouvir');
const Espiritualidade = sobDemanda(() => import('@/pages/assinante/Espiritualidade'), 'Espiritualidade');
const Evangelho = sobDemanda(() => import('@/pages/assinante/Espiritualidade'), 'Evangelho');
const Oracao = sobDemanda(() => import('@/pages/assinante/Espiritualidade'), 'Oracao');
const Homilia = sobDemanda(() => import('@/pages/assinante/Espiritualidade'), 'Homilia');
const Exame = sobDemanda(() => import('@/pages/assinante/Espiritualidade'), 'Exame');
const Retiros = sobDemanda(() => import('@/pages/assinante/Espiritualidade'), 'Retiros');
const Praticas = sobDemanda(() => import('@/pages/assinante/Espiritualidade'), 'Praticas');
const Jornada = sobDemanda(() => import('@/pages/assinante/Jornada'), 'Jornada');
const EtapaJornada = sobDemanda(() => import('@/pages/assinante/Jornada'), 'EtapaJornada');
const Aula = sobDemanda(() => import('@/pages/assinante/Jornada'), 'Aula');
const Categoria = sobDemanda(() => import('@/pages/assinante/Categoria'), 'Categoria');
const Mente = sobDemanda(() => import('@/pages/assinante/Mente'), 'Mente');
const Pausa = sobDemanda(() => import('@/pages/assinante/Pausa'), 'Pausa');
const Apoio = sobDemanda(() => import('@/pages/assinante/Apoio'), 'Apoio');
const AjustarVisualizacao = sobDemanda(() => import('@/pages/assinante/AjustarVisualizacao'), 'AjustarVisualizacao');
const Painel = sobDemanda(() => import('@/pages/admin/Painel'), 'Painel');
const Assinantes = sobDemanda(() => import('@/pages/admin/Assinantes'), 'Assinantes');
const FichaAssinante = sobDemanda(() => import('@/pages/admin/FichaAssinante'), 'FichaAssinante');
const Crm = sobDemanda(() => import('@/pages/admin/Relacionamento'), 'Crm');
const Segmentos = sobDemanda(() => import('@/pages/admin/Relacionamento'), 'Segmentos');
const PlanosAdmin = sobDemanda(() => import('@/pages/admin/Planos'), 'PlanosAdmin');
const EditorPlano = sobDemanda(() => import('@/pages/admin/Planos'), 'EditorPlano');
const AssinaturasAdmin = sobDemanda(() => import('@/pages/admin/Assinaturas'), 'AssinaturasAdmin');
const Vencimentos = sobDemanda(() => import('@/pages/admin/Assinaturas'), 'Vencimentos');
const Renovacoes = sobDemanda(() => import('@/pages/admin/Assinaturas'), 'Renovacoes');
const Cancelamentos = sobDemanda(() => import('@/pages/admin/Assinaturas'), 'Cancelamentos');
const Acessos = sobDemanda(() => import('@/pages/admin/Acessos'), 'Acessos');
const AcessoAssinante = sobDemanda(() => import('@/pages/admin/Acessos'), 'AcessoAssinante');
const Engajamento = sobDemanda(() => import('@/pages/admin/Engajamento'), 'Engajamento');
const CentralSuporte = sobDemanda(() => import('@/pages/admin/Suporte'), 'CentralSuporte');
const Solicitacoes = sobDemanda(() => import('@/pages/admin/Suporte'), 'Solicitacoes');
const HistoricoAtendimentos = sobDemanda(() => import('@/pages/admin/Suporte'), 'HistoricoAtendimentos');
const PedidoAjudaAdmin = sobDemanda(() => import('@/pages/admin/Suporte'), 'PedidoAjudaAdmin');
const Relatorios = sobDemanda(() => import('@/pages/admin/Relatorios'), 'Relatorios');
const RelatorioDetalhe = sobDemanda(() => import('@/pages/admin/Relatorios'), 'RelatorioDetalhe');
const BuscaPainel = sobDemanda(() => import('@/pages/admin/BuscaPainel'), 'BuscaPainel');
const MinhaContaAdmin = sobDemanda(() => import('@/pages/admin/MinhaConta'), 'MinhaContaAdministrativa');
// PROMPT 10 · gestão editorial
const ed = {
  central: () => import('@/pages/admin/editorial/Central'),
  conteudos: () => import('@/pages/admin/editorial/Conteudos'),
  midias: () => import('@/pages/admin/editorial/Midias'),
  jornadas: () => import('@/pages/admin/editorial/Jornadas'),
  taxonomia: () => import('@/pages/admin/editorial/Taxonomia'),
  areas: () => import('@/pages/admin/editorial/Areas'),
  diario: () => import('@/pages/admin/editorial/DiarioPlanner'),
  calendario: () => import('@/pages/admin/editorial/Calendario'),
  institucional: () => import('@/pages/admin/editorial/Institucional'),
  previa: () => import('@/pages/admin/editorial/Previa'),
};
const CentralEditorial = sobDemanda(ed.central, 'CentralEditorial');
const AlimentacaoApp = sobDemanda(ed.central, 'AlimentacaoApp');
const PendenciasEditoriais = sobDemanda(ed.central, 'PendenciasEditoriais');
const ListaConteudosAdmin = sobDemanda(ed.conteudos, 'ListaConteudos');
const EditorConteudo = sobDemanda(ed.conteudos, 'EditorConteudo');
const BibliotecaMidias = sobDemanda(ed.midias, 'BibliotecaMidias');
const DetalheMidia = sobDemanda(ed.midias, 'DetalheMidia');
const ListaJornadas = sobDemanda(ed.jornadas, 'ListaJornadas');
const EditorJornada = sobDemanda(ed.jornadas, 'EditorJornada');
const CategoriasAdmin = sobDemanda(ed.taxonomia, 'Categorias');
const AutoresAdmin = sobDemanda(ed.taxonomia, 'Autores');
const GestaoHoje = sobDemanda(ed.areas, 'GestaoHoje');
const AudiosDiarios = sobDemanda(ed.areas, 'AudiosDiarios');
const EvangelhosAdmin = sobDemanda(ed.areas, 'Evangelhos');
const AreaModulo = sobDemanda(ed.areas, 'AreaModulo');
const VitrineExplorarAdmin = sobDemanda(ed.areas, 'VitrineExplorarAdmin');
const PerguntasDiario = sobDemanda(ed.diario, 'PerguntasDiario');
const EditorPergunta = sobDemanda(ed.diario, 'EditorPergunta');
const ModelosPlanner = sobDemanda(ed.diario, 'ModelosPlanner');
const EditorModelo = sobDemanda(ed.diario, 'EditorModelo');
const CalendarioEditorial = sobDemanda(ed.calendario, 'CalendarioEditorial');
const InstitucionalAdmin = sobDemanda(ed.institucional, 'Institucional');
const PreviaAdmin = sobDemanda(ed.previa, 'PreviaAdmin');
const dist = () => import('@/pages/admin/editorial/Distribuicao');
const CentralDistribuicao = sobDemanda(dist, 'CentralDistribuicaoPagina');
const PreviaDistribuicao = sobDemanda(dist, 'PreviaDistribuicao');
const HistoricoDistribuicao = sobDemanda(dist, 'HistoricoDistribuicao');
const aut = () => import('@/pages/admin/Automacoes');
const AutomacoesAdmin = sobDemanda(aut, 'Automacoes');
const EditorAutomacao = sobDemanda(aut, 'EditorAutomacao');
const ExecucoesAutomacao = sobDemanda(aut, 'ExecucoesAutomacao');
const FilaAutomacoes = sobDemanda(aut, 'FilaAutomacoes');
const ModelosMensagem = sobDemanda(aut, 'ModelosMensagem');
const EditorModeloMensagem = sobDemanda(aut, 'EditorModelo');
const com = () => import('@/pages/admin/Comunicacoes');
const NotificacoesAdmin = sobDemanda(com, 'Notificacoes');
const ComunicacoesAdmin = sobDemanda(com, 'Comunicacoes');
const MotorDistribuicao = sobDemanda(() => import('@/pages/master/MotorDistribuicao'), 'MotorDistribuicao');
const SuporteMaster = sobDemanda(() => import('@/pages/master/SuporteMaster'), 'SuporteMaster');
const NovoPedidoAjuda = sobDemanda(() => import('@/pages/assinante/PedidosAjuda'), 'NovoPedidoAjuda');
const MeusPedidosAjuda = sobDemanda(() => import('@/pages/assinante/PedidosAjuda'), 'MeusPedidosAjuda');
const MeuPedidoAjuda = sobDemanda(() => import('@/pages/assinante/PedidosAjuda'), 'MeuPedidoAjuda');
const PainelMaster = sobDemanda(() => import('@/pages/master/PainelMaster'), 'PainelMaster');
const Auditoria = sobDemanda(() => import('@/pages/master/Auditoria'), 'Auditoria');

/**
 * Ferramentas internas: só entram no pacote de desenvolvimento. A condição usa
 * import.meta.env.DEV diretamente para o empacotador descartar o código no build.
 */
const CentralFinanceira = sobDemanda(() => import('@/pages/admin/financeiro/Central'), 'CentralFinanceira');
const FinanceiroConsolidado = sobDemanda(() => import('@/pages/admin/financeiro/Central'), 'FinanceiroConsolidado');
const VendasAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Vendas'), 'VendasAdmin');
const FichaVenda = sobDemanda(() => import('@/pages/admin/financeiro/Vendas'), 'FichaVenda');
const TransacoesAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Transacoes'), 'TransacoesAdmin');
const CobrancasMetodo = sobDemanda(() => import('@/pages/admin/financeiro/Transacoes'), 'CobrancasMetodo');
const RecorrenciaAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Transacoes'), 'RecorrenciaAdmin');
const AReceberAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Transacoes'), 'AReceberAdmin');
const TarifasAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Transacoes'), 'TarifasAdmin');
const ReembolsosAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Ocorrencias'), 'ReembolsosAdmin');
const OcorrenciasAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Ocorrencias'), 'OcorrenciasAdmin');
const ConciliacaoAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Ocorrencias'), 'ConciliacaoAdmin');
const CuponsAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Cupons'), 'CuponsAdmin');
const DistribuicaoFinanceira = sobDemanda(() => import('@/pages/admin/financeiro/Split'), 'DistribuicaoFinanceira');
const DistribuicaoVenda = sobDemanda(() => import('@/pages/admin/financeiro/Split'), 'DistribuicaoVenda');
const SimuladorSplit = sobDemanda(() => import('@/pages/admin/financeiro/Split'), 'SimuladorSplit');
const ConciliacaoSplitAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Split'), 'ConciliacaoSplitAdmin');
const CarteiraAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Carteira'), 'CarteiraAdmin');
const ExtratoAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Carteira'), 'ExtratoAdmin');
const RecebimentosFuturosAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Carteira'), 'RecebimentosFuturosAdmin');
const SaquesAdmin = sobDemanda(() => import('@/pages/admin/financeiro/Carteira'), 'SaquesAdmin');
const SaqueDetalhe = sobDemanda(() => import('@/pages/admin/financeiro/Carteira'), 'SaqueDetalhe');
const NovoSaque = sobDemanda(() => import('@/pages/admin/financeiro/Carteira'), 'NovoSaque');
const BeneficiariosMaster = sobDemanda(() => import('@/pages/master/FinanceiroMaster'), 'BeneficiariosMaster');
const BeneficiarioMaster = sobDemanda(() => import('@/pages/master/FinanceiroMaster'), 'BeneficiarioMaster');
const RegrasSplitMaster = sobDemanda(() => import('@/pages/master/FinanceiroMaster'), 'RegrasSplitMaster');
const NovaRegraSplit = sobDemanda(() => import('@/pages/master/FinanceiroMaster'), 'NovaRegraSplit');
const AdministradoresMaster = sobDemanda(() => import('@/pages/master/Governanca'), 'AdministradoresMaster');
const AdministradorMaster = sobDemanda(() => import('@/pages/master/Governanca'), 'AdministradorMaster');
const NovoAdministrador = sobDemanda(() => import('@/pages/master/Governanca'), 'NovoAdministrador');
const FuncoesMaster = sobDemanda(() => import('@/pages/master/Governanca'), 'FuncoesMaster');
const EditorFuncao = sobDemanda(() => import('@/pages/master/Governanca'), 'EditorFuncao');
const MatrizPermissoes = sobDemanda(() => import('@/pages/master/Governanca'), 'MatrizPermissoes');
const SimuladorPermissoes = sobDemanda(() => import('@/pages/master/Governanca'), 'SimuladorPermissoes');
const ModulosPlataforma = sobDemanda(() => import('@/pages/master/Governanca'), 'ModulosPlataforma');
const UsuariosMaster = sobDemanda(() => import('@/pages/master/Governanca'), 'UsuariosMaster');
const RegistroAuditoria = sobDemanda(() => import('@/pages/master/Auditoria'), 'RegistroAuditoria');
const LinhaDoTempoAuditoria = sobDemanda(() => import('@/pages/master/Auditoria'), 'LinhaDoTempoAuditoria');
const ExportacoesAuditoria = sobDemanda(() => import('@/pages/master/Auditoria'), 'ExportacoesAuditoria');
const ConfiguracoesMaster = sobDemanda(() => import('@/pages/master/Plataforma'), 'ConfiguracoesMaster');
const SegurancaMaster = sobDemanda(() => import('@/pages/master/Plataforma'), 'SegurancaMaster');
const IntegracoesMaster = sobDemanda(() => import('@/pages/master/Plataforma'), 'IntegracoesMaster');
const CanaisComunicacao = sobDemanda(() => import('@/pages/master/Plataforma'), 'CanaisComunicacao');
const MonitoramentoMaster = sobDemanda(() => import('@/pages/master/Plataforma'), 'MonitoramentoMaster');
const PrivacidadeMaster = sobDemanda(() => import('@/pages/master/Plataforma'), 'PrivacidadeMaster');
const MinhaContaMaster = sobDemanda(() => import('@/pages/master/Plataforma'), 'MinhaContaMaster');
const SessaoSuporteMaster = sobDemanda(() => import('@/pages/master/SessaoSuporte'), 'SessaoSuporteMaster');
const PainelDesenvolvimento = import.meta.env.DEV ? lazy(() => import('@/features/dev/PainelDesenvolvimento')) : null;
const DesignSystem = import.meta.env.DEV ? sobDemanda(() => import('@/pages/dev/DesignSystem'), 'DesignSystem') : null;

function Raiz() {
  return (
    <>
      <Outlet />
      {PainelDesenvolvimento && !pedidoNaUrl() && (
        <Suspense fallback={null}>
          <PainelDesenvolvimento />
        </Suspense>
      )}
    </>
  );
}

const rotasDev: RouteObject[] = DesignSystem
  ? [{ path: 'dev/design-system', element: <Suspense fallback={null}><DesignSystem /></Suspense> }]
  : [];

/** Árvore única de rotas (catálogo descritivo em config/rotas.ts). Exportada para testes. */
export const definicoesRotas: RouteObject[] = [
  {
    element: <Raiz />,
    errorElement: <ErroRota />,
    children: [
      {
        element: <PublicoLayout />,
        children: [
          { index: true, element: <Abertura /> },
          { path: 'boas-vindas', element: <BoasVindas /> },
          { path: 'entrar', element: <Entrar /> },
          { path: 'login', element: <Navigate to="/entrar" replace /> },
          { path: 'cadastro', element: <Cadastro /> },
          { path: 'gratis', element: <PeriodoGratis /> },
          { path: 'grátis', element: <Navigate to="/gratis" replace /> },
          { path: 'gratis/grupo', element: <GrupoGratis /> },
          {
            path: 'cadastro/foto',
            element: (
              <ExigirAmbiente ambiente="assinante">
                <ExigirGrupoGratis>
                  <CadastroFoto />
                </ExigirGrupoGratis>
              </ExigirAmbiente>
            ),
          },
          { path: 'recuperar-senha', element: <RecuperarSenha /> },
          { path: 'redefinir-senha', element: <RedefinirSenha /> },
          { path: 'recuperar-acesso', element: <RecuperarAcesso /> },
          { path: 'tutorial', element: <Tutorial /> },
          { path: 'instalar', element: <Instalar /> },
          { path: 'ajuda', element: <Ajuda /> },
          { path: 'ajuda/:topico', element: <TopicoAjuda /> },
          { path: 'visualizacao', element: <AjustarVisualizacao voltarPara="/boas-vindas" /> },
          { path: 'termos', element: <DocumentoLegal tipo="termos" /> },
          { path: 'privacidade', element: <DocumentoLegal tipo="privacidade" /> },
        ],
      },
      {
        path: 'app',
        element: (
          <ExigirAmbiente ambiente="assinante">
            <ExigirGrupoGratis>
              <AppLayout />
            </ExigirGrupoGratis>
          </ExigirAmbiente>
        ),
        children: [
          { index: true, element: <Navigate to="hoje" replace /> },
          { path: 'hoje', element: <ExigirAcessoConteudo><Hoje /></ExigirAcessoConteudo> },
          { path: 'explorar', element: <ExigirAcessoConteudo><Explorar /></ExigirAcessoConteudo> },
          { path: 'explorar/busca', element: <ExigirAcessoConteudo><Busca /></ExigirAcessoConteudo> },
          { path: 'explorar/biblioteca/:tipo', element: <ExigirAcessoConteudo><Biblioteca /></ExigirAcessoConteudo> },
          { path: 'explorar/tema/:slug', element: <ExigirAcessoConteudo><Categoria modulo="explorar" /></ExigirAcessoConteudo> },
          { path: 'travessias', element: <ExigirAcessoConteudo><Travessias /></ExigirAcessoConteudo> },
          { path: 'travessias/:slug', element: <ExigirAcessoConteudo><Jornada voltarPara="/app/travessias" /></ExigirAcessoConteudo> },
          { path: 'travessias/:slug/etapa/:numero', element: <ExigirAcessoConteudo><EtapaJornada voltarPara="/app/travessias" /></ExigirAcessoConteudo> },
          { path: 'espiritualidade', element: <ExigirAcessoConteudo><Espiritualidade /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/evangelho', element: <ExigirAcessoConteudo><Evangelho /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/homilia', element: <ExigirAcessoConteudo><Homilia /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/homilia/:data', element: <ExigirAcessoConteudo><Homilia /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/oracao/:momento', element: <ExigirAcessoConteudo><Oracao /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/exame', element: <ExigirAcessoConteudo><Exame /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/retiros', element: <ExigirAcessoConteudo><Retiros /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/retiros/:slug', element: <ExigirAcessoConteudo><Jornada voltarPara="/app/espiritualidade/retiros" /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/retiros/:slug/etapa/:numero', element: <ExigirAcessoConteudo><EtapaJornada voltarPara="/app/espiritualidade/retiros" /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/historico', element: <ExigirAcessoConteudo><Praticas /></ExigirAcessoConteudo> },
          { path: 'espiritualidade/categoria/:slug', element: <ExigirAcessoConteudo><Categoria modulo="espiritualidade" /></ExigirAcessoConteudo> },
          { path: 'mente', element: <ExigirAcessoConteudo><Mente /></ExigirAcessoConteudo> },
          { path: 'mente/treinamentos/:slug', element: <ExigirAcessoConteudo><Jornada voltarPara="/app/mente" /></ExigirAcessoConteudo> },
          { path: 'mente/:slug', element: <ExigirAcessoConteudo><Categoria modulo="mente" /></ExigirAcessoConteudo> },
          { path: 'pausa', element: <ExigirAcessoConteudo><Pausa /></ExigirAcessoConteudo> },
          { path: 'pausa/:slug', element: <ExigirAcessoConteudo><Categoria modulo="pausa" /></ExigirAcessoConteudo> },
          { path: 'conteudo/:id', element: <ExigirAcessoConteudo><ConteudoDetalhe /></ExigirAcessoConteudo> },
          { path: 'conteudo/:id/ler', element: <ExigirAcessoConteudo><Leitor /></ExigirAcessoConteudo> },
          { path: 'ouvir/:conteudoId', element: <ExigirAcessoConteudo><Ouvir /></ExigirAcessoConteudo> },
          { path: 'planner', element: <PlannerPagina /> },
          { path: 'planner/semana', element: <SemanaPagina /> },
          { path: 'planner/mes', element: <MesPagina /> },
          { path: 'planner/tarefas', element: <TarefasPagina /> },
          { path: 'planner/tarefas/nova', element: <FormularioTarefaPagina /> },
          { path: 'planner/tarefas/:id', element: <FormularioTarefaPagina /> },
          { path: 'planner/metas', element: <MetasPagina /> },
          { path: 'planner/metas/:id', element: <PaginaMetaPagina /> },
          { path: 'planner/habitos', element: <HabitosPagina /> },
          { path: 'planner/gratidao', element: <GratidaoPagina /> },
          { path: 'planner/lembretes', element: <LembretesPagina /> },
          { path: 'planner/historico', element: <HistoricoPlannerPagina /> },
          { path: 'planner/modelos', element: <ModelosPagina /> },
          { path: 'escola', element: <ExigirAcessoConteudo><Escola /></ExigirAcessoConteudo> },
          { path: 'escola/progresso', element: <ExigirAcessoConteudo><ProgressoEscola /></ExigirAcessoConteudo> },
          { path: 'escola/tema/:slug', element: <ExigirAcessoConteudo><Categoria modulo="escola" /></ExigirAcessoConteudo> },
          { path: 'escola/series/:slug', element: <ExigirAcessoConteudo><Jornada voltarPara="/app/escola" /></ExigirAcessoConteudo> },
          { path: 'escola/aulas/:etapaId', element: <ExigirAcessoConteudo><Aula /></ExigirAcessoConteudo> },
          // Avisos e orientação de apoio ficam abertos mesmo sem assinatura ativa.
          { path: 'avisos', element: <Avisos /> },
          { path: 'apoio', element: <Apoio /> },
          // Diário fica aberto mesmo sem assinatura: proposta RN-02.8, a validar (PD-023).
          // Registros pessoais ficam abertos em qualquer situação da assinatura (PROMPT 07, seção 35; PD-023).
          { path: 'diario', element: <Diario /> },
          { path: 'diario/escrever', element: <Escrever /> },
          { path: 'diario/reflexoes', element: <Reflexoes /> },
          { path: 'diario/calendario', element: <CalendarioEmocional /> },
          { path: 'diario/exportar', element: <ExportarRegistros /> },
          { path: 'diario/privacidade', element: <PrivacidadeDiario /> },
          { path: 'diario/favoritos', element: <FavoritosDiario /> },
          { path: 'diario/:id', element: <Registro /> },
          { path: 'diario/:id/editar', element: <EditarRegistro /> },
          { path: 'perfil', element: <Perfil /> },
          { path: 'perfil/editar', element: <MeusDados /> },
          { path: 'perfil/jornada', element: <MinhaJornada /> },
          { path: 'perfil/progresso', element: <MeuProgresso /> },
          { path: 'perfil/historico', element: <MeuHistorico /> },
          { path: 'perfil/favoritos', element: <MeusFavoritos /> },
          { path: 'perfil/downloads', element: <MeusDownloads /> },
          { path: 'sem-internet', element: <SemInternet /> },
          // Assinatura, planos e pagamentos ficam abertos em qualquer situação: é por eles que se renova ou reativa.
          { path: 'perfil/assinatura', element: <MinhaAssinatura /> },
          { path: 'perfil/assinatura/renovacao', element: <GerenciarRenovacao /> },
          { path: 'perfil/assinatura/cancelar', element: <CancelarAssinatura /> },
          { path: 'perfil/pagamentos', element: <MeusPagamentos /> },
          { path: 'perfil/pagamentos/:id', element: <ComprovantePagamento /> },
          { path: 'perfil/pagamentos/:id/reembolso', element: <PedirReembolso /> },
          { path: 'perfil/notificacoes', element: <PreferenciasNotificacoes /> },
          { path: 'perfil/seguranca', element: <SegurancaPrivacidade /> },
          { path: 'planos', element: <Planos /> },
          { path: 'checkout/:planoId', element: <Checkout /> },
          { path: 'checkout/:pedidoId/pix', element: <PagamentoPix /> },
          { path: 'checkout/:pedidoId/cartao', element: <PagamentoCartao /> },
          { path: 'checkout/:pedidoId/resultado', element: <ResultadoPagamento /> },
          { path: 'perfil/foto', element: <AlterarFoto /> },
          { path: 'perfil/visualizacao', element: <AjustarVisualizacao /> },
          { path: 'ajuda', element: <Ajuda /> },
          { path: 'ajuda/pedido', element: <NovoPedidoAjuda /> },
          { path: 'ajuda/pedidos', element: <MeusPedidosAjuda /> },
          { path: 'ajuda/pedidos/:id', element: <MeuPedidoAjuda /> },
          { path: 'ajuda/:topico', element: <TopicoAjuda /> },
          { path: '*', element: <NaoEncontrada variante="app" /> },
        ],
      },
      {
        path: 'admin',
        element: (
          <ExigirAmbiente ambiente="admin">
            <Suspense fallback={<Carregando texto="Abrindo o painel..." className="min-h-dvh" />}>
              <PainelLayout ambiente="admin" />
            </Suspense>
          </ExigirAmbiente>
        ),
        children: [
          { index: true, element: <ExigirModulo modulo="dashboard"><Painel /></ExigirModulo> },
          { path: 'assinantes', element: <ExigirModulo modulo="assinantes"><Assinantes /></ExigirModulo> },
          { path: 'assinantes/:id', element: <ExigirModulo modulo="crm"><FichaAssinante /></ExigirModulo> },
          { path: 'crm', element: <ExigirModulo modulo="crm"><Crm /></ExigirModulo> },
          { path: 'segmentos', element: <ExigirModulo modulo="segmentos"><Segmentos /></ExigirModulo> },
          { path: 'planos', element: <ExigirModulo modulo="planos"><PlanosAdmin /></ExigirModulo> },
          { path: 'planos/novo', element: <ExigirModulo modulo="planos" acao="criar"><EditorPlano /></ExigirModulo> },
          { path: 'planos/:id', element: <ExigirModulo modulo="planos"><EditorPlano /></ExigirModulo> },
          { path: 'assinaturas', element: <ExigirModulo modulo="assinaturas"><AssinaturasAdmin /></ExigirModulo> },
          { path: 'assinaturas/vencimentos', element: <ExigirModulo modulo="assinaturas"><Vencimentos /></ExigirModulo> },
          { path: 'assinaturas/renovacoes', element: <ExigirModulo modulo="assinaturas"><Renovacoes /></ExigirModulo> },
          { path: 'assinaturas/cancelamentos', element: <ExigirModulo modulo="assinaturas"><Cancelamentos /></ExigirModulo> },
          { path: 'acessos', element: <ExigirModulo modulo="acessos"><Acessos /></ExigirModulo> },
          { path: 'acessos/:id', element: <ExigirModulo modulo="acessos"><AcessoAssinante /></ExigirModulo> },
          { path: 'engajamento', element: <ExigirModulo modulo="engajamento"><Engajamento /></ExigirModulo> },
          { path: 'suporte', element: <ExigirModulo modulo="suporte"><CentralSuporte /></ExigirModulo> },
          { path: 'suporte/solicitacoes', element: <ExigirModulo modulo="suporte"><Solicitacoes /></ExigirModulo> },
          { path: 'suporte/historico', element: <ExigirModulo modulo="suporte"><HistoricoAtendimentos /></ExigirModulo> },
          { path: 'suporte/:id', element: <ExigirModulo modulo="suporte"><PedidoAjudaAdmin /></ExigirModulo> },
          { path: 'relatorios', element: <ExigirModulo modulo="relatorios"><Relatorios /></ExigirModulo> },
          { path: 'relatorios/:tipo', element: <ExigirModulo modulo="relatorios"><RelatorioDetalhe /></ExigirModulo> },
          { path: 'conteudos', element: <ExigirModulo modulo="editorial"><CentralEditorial /></ExigirModulo> },
          { path: 'conteudos/alimentacao', element: <ExigirModulo modulo="editorial"><AlimentacaoApp /></ExigirModulo> },
          { path: 'conteudos/pendencias', element: <ExigirModulo modulo="editorial"><PendenciasEditoriais /></ExigirModulo> },
          { path: 'conteudos/lista', element: <ExigirModulo modulo="conteudos"><ListaConteudosAdmin /></ExigirModulo> },
          { path: 'conteudos/novo', element: <ExigirModulo modulo="conteudos" acao="criar"><EditorConteudo /></ExigirModulo> },
          { path: 'conteudos/audios-diarios', element: <ExigirModulo modulo="audios_diarios"><AudiosDiarios /></ExigirModulo> },
          { path: 'conteudos/:id', element: <ExigirModulo modulo="conteudos"><EditorConteudo /></ExigirModulo> },
          { path: 'midias', element: <ExigirModulo modulo="midias"><BibliotecaMidias /></ExigirModulo> },
          { path: 'midias/:id', element: <ExigirModulo modulo="midias"><DetalheMidia /></ExigirModulo> },
          { path: 'series', element: <ExigirModulo modulo="jornadas"><ListaJornadas grupo="escola" /></ExigirModulo> },
          { path: 'travessias', element: <ExigirModulo modulo="jornadas"><ListaJornadas grupo="travessias" /></ExigirModulo> },
          { path: 'retiros', element: <Navigate to="/admin/travessias?tipo=retiro" replace /> },
          { path: 'jornadas/nova', element: <ExigirModulo modulo="jornadas" acao="criar"><EditorJornada /></ExigirModulo> },
          { path: 'jornadas/:id', element: <ExigirModulo modulo="jornadas"><EditorJornada /></ExigirModulo> },
          { path: 'categorias', element: <ExigirModulo modulo="categorias"><CategoriasAdmin /></ExigirModulo> },
          { path: 'autores', element: <ExigirModulo modulo="autores"><AutoresAdmin /></ExigirModulo> },
          { path: 'editorial/calendario', element: <ExigirModulo modulo="editorial"><CalendarioEditorial /></ExigirModulo> },
          { path: 'editorial/central', element: <ExigirModulo modulo="distribuicao"><CentralDistribuicao /></ExigirModulo> },
          { path: 'editorial/previa', element: <ExigirModulo modulo="distribuicao"><PreviaDistribuicao /></ExigirModulo> },
          { path: 'editorial/historico', element: <ExigirModulo modulo="distribuicao"><HistoricoDistribuicao /></ExigirModulo> },
          { path: 'automacoes', element: <ExigirModulo modulo="automacoes"><AutomacoesAdmin /></ExigirModulo> },
          { path: 'automacoes/nova', element: <ExigirModulo modulo="automacoes" acao="criar"><EditorAutomacao /></ExigirModulo> },
          { path: 'automacoes/fila', element: <ExigirModulo modulo="automacoes"><FilaAutomacoes /></ExigirModulo> },
          { path: 'automacoes/modelos', element: <ExigirModulo modulo="automacoes"><ModelosMensagem /></ExigirModulo> },
          { path: 'automacoes/modelos/novo', element: <ExigirModulo modulo="automacoes" acao="criar"><EditorModeloMensagem /></ExigirModulo> },
          { path: 'automacoes/modelos/:id', element: <ExigirModulo modulo="automacoes"><EditorModeloMensagem /></ExigirModulo> },
          { path: 'automacoes/:id', element: <ExigirModulo modulo="automacoes"><EditorAutomacao /></ExigirModulo> },
          { path: 'automacoes/:id/execucoes', element: <ExigirModulo modulo="automacoes"><ExecucoesAutomacao /></ExigirModulo> },
          { path: 'notificacoes', element: <ExigirModulo modulo="notificacoes"><NotificacoesAdmin /></ExigirModulo> },
          { path: 'relacionamento', element: <ExigirModulo modulo="marketing"><ComunicacoesAdmin /></ExigirModulo> },
          { path: 'previa', element: <ExigirModulo modulo="conteudos" acao="previsualizar"><PreviaAdmin /></ExigirModulo> },
          { path: 'hoje', element: <ExigirModulo modulo="areas_app"><GestaoHoje /></ExigirModulo> },
          { path: 'evangelho', element: <ExigirModulo modulo="areas_app"><EvangelhosAdmin /></ExigirModulo> },
          { path: 'modulos/:area', element: <ExigirModulo modulo="areas_app"><AreaModulo /></ExigirModulo> },
          { path: 'explorar', element: <ExigirModulo modulo="areas_app"><VitrineExplorarAdmin /></ExigirModulo> },
          { path: 'diario/perguntas', element: <ExigirModulo modulo="perguntas_diario"><PerguntasDiario /></ExigirModulo> },
          { path: 'diario/perguntas/nova', element: <ExigirModulo modulo="perguntas_diario" acao="criar"><EditorPergunta /></ExigirModulo> },
          { path: 'diario/perguntas/:id', element: <ExigirModulo modulo="perguntas_diario"><EditorPergunta /></ExigirModulo> },
          { path: 'planner/modelos', element: <ExigirModulo modulo="modelos_planner"><ModelosPlanner /></ExigirModulo> },
          { path: 'planner/modelos/novo', element: <ExigirModulo modulo="modelos_planner" acao="criar"><EditorModelo /></ExigirModulo> },
          { path: 'planner/modelos/:id', element: <ExigirModulo modulo="modelos_planner"><EditorModelo /></ExigirModulo> },
          { path: 'institucional', element: <ExigirModulo modulo="institucional"><InstitucionalAdmin /></ExigirModulo> },
          { path: 'financeiro', element: <ExigirModulo modulo="financeiro"><CentralFinanceira /></ExigirModulo> },
          { path: 'financeiro/vendas', element: <ExigirModulo modulo="vendas"><VendasAdmin /></ExigirModulo> },
          { path: 'financeiro/vendas/:id', element: <ExigirModulo modulo="vendas"><FichaVenda /></ExigirModulo> },
          { path: 'financeiro/transacoes', element: <ExigirModulo modulo="transacoes"><TransacoesAdmin /></ExigirModulo> },
          { path: 'financeiro/pix', element: <ExigirModulo modulo="transacoes"><CobrancasMetodo metodo="pix" /></ExigirModulo> },
          { path: 'financeiro/cartao', element: <ExigirModulo modulo="transacoes"><CobrancasMetodo metodo="cartao" /></ExigirModulo> },
          { path: 'financeiro/recorrencia', element: <ExigirModulo modulo="recebimentos"><RecorrenciaAdmin /></ExigirModulo> },
          { path: 'financeiro/a-receber', element: <ExigirModulo modulo="recebimentos"><AReceberAdmin /></ExigirModulo> },
          { path: 'financeiro/reembolsos', element: <ExigirModulo modulo="reembolsos"><ReembolsosAdmin /></ExigirModulo> },
          { path: 'financeiro/ocorrencias', element: <ExigirModulo modulo="transacoes"><OcorrenciasAdmin /></ExigirModulo> },
          { path: 'financeiro/conciliacao', element: <ExigirModulo modulo="conciliacao"><ConciliacaoAdmin /></ExigirModulo> },
          { path: 'financeiro/tarifas', element: <ExigirModulo modulo="tarifas"><TarifasAdmin /></ExigirModulo> },
          { path: 'financeiro/cupons', element: <ExigirModulo modulo="cupons"><CuponsAdmin /></ExigirModulo> },
          { path: 'financeiro/distribuicao', element: <ExigirModulo modulo="distribuicao_financeira"><DistribuicaoFinanceira /></ExigirModulo> },
          { path: 'financeiro/distribuicao/:id', element: <ExigirModulo modulo="distribuicao_financeira"><DistribuicaoVenda /></ExigirModulo> },
          { path: 'financeiro/simulador', element: <ExigirModulo modulo="distribuicao_financeira"><SimuladorSplit /></ExigirModulo> },
          { path: 'financeiro/conciliacao-split', element: <ExigirModulo modulo="distribuicao_financeira"><ConciliacaoSplitAdmin /></ExigirModulo> },
          { path: 'financeiro/carteira', element: <ExigirModulo modulo="carteira"><CarteiraAdmin /></ExigirModulo> },
          { path: 'financeiro/extrato', element: <ExigirModulo modulo="carteira"><ExtratoAdmin /></ExigirModulo> },
          { path: 'financeiro/recebimentos-futuros', element: <ExigirModulo modulo="carteira"><RecebimentosFuturosAdmin /></ExigirModulo> },
          { path: 'financeiro/saques', element: <ExigirModulo modulo="carteira"><SaquesAdmin /></ExigirModulo> },
          { path: 'financeiro/saques/novo', element: <ExigirModulo modulo="saques" acao="criar"><NovoSaque /></ExigirModulo> },
          { path: 'financeiro/saques/:id', element: <ExigirModulo modulo="carteira"><SaqueDetalhe /></ExigirModulo> },
          { path: 'busca', element: <BuscaPainel /> },
          { path: 'minha-conta', element: <MinhaContaAdmin /> },
          { path: '*', element: <NaoEncontrada variante="admin" /> },
        ],
      },
      {
        path: 'master',
        element: (
          <ExigirAmbiente ambiente="master">
            <Suspense fallback={<Carregando texto="Abrindo o painel..." className="min-h-dvh" />}>
              <PainelLayout ambiente="master" />
            </Suspense>
          </ExigirAmbiente>
        ),
        children: [
          { index: true, element: <PainelMaster /> },
          { path: 'auditoria', element: <ExigirModulo modulo="auditoria"><Auditoria /></ExigirModulo> },
          { path: 'auditoria/exportacoes', element: <ExigirModulo modulo="auditoria"><ExportacoesAuditoria /></ExigirModulo> },
          { path: 'auditoria/linha-do-tempo/:usuarioId', element: <ExigirModulo modulo="auditoria"><LinhaDoTempoAuditoria /></ExigirModulo> },
          { path: 'auditoria/:id', element: <ExigirModulo modulo="auditoria"><RegistroAuditoria /></ExigirModulo> },
          { path: 'suporte', element: <SuporteMaster /> },
          { path: 'suporte/sessao/:id', element: <SessaoSuporteMaster /> },
          { path: 'administradores', element: <ExigirModulo modulo="governanca"><AdministradoresMaster /></ExigirModulo> },
          { path: 'administradores/novo', element: <ExigirModulo modulo="governanca" acao="criar"><NovoAdministrador /></ExigirModulo> },
          { path: 'administradores/:id', element: <ExigirModulo modulo="governanca"><AdministradorMaster /></ExigirModulo> },
          { path: 'usuarios', element: <ExigirModulo modulo="governanca"><UsuariosMaster /></ExigirModulo> },
          { path: 'funcoes', element: <ExigirModulo modulo="governanca"><FuncoesMaster /></ExigirModulo> },
          { path: 'funcoes/nova', element: <ExigirModulo modulo="governanca" acao="criar"><EditorFuncao /></ExigirModulo> },
          { path: 'funcoes/:id', element: <ExigirModulo modulo="governanca"><EditorFuncao /></ExigirModulo> },
          { path: 'permissoes', element: <ExigirModulo modulo="governanca"><MatrizPermissoes /></ExigirModulo> },
          { path: 'permissoes/simulador', element: <ExigirModulo modulo="governanca"><SimuladorPermissoes /></ExigirModulo> },
          { path: 'modulos', element: <ExigirModulo modulo="governanca"><ModulosPlataforma /></ExigirModulo> },
          { path: 'configuracoes', element: <ExigirModulo modulo="infraestrutura"><ConfiguracoesMaster /></ExigirModulo> },
          { path: 'configuracoes/seguranca', element: <ExigirModulo modulo="infraestrutura"><SegurancaMaster /></ExigirModulo> },
          { path: 'infraestrutura', element: <ExigirModulo modulo="infraestrutura"><MonitoramentoMaster /></ExigirModulo> },
          { path: 'privacidade', element: <ExigirModulo modulo="infraestrutura"><PrivacidadeMaster /></ExigirModulo> },
          { path: 'minha-conta', element: <MinhaContaMaster /> },
          { path: 'integracoes', element: <ExigirModulo modulo="integracoes"><IntegracoesMaster /></ExigirModulo> },
          { path: 'integracoes/comunicacao', element: <ExigirModulo modulo="integracoes"><CanaisComunicacao /></ExigirModulo> },
          { path: 'distribuicao', element: <ExigirModulo modulo="config_distribuicao"><MotorDistribuicao /></ExigirModulo> },
          { path: 'financeiro', element: <ExigirModulo modulo="split"><FinanceiroConsolidado /></ExigirModulo> },
          { path: 'financeiro/conciliacao', element: <ExigirModulo modulo="conciliacao"><ConciliacaoAdmin base="/master/financeiro/conciliacao" /></ExigirModulo> },
          { path: 'financeiro/ocorrencias', element: <ExigirModulo modulo="transacoes"><OcorrenciasAdmin /></ExigirModulo> },
          { path: 'financeiro/beneficiarios', element: <ExigirModulo modulo="split"><BeneficiariosMaster /></ExigirModulo> },
          { path: 'financeiro/beneficiarios/:id', element: <ExigirModulo modulo="split"><BeneficiarioMaster /></ExigirModulo> },
          { path: 'financeiro/regras', element: <ExigirModulo modulo="split"><RegrasSplitMaster /></ExigirModulo> },
          { path: 'financeiro/regras/nova', element: <ExigirModulo modulo="split" acao="criar"><NovaRegraSplit /></ExigirModulo> },
          { path: 'financeiro/saques', element: <ExigirModulo modulo="split"><SaquesAdmin todos /></ExigirModulo> },
          { path: '*', element: <NaoEncontrada variante="admin" /> },
        ],
      },
      ...rotasDev,
      {
        element: <PublicoLayout />,
        children: [{ path: '*', element: <NaoEncontradaPublica /> }],
      },
    ],
  },
];
