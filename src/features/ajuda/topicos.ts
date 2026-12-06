/**
 * Tópicos da "Ajuda com o aplicativo" (suporte técnico, RF-011). Não é acolhimento:
 * isso fica em "Preciso de uma Pausa". Textos curtos, um passo por item.
 * Funções ainda em construção são descritas pelo que a pessoa verá, sem prometer prazo.
 */
export interface TopicoAjuda {
  id: string;
  titulo: string;
  grupo: 'Conta e acesso' | 'Usar o aplicativo' | 'No seu celular';
  passos: string[];
  /** Link interno útil para o tópico (caminho público). */
  atalho?: { texto: string; para: string };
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
    id: 'assinatura',
    titulo: 'Como consultar minha assinatura',
    grupo: 'Conta e acesso',
    passos: ['Toque em Perfil, na barra de baixo.', 'Toque em Minha assinatura.', 'Ali aparecem o plano, a situação e até quando a assinatura vale.'],
  },
  {
    id: 'tutorial',
    titulo: 'Como assistir novamente à apresentação',
    grupo: 'Usar o aplicativo',
    passos: ['Toque em "Rever a apresentação", logo abaixo.', 'Use "Continuar" e "Voltar" para passar pelas etapas.'],
    atalho: { texto: 'Rever a apresentação', para: '/tutorial' },
  },
];

export const GRUPOS_AJUDA = ['Conta e acesso', 'Usar o aplicativo', 'No seu celular'] as const;
