/**
 * Tópicos da "Ajuda com o aplicativo" (suporte técnico, RF-011). Não é acolhimento:
 * isso fica em "Preciso de uma Pausa". Textos curtos, um passo por item.
 * Funções ainda em construção são descritas pelo que a pessoa verá, sem prometer prazo.
 */
import { VALIDADE_PIX_MINUTOS } from '@/config/comercial';

export interface TopicoAjuda {
  id: string;
  titulo: string;
  grupo: (typeof GRUPOS_AJUDA)[number];
  passos: string[];
  /** Link interno útil para o tópico. `soNoApp`: caminho que só existe com a conta aberta. */
  atalho?: { texto: string; para: string; soNoApp?: boolean };
}

export const TOPICOS_AJUDA: TopicoAjuda[] = [
  {
    id: 'entrar',
    titulo: 'Como entrar na minha conta',
    grupo: 'Conta e acesso',
    passos: ['Na tela inicial, toque em "Entrar na minha conta".', 'Escreva o e-mail e a senha que você usou no cadastro.', 'Toque em "Entrar".', 'Deixe marcado "Manter minha conta conectada" para não precisar entrar de novo neste aparelho.'],
    atalho: { texto: 'Ir para Entrar', para: '/entrar' },
  },
  {
    id: 'criar-conta',
    titulo: 'Como criar minha conta',
    grupo: 'Conta e acesso',
    passos: ['Na tela inicial, toque em "Criar minha conta".', 'Preencha nome, e-mail e celular.', 'Crie uma senha com pelo menos 8 caracteres.', 'Leia e aceite os termos de uso e toque em "Criar minha conta".'],
    atalho: { texto: 'Criar minha conta', para: '/cadastro' },
  },
  {
    id: 'senha',
    titulo: 'Como recuperar minha senha',
    grupo: 'Conta e acesso',
    passos: ['Na tela Entrar, toque em "Esqueci minha senha".', 'Escreva o e-mail da sua conta.', 'Abra a mensagem que chegar no seu e-mail e toque no link.', 'Crie uma senha nova e entre de novo.'],
    atalho: { texto: 'Recuperar minha senha', para: '/recuperar-senha' },
  },
  {
    id: 'audios',
    titulo: 'Como ouvir os áudios',
    grupo: 'Usar o aplicativo',
    passos: ['Toque em Hoje, na barra de baixo.', 'No cartão "Sua pausa diária", toque em "Ouvir áudio de hoje".', 'Para pausar, toque no mesmo botão.'],
  },
  {
    id: 'conteudos',
    titulo: 'Como encontrar os conteúdos',
    grupo: 'Usar o aplicativo',
    passos: ['Toque em Explorar, na barra de baixo.', 'Escolha uma área, como Travessias ou Biblioteca de Áudios.', 'Toque no conteúdo que quiser abrir.'],
  },
  {
    id: 'diario',
    titulo: 'Como escrever no diário',
    grupo: 'Usar o aplicativo',
    passos: ['Toque em Diário, na barra de baixo.', 'Escolha escrever livremente ou responder à pergunta de hoje.', 'O que você escreve fica só para você.'],
  },
  {
    id: 'planner',
    titulo: 'Como usar o planner',
    grupo: 'Usar o aplicativo',
    passos: ['Na tela Hoje, toque em Meu Planner.', 'Adicione tarefas, hábitos e prioridades do dia.', 'Marque o que já fez.'],
  },
  {
    id: 'instalar',
    titulo: 'Como instalar o aplicativo no celular',
    grupo: 'No seu celular',
    passos: ['Abra a página de instalação.', 'Escolha o seu tipo de aparelho: Android ou iPhone.', 'Siga os passos mostrados na tela.'],
    atalho: { texto: 'Ver como instalar', para: '/instalar' },
  },
  {
    id: 'sem-internet',
    titulo: 'Como baixar conteúdos para ouvir sem internet',
    grupo: 'No seu celular',
    passos: ['Com internet, abra o conteúdo que quer guardar.', 'Se houver o botão "Baixar", toque nele e espere terminar.', 'Depois, o conteúdo aparece em Perfil, Meus downloads, mesmo sem internet.', 'Nem todo conteúdo pode ser baixado.'],
  },
  {
    id: 'letras',
    titulo: 'Como aumentar o tamanho das letras',
    grupo: 'No seu celular',
    passos: ['Abra Ajustar visualização.', 'Escolha Grande ou Extra grande.', 'A mudança vale na hora para todo o aplicativo.'],
    atalho: { texto: 'Abrir Ajustar visualização', para: '/visualizacao' },
  },
  {
    id: 'foto',
    titulo: 'Como adicionar, trocar ou remover minha foto',
    grupo: 'Conta e acesso',
    passos: ['Toque em Perfil, na barra de baixo.', 'Toque em Minha foto.', 'Toque em "Escolher da galeria" ou "Tirar uma foto" e confira como ficou.', 'Toque em "Salvar foto". Para tirar a foto do perfil, toque em "Remover foto".'],
    atalho: { texto: 'Abrir Minha foto', para: '/app/perfil/foto', soNoApp: true },
  },
  {
    id: 'dados',
    titulo: 'Como atualizar meus dados',
    grupo: 'Conta e acesso',
    passos: ['Toque em Perfil e depois em "Editar meus dados".', 'Corrija o nome, o e-mail ou o celular.', 'Toque em "Salvar alterações".', 'Se trocar o e-mail ou o celular, confirme a troca na mensagem que aparece.'],
    atalho: { texto: 'Abrir Editar meus dados', para: '/app/perfil/editar', soNoApp: true },
  },
  {
    id: 'numero',
    titulo: 'Onde encontro meu número de assinante',
    grupo: 'Conta e acesso',
    passos: ['Toque em Perfil, na barra de baixo.', 'O número aparece logo abaixo do seu nome, começando com 365.', 'Ele também aparece em Minha assinatura e nos comprovantes.', 'O número é sempre o mesmo, mesmo que você renove, troque de plano ou volte depois de um tempo.'],
  },
  {
    id: 'assinatura',
    titulo: 'Como consultar minha assinatura',
    grupo: 'Assinatura e pagamentos',
    passos: ['Toque em Perfil, na barra de baixo.', 'Toque em Minha assinatura.', 'Ali aparecem o plano, a situação, até quando a assinatura vale e o histórico de mudanças.'],
    atalho: { texto: 'Abrir Minha assinatura', para: '/app/perfil/assinatura', soNoApp: true },
  },
  {
    id: 'contratar',
    titulo: 'Como contratar um plano',
    grupo: 'Assinatura e pagamentos',
    passos: ['Toque em Perfil e depois em "Planos disponíveis".', 'Compare o valor total, a duração e o que cada plano inclui.', 'Toque em "Escolher este plano".', 'Confira seus dados, escolha PIX ou cartão e leia o resumo.', 'Toque em "Confirmar" para ir ao pagamento. O acesso é liberado quando o pagamento for confirmado.'],
    atalho: { texto: 'Ver planos disponíveis', para: '/app/planos', soNoApp: true },
  },
  {
    id: 'pix',
    titulo: 'Como pagar com PIX',
    grupo: 'Assinatura e pagamentos',
    passos: [
      'Na tela de pagamento, escolha PIX e toque em "Confirmar e pagar com PIX".',
      'Abra o aplicativo do seu banco e escolha pagar com PIX.',
      'Leia a imagem do código ou toque em "Copiar código" e cole no banco.',
      'Depois de pagar, volte ao 365 e toque em "Verificar pagamento".',
      `O código vale por ${VALIDADE_PIX_MINUTOS} minutos. Se o prazo terminar, gere um novo código.`,
    ],
  },
  {
    id: 'cartao',
    titulo: 'Como pagar com cartão de crédito',
    grupo: 'Assinatura e pagamentos',
    passos: ['Na tela de pagamento, escolha "Cartão de crédito".', 'Se o plano permitir, escolha em quantas vezes quer pagar.', 'Toque em "Confirmar e pagar com cartão" e siga os passos.', 'Parcelar não é mensalidade: é o valor total do plano dividido no cartão.'],
  },
  {
    id: 'renovar',
    titulo: 'Como renovar minha assinatura',
    grupo: 'Assinatura e pagamentos',
    passos: ['Toque em Perfil e depois em Minha assinatura.', 'Toque em "Renovar minha assinatura".', 'Escolha o plano e a forma de pagamento.', 'Se você renovar antes do vencimento, o novo período começa quando o atual terminar.'],
  },
  {
    id: 'trocar-plano',
    titulo: 'Como trocar de plano',
    grupo: 'Assinatura e pagamentos',
    passos: ['Em Minha assinatura, toque em "Alterar meu plano".', 'Compare os planos e toque em "Trocar para este plano".', 'O novo plano começa quando o período atual terminar.', 'Seu número, seu diário e seu histórico continuam os mesmos.'],
  },
  {
    id: 'cancelar',
    titulo: 'Como cancelar minha assinatura',
    grupo: 'Assinatura e pagamentos',
    passos: ['Em Minha assinatura, toque em "Solicitar cancelamento".', 'Leia o que acontece e, se quiser, conte o motivo.', 'Toque em "Cancelar minha assinatura".', 'Seu acesso continua até o fim do período já pago. Cancelar não exclui sua conta.'],
  },
  {
    id: 'comprovantes',
    titulo: 'Como ver meus pagamentos e comprovantes',
    grupo: 'Assinatura e pagamentos',
    passos: ['Toque em Perfil e depois em "Meus pagamentos".', 'Use a busca ou os filtros de período e situação.', 'Toque em um pagamento para ver os detalhes.', 'Nos pagamentos confirmados, toque em "Baixar comprovante".'],
    atalho: { texto: 'Abrir Meus pagamentos', para: '/app/perfil/pagamentos', soNoApp: true },
  },
  {
    id: 'favoritos',
    titulo: 'Como usar meus favoritos',
    grupo: 'Usar o aplicativo',
    passos: ['Num conteúdo, toque em "Favoritar" para guardar.', 'Para ver todos, toque em Perfil e depois em "Meus favoritos".', 'Use a busca ou o filtro por tipo.', 'Para tirar da lista, toque em "Remover dos favoritos".'],
    atalho: { texto: 'Abrir Meus favoritos', para: '/app/perfil/favoritos', soNoApp: true },
  },
  {
    id: 'offline',
    titulo: 'O que funciona sem internet',
    grupo: 'No seu celular',
    passos: ['Conteúdos baixados abrem em Perfil, "Meus downloads".', 'Diário e planner funcionam e ficam guardados no aparelho.', 'Contratar, pagar, renovar e trocar de plano precisam de internet.', 'Sem internet, as informações da assinatura podem não estar atualizadas.'],
  },
  {
    id: 'tutorial',
    titulo: 'Como assistir novamente à apresentação',
    grupo: 'Usar o aplicativo',
    passos: ['Toque em "Rever a apresentação", logo abaixo.', 'Use "Continuar" e "Voltar" para passar pelas etapas.'],
    atalho: { texto: 'Rever a apresentação', para: '/tutorial' },
  },
];

export const GRUPOS_AJUDA = ['Conta e acesso', 'Assinatura e pagamentos', 'Usar o aplicativo', 'No seu celular'] as const;
