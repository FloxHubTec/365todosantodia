/**
 * Acervo DEMONSTRATIVO do PROMPT 06: Escola da Vida, Travessias, bibliotecas e vitrine do
 * Explorar. Textos próprios da equipe, marcados como demonstração; nenhum é atribuído ao
 * Padre Alex. Os mesmos arquivos de mídia servem a várias experiências (midias.ts).
 */
import type { Categoria, Conteudo, Jornada, VitrineExplorar } from '@/types';
import { categoria, conteudo, etapa, jornada, PLANOS } from './fabrica';

export const categoriasEscola: Categoria[] = [
  ...categoria('escola', 'escola', [
    ['Família e relacionamentos', 'familia-e-relacionamentos', 'heart-handshake', 'Convivência, diálogo e cuidado com quem está perto.'],
    ['Fé no cotidiano', 'fe-no-cotidiano', 'church', 'A fé vivida na rotina de todos os dias.'],
    ['Emoções e autoconhecimento', 'emocoes-e-autoconhecimento', 'compass', 'Conhecer e cuidar do que se sente.'],
    ['Rotina e propósito', 'rotina-e-proposito', 'calendar-check', 'Organizar o tempo com calma e sentido.'],
  ]),
  // Subcategoria: mostra que a classificação aceita mais de um nível (RN-03.4).
  ...categoria('escola', 'escola-sub', [['Comunicação', 'comunicacao', 'heart-handshake', 'Ouvir e falar com cuidado.']], 'cat-escola-1'),
  ...categoria('explorar', 'exp', [
    ['Vida cotidiana', 'vida-cotidiana', 'sunrise', 'Reflexões para o dia a dia.'],
    ['Ferramentas para a rotina', 'ferramentas-para-a-rotina', 'wrench', 'Exercícios, checklists e fichas.'],
    ['Livros e materiais', 'livros-e-materiais', 'library', 'E-books e materiais para ler e baixar.'],
  ]),
];

const legendaEscola = [{ idioma: 'pt-BR', rotulo: 'Português', midiaId: 'midia-legenda-escola', url: '/midias-demo/video-escola-demo.pt-BR.vtt' }];

