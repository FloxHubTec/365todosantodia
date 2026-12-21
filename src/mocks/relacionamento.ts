/**
 * Automações, modelos de mensagem e canais de demonstração (PROMPT 11). Textos, prazos, horários
 * e limites são exemplos sujeitos à aprovação da responsável (PD-147 a PD-150). Nada é enviado.
 */
import type { Automacao, ConfiguracaoCanal, ModeloMensagem } from '@/types';

const EM = '2026-11-25T12:00:00.000Z';
const POR = 'Configuração inicial da demonstração';

type BaseModelo = Pick<ModeloMensagem, 'id' | 'nome' | 'categoria' | 'canal' | 'titulo' | 'texto'> & Partial<ModeloMensagem>;
const modelo = (m: BaseModelo): ModeloMensagem => ({ status: 'ativo', versao: 1, atualizadoEm: EM, atualizadoPor: POR, ...m });

export const modelosSemente: ModeloMensagem[] = [
  modelo({ id: 'mod-boas-vindas-app', nome: 'Boas-vindas no aplicativo', categoria: 'boas_vindas', canal: 'app', titulo: 'Boas-vindas ao 365', texto: '{{primeiro_nome}}, sua assinatura está ativa. Comece pela tela Hoje: lá estão o áudio do dia e o que preparamos para você.' }),
  modelo({ id: 'mod-boas-vindas-email', nome: 'Boas-vindas por e-mail', categoria: 'boas_vindas', canal: 'email', titulo: 'Sua assinatura do 365 está ativa', texto: 'Olá, {{primeiro_nome}}.\n\nSua assinatura do {{plano}} está ativa e o acesso já está liberado. Para começar, abra o aplicativo: {{link}}\n\nSe precisar de ajuda com o aplicativo, responda a este e-mail.\n\n{{instituicao}}' }),
  modelo({ id: 'mod-conta-criada', nome: 'Conta criada', categoria: 'boas_vindas', canal: 'email', titulo: 'Sua conta no 365 foi criada', texto: 'Olá, {{primeiro_nome}}.\n\nSua conta foi criada. Quando quiser assinar, os planos estão no aplicativo: {{link}}\n\n{{instituicao}}', status: 'rascunho' }),
  modelo({ id: 'mod-instalar', nome: 'Como instalar', categoria: 'boas_vindas', canal: 'app', titulo: 'Coloque o 365 na tela inicial', texto: 'Assim o aplicativo abre com um toque, como os outros do seu celular. Veja o passo a passo.' }),
  modelo({ id: 'mod-apresentacao', nome: 'Apresentação do aplicativo', categoria: 'boas_vindas', canal: 'app', titulo: 'Conheça o aplicativo', texto: 'Um passeio rápido pelas áreas do 365, para você encontrar o que procura.' }),
  modelo({ id: 'mod-ajuda-recebida', nome: 'Pedido de ajuda recebido', categoria: 'boas_vindas', canal: 'app', titulo: 'Recebemos seu pedido de ajuda', texto: 'Nossa equipe vai responder pelo próprio aplicativo. Acompanhe em Meus pedidos de ajuda.' }),
  modelo({ id: 'mod-audio-dia', nome: 'Áudio do dia', categoria: 'conteudo', canal: 'app', titulo: 'Seu áudio de hoje está disponível', texto: '{{conteudo}}. Ouça quando for melhor para você.' }),
  modelo({ id: 'mod-aula', nome: 'Nova aula', categoria: 'conteudo', canal: 'app', titulo: 'Nova aula disponível', texto: 'Há uma aula nova em {{conteudo}}, na Escola da Vida.' }),
  modelo({ id: 'mod-ebook', nome: 'Novo e-book', categoria: 'conteudo', canal: 'app', titulo: 'Novo e-book na biblioteca', texto: '{{conteudo}} já está disponível para leitura.' }),
  modelo({ id: 'mod-retiro', nome: 'Retiro aberto', categoria: 'conteudo', canal: 'app', titulo: 'Retiro aberto', texto: '{{conteudo}} já pode ser começado.' }),
  modelo({ id: 'mod-homilia', nome: 'Homilia dominical', categoria: 'conteudo', canal: 'app', titulo: 'Homilia de domingo', texto: 'A homilia deste domingo, do Padre Alex, já está no 365.' }),
  modelo({ id: 'mod-conteudo-novo', nome: 'Conteúdo novo', categoria: 'conteudo', canal: 'app', titulo: 'Conteúdo novo no 365', texto: '{{conteudo}} já está disponível.' }),
  modelo({ id: 'mod-jornada', nome: 'Próxima etapa', categoria: 'conteudo', canal: 'app', titulo: 'Próxima etapa liberada', texto: 'A próxima etapa de {{conteudo}} já está disponível.', status: 'rascunho' }),
  modelo({ id: 'mod-lembrete', nome: 'Lembrete do planner', categoria: 'conteudo', canal: 'app', titulo: 'Seu lembrete', texto: 'Está na hora do lembrete que você criou no planner.', status: 'rascunho' }),
  modelo({ id: 'mod-vencimento-app', nome: 'Vencimento no aplicativo', categoria: 'renovacao', canal: 'app', titulo: 'Sua assinatura vence em {{vencimento}}', texto: 'Para continuar com acesso, confira a renovação na sua assinatura.' }),
  modelo({ id: 'mod-vencimento-email', nome: 'Vencimento por e-mail', categoria: 'renovacao', canal: 'email', titulo: 'Sua assinatura vence em {{vencimento}}', texto: 'Olá, {{primeiro_nome}}.\n\nSua assinatura do {{plano}} vence em {{vencimento}}. Para manter o acesso, faça a renovação pelo aplicativo: {{link}}\n\nSe já renovou, desconsidere esta mensagem.\n\n{{instituicao}}' }),
  modelo({ id: 'mod-vencimento-whatsapp', nome: 'Vencimento pelo WhatsApp', categoria: 'renovacao', canal: 'whatsapp', titulo: '', texto: 'Olá, {{primeiro_nome}}. Sua assinatura do 365 vence em {{vencimento}}. Para renovar: {{link}}', status: 'rascunho' }),
  modelo({ id: 'mod-expirada', nome: 'Acesso encerrado', categoria: 'renovacao', canal: 'app', titulo: 'Seu acesso terminou', texto: 'Sua assinatura venceu em {{vencimento}}. Quando quiser voltar, os planos estão no aplicativo.' }),
  modelo({ id: 'mod-expirada-email', nome: 'Acesso encerrado por e-mail', categoria: 'renovacao', canal: 'email', titulo: 'Seu acesso ao 365 terminou', texto: 'Olá, {{primeiro_nome}}.\n\nSua assinatura venceu em {{vencimento}}. Seu histórico continua guardado. Quando quiser voltar: {{link}}\n\n{{instituicao}}' }),
  modelo({ id: 'mod-reativacao', nome: 'Reativação', categoria: 'renovacao', canal: 'app', titulo: 'Que bom ter você de volta', texto: '{{primeiro_nome}}, sua assinatura foi reativada e o acesso já está liberado.' }),
  modelo({ id: 'mod-renovacao-confirmada', nome: 'Renovação confirmada', categoria: 'renovacao', canal: 'app', titulo: 'Renovação confirmada', texto: 'Sua assinatura do {{plano}} segue ativa até {{vencimento}}.' }),
  modelo({ id: 'mod-pagamento-pendente', nome: 'Pagamento pendente', categoria: 'financeiro', canal: 'app', titulo: 'Pagamento aguardando confirmação', texto: 'Assim que o banco confirmar, sua assinatura é atualizada. Acompanhe em Meus comprovantes.' }),
  modelo({ id: 'mod-cobranca-email', nome: 'Cobrança criada', categoria: 'financeiro', canal: 'email', titulo: 'Sua cobrança do 365', texto: 'Olá, {{primeiro_nome}}.\n\nGeramos a cobrança do {{plano}}. Os detalhes estão em Meus comprovantes: {{link}}\n\n{{instituicao}}', status: 'rascunho' }),
  modelo({ id: 'mod-pagamento-confirmado', nome: 'Pagamento confirmado', categoria: 'financeiro', canal: 'app', titulo: 'Pagamento confirmado', texto: 'Recebemos a confirmação do pagamento. Obrigado, {{primeiro_nome}}.' }),
  modelo({ id: 'mod-pagamento-recusado', nome: 'Pagamento não autorizado', categoria: 'financeiro', canal: 'app', titulo: 'Pagamento não autorizado', texto: 'O banco não autorizou o pagamento. Você pode tentar de novo ou escolher outra forma de pagamento.' }),
  modelo({ id: 'mod-pix-expirado', nome: 'PIX expirado', categoria: 'financeiro', canal: 'app', titulo: 'O código PIX venceu', texto: 'O código PIX venceu sem pagamento. Se ainda quiser concluir, gere um novo código no aplicativo.' }),
  modelo({ id: 'mod-cancelamento', nome: 'Cancelamento registrado', categoria: 'financeiro', canal: 'app', titulo: 'Cancelamento registrado', texto: 'A renovação foi cancelada. Seu acesso continua até {{vencimento}}.' }),
  modelo({ id: 'mod-reembolso', nome: 'Reembolso registrado', categoria: 'financeiro', canal: 'app', titulo: 'Reembolso registrado', texto: 'O reembolso do seu pagamento foi registrado. Acompanhe em Meus comprovantes.' }),
  modelo({ id: 'mod-assinatura-atualizada', nome: 'Assinatura atualizada', categoria: 'financeiro', canal: 'app', titulo: 'Assinatura atualizada', texto: 'A mudança para o {{plano}} foi aplicada.' }),
];

