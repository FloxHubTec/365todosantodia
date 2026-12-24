/**
 * Gatilhos das automações (PROMPT 11, seções 13 a 16) e variáveis autorizadas dos modelos
 * (seção 18). Cada gatilho diz a natureza da comunicação (seção 21), a categoria de preferência
 * que a pessoa controla em Preferências de notificações e de onde vem o evento na demonstração.
 * Prazos de renovação não ficam aqui: são dados de cada automação, editáveis pela equipe.
 */
import type {
  CanalComunicacao,
  CategoriaModeloMeta,
  ConfiguracaoCanal,
  FormatoParametrosMeta,
  FrequenciaAutomacao,
  GatilhoAutomacao,
  GrupoGatilho,
  NaturezaComunicacao,
  QualidadeModeloMeta,
  SituacaoModeloMeta,
  StatusAutomacao,
  StatusModelo,
  TipoBotaoMeta,
} from '@/types';
import { origemAplicativo } from './ambiente';

export interface DefinicaoGatilho {
  id: GatilhoAutomacao;
  nome: string;
  grupo: GrupoGatilho;
  natureza: NaturezaComunicacao;
  /** Categoria em Preferências de notificações (`utils/preferenciasNotificacao`). */
  categoria: string;
  descricao: string;
  /** Aceita prazo em dias em relação ao vencimento. */
  usaPrazo: boolean;
  /** Tela do aplicativo aberta pelo aviso e usada na variável {{link}}. */
  destino: string;
  /** "fase2": o evento só existe com o servidor; a automação pode ser preparada, mas não roda aqui. */
  fonte: 'demonstracao' | 'fase2';
  /** Comunicação financeira (seção 16): nunca usada como comercial. */
  financeiro?: boolean;
}