export const conteudosEscola: Conteudo[] = [
  // Vídeos. O mesmo arquivo serve a três conteúdos: nada é copiado.
  conteudo({ id: 'cont-video-boas-vindas', titulo: 'Como funciona a Escola da Vida', descricao: 'Um vídeo curto sobre as séries, as aulas e o seu progresso.', categoriaId: 'cat-exp-1', midia: 'midia-video-escola', legendas: legendaEscola, bibliotecas: ['videos'], palavrasChave: ['escola', 'aulas', 'boas-vindas', 'vídeo'], dataPublicacao: '2026-11-20' }),
  conteudo({ id: 'cont-aula-ouvir', titulo: 'Ouvir de verdade', descricao: 'Primeira aula da série: escutar sem preparar a resposta.', categoriaId: 'cat-escola-sub-1', midia: 'midia-video-escola', legendas: legendaEscola, bibliotecas: ['videos'], palavrasChave: ['escuta', 'diálogo', 'família'], autorId: 'autor-convidada', dataPublicacao: '2026-11-10' }),
  conteudo({ id: 'cont-aula-falar', titulo: 'Falar com cuidado', descricao: 'Como dizer o que precisa ser dito sem ferir.', categoriaId: 'cat-escola-sub-1', midia: 'midia-video-escola', legendas: legendaEscola, somenteEmColecao: true, palavrasChave: ['diálogo', 'conversa'], autorId: 'autor-convidada', dataPublicacao: '2026-11-10' }),

  // Áudios.
  conteudo({ id: 'cont-aula-pausas', titulo: 'Pausas que evitam brigas', descricao: 'Um minuto de pausa pode mudar o rumo de uma conversa.', categoriaId: 'cat-escola-sub-1', midia: 'midia-entardecer', bibliotecas: ['audios'], palavrasChave: ['pausa', 'conflito', 'família'], autorId: 'autor-convidada', dataPublicacao: '2026-11-10' }),
  conteudo({ id: 'cont-fe-aula-1', titulo: 'Rezar no meio da correria', descricao: 'Pequenas orações que cabem entre uma tarefa e outra.', categoriaId: 'cat-escola-2', midia: 'midia-amanhecer', bibliotecas: ['audios'], palavrasChave: ['oração', 'rotina', 'trabalho'], dataPublicacao: '2026-10-05' }),
  conteudo({
    id: 'cont-fe-aula-2',
    titulo: 'Deus nas pequenas tarefas',
    descricao: 'Lavar a louça, pegar o ônibus, responder uma mensagem: tudo pode ser oferecido.',
    categoriaId: 'cat-escola-2',
    bibliotecas: ['leituras'],
    palavrasChave: ['fé', 'rotina', 'trabalho'],
    texto: [
      'Muita gente pensa que a vida espiritual acontece só na igreja ou na hora da oração. Ela também acontece na cozinha, no trabalho e no trânsito.',
      'Escolha uma tarefa simples de hoje e faça com atenção, como quem oferece um presente. Não precisa ser perfeita.',
      'À noite, lembre dessa tarefa e agradeça. Aos poucos, o dia inteiro vira lugar de encontro.',
    ],
    dataPublicacao: '2026-10-05',
  }),
  conteudo({ id: 'cont-fe-aula-3', titulo: 'Terminar o dia em paz', descricao: 'Fechar o dia entregando o que ficou pendente.', categoriaId: 'cat-escola-2', midia: 'midia-noite', somenteEmColecao: true, dataPublicacao: '2026-10-05' }),
  // Um áudio, cinco lugares: Espiritualidade, Minha Mente, Biblioteca de Áudios, uma série e uma Travessia.
  conteudo({ id: 'cont-perdao', titulo: 'O perdão como caminho', descricao: 'Perdoar é um processo, com passos pequenos e tempo próprio.', categoriaId: 'cat-esp-4', categoriasSecundarias: ['cat-mente-8'], midia: 'midia-amanhecer', bibliotecas: ['audios'], palavrasChave: ['perdão', 'mágoa', 'reconciliação'], dataPublicacao: '2026-09-15' }),
  conteudo({ id: 'cont-meditacao-indisponivel', titulo: 'Meditação para começar a manhã', descricao: 'Uma meditação curta para o início do dia.', categoriaId: 'cat-exp-1', midia: 'midia-amanhecer', bibliotecas: ['audios'], indisponivel: true, dataPublicacao: '2026-08-01' }),

  // Leituras.
  conteudo({
    id: 'cont-leitura-tempo',
    titulo: 'O tempo que a gente tem',
    descricao: 'Sobre a pressa e o que realmente pede a nossa atenção.',
    categoriaId: 'cat-exp-1',
    bibliotecas: ['leituras'],
    fonte: 'Texto da equipe editorial do aplicativo (demonstração).',
    palavrasChave: ['tempo', 'pressa', 'rotina', 'descanso'],
    texto: [
      'Quase todo mundo diz que não tem tempo. Mesmo assim, o dia continua tendo as mesmas horas para todos.',
      'Talvez a pergunta não seja quanto tempo temos, mas para onde ele está indo. Algumas horas vão para o que importa. Outras escorrem sem a gente perceber.',
      'Experimente observar um dia comum, sem julgar. Onde você se sentiu presente? Onde estava só correndo?',
      'Não é preciso mudar tudo. Basta escolher um momento por dia para viver com mais atenção: uma refeição, uma conversa, uma oração.',
      'Com o tempo, esses momentos começam a organizar o resto do dia.',
    ],
    dataPublicacao: '2026-11-25',
  }),
  conteudo({
    id: 'cont-leitura-familia',
    titulo: 'Pequenos gestos em família',
    descricao: 'O cuidado que aparece nas coisas simples da convivência.',
    categoriaId: 'cat-escola-sub-1',
    bibliotecas: ['leituras'],
    fonte: 'Texto da equipe editorial do aplicativo (demonstração).',
    palavrasChave: ['família', 'convivência', 'cuidado'],
    texto: [
      'Nem sempre a família precisa de grandes conversas. Muitas vezes precisa de pequenos gestos repetidos.',
      'Um bom-dia olhando nos olhos. Perguntar como foi o dia e esperar a resposta. Lembrar de um compromisso importante do outro.',
      'Esses gestos parecem pequenos, mas dizem: você é importante para mim.',
    ],
    dataPublicacao: '2026-11-10',
  }),

  // E-book e materiais em PDF.
  conteudo({ id: 'cont-ebook-oracao', titulo: 'Pequeno guia de oração pessoal', descricao: 'Um e-book curto, em cinco passos, para quem quer começar ou retomar a oração pessoal.', categoriaId: 'cat-exp-3', midia: 'midia-ebook-oracao', bibliotecas: ['ebooks'], palavrasChave: ['oração', 'livro', 'e-book', 'guia'], dataPublicacao: '2026-11-15' }),
  conteudo({ id: 'cont-ficha-semana', titulo: 'Ficha: planejar a semana com calma', descricao: 'Cinco perguntas para organizar a semana sem pressa.', categoriaId: 'cat-exp-2', midia: 'midia-ficha-semana', bibliotecas: ['ferramentas', 'ebooks'], palavrasChave: ['planejamento', 'semana', 'rotina', 'ficha'], dataPublicacao: '2026-11-15' }),

  // Ferramentas práticas.
  conteudo({
    id: 'cont-checklist-noite',
    titulo: 'Checklist para uma noite tranquila',
    descricao: 'Passos simples para desacelerar antes de dormir.',
    categoriaId: 'cat-exp-2',
    tipoMidia: 'exercicio',
    bibliotecas: ['ferramentas'],
    palavrasChave: ['sono', 'noite', 'descanso', 'checklist'],
    checklist: ['Deixar o celular longe da cama', 'Separar o que vou precisar amanhã', 'Beber um copo de água', 'Fazer uma oração curta ou um momento de silêncio', 'Agradecer por uma coisa do dia'],
    dataPublicacao: '2026-11-18',
  }),
  conteudo({
    id: 'cont-roteiro-conversa',
    titulo: 'Roteiro para uma conversa difícil',
    descricao: 'Quatro passos para se preparar antes de conversar sobre um assunto delicado.',
    categoriaId: 'cat-escola-sub-1',
    tipoMidia: 'exercicio',
    bibliotecas: ['ferramentas'],
    palavrasChave: ['conversa', 'conflito', 'diálogo', 'roteiro'],
    texto: ['Use este roteiro antes da conversa. Não é preciso escrever nada.'],
    roteiro: [
      { titulo: 'O que eu quero dizer', texto: ['Resuma em uma frase o que você precisa que a outra pessoa entenda.'] },
      { titulo: 'Como eu me sinto', texto: ['Fale do que você sente, sem acusar. Por exemplo: eu fiquei triste quando...'] },
      { titulo: 'O que eu peço', texto: ['Faça um pedido concreto e possível.'] },
      { titulo: 'Escutar', texto: ['Depois de falar, escute com calma. A conversa é de duas pessoas.'] },
    ],
    dataPublicacao: '2026-11-28',
  }),

  // Estados editoriais: nenhum destes aparece para o assinante (RN-03.3).
  conteudo({ id: 'cont-programado-natal', titulo: 'Mensagem de Natal em vídeo', descricao: 'Programado para aparecer perto do Natal.', categoriaId: 'cat-exp-1', midia: 'midia-video-escola', bibliotecas: ['videos'], statusEditorial: 'programado', publicarEm: '2026-12-20T09:00:00-03:00' }),
  conteudo({ id: 'cont-rascunho', titulo: 'Rascunho de reflexão', descricao: 'Em escrita pela equipe.', categoriaId: 'cat-exp-1', bibliotecas: ['leituras'], texto: ['Texto em preparação.'], statusEditorial: 'rascunho' }),
  conteudo({ id: 'cont-incompleto', titulo: 'Aula sem arquivo', descricao: 'Cadastro sem o arquivo de vídeo.', categoriaId: 'cat-escola-2', tipoMidia: 'video', statusEditorial: 'incompleto' }),
  conteudo({ id: 'cont-despublicado', titulo: 'Reflexão retirada do ar', descricao: 'Despublicada pela equipe.', categoriaId: 'cat-exp-1', midia: 'midia-noite', bibliotecas: ['audios'], statusEditorial: 'despublicado' }),
  conteudo({ id: 'cont-curso-aula-1', titulo: 'Começar a semana com calma', descricao: 'Primeira aula do curso de organização da rotina.', categoriaId: 'cat-escola-4', midia: 'midia-video-escola', legendas: legendaEscola, somenteEmColecao: true, planosAutorizados: [PLANOS.trimestral] }),
];

