import type { Acao, ModuloChave } from '@/types';

export type AmbienteRota = 'publico' | 'assinante' | 'admin' | 'master' | 'dev';

export interface EntradaCatalogo {
  /** ID da tela em docs/MAPA_DE_TELAS.md. */
  id: string;
  titulo: string;
  caminho: string;
  ambiente: AmbienteRota;
  /** Módulo exigido (ambientes administrativos). */
  modulo?: ModuloChave;
  /** Ação exigida no módulo, quando não basta visualizar (ex.: pré-visualização). */
  acao?: Acao;
  /** Grupo do menu lateral. */
  grupo?: string;
  /** Situação no código. Telas não implementadas não têm rota registrada. */
  situacao: 'implementada' | 'fundacao' | 'planejada';
  prompt: string;
  /** Falso para telas abertas por outra tela (novo plano, busca), que não entram no menu. */
  menu?: boolean;
}

/**
 * Catálogo interno de rotas. Fonte para o menu administrativo e para a documentação
 * de desenvolvimento. Rotas "planejadas" não são registradas no roteador.
 */
export const CATALOGO_ROTAS: EntradaCatalogo[] = [
  // Público
  { id: 'A01', titulo: 'Abertura', caminho: '/', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A02', titulo: 'Boas-vindas', caminho: '/boas-vindas', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A03', titulo: 'Entrar', caminho: '/entrar', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A04', titulo: 'Criar conta', caminho: '/cadastro', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A05', titulo: 'Foto do perfil no cadastro', caminho: '/cadastro/foto', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A06', titulo: 'Termos e privacidade (etapa do cadastro)', caminho: '/cadastro', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A07', titulo: 'Recuperar senha', caminho: '/recuperar-senha', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A08', titulo: 'Criar nova senha', caminho: '/redefinir-senha', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A09', titulo: 'Recuperar acesso', caminho: '/recuperar-acesso', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A10', titulo: 'Conheça o aplicativo', caminho: '/tutorial', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A11', titulo: 'Instalar no celular', caminho: '/instalar', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A12', titulo: 'Ajuda com o aplicativo', caminho: '/ajuda', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A13', titulo: 'Tópico de ajuda', caminho: '/ajuda/:topico', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A75P', titulo: 'Ajustar visualização (antes de entrar)', caminho: '/visualizacao', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A14', titulo: 'Termos de uso', caminho: '/termos', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },
  { id: 'A15', titulo: 'Política de privacidade', caminho: '/privacidade', ambiente: 'publico', situacao: 'fundacao', prompt: '04' },

  // Assinante
  { id: 'A16', titulo: 'Hoje', caminho: '/app/hoje', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A17', titulo: 'Avisos', caminho: '/app/avisos', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A18', titulo: 'Player', caminho: '/app/ouvir/:conteudoId', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A20', titulo: 'Minha Espiritualidade', caminho: '/app/espiritualidade', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A21', titulo: 'Evangelho do dia', caminho: '/app/espiritualidade/evangelho', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A22', titulo: 'Oração', caminho: '/app/espiritualidade/oracao/:momento', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A23', titulo: 'Exame de consciência', caminho: '/app/espiritualidade/exame', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A24', titulo: 'Retiros digitais', caminho: '/app/espiritualidade/retiros', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A25', titulo: 'Retiro', caminho: '/app/espiritualidade/retiros/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A26', titulo: 'Minhas práticas', caminho: '/app/espiritualidade/historico', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A20C', titulo: 'Categoria de espiritualidade', caminho: '/app/espiritualidade/categoria/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A27', titulo: 'Minha Mente', caminho: '/app/mente', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A28', titulo: 'Categoria de Minha Mente', caminho: '/app/mente/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A29', titulo: 'Treinamento', caminho: '/app/mente/treinamentos/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A30', titulo: 'Conteúdo', caminho: '/app/conteudo/:id', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A48', titulo: 'Preciso de uma Pausa', caminho: '/app/pausa', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A49', titulo: 'Pausa por tema', caminho: '/app/pausa/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A48A', titulo: 'Quando procurar ajuda', caminho: '/app/apoio', ambiente: 'assinante', situacao: 'implementada', prompt: '05' },
  { id: 'A31', titulo: 'Leitura', caminho: '/app/conteudo/:id/ler', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A50', titulo: 'Escola da Vida', caminho: '/app/escola', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A50T', titulo: 'Tema da Escola da Vida', caminho: '/app/escola/tema/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A51', titulo: 'Série', caminho: '/app/escola/series/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A52', titulo: 'Aula', caminho: '/app/escola/aulas/:etapaId', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A53', titulo: 'Meu progresso na Escola', caminho: '/app/escola/progresso', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A54', titulo: 'Explorar', caminho: '/app/explorar', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A54T', titulo: 'Tema do Explorar', caminho: '/app/explorar/tema/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A55', titulo: 'Resultados da busca', caminho: '/app/explorar/busca', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A56', titulo: 'Biblioteca', caminho: '/app/explorar/biblioteca/:tipo', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A57', titulo: 'Travessias', caminho: '/app/travessias', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A58', titulo: 'Travessia', caminho: '/app/travessias/:slug', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A59', titulo: 'Etapa da travessia', caminho: '/app/travessias/:slug/etapa/:numero', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A25E', titulo: 'Etapa do retiro', caminho: '/app/espiritualidade/retiros/:slug/etapa/:numero', ambiente: 'assinante', situacao: 'implementada', prompt: '06' },
  { id: 'A33', titulo: 'Meu Diário', caminho: '/app/diario', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A34', titulo: 'Escrever', caminho: '/app/diario/escrever', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A34E', titulo: 'Editar anotação', caminho: '/app/diario/:id/editar', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A35', titulo: 'Registro do diário', caminho: '/app/diario/:id', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A35R', titulo: 'Minhas reflexões', caminho: '/app/diario/reflexoes', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A36', titulo: 'Calendário emocional', caminho: '/app/diario/calendario', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A37', titulo: 'Exportar meus registros', caminho: '/app/diario/exportar', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A33P', titulo: 'Como seus registros são guardados', caminho: '/app/diario/privacidade', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A33F', titulo: 'Favoritos do diário', caminho: '/app/diario/favoritos', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A38', titulo: 'Meu Planner (meu dia)', caminho: '/app/planner', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A39', titulo: 'Minha semana', caminho: '/app/planner/semana', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A40', titulo: 'Meu mês', caminho: '/app/planner/mes', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A41L', titulo: 'Minhas tarefas', caminho: '/app/planner/tarefas', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A41', titulo: 'Tarefa', caminho: '/app/planner/tarefas/:id', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A42', titulo: 'Minhas metas', caminho: '/app/planner/metas', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A43', titulo: 'Meta', caminho: '/app/planner/metas/:id', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A44', titulo: 'Meus hábitos', caminho: '/app/planner/habitos', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A45', titulo: 'Minha gratidão', caminho: '/app/planner/gratidao', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A46', titulo: 'Meus lembretes', caminho: '/app/planner/lembretes', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A47', titulo: 'Histórico de atividades', caminho: '/app/planner/historico', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A47M', titulo: 'Modelos de planejamento', caminho: '/app/planner/modelos', ambiente: 'assinante', situacao: 'implementada', prompt: '07' },
  { id: 'A60', titulo: 'Meu Perfil', caminho: '/app/perfil', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A61', titulo: 'Editar meus dados', caminho: '/app/perfil/editar', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A61F', titulo: 'Minha foto', caminho: '/app/perfil/foto', ambiente: 'assinante', situacao: 'implementada', prompt: '04' },
  { id: 'A62', titulo: 'Minha Jornada 365', caminho: '/app/perfil/jornada', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A62P', titulo: 'Meu progresso', caminho: '/app/perfil/progresso', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A62H', titulo: 'Meu histórico', caminho: '/app/perfil/historico', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A63', titulo: 'Meus favoritos', caminho: '/app/perfil/favoritos', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A64', titulo: 'Meus downloads', caminho: '/app/perfil/downloads', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A65', titulo: 'Minha assinatura', caminho: '/app/perfil/assinatura', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A65R', titulo: 'Gerenciar renovação', caminho: '/app/perfil/assinatura/renovacao', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A66', titulo: 'Planos', caminho: '/app/planos', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A67', titulo: 'Pagamento', caminho: '/app/checkout/:planoId', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A68', titulo: 'Pagar com PIX', caminho: '/app/checkout/:pedidoId/pix', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A69', titulo: 'Pagar com cartão', caminho: '/app/checkout/:pedidoId/cartao', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A70', titulo: 'Resultado do pagamento', caminho: '/app/checkout/:pedidoId/resultado', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A71', titulo: 'Cancelar assinatura', caminho: '/app/perfil/assinatura/cancelar', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A72', titulo: 'Meus pagamentos', caminho: '/app/perfil/pagamentos', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A73', titulo: 'Comprovante', caminho: '/app/perfil/pagamentos/:id', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A73R', titulo: 'Pedir reembolso', caminho: '/app/perfil/pagamentos/:id/reembolso', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A74', titulo: 'Preferências de notificações', caminho: '/app/perfil/notificacoes', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A75', titulo: 'Ajustar visualização', caminho: '/app/perfil/visualizacao', ambiente: 'assinante', situacao: 'implementada', prompt: '03' },
  { id: 'A76', titulo: 'Segurança e privacidade', caminho: '/app/perfil/seguranca', ambiente: 'assinante', situacao: 'implementada', prompt: '08' },
  { id: 'A82', titulo: 'Pedir ajuda com o aplicativo', caminho: '/app/ajuda/pedido', ambiente: 'assinante', situacao: 'implementada', prompt: '09' },
  { id: 'A83', titulo: 'Meus pedidos de ajuda', caminho: '/app/ajuda/pedidos', ambiente: 'assinante', situacao: 'implementada', prompt: '09' },
  { id: 'A84', titulo: 'Pedido de ajuda', caminho: '/app/ajuda/pedidos/:id', ambiente: 'assinante', situacao: 'implementada', prompt: '09' },

  // Administração 365 (grupos do menu: PROMPT 09, seção 5)
  { id: 'B04', titulo: 'Dashboard', caminho: '/admin', ambiente: 'admin', modulo: 'dashboard', grupo: 'Visão geral', situacao: 'implementada', prompt: '09' },
  { id: 'B04E', titulo: 'Engajamento', caminho: '/admin/engajamento', ambiente: 'admin', modulo: 'engajamento', grupo: 'Visão geral', situacao: 'implementada', prompt: '09' },
  { id: 'B05', titulo: 'Todos os assinantes', caminho: '/admin/assinantes', ambiente: 'admin', modulo: 'assinantes', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B06', titulo: 'Ficha do assinante', caminho: '/admin/assinantes/:id', ambiente: 'admin', modulo: 'crm', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B08', titulo: 'CRM', caminho: '/admin/crm', ambiente: 'admin', modulo: 'crm', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B09', titulo: 'Planos', caminho: '/admin/planos', ambiente: 'admin', modulo: 'planos', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B10N', titulo: 'Novo plano', caminho: '/admin/planos/novo', ambiente: 'admin', modulo: 'planos', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09', menu: false },
  { id: 'B10', titulo: 'Editar plano', caminho: '/admin/planos/:id', ambiente: 'admin', modulo: 'planos', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B11', titulo: 'Assinaturas', caminho: '/admin/assinaturas', ambiente: 'admin', modulo: 'assinaturas', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B11V', titulo: 'Vencimentos', caminho: '/admin/assinaturas/vencimentos', ambiente: 'admin', modulo: 'assinaturas', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B11R', titulo: 'Renovações', caminho: '/admin/assinaturas/renovacoes', ambiente: 'admin', modulo: 'assinaturas', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B11C', titulo: 'Cancelamentos', caminho: '/admin/assinaturas/cancelamentos', ambiente: 'admin', modulo: 'assinaturas', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B12', titulo: 'Gestão de acessos', caminho: '/admin/acessos', ambiente: 'admin', modulo: 'acessos', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B12D', titulo: 'Acesso do assinante', caminho: '/admin/acessos/:id', ambiente: 'admin', modulo: 'acessos', grupo: 'Gestão de assinantes', situacao: 'implementada', prompt: '09' },
  { id: 'B14', titulo: 'Central editorial', caminho: '/admin/conteudos', ambiente: 'admin', modulo: 'editorial', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B14A', titulo: 'Alimentação do aplicativo', caminho: '/admin/conteudos/alimentacao', ambiente: 'admin', modulo: 'editorial', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B14N', titulo: 'Pendências editoriais', caminho: '/admin/conteudos/pendencias', ambiente: 'admin', modulo: 'editorial', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B14L', titulo: 'Biblioteca de conteúdos', caminho: '/admin/conteudos/lista', ambiente: 'admin', modulo: 'conteudos', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B15N', titulo: 'Novo conteúdo', caminho: '/admin/conteudos/novo', ambiente: 'admin', modulo: 'conteudos', acao: 'criar', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10', menu: false },
  { id: 'B15', titulo: 'Editor de conteúdo', caminho: '/admin/conteudos/:id', ambiente: 'admin', modulo: 'conteudos', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B16M', titulo: 'Biblioteca de mídias', caminho: '/admin/midias', ambiente: 'admin', modulo: 'midias', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B16D', titulo: 'Ficha da mídia', caminho: '/admin/midias/:id', ambiente: 'admin', modulo: 'midias', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B19', titulo: 'Séries e aulas', caminho: '/admin/series', ambiente: 'admin', modulo: 'jornadas', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B21', titulo: 'Travessias e retiros', caminho: '/admin/travessias', ambiente: 'admin', modulo: 'jornadas', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B23', titulo: 'Retiros', caminho: '/admin/retiros', ambiente: 'admin', modulo: 'jornadas', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10', menu: false },
  { id: 'B20N', titulo: 'Nova coleção', caminho: '/admin/jornadas/nova', ambiente: 'admin', modulo: 'jornadas', acao: 'criar', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10', menu: false },
  { id: 'B20', titulo: 'Editor de coleção', caminho: '/admin/jornadas/:id', ambiente: 'admin', modulo: 'jornadas', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B25', titulo: 'Categorias', caminho: '/admin/categorias', ambiente: 'admin', modulo: 'categorias', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B25A', titulo: 'Autores', caminho: '/admin/autores', ambiente: 'admin', modulo: 'autores', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B28', titulo: 'Calendário editorial', caminho: '/admin/editorial/calendario', ambiente: 'admin', modulo: 'editorial', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B15P', titulo: 'Pré-visualização', caminho: '/admin/previa', ambiente: 'admin', modulo: 'conteudos', acao: 'previsualizar', grupo: 'Gestão de conteúdos', situacao: 'implementada', prompt: '10' },
  { id: 'B29', titulo: 'Central de distribuição', caminho: '/admin/editorial/central', ambiente: 'admin', modulo: 'distribuicao', grupo: 'Gestão de conteúdos', situacao: 'planejada', prompt: '11' },
  { id: 'B13H', titulo: 'Tela Hoje', caminho: '/admin/hoje', ambiente: 'admin', modulo: 'areas_app', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B13', titulo: 'Áudios diários', caminho: '/admin/conteudos/audios-diarios', ambiente: 'admin', modulo: 'audios_diarios', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B16E', titulo: 'Evangelho do dia', caminho: '/admin/evangelho', ambiente: 'admin', modulo: 'areas_app', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B16', titulo: 'Minha Espiritualidade', caminho: '/admin/modulos/espiritualidade', ambiente: 'admin', modulo: 'areas_app', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B17', titulo: 'Minha Mente', caminho: '/admin/modulos/mente', ambiente: 'admin', modulo: 'areas_app', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B17P', titulo: 'Preciso de uma Pausa', caminho: '/admin/modulos/pausa', ambiente: 'admin', modulo: 'areas_app', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B18', titulo: 'Escola da Vida', caminho: '/admin/modulos/escola', ambiente: 'admin', modulo: 'areas_app', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B18X', titulo: 'Explorar', caminho: '/admin/explorar', ambiente: 'admin', modulo: 'areas_app', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B26', titulo: 'Perguntas do diário', caminho: '/admin/diario/perguntas', ambiente: 'admin', modulo: 'perguntas_diario', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B26N', titulo: 'Nova pergunta', caminho: '/admin/diario/perguntas/nova', ambiente: 'admin', modulo: 'perguntas_diario', acao: 'criar', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10', menu: false },
  { id: 'B26E', titulo: 'Editor de pergunta', caminho: '/admin/diario/perguntas/:id', ambiente: 'admin', modulo: 'perguntas_diario', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B27', titulo: 'Modelos do planner', caminho: '/admin/planner/modelos', ambiente: 'admin', modulo: 'modelos_planner', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B27N', titulo: 'Novo modelo', caminho: '/admin/planner/modelos/novo', ambiente: 'admin', modulo: 'modelos_planner', acao: 'criar', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10', menu: false },
  { id: 'B27E', titulo: 'Editor de modelo', caminho: '/admin/planner/modelos/:id', ambiente: 'admin', modulo: 'modelos_planner', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B27I', titulo: 'Institucional', caminho: '/admin/institucional', ambiente: 'admin', modulo: 'institucional', grupo: 'Áreas do aplicativo', situacao: 'implementada', prompt: '10' },
  { id: 'B36S', titulo: 'Segmentos', caminho: '/admin/segmentos', ambiente: 'admin', modulo: 'segmentos', grupo: 'Relacionamento', situacao: 'implementada', prompt: '09' },
  { id: 'B32', titulo: 'Automações', caminho: '/admin/automacoes', ambiente: 'admin', modulo: 'automacoes', grupo: 'Relacionamento', situacao: 'planejada', prompt: '11' },
  { id: 'B35', titulo: 'Notificações', caminho: '/admin/notificacoes', ambiente: 'admin', modulo: 'notificacoes', grupo: 'Relacionamento', situacao: 'planejada', prompt: '11' },
  { id: 'B36', titulo: 'Comunicações', caminho: '/admin/relacionamento', ambiente: 'admin', modulo: 'marketing', grupo: 'Relacionamento', situacao: 'planejada', prompt: '11' },
  { id: 'B37', titulo: 'Visão financeira', caminho: '/admin/financeiro', ambiente: 'admin', modulo: 'financeiro', grupo: 'Financeiro', situacao: 'planejada', prompt: '12' },
  { id: 'B44', titulo: 'Saques', caminho: '/admin/financeiro/saques', ambiente: 'admin', modulo: 'saques', grupo: 'Financeiro', situacao: 'planejada', prompt: '13' },
  { id: 'B46', titulo: 'Relatórios', caminho: '/admin/relatorios', ambiente: 'admin', modulo: 'relatorios', grupo: 'Financeiro', situacao: 'implementada', prompt: '09' },
  { id: 'B46D', titulo: 'Relatório', caminho: '/admin/relatorios/:tipo', ambiente: 'admin', modulo: 'relatorios', grupo: 'Financeiro', situacao: 'implementada', prompt: '09' },
  { id: 'B47', titulo: 'Central de suporte', caminho: '/admin/suporte', ambiente: 'admin', modulo: 'suporte', grupo: 'Atendimento', situacao: 'implementada', prompt: '09' },
  { id: 'B47S', titulo: 'Solicitações', caminho: '/admin/suporte/solicitacoes', ambiente: 'admin', modulo: 'suporte', grupo: 'Atendimento', situacao: 'implementada', prompt: '09' },
  { id: 'B47H', titulo: 'Histórico de atendimentos', caminho: '/admin/suporte/historico', ambiente: 'admin', modulo: 'suporte', grupo: 'Atendimento', situacao: 'implementada', prompt: '09' },
  { id: 'B48', titulo: 'Pedido de ajuda', caminho: '/admin/suporte/:id', ambiente: 'admin', modulo: 'suporte', grupo: 'Atendimento', situacao: 'implementada', prompt: '09' },
  { id: 'B51', titulo: 'Busca no painel', caminho: '/admin/busca', ambiente: 'admin', grupo: 'Visão geral', situacao: 'implementada', prompt: '09', menu: false },

  // ADM Master
  { id: 'C02', titulo: 'Painel consolidado', caminho: '/master', ambiente: 'master', grupo: 'Visão geral', situacao: 'fundacao', prompt: '14' },
  { id: 'C03', titulo: 'Administradores', caminho: '/master/administradores', ambiente: 'master', modulo: 'governanca', grupo: 'Controle da plataforma', situacao: 'planejada', prompt: '14' },
  { id: 'C06', titulo: 'Funções e permissões', caminho: '/master/funcoes', ambiente: 'master', modulo: 'governanca', grupo: 'Controle da plataforma', situacao: 'planejada', prompt: '14' },
  { id: 'C11', titulo: 'Integrações', caminho: '/master/integracoes', ambiente: 'master', modulo: 'integracoes', grupo: 'Controle da plataforma', situacao: 'planejada', prompt: '14' },
  { id: 'C14', titulo: 'Beneficiários', caminho: '/master/financeiro/beneficiarios', ambiente: 'master', modulo: 'split', grupo: 'Controle da plataforma', situacao: 'planejada', prompt: '13' },
  { id: 'C16', titulo: 'Regras de split', caminho: '/master/financeiro/regras', ambiente: 'master', modulo: 'split', grupo: 'Controle da plataforma', situacao: 'planejada', prompt: '13' },
  { id: 'C31', titulo: 'Central de suporte técnico', caminho: '/master/suporte', ambiente: 'master', grupo: 'Suporte técnico', situacao: 'implementada', prompt: '09' },
  { id: 'C23', titulo: 'Logs e Auditoria', caminho: '/master/auditoria', ambiente: 'master', modulo: 'auditoria', grupo: 'Controle da plataforma', situacao: 'fundacao', prompt: '14' },
  { id: 'C10', titulo: 'Configurações', caminho: '/master/configuracoes', ambiente: 'master', modulo: 'governanca', grupo: 'Controle da plataforma', situacao: 'planejada', prompt: '14' },

  // Desenvolvimento
  { id: 'DEV', titulo: 'Catálogo do Design System', caminho: '/dev/design-system', ambiente: 'dev', situacao: 'fundacao', prompt: '03' },
];

export const rotasDoAmbiente = (ambiente: AmbienteRota) => CATALOGO_ROTAS.filter((r) => r.ambiente === ambiente);