export const GATILHOS: DefinicaoGatilho[] = [
  { id: 'conta_criada', nome: 'Conta criada', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'institucionais', descricao: 'A pessoa criou a conta, com ou sem assinatura.', usaPrazo: false, destino: '/app/hoje', fonte: 'demonstracao' },
  { id: 'assinatura_confirmada', nome: 'Assinatura confirmada', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'assinatura', descricao: 'O pagamento da primeira contratação foi confirmado.', usaPrazo: false, destino: '/app/perfil/assinatura', fonte: 'demonstracao' },
  { id: 'acesso_liberado', nome: 'Acesso liberado', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'assinatura', descricao: 'O acesso aos conteúdos começou, a partir da primeira contratação.', usaPrazo: false, destino: '/app/hoje', fonte: 'demonstracao' },
  { id: 'retorno_assinante', nome: 'Voltou e contratou', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'assinatura', descricao: 'Quem já teve acesso antes, nos 3 dias grátis ou como assinante, e contratou de novo. Essa pessoa não recebe as boas-vindas comuns.', usaPrazo: false, destino: '/app/hoje', fonte: 'demonstracao' },
  { id: 'orientacao_instalacao', nome: 'Orientação para instalar', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'institucionais', descricao: 'Depois da contratação, como colocar o 365 na tela inicial do celular.', usaPrazo: false, destino: '/instalar', fonte: 'demonstracao' },
  { id: 'apresentacao_funcionalidades', nome: 'Apresentação do aplicativo', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'institucionais', descricao: 'Depois da contratação, um passeio pelas áreas do aplicativo.', usaPrazo: false, destino: '/tutorial', fonte: 'demonstracao' },
  { id: 'primeiro_acesso', nome: 'Primeiro acesso', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'institucionais', descricao: 'A pessoa entrou no aplicativo pela primeira vez.', usaPrazo: false, destino: '/app/hoje', fonte: 'demonstracao' },
  { id: 'ajuda_aplicativo', nome: 'Pedido de ajuda com o aplicativo', grupo: 'boas_vindas', natureza: 'operacional', categoria: 'institucionais', descricao: 'Confirmação de que o pedido de suporte técnico foi recebido.', usaPrazo: false, destino: '/app/ajuda/pedidos', fonte: 'demonstracao' },
  { id: 'novo_audio_diario', nome: 'Novo áudio do dia', grupo: 'conteudo', natureza: 'solicitada', categoria: 'audio_diario', descricao: 'O motor entregou um áudio inédito à pessoa nesta data. Sem entrega, não há aviso.', usaPrazo: false, destino: '/app/hoje', fonte: 'demonstracao' },
  { id: 'nova_aula', nome: 'Nova aula', grupo: 'conteudo', natureza: 'solicitada', categoria: 'novas_aulas', descricao: 'Aula da Escola da Vida publicada nos últimos 7 dias e liberada no plano da pessoa.', usaPrazo: false, destino: '/app/escola', fonte: 'demonstracao' },
  { id: 'novo_ebook', nome: 'Novo e-book', grupo: 'conteudo', natureza: 'solicitada', categoria: 'novos_conteudos', descricao: 'E-book publicado nos últimos 7 dias e liberado no plano da pessoa.', usaPrazo: false, destino: '/app/explorar', fonte: 'demonstracao' },
  { id: 'jornada_etapa', nome: 'Próxima etapa da jornada', grupo: 'conteudo', natureza: 'solicitada', categoria: 'jornadas', descricao: 'Etapa liberada numa Travessia que a pessoa começou. O andamento fica no aparelho dela até a Fase 2.', usaPrazo: false, destino: '/app/espiritualidade', fonte: 'fase2' },
  { id: 'retiro_aberto', nome: 'Retiro aberto', grupo: 'conteudo', natureza: 'solicitada', categoria: 'retiros', descricao: 'Retiro publicado nos últimos 7 dias e liberado no plano da pessoa.', usaPrazo: false, destino: '/app/espiritualidade/retiros', fonte: 'demonstracao' },
  { id: 'homilia_dominical', nome: 'Homilia dominical', grupo: 'conteudo', natureza: 'solicitada', categoria: 'homilia', descricao: 'Todo domingo, às 8h, para quem tem acesso aos conteúdos: a homilia do dia está disponível.', usaPrazo: false, destino: '/app/espiritualidade/homilia', fonte: 'demonstracao' },
  { id: 'conteudo_programado', nome: 'Conteúdo programado', grupo: 'conteudo', natureza: 'solicitada', categoria: 'novos_conteudos', descricao: 'Conteúdo programado entra no ar. O aviso sai na hora da publicação e só se ele estiver no ar.', usaPrazo: false, destino: '/app/explorar', fonte: 'demonstracao' },
  { id: 'lembrete_autorizado', nome: 'Lembrete autorizado', grupo: 'conteudo', natureza: 'lembrete', categoria: 'lembretes', descricao: 'Lembrete criado pela própria pessoa no planner. O texto do lembrete nunca passa pela administração.', usaPrazo: false, destino: '/app/planner', fonte: 'fase2' },
  { id: 'vencimento_proximo', nome: 'Assinatura perto do vencimento', grupo: 'renovacao', natureza: 'operacional', categoria: 'renovacao', descricao: 'Dias antes ou no dia do vencimento, enquanto a assinatura não for renovada.', usaPrazo: true, destino: '/app/perfil/assinatura', fonte: 'demonstracao' },
  { id: 'renovacao_disponivel', nome: 'Renovação disponível', grupo: 'renovacao', natureza: 'operacional', categoria: 'renovacao', descricao: 'Planos sem renovação automática: a renovação já pode ser feita.', usaPrazo: true, destino: '/app/perfil/assinatura', fonte: 'demonstracao' },
  { id: 'pagamento_pendente', nome: 'Pagamento pendente', grupo: 'renovacao', natureza: 'operacional', categoria: 'assinatura', descricao: 'Há um pagamento aguardando confirmação.', usaPrazo: false, destino: '/app/perfil/pagamentos', fonte: 'demonstracao', financeiro: true },
  { id: 'assinatura_expirada', nome: 'Assinatura expirada', grupo: 'renovacao', natureza: 'operacional', categoria: 'renovacao', descricao: 'Dias depois do vencimento, enquanto não houver renovação.', usaPrazo: true, destino: '/app/planos', fonte: 'demonstracao' },
  { id: 'reativacao', nome: 'Reativação', grupo: 'renovacao', natureza: 'operacional', categoria: 'assinatura', descricao: 'A assinatura foi reativada.', usaPrazo: false, destino: '/app/hoje', fonte: 'demonstracao' },
  { id: 'renovacao_confirmada', nome: 'Renovação confirmada', grupo: 'renovacao', natureza: 'operacional', categoria: 'assinatura', descricao: 'O pagamento da renovação foi confirmado.', usaPrazo: false, destino: '/app/perfil/assinatura', fonte: 'demonstracao', financeiro: true },
  { id: 'cobranca_criada', nome: 'Cobrança criada', grupo: 'financeiro', natureza: 'operacional', categoria: 'assinatura', descricao: 'Uma cobrança foi gerada para a pessoa.', usaPrazo: false, destino: '/app/perfil/pagamentos', fonte: 'demonstracao', financeiro: true },
  { id: 'pagamento_confirmado', nome: 'Pagamento confirmado', grupo: 'financeiro', natureza: 'operacional', categoria: 'assinatura', descricao: 'O pagamento foi confirmado. Na Fase 2, só pelo retorno do provedor financeiro.', usaPrazo: false, destino: '/app/perfil/pagamentos', fonte: 'demonstracao', financeiro: true },
  { id: 'pagamento_recusado', nome: 'Pagamento recusado', grupo: 'financeiro', natureza: 'operacional', categoria: 'assinatura', descricao: 'O banco não autorizou o pagamento.', usaPrazo: false, destino: '/app/perfil/pagamentos', fonte: 'demonstracao', financeiro: true },
  { id: 'pix_expirado', nome: 'PIX expirado', grupo: 'financeiro', natureza: 'operacional', categoria: 'assinatura', descricao: 'O código PIX venceu sem pagamento.', usaPrazo: false, destino: '/app/perfil/pagamentos', fonte: 'demonstracao', financeiro: true },
  { id: 'cancelamento', nome: 'Cancelamento', grupo: 'financeiro', natureza: 'operacional', categoria: 'assinatura', descricao: 'A pessoa cancelou a renovação; o acesso segue até o vencimento.', usaPrazo: false, destino: '/app/perfil/assinatura', fonte: 'demonstracao', financeiro: true },
  { id: 'reembolso', nome: 'Reembolso', grupo: 'financeiro', natureza: 'operacional', categoria: 'assinatura', descricao: 'Pagamento reembolsado ou estornado.', usaPrazo: false, destino: '/app/perfil/pagamentos', fonte: 'demonstracao', financeiro: true },
  { id: 'assinatura_atualizada', nome: 'Assinatura atualizada', grupo: 'financeiro', natureza: 'operacional', categoria: 'assinatura', descricao: 'Mudança de plano aplicada.', usaPrazo: false, destino: '/app/perfil/assinatura', fonte: 'demonstracao', financeiro: true },
  { id: 'envio_avulso', nome: 'Envio avulso', grupo: 'avulso', natureza: 'operacional', categoria: 'institucionais', descricao: 'Aviso criado pela equipe em Notificações, para uma data e um público.', usaPrazo: false, destino: '/app/hoje', fonte: 'demonstracao' },
];