const textoDia = (...linhas: string[]) => linhas;

export const jornadasEscola: Jornada[] = [
  jornada({
    id: 'jor-serie-familia',
    tipo: 'serie',
    modulo: 'escola',
    slug: 'conversar-melhor-em-familia',
    titulo: 'Conversar melhor em família',
    subtitulo: 'Série em dois módulos',
    descricao: 'Uma série sobre ouvir, falar e se entender melhor com quem mora com você.',
    finalidade: 'Aprender atitudes simples que diminuem brigas e aproximam as pessoas.',
    autorId: 'autor-convidada',
    apresentadorId: 'autor-equipe',
    categoriaId: 'cat-escola-1',
    palavrasChave: ['família', 'diálogo', 'conversa', 'convivência'],
    modulos: [
      { id: 'mod-familia-1', titulo: 'Ouvir', descricao: 'Escutar antes de responder.' },
      { id: 'mod-familia-2', titulo: 'Falar com cuidado', descricao: 'Dizer o que precisa ser dito sem ferir.' },
    ],
    etapas: [
      etapa({ id: 'aula-familia-1', numero: 1, titulo: 'Ouvir de verdade', moduloId: 'mod-familia-1', conteudoIds: ['cont-aula-ouvir'], pergunta: 'Quando foi a última vez que você se sentiu ouvido de verdade?', permiteAnotacoes: true }),
      etapa({ id: 'aula-familia-2', numero: 2, titulo: 'Pausas que evitam brigas', moduloId: 'mod-familia-1', conteudoIds: ['cont-aula-pausas'], texto: textoDia('Antes de responder no calor da conversa, respire e conte até cinco.'), permiteAnotacoes: true }),
      etapa({ id: 'aula-familia-3', numero: 3, titulo: 'Falar com cuidado', moduloId: 'mod-familia-2', conteudoIds: ['cont-aula-falar', 'cont-leitura-familia'], permiteAnotacoes: true }),
      etapa({ id: 'aula-familia-4', numero: 4, titulo: 'Preparar uma conversa difícil', moduloId: 'mod-familia-2', conteudoIds: ['cont-roteiro-conversa'], materiais: ['cont-ficha-semana'], planosAutorizados: [PLANOS.trimestral] }),
    ],
    materiais: ['cont-ficha-semana'],
    ordem: 1,
  }),
  jornada({
    id: 'jor-serie-fe',
    tipo: 'serie',
    modulo: 'escola',
    slug: 'fe-no-meio-da-rotina',
    titulo: 'Fé no meio da rotina',
    subtitulo: 'Três aulas curtas',
    descricao: 'Como rezar e viver a fé quando o dia é cheio.',
    finalidade: 'Encontrar Deus nas tarefas comuns, sem precisar de mais tempo.',
    categoriaId: 'cat-escola-2',
    palavrasChave: ['fé', 'oração', 'rotina'],
    liberacao: { modo: 'sequencial', inicioColetivo: null },
    etapas: [
      etapa({ id: 'aula-fe-1', numero: 1, titulo: 'Rezar no meio da correria', conteudoIds: ['cont-fe-aula-1'] }),
      etapa({ id: 'aula-fe-2', numero: 2, titulo: 'Deus nas pequenas tarefas', conteudoIds: ['cont-fe-aula-2'], pergunta: 'Qual tarefa de hoje você pode oferecer?' }),
      etapa({ id: 'aula-fe-3', numero: 3, titulo: 'Terminar o dia em paz', conteudoIds: ['cont-fe-aula-3', 'cont-perdao'] }),
    ],
    materiais: ['cont-ebook-oracao'],
    ordem: 2,
  }),
  jornada({
    id: 'jor-curso-rotina',
    tipo: 'curso',
    modulo: 'escola',
    slug: 'organizar-a-rotina-com-calma',
    titulo: 'Organizar a rotina com calma',
    descricao: 'Curso prático para planejar a semana e cuidar do descanso.',
    finalidade: 'Ter uma rotina possível, com espaço para o que importa.',
    categoriaId: 'cat-escola-4',
    palavrasChave: ['rotina', 'planejamento', 'organização'],
    planosAutorizados: [PLANOS.trimestral],
    etapas: [
      etapa({ id: 'aula-rotina-1', numero: 1, titulo: 'Começar a semana com calma', conteudoIds: ['cont-curso-aula-1'], materiais: ['cont-ficha-semana'] }),
      etapa({ id: 'aula-rotina-2', numero: 2, titulo: 'Uma noite tranquila', conteudoIds: ['cont-checklist-noite'] }),
    ],
    ordem: 3,
  }),
  jornada({
    id: 'jor-serie-natal',
    tipo: 'serie',
    modulo: 'escola',
    slug: 'serie-de-natal',
    titulo: 'Série de Natal',
    descricao: 'Programada para o fim de dezembro.',
    finalidade: 'Preparar o Natal.',
    statusEditorial: 'programado',
    publicarEm: '2026-12-20T09:00:00-03:00',
    etapas: [etapa({ id: 'aula-natal-1', numero: 1, titulo: 'Mensagem de Natal', conteudoIds: ['cont-programado-natal'] })],
    ordem: 4,
  }),

  // Travessias: durações e liberações diferentes, nenhuma fixa no código (RF-167).
  jornada({
    id: 'jor-travessia-gratidao',
    tipo: 'travessia',
    modulo: 'explorar',
    slug: '7-dias-de-gratidao',
    titulo: '7 dias de gratidão',
    subtitulo: 'Uma etapa por dia, a partir do dia em que você começar',
    descricao: 'Uma semana para perceber o que já está presente na sua vida.',
    finalidade: 'Criar o hábito de notar e agradecer as coisas boas, mesmo pequenas.',
    categoriaId: 'cat-exp-1',
    duracaoDias: 7,
    palavrasChave: ['gratidão', 'hábito', 'semana'],
    liberacao: { modo: 'diaria', inicioColetivo: null },
    etapas: [
      etapa({ id: 'grat-1', numero: 1, titulo: 'Perceber o que já está aqui', texto: textoDia('Hoje, antes de pedir qualquer coisa, olhe ao redor.', 'O que já está presente e você quase não percebe?'), conteudoIds: ['cont-atemp-3'], pergunta: 'Quais três coisas boas você notou hoje?' }),
      etapa({ id: 'grat-2', numero: 2, titulo: 'Agradecer por alguém', texto: textoDia('Pense em uma pessoa que fez diferença na sua vida, mesmo de um jeito simples.'), pergunta: 'O que essa pessoa ensinou a você?' }),
      etapa({ id: 'grat-3', numero: 3, titulo: 'O corpo que carrega o dia', texto: textoDia('O corpo trabalha o dia inteiro. Hoje, agradeça por ele, do jeito que ele está.') }),
      etapa({ id: 'grat-4', numero: 4, titulo: 'As coisas simples', texto: textoDia('Um café quente, uma janela aberta, uma música. Escolha uma coisa simples e aproveite com atenção.') }),
      etapa({ id: 'grat-5', numero: 5, titulo: 'Gratidão nos dias difíceis', texto: textoDia('Nem todo dia é leve. Mesmo assim, algo sustentou você até aqui.'), pergunta: 'O que ajudou você a atravessar um momento difícil?' }),
      etapa({ id: 'grat-6', numero: 6, titulo: 'Dizer obrigado', texto: textoDia('Hoje, diga obrigado a alguém em voz alta, por algo específico.') }),
      etapa({ id: 'grat-7', numero: 7, titulo: 'Levar a gratidão adiante', texto: textoDia('A semana termina, mas o olhar pode continuar.', 'Escolha um pequeno gesto para manter a gratidão no seu dia.'), conteudoIds: ['cont-oracao-noite'] }),
    ],
    ordem: 1,
  }),
  jornada({
    id: 'jor-travessia-perdao',
    tipo: 'travessia',
    modulo: 'explorar',
    slug: 'travessia-do-perdao',
    titulo: 'Travessia do perdão',
    subtitulo: 'Cada etapa abre quando você concluir a anterior',
    descricao: 'Cinco etapas para olhar as mágoas com honestidade e dar passos no seu tempo.',
    finalidade: 'Entender o perdão como caminho, sem pressa e sem obrigação de esquecer.',
    categoriaId: 'cat-mente-8',
    palavrasChave: ['perdão', 'mágoa', 'recomeço'],
    liberacao: { modo: 'sequencial', inicioColetivo: null },
    etapas: [
      etapa({ id: 'perdao-1', numero: 1, titulo: 'Reconhecer a ferida', conteudoIds: ['cont-perdao'], pergunta: 'Que mágoa você carrega e ainda dói?' }),
      etapa({ id: 'perdao-2', numero: 2, titulo: 'Olhar para a própria história', texto: textoDia('Toda mágoa tem uma história. Contar essa história para si mesmo, com calma, já é um passo.') }),
      etapa({ id: 'perdao-3', numero: 3, titulo: 'Perdoar não é esquecer', texto: textoDia('Perdoar não apaga o que aconteceu e não obriga você a voltar ao mesmo lugar.', 'É decidir não deixar a mágoa conduzir a sua vida.'), conteudoIds: ['cont-mente-limites-1'] }),
      etapa({ id: 'perdao-4', numero: 4, titulo: 'Pedir perdão', texto: textoDia('Às vezes, a pessoa que precisa de perdão somos nós.'), pergunta: 'A quem você gostaria de pedir perdão?' }),
      etapa({ id: 'perdao-5', numero: 5, titulo: 'Recomeçar', conteudoIds: ['cont-mente-recomecos-1'] }),
    ],
    ordem: 2,
  }),
  jornada({
    id: 'jor-travessia-advento',
    tipo: 'travessia',
    modulo: 'espiritualidade',
    slug: 'caminho-do-advento',
    titulo: 'Caminho do Advento',
    subtitulo: 'Uma etapa a cada domingo do Advento',
    descricao: 'Quatro etapas, uma por semana, para esperar o Natal com atenção.',
    finalidade: 'Viver as semanas do Advento com um passo de cada vez.',
    categoriaId: 'cat-esp-4',
    palavrasChave: ['advento', 'natal', 'espera'],
    janela: { nome: 'Advento', inicio: '2026-11-29', fim: '2026-12-24' },
    liberacao: { modo: 'datas', inicioColetivo: null },
    etapas: [
      etapa({ id: 'adv-1', numero: 1, titulo: 'Vigiar', liberaEm: '2026-11-29', texto: textoDia('Vigiar é prestar atenção. Nesta semana, observe onde Deus já está presente.') }),
      etapa({ id: 'adv-2', numero: 2, titulo: 'Preparar o caminho', liberaEm: '2026-12-06', texto: textoDia('O que precisa ser arrumado na sua vida para receber o Natal com mais paz?'), conteudoIds: ['cont-exame'] }),
      etapa({ id: 'adv-3', numero: 3, titulo: 'Alegrar-se', liberaEm: '2026-12-13', texto: textoDia('A alegria do Advento é discreta. Procure por ela nas coisas simples.') }),
      etapa({ id: 'adv-4', numero: 4, titulo: 'Acolher', liberaEm: '2026-12-20', texto: textoDia('Natal é acolher. Quem precisa da sua atenção nestes dias?') }),
    ],
    ordem: 3,
  }),
];