type BaseAutomacao = Pick<Automacao, 'id' | 'nome' | 'gatilho' | 'canal' | 'modeloId' | 'descricao' | 'objetivo'> & Partial<Automacao>;
const automacao = (a: BaseAutomacao): Automacao => ({
  prazoDias: null,
  segmentoId: null,
  atrasoHoras: 0,
  frequencia: 'uma_vez',
  horarioInicio: '08:00',
  horarioFim: '20:00',
  status: 'ativa',
  responsavel: 'Coordenação 365',
  versao: 1,
  atualizadaEm: EM,
  atualizadaPor: POR,
  ativadaEm: EM,
  ...a,
});

export const automacoesSemente: Automacao[] = [
  automacao({ id: 'aut-boas-vindas-app', nome: 'Boas-vindas no aplicativo', gatilho: 'assinatura_confirmada', canal: 'app', modeloId: 'mod-boas-vindas-app', descricao: 'Aviso de boas-vindas quando a contratação é confirmada.', objetivo: 'Mostrar por onde começar.' }),
  automacao({ id: 'aut-boas-vindas-email', nome: 'Boas-vindas por e-mail', gatilho: 'assinatura_confirmada', canal: 'email', modeloId: 'mod-boas-vindas-email', descricao: 'E-mail com o acesso liberado e o link do aplicativo.', objetivo: 'Confirmar a assinatura fora do aplicativo.' }),
  automacao({ id: 'aut-acesso-liberado', nome: 'Acesso liberado', gatilho: 'acesso_liberado', canal: 'app', modeloId: 'mod-boas-vindas-app', descricao: 'Usa a mesma mensagem das boas-vindas: o controle de duplicidade impede o segundo aviso igual.', objetivo: 'Mostrar o controle de mensagens redundantes.' }),
  automacao({ id: 'aut-instalar', nome: 'Orientação para instalar', gatilho: 'orientacao_instalacao', canal: 'app', modeloId: 'mod-instalar', atrasoHoras: 24, descricao: 'Um dia depois da contratação, como instalar no celular.', objetivo: 'Facilitar o acesso diário.' }),
  automacao({ id: 'aut-apresentacao', nome: 'Apresentação do aplicativo', gatilho: 'apresentacao_funcionalidades', canal: 'app', modeloId: 'mod-apresentacao', atrasoHoras: 48, status: 'pausada', descricao: 'Dois dias depois da contratação, um passeio pelas áreas.', objetivo: 'Ajudar a encontrar os módulos.' }),
  automacao({ id: 'aut-conta-criada', nome: 'Conta criada', gatilho: 'conta_criada', canal: 'email', modeloId: 'mod-conta-criada', status: 'rascunho', ativadaEm: null, descricao: 'Confirma a criação da conta, com ou sem assinatura.', objetivo: 'Confirmar o cadastro.' }),
  automacao({ id: 'aut-primeiro-acesso', nome: 'Primeiro acesso', gatilho: 'primeiro_acesso', canal: 'app', modeloId: 'mod-apresentacao', status: 'desativada', descricao: 'Substituída pela apresentação depois da contratação.', objetivo: 'Mantida desativada para histórico.' }),
  automacao({ id: 'aut-ajuda', nome: 'Pedido de ajuda recebido', gatilho: 'ajuda_aplicativo', canal: 'app', modeloId: 'mod-ajuda-recebida', descricao: 'Confirma o recebimento do pedido de suporte técnico.', objetivo: 'Dar segurança de que o pedido chegou.' }),
  automacao({ id: 'aut-audio-dia', nome: 'Áudio do dia', gatilho: 'novo_audio_diario', canal: 'app', modeloId: 'mod-audio-dia', horarioInicio: '06:00', horarioFim: '21:00', descricao: 'Avisa quando o motor entregou um áudio inédito. Sem entrega, não há aviso.', objetivo: 'Lembrar da pausa diária.' }),
  automacao({ id: 'aut-nova-aula', nome: 'Nova aula', gatilho: 'nova_aula', canal: 'app', modeloId: 'mod-aula', descricao: 'Aula liberada numa série, curso ou treinamento do plano da pessoa.', objetivo: 'Acompanhar a Escola da Vida.' }),
  automacao({ id: 'aut-ebook', nome: 'Novo e-book', gatilho: 'novo_ebook', canal: 'app', modeloId: 'mod-ebook', descricao: 'E-book publicado e liberado no plano da pessoa.', objetivo: 'Divulgar leituras novas.' }),
  automacao({ id: 'aut-homilia', nome: 'Homilia dominical', gatilho: 'homilia_dominical', canal: 'app', modeloId: 'mod-homilia', descricao: 'Aviso de todo domingo com a homilia do dia.', objetivo: 'Lembrar da homilia no domingo.' }),
  automacao({ id: 'aut-retiro', nome: 'Retiro aberto', gatilho: 'retiro_aberto', canal: 'app', modeloId: 'mod-retiro', descricao: 'Abertura de retiro liberado no plano da pessoa.', objetivo: 'Convidar para o retiro no início.' }),
  automacao({ id: 'aut-programado', nome: 'Conteúdo programado no ar', gatilho: 'conteudo_programado', canal: 'app', modeloId: 'mod-conteudo-novo', descricao: 'Sai na hora da publicação e só se o conteúdo estiver no ar.', objetivo: 'Divulgar lançamentos.' }),
  automacao({ id: 'aut-jornada', nome: 'Próxima etapa da jornada', gatilho: 'jornada_etapa', canal: 'app', modeloId: 'mod-jornada', status: 'rascunho', ativadaEm: null, descricao: 'Preparada para a Fase 2: o andamento das jornadas fica no aparelho da pessoa.', objetivo: 'Acompanhar Travessias.' }),
  automacao({ id: 'aut-lembrete', nome: 'Lembrete do planner', gatilho: 'lembrete_autorizado', canal: 'app', modeloId: 'mod-lembrete', status: 'rascunho', ativadaEm: null, frequencia: 'diaria', descricao: 'Preparada para a Fase 2. O texto do lembrete nunca passa pela administração.', objetivo: 'Entregar o lembrete que a própria pessoa criou.' }),
  automacao({ id: 'aut-venc-7', nome: 'Vencimento em 7 dias', gatilho: 'vencimento_proximo', prazoDias: -7, canal: 'email', modeloId: 'mod-vencimento-email', descricao: 'Sete dias antes do vencimento, se não houver renovação.', objetivo: 'Evitar perda de acesso.' }),
  automacao({ id: 'aut-venc-3', nome: 'Vencimento em 3 dias', gatilho: 'vencimento_proximo', prazoDias: -3, canal: 'app', modeloId: 'mod-vencimento-app', descricao: 'Três dias antes do vencimento, se não houver renovação.', objetivo: 'Evitar perda de acesso.' }),
  automacao({ id: 'aut-venc-0', nome: 'Vencimento hoje', gatilho: 'vencimento_proximo', prazoDias: 0, canal: 'app', modeloId: 'mod-vencimento-app', descricao: 'No dia do vencimento, se não houver renovação.', objetivo: 'Evitar perda de acesso.' }),
  automacao({ id: 'aut-venc-whatsapp', nome: 'Vencimento amanhã pelo WhatsApp', gatilho: 'vencimento_proximo', prazoDias: -1, canal: 'whatsapp', modeloId: 'mod-vencimento-whatsapp', status: 'rascunho', ativadaEm: null, descricao: 'Aguarda modelo aprovado no WhatsApp e o provedor da Fase 2.', objetivo: 'Canal alternativo de lembrete.' }),
  automacao({ id: 'aut-renov-disponivel', nome: 'Renovação disponível', gatilho: 'renovacao_disponivel', prazoDias: -15, canal: 'app', modeloId: 'mod-vencimento-app', status: 'rascunho', ativadaEm: null, descricao: 'Planos sem renovação automática, 15 dias antes.', objetivo: 'Antecipar a renovação.' }),
  automacao({ id: 'aut-pag-pendente', nome: 'Pagamento pendente', gatilho: 'pagamento_pendente', canal: 'app', modeloId: 'mod-pagamento-pendente', atrasoHoras: 2, descricao: 'Duas horas depois de uma cobrança ainda em aberto.', objetivo: 'Ajudar a concluir o pagamento.' }),
  automacao({ id: 'aut-exp-1', nome: 'Expirada há 1 dia', gatilho: 'assinatura_expirada', prazoDias: 1, canal: 'app', modeloId: 'mod-expirada', descricao: 'Um dia depois do vencimento, sem renovação.', objetivo: 'Informar o fim do acesso.' }),
  automacao({ id: 'aut-exp-7', nome: 'Expirada há 7 dias', gatilho: 'assinatura_expirada', prazoDias: 7, canal: 'email', modeloId: 'mod-expirada-email', descricao: 'Sete dias depois do vencimento, sem renovação.', objetivo: 'Convidar a voltar.' }),
  automacao({ id: 'aut-exp-30', nome: 'Expirada há 30 dias', gatilho: 'assinatura_expirada', prazoDias: 30, canal: 'email', modeloId: 'mod-expirada-email', status: 'pausada', descricao: 'Trinta dias depois do vencimento, sem renovação.', objetivo: 'Último convite.' }),
  automacao({ id: 'aut-reativacao', nome: 'Reativação', gatilho: 'reativacao', canal: 'app', modeloId: 'mod-reativacao', descricao: 'Confirma a volta da pessoa.', objetivo: 'Acolher no retorno.' }),
  automacao({ id: 'aut-renov-confirmada', nome: 'Renovação confirmada', gatilho: 'renovacao_confirmada', canal: 'app', modeloId: 'mod-renovacao-confirmada', descricao: 'Confirma a renovação e a nova data de vencimento.', objetivo: 'Dar segurança sobre o acesso.' }),
  automacao({ id: 'aut-cobranca', nome: 'Cobrança criada', gatilho: 'cobranca_criada', canal: 'email', modeloId: 'mod-cobranca-email', status: 'rascunho', ativadaEm: null, descricao: 'Aguarda o provedor financeiro da Fase 2.', objetivo: 'Informar a cobrança.' }),
  automacao({ id: 'aut-pag-confirmado', nome: 'Pagamento confirmado', gatilho: 'pagamento_confirmado', canal: 'app', modeloId: 'mod-pagamento-confirmado', descricao: 'Confirma o pagamento. Na Fase 2, só pelo retorno do provedor.', objetivo: 'Comprovar o pagamento.' }),
  automacao({ id: 'aut-pag-recusado', nome: 'Pagamento recusado', gatilho: 'pagamento_recusado', canal: 'app', modeloId: 'mod-pagamento-recusado', descricao: 'Informa a recusa do banco.', objetivo: 'Ajudar a tentar de novo.' }),
  automacao({ id: 'aut-pix-expirado', nome: 'PIX expirado', gatilho: 'pix_expirado', canal: 'app', modeloId: 'mod-pix-expirado', descricao: 'O código PIX venceu sem pagamento.', objetivo: 'Ajudar a concluir.' }),
  automacao({ id: 'aut-cancelamento', nome: 'Cancelamento registrado', gatilho: 'cancelamento', canal: 'app', modeloId: 'mod-cancelamento', descricao: 'Confirma o cancelamento e até quando vale o acesso.', objetivo: 'Transparência.' }),
  automacao({ id: 'aut-reembolso', nome: 'Reembolso registrado', gatilho: 'reembolso', canal: 'app', modeloId: 'mod-reembolso', descricao: 'Informa o reembolso ou estorno.', objetivo: 'Transparência.' }),
  automacao({ id: 'aut-atualizada', nome: 'Assinatura atualizada', gatilho: 'assinatura_atualizada', canal: 'app', modeloId: 'mod-assinatura-atualizada', descricao: 'Mudança de plano aplicada.', objetivo: 'Transparência.' }),
];

export const canaisSemente: ConfiguracaoCanal[] = [
  { id: 'app', nome: 'Avisos no aplicativo', status: 'ativo', remetente: '365 Todo Santo Dia', horarioInicio: '06:00', horarioFim: '21:00', limiteDiario: 3, maxTentativas: 3, intervaloMinutos: 30, simularFalha: false, atualizadoEm: EM, atualizadoPor: POR },
  { id: 'email', nome: 'E-mail', status: 'simulacao', remetente: '365 Todo Santo Dia (endereço a definir)', horarioInicio: '08:00', horarioFim: '20:00', limiteDiario: 2, maxTentativas: 3, intervaloMinutos: 60, simularFalha: false, atualizadoEm: EM, atualizadoPor: POR },
  { id: 'whatsapp', nome: 'WhatsApp', status: 'simulacao', remetente: 'Número oficial a definir', horarioInicio: '09:00', horarioFim: '19:00', limiteDiario: 1, maxTentativas: 2, intervaloMinutos: 120, simularFalha: false, atualizadoEm: EM, atualizadoPor: POR },
];