export const GATILHO = Object.fromEntries(GATILHOS.map((g) => [g.id, g])) as Record<GatilhoAutomacao, DefinicaoGatilho>;

export const ROTULO_GRUPO: Record<GrupoGatilho, string> = {
  boas_vindas: 'Boas-vindas',
  conteudo: 'Conteúdo',
  renovacao: 'Renovação',
  financeiro: 'Financeiro',
  avulso: 'Envio avulso',
};

export const ROTULO_NATUREZA: Record<NaturezaComunicacao, string> = {
  operacional: 'Aviso da conta',
  solicitada: 'Notificação pedida',
  lembrete: 'Lembrete pessoal',
  comercial: 'Comercial opcional',
};

export const ROTULO_CANAL: Record<CanalComunicacao, string> = { app: 'Aplicativo', email: 'E-mail', whatsapp: 'WhatsApp' };

export interface VariavelModelo {
  chave: string;
  nome: string;
  exemplo: string;
}

/** Variáveis autorizadas (seção 18). Nada de diário, humor, planner ou dado íntimo. */
export const VARIAVEIS: VariavelModelo[] = [
  { chave: 'primeiro_nome', nome: 'Primeiro nome', exemplo: 'Maria' },
  { chave: 'plano', nome: 'Nome do plano', exemplo: 'Plano Anual' },
  { chave: 'vencimento', nome: 'Data de vencimento', exemplo: '05/12/2027' },
  { chave: 'conteudo', nome: 'Nome do conteúdo', exemplo: 'Preparar o coração no Advento' },
  { chave: 'numero_assinante', nome: 'Número do assinante', exemplo: '12345678' },
  { chave: 'link', nome: 'Link autorizado', exemplo: `${origemAplicativo()}/app/hoje` },
  { chave: 'instituicao', nome: 'Identificação institucional', exemplo: '365 Todo Santo Dia' },
];