/** Composição do Explorar (A54). A administração escolhe áreas, ordem e destaques. */
export const vitrineExplorar: VitrineExplorar = {
  areas: [
    { id: 'area-travessias', titulo: 'Travessias', descricao: 'Jornadas temáticas com começo, meio e fim.', icone: 'route', destino: '/app/travessias', ordem: 1, ativa: true },
    { id: 'area-series', titulo: 'Séries e Aulas', descricao: 'Aulas da Escola da Vida, no seu ritmo.', icone: 'layers', destino: '/app/escola', ordem: 2, ativa: true },
    { id: 'area-audios', titulo: 'Biblioteca de Áudios', descricao: 'Reflexões e meditações para ouvir.', icone: 'audio-lines', destino: '/app/explorar/biblioteca/audios', ordem: 3, ativa: true },
    { id: 'area-videos', titulo: 'Biblioteca de Vídeos', descricao: 'Aulas e mensagens gravadas.', icone: 'clapperboard', destino: '/app/explorar/biblioteca/videos', ordem: 4, ativa: true },
    { id: 'area-leituras', titulo: 'Leituras e Reflexões', descricao: 'Textos para ler com calma.', icone: 'book-text', destino: '/app/explorar/biblioteca/leituras', ordem: 5, ativa: true },
    { id: 'area-ferramentas', titulo: 'Ferramentas Práticas', descricao: 'Exercícios, checklists e guias para o dia a dia.', icone: 'wrench', destino: '/app/explorar/biblioteca/ferramentas', ordem: 6, ativa: true },
    { id: 'area-ebooks', titulo: 'E-books', descricao: 'Livros e materiais para ler e baixar.', icone: 'library', destino: '/app/explorar/biblioteca/ebooks', ordem: 7, ativa: true },
  ],
  destaques: [
    { tipo: 'jornada', id: 'jor-travessia-gratidao' },
    { tipo: 'jornada', id: 'jor-serie-familia' },
    { tipo: 'conteudo', id: 'cont-video-boas-vindas' },
    { tipo: 'jornada', id: 'jor-fortemente' },
    { tipo: 'jornada', id: 'jor-serie-natal' },
  ],
  recomendados: [
    { tipo: 'conteudo', id: 'cont-perdao' },
    { tipo: 'conteudo', id: 'cont-checklist-noite' },
    { tipo: 'conteudo', id: 'cont-ebook-oracao' },
    { tipo: 'conteudo', id: 'cont-leitura-tempo' },
  ],
  novidades: [
    { tipo: 'conteudo', id: 'cont-roteiro-conversa' },
    { tipo: 'jornada', id: 'jor-travessia-advento' },
    { tipo: 'conteudo', id: 'cont-leitura-tempo' },
  ],
};
