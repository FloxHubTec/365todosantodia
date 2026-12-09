/**
 * Sementes da governança (PROMPT 14). Pessoas, e-mails e telefones fictícios (domínio `.invalid`).
 * Eventos de auditoria de exemplo vêm marcados como demonstração e aparecem assim na tela.
 */
import type { ConfiguracaoOperacional, EventoAuditoria, FichaAdministrador, Funcao } from '@/types';
import { administradores, funcoes, IDS, usuarios } from './dados';

export const FUNCAO_ATENDIMENTO = 'funcao-atendimento';

/** Função extra da demonstração, além das três do PROMPT 03. */
export const funcoesSemente: Funcao[] = [
  ...funcoes,
  {
    id: FUNCAO_ATENDIMENTO,
    nome: 'Atendimento',
    descricao: 'Recebe e responde pedidos de ajuda, consulta assinantes e acessos e encaminha à FloxHub o que é técnico.',
    ativa: true,
    permissoes: [
      { modulo: 'suporte', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'criar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'editar', escopo: 'todos' },
      { modulo: 'suporte', acao: 'encaminhar', escopo: 'todos' },
      { modulo: 'assinantes', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'crm', acao: 'visualizar', escopo: 'todos' },
      { modulo: 'acessos', acao: 'visualizar', escopo: 'todos' },
    ],
  },
];

/** Departamento de cada função da semente, só para a ficha. */
const DEPARTAMENTO: Record<string, string> = {
  [IDS.administradorDemo]: 'Coordenação',
  [IDS.administradorMaster]: 'FloxHub',
};

const deUsuario = (adm: (typeof administradores)[number]): FichaAdministrador => {
  const u = usuarios.find((x) => x.id === adm.usuarioId);
  return {
    administrador: adm,
    nome: u?.nome ?? 'Conta administrativa',
    email: u?.email ?? '',
    telefone: u?.telefone ?? '',
    departamento: DEPARTAMENTO[adm.id] ?? 'Administração 365',
    fotoUrl: u?.fotoUrl ?? null,
    criadoEm: u?.criadoEm ?? '2026-11-01T12:00:00.000Z',
    arquivado: false,
    convite: false,
  };
};

export const fichasSemente: FichaAdministrador[] = [
  ...administradores.map(deUsuario),
  {
    administrador: { id: 'adm-demo-financeiro', usuarioId: 'usuario-demo-financeiro', situacao: 'ativo', funcaoIds: [IDS.funcaoFinanceiro], permissoesIndividuais: [] },
    nome: 'Rafael Souza',
    email: 'rafael.souza@exemplo.invalid',
    telefone: '81990000004',
    departamento: 'Financeiro',
    fotoUrl: null,
    criadoEm: '2026-11-15T12:00:00.000Z',
    arquivado: false,
    convite: true,
  },
  {
    administrador: {
      id: 'adm-demo-atendimento',
      usuarioId: 'usuario-demo-atendimento',
      situacao: 'suspenso',
      funcaoIds: [FUNCAO_ATENDIMENTO],
      permissoesIndividuais: [{ modulo: 'suporte', acao: 'encaminhar', escopo: 'todos', tipo: 'negacao', motivo: 'Demonstração: encaminhamento só pela coordenação durante o treinamento.' }],
    },
    nome: 'Júlia Ramos',
    email: 'julia.ramos@exemplo.invalid',
    telefone: '81990000005',
    departamento: 'Atendimento',
    fotoUrl: null,
    criadoEm: '2026-11-20T12:00:00.000Z',
    arquivado: false,
    convite: true,
  },
];

export const configuracaoSemente: ConfiguracaoOperacional = {
  periodoPadraoLogsDias: 30,
  avisoEquipe: '',
  atualizadoEm: '2026-11-01T12:00:00.000Z',
  atualizadoPor: 'Operação FloxHub',
};

const ex = (e: Omit<EventoAuditoria, 'demonstracao' | 'contexto' | 'correlacao' | 'assinanteNumero' | 'chamadoId'> & Partial<EventoAuditoria>): EventoAuditoria => ({
  contexto: null,
  correlacao: null,
  assinanteNumero: null,
  chamadoId: null,
  ...e,
  demonstracao: true,
});

/** Exemplos para a demonstração das categorias que ainda não têm origem real na Fase 1. */
export const eventosSemente: EventoAuditoria[] = [
  ex({ id: 'aud-demo-01', categoria: 'autenticacao', acao: 'entrada', em: '2026-12-01T11:02:00.000Z', responsavel: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes', perfil: 'administrador' }, modulo: null, recurso: null, resultado: 'sucesso', origem: 'aplicativo', contexto: { dispositivo: 'computador', online: true, versao: '0.13.0' }, detalhe: 'Entrada com e-mail e senha.' }),
  ex({ id: 'aud-demo-02', categoria: 'autenticacao', acao: 'entrada', em: '2026-12-01T11:00:00.000Z', responsavel: { id: null, nome: 'Conta não identificada', perfil: 'desconhecido' }, modulo: null, recurso: null, resultado: 'falha', origem: 'aplicativo', contexto: { dispositivo: 'celular', online: true, versao: '0.13.0' }, detalhe: 'Tentativa de entrada recusada: e-mail ou senha não conferem.' }),
  ex({ id: 'aud-demo-03', categoria: 'navegacao', acao: 'abrir_painel', em: '2026-12-01T11:03:00.000Z', responsavel: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes', perfil: 'administrador' }, modulo: 'dashboard', recurso: null, resultado: 'sucesso', origem: 'administracao_365', contexto: { dispositivo: 'computador', online: true, versao: '0.13.0' }, detalhe: 'Abriu a Administração 365.' }),
  ex({ id: 'aud-demo-04', categoria: 'acesso', acao: 'rota_negada', em: '2026-12-01T11:05:00.000Z', responsavel: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes', perfil: 'administrador' }, modulo: 'auditoria', recurso: { tipo: 'rota', id: null, rotulo: '/master/auditoria' }, resultado: 'negado', origem: 'administracao_365', contexto: { dispositivo: 'computador', online: true, versao: '0.13.0' }, detalhe: 'Tentou abrir a Central de Logs e Auditoria, exclusiva do ADM Master.' }),
  ex({ id: 'aud-demo-05', categoria: 'sessao', acao: 'sessao_expirada', em: '2026-12-02T14:10:00.000Z', responsavel: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes', perfil: 'administrador' }, modulo: null, recurso: null, resultado: 'falha', origem: 'administracao_365', contexto: { dispositivo: 'computador', online: true, versao: '0.13.0' }, detalhe: 'Sessão guardada não valia mais e foi encerrada.' }),
  ex({ id: 'aud-demo-06', categoria: 'erros', acao: 'erro_reproducao', em: '2026-12-02T09:30:00.000Z', responsavel: { id: null, nome: 'Aplicativo', perfil: 'sistema' }, modulo: 'conteudos', recurso: { tipo: 'conteudo', id: 'cont-pausa-fe', rotulo: 'Pausa com fé' }, resultado: 'falha', origem: 'aplicativo', contexto: { dispositivo: 'celular', online: false, versao: '0.13.0' }, assinanteNumero: '365-22345678', detalhe: 'Áudio não carregou sem conexão e sem download.' }),
  ex({ id: 'aud-demo-07', categoria: 'sincronizacao', acao: 'pendencias_locais', em: '2026-12-03T08:00:00.000Z', responsavel: { id: null, nome: 'Aplicativo', perfil: 'sistema' }, modulo: null, recurso: null, resultado: 'falha', origem: 'sistema', contexto: { dispositivo: 'tablet', online: true, versao: '0.13.0' }, detalhe: 'Registros locais aguardando o servidor, que só existe na segunda fase.' }),
  ex({ id: 'aud-demo-08', categoria: 'sessao', acao: 'saida', em: '2026-12-03T18:40:00.000Z', responsavel: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub', perfil: 'master' }, modulo: null, recurso: null, resultado: 'sucesso', origem: 'adm_master', contexto: { dispositivo: 'computador', online: true, versao: '0.13.0' }, detalhe: 'Saída da conta.' }),
];