export const NOME_INSTITUCIONAL = '365 Todo Santo Dia';

export const ROTULO_STATUS_AUTOMACAO: Record<StatusAutomacao, string> = { rascunho: 'Rascunho', ativa: 'Ativa', pausada: 'Pausada', desativada: 'Desativada', arquivada: 'Arquivada' };
export const TOM_STATUS_AUTOMACAO: Record<StatusAutomacao, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = { rascunho: 'informacao', ativa: 'sucesso', pausada: 'atencao', desativada: 'neutro', arquivada: 'neutro' };
export const ROTULO_STATUS_MODELO: Record<StatusModelo, string> = { rascunho: 'Rascunho', ativo: 'Ativo', inativo: 'Inativo', arquivado: 'Arquivado' };
export const TOM_STATUS_MODELO: Record<StatusModelo, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = { rascunho: 'informacao', ativo: 'sucesso', inativo: 'neutro', arquivado: 'neutro' };

/* Modelos no WhatsApp (Meta). Limites conferidos na documentação oficial em 16/12/2026. */

export const LIMITES_META = {
  nome: 512,
  corpo: 1024,
  cabecalho: 60,
  rodape: 60,
  botao: 20,
  botoesRespostaRapida: 10,
  botoesAcao: 2,
} as const;

export const ROTULO_CATEGORIA_META: Record<CategoriaModeloMeta, string> = {
  marketing: 'Marketing',
  utilidade: 'Utilidade',
  autenticacao: 'Autenticação',
};

export const AJUDA_CATEGORIA_META: Record<CategoriaModeloMeta, string> = {
  marketing: 'Ofertas, novidades e relacionamento. Exige consentimento da pessoa.',
  utilidade: 'Avisos ligados a uma ação da pessoa: confirmação, vencimento, recibo.',
  autenticacao: 'Códigos de verificação. Tem estrutura própria e não é usada nas mensagens de relacionamento.',
};

export const ROTULO_SITUACAO_META: Record<SituacaoModeloMeta, string> = {
  nao_enviado: 'Não enviado à Meta',
  em_analise: 'Em análise',
  aprovado: 'Aprovado',
  recusado: 'Recusado',
  pausado: 'Pausado',
  desativado: 'Desativado',
};

export const TOM_SITUACAO_META: Record<SituacaoModeloMeta, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = {
  nao_enviado: 'neutro',
  em_analise: 'informacao',
  aprovado: 'sucesso',
  recusado: 'erro',
  pausado: 'atencao',
  desativado: 'neutro',
};

export const ROTULO_QUALIDADE_META: Record<QualidadeModeloMeta, string> = {
  pendente: 'Sem avaliação',
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

export const ROTULO_TIPO_BOTAO_META: Record<TipoBotaoMeta, string> = {
  resposta_rapida: 'Resposta rápida',
  url: 'Abrir endereço',
  telefone: 'Ligar',
};

export const ROTULO_FORMATO_PARAMETROS: Record<FormatoParametrosMeta, string> = {
  posicional: 'Posicional ({{1}}, {{2}})',
  nomeado: 'Nomeado ({{primeiro_nome}})',
};

/** Idiomas atendidos hoje. O código segue o padrão da Meta. */
export const IDIOMAS_META: Array<{ codigo: string; nome: string }> = [
  { codigo: 'pt_BR', nome: 'Português (Brasil)' },
];
/** Uma vez por evento é o padrão. Repetição só para lembretes que a própria pessoa criou (Fase 2). */
export const ROTULO_FREQUENCIA: Record<FrequenciaAutomacao, string> = { uma_vez: 'Uma vez por evento', diaria: 'Todo dia, enquanto o lembrete existir', semanal: 'Toda semana, enquanto o lembrete existir' };
export const ROTULO_STATUS_CANAL: Record<ConfiguracaoCanal['status'], string> = { ativo: 'Ativo', simulacao: 'Em simulação', inativo: 'Desativado' };
