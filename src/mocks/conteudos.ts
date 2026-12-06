/**
 * Acervo DEMONSTRATIVO do PROMPT 05. Textos próprios escritos para homologação, marcados
 * como demonstração. Nenhum é atribuído ao Padre Alex. Áudios são sons ambientes gerados
 * por scripts/gerar-midias-demo.mjs, sem voz. Na Fase 2 tudo vem do cadastro administrativo
 * (PROMPT 10) e as telas não mudam.
 */
import type { Autor, Categoria, Conteudo, DataCivil, Distribuicao, EvangelhoDoDia, Jornada, JanelaSazonal } from '@/types';

const PLANO_ANUAL = '30000000-0000-4000-8000-000000000012';
const ASSINANTE_DEMO = '10000000-0000-4000-8000-000000000001';

export const MIDIAS_DEMO = {
  amanhecer: { url: '/midias-demo/ambiente-amanhecer.webm', segundos: 64 },
  entardecer: { url: '/midias-demo/ambiente-entardecer.webm', segundos: 78 },
  noite: { url: '/midias-demo/ambiente-noite.webm', segundos: 48 },
} as const;

export const autores: Autor[] = [
  { id: 'autor-equipe', nome: 'Equipe editorial 365', fotoUrl: null, apresentacao: 'Textos e áudios de demonstração preparados para a homologação do aplicativo.' },
  { id: 'autor-convidada', nome: 'Autora convidada (exemplo)', fotoUrl: null, apresentacao: 'Exemplo de autoria diferente da principal, para mostrar que a plataforma aceita outros autores.' },
];

const categoria = (modulo: Categoria['modulo'], prefixo: string, itens: Array<[string, string, string | null, string | null]>): Categoria[] =>
  itens.map(([nome, slug, icone, descricao], i) => ({ id: `cat-${prefixo}-${i + 1}`, modulo, nome, slug, icone, descricao, paiId: null, ordem: i + 1, ativa: true }));

export const categoriasConteudo: Categoria[] = [
  ...categoria('espiritualidade', 'esp', [
    ['Orações', 'oracoes', 'hand-heart', 'Oração da manhã, oração da noite e outras orações.'],
    ['Leituras e reflexões', 'leituras-e-reflexoes', 'book-text', 'Textos e áudios para meditar com calma.'],
    ['Exame de consciência', 'exame-de-consciencia', 'clipboard-check', 'Um roteiro para olhar o dia com honestidade e misericórdia.'],
    ['Conteúdos espirituais', 'conteudos-espirituais', 'book-heart', 'Áudios e textos sobre a vida de fé.'],
  ]),
  ...categoria('mente', 'mente', [
    ['Autoestima', 'autoestima', 'heart', null],
    ['Identidade', 'identidade', 'user-round', null],
    ['Autoconhecimento', 'autoconhecimento', 'compass', null],
    ['Relacionamentos', 'relacionamentos', 'heart-handshake', null],
    ['Ansiedade', 'ansiedade', 'wind', null],
    ['Limites saudáveis', 'limites-saudaveis', 'shield', null],
    ['Culpa', 'culpa', 'cloud', null],
    ['Perdão', 'perdao', 'hand-heart', null],
    ['Solidão', 'solidao', 'user', null],
    ['Cansaço emocional', 'cansaco-emocional', 'bed', null],
    ['Recomeços', 'recomecos', 'sunrise', null],
  ]),
  ...categoria('pausa', 'pausa', [
    ['Relacionamentos', 'relacionamentos', 'heart-handshake', 'Para quando a convivência pesa.'],
    ['Solidão', 'solidao', 'user-round', 'Companhia para os momentos em que você se sente só.'],
    ['Fé', 'fe', 'church', 'Para quando a fé parece pequena.'],
    ['Ansiedade', 'ansiedade', 'wind', 'Para desacelerar o pensamento.'],
    ['Cansaço', 'cansaco', 'bed', 'Para descansar por dentro.'],
    ['Recomeços', 'recomecos', 'sunrise', 'Para dar o próximo passo.'],
  ]),
];

const idCategoria = (modulo: Categoria['modulo'], slug: string) => {
  const c = categoriasConteudo.find((x) => x.modulo === modulo && x.slug === slug);
  if (!c) throw new Error(`Categoria ${modulo}/${slug} inexistente.`);
  return c.id;
};

export const JANELAS = {
  advento2026: { nome: 'Advento', inicio: '2026-11-29', fim: '2026-12-24' },
  quaresma2027: { nome: 'Quaresma', inicio: '2027-02-10', fim: '2027-03-27' },
} satisfies Record<string, JanelaSazonal>;

type Midia = keyof typeof MIDIAS_DEMO;
type Base = Pick<Conteudo, 'id' | 'titulo' | 'descricao' | 'categoriaId'> & Partial<Conteudo> & { midia?: Midia };

function conteudo({ midia, ...c }: Base): Conteudo {
  const audio = midia ? MIDIAS_DEMO[midia] : null;
  return {
    autorId: 'autor-equipe',
    palavrasChave: [],
    tipoMidia: audio ? 'audio' : 'texto',
    arquivoUrl: audio?.url ?? null,
    capaUrl: null,
    duracaoSegundos: audio?.segundos ?? null,
    texto: null,
    roteiro: null,
    pratica: null,
    dataProducao: '2024-01-15',
    dataPublicacao: '2024-02-01',
    classificacaoTemporal: 'atemporal',
    dataEspecifica: null,
    janela: null,
    reutilizavel: true,
    espacos: [],
    statusEditorial: 'publicado',
    planosAutorizados: [],
    permiteDownload: Boolean(audio),
    validadeAte: null,
    demonstrativo: true,
    ...c,
  };
}

const LEITURAS = idCategoria('espiritualidade', 'leituras-e-reflexoes');
const DIA: Conteudo['espacos'] = ['audio_do_dia'];

export const conteudos: Conteudo[] = [
  // Áudio do dia: sazonais, data específica, calendário e atemporais (RN-04).
  conteudo({ id: 'cont-advento-1', titulo: 'Preparar o coração no Advento', descricao: 'Uma reflexão curta para começar o tempo de espera com calma.', categoriaId: LEITURAS, midia: 'amanhecer', classificacaoTemporal: 'sazonal', janela: JANELAS.advento2026, espacos: DIA, dataProducao: '2025-11-10' }),
  conteudo({ id: 'cont-advento-2', titulo: 'Esperar sem pressa', descricao: 'Sobre a espera que não é perda de tempo.', categoriaId: LEITURAS, midia: 'entardecer', classificacaoTemporal: 'sazonal', janela: JANELAS.advento2026, espacos: DIA, dataProducao: '2025-11-12' }),
  conteudo({ id: 'cont-advento-3', titulo: 'Uma luz pequena acesa', descricao: 'O que ainda ilumina, mesmo nos dias mais escuros.', categoriaId: LEITURAS, midia: 'noite', classificacaoTemporal: 'sazonal', janela: JANELAS.advento2026, espacos: DIA, dataProducao: '2025-11-14' }),
  conteudo({ id: 'cont-natal', titulo: 'A alegria simples do Natal', descricao: 'Para o dia de Natal.', categoriaId: LEITURAS, midia: 'amanhecer', classificacaoTemporal: 'data_especifica', dataEspecifica: '2026-12-25', reutilizavel: false, espacos: DIA, dataProducao: '2025-12-01' }),
  conteudo({ id: 'cont-quaresma-1', titulo: 'Começar a Quaresma com verdade', descricao: 'Um convite para olhar a própria vida sem medo.', categoriaId: LEITURAS, midia: 'entardecer', classificacaoTemporal: 'sazonal', janela: JANELAS.quaresma2027, espacos: DIA, dataProducao: '2026-01-20' }),
  conteudo({ id: 'cont-domingo', titulo: 'Domingo, tempo de descanso', descricao: 'Programado no calendário editorial para um domingo.', categoriaId: LEITURAS, midia: 'noite', reutilizavel: false, espacos: DIA, dataProducao: '2026-11-01' }),
  conteudo({ id: 'cont-atemp-1', titulo: 'A coragem de recomeçar', descricao: 'Recomeçar não apaga o caminho. Ele continua a partir de onde você está.', categoriaId: LEITURAS, midia: 'amanhecer', espacos: DIA, dataProducao: '2024-03-10' }),
  conteudo({ id: 'cont-atemp-2', titulo: 'O silêncio que organiza o dia', descricao: 'Alguns minutos de silêncio antes de tudo começar.', categoriaId: LEITURAS, midia: 'entardecer', espacos: DIA, dataProducao: '2024-05-02' }),
  conteudo({ id: 'cont-atemp-3', titulo: 'Gratidão pelas coisas pequenas', descricao: 'Perceber o que já está aqui.', categoriaId: LEITURAS, midia: 'noite', espacos: DIA, dataProducao: '2024-07-18' }),
  conteudo({ id: 'cont-atemp-4', titulo: 'Quando o cansaço pesa', descricao: 'Para os dias em que o corpo e a alma pedem descanso.', categoriaId: LEITURAS, midia: 'entardecer', espacos: DIA, dataProducao: '2024-09-01' }),
  conteudo({ id: 'cont-atemp-5', titulo: 'Perdoar no seu tempo', descricao: 'O perdão também é um caminho, e caminhos levam tempo.', categoriaId: LEITURAS, midia: 'amanhecer', espacos: DIA, dataProducao: '2025-01-15' }),
  conteudo({ id: 'cont-atemp-6', titulo: 'Uma oração pela família', descricao: 'Conteúdo sem permissão de reutilização: não entra no áudio do dia.', categoriaId: LEITURAS, midia: 'noite', reutilizavel: false, espacos: DIA, dataProducao: '2024-02-02' }),
  conteudo({ id: 'cont-exclusivo', titulo: 'Reflexão para o plano anual', descricao: 'Exemplo de conteúdo exclusivo de um plano.', categoriaId: LEITURAS, midia: 'entardecer', classificacaoTemporal: 'exclusivo', planosAutorizados: [PLANO_ANUAL], espacos: DIA, dataProducao: '2025-06-01' }),

  // Minha Espiritualidade
  conteudo({
    id: 'cont-oracao-manha',
    titulo: 'Oração da manhã',
    descricao: 'Para entregar o dia antes que ele comece.',
    categoriaId: idCategoria('espiritualidade', 'oracoes'),
    midia: 'amanhecer',
    pratica: 'oracao_manha',
    texto: [
      'Senhor, obrigado por este novo dia.',
      'Coloco em tuas mãos o que vou viver hoje: o trabalho, os encontros, as preocupações e também o que eu ainda não sei.',
      'Dá-me paciência com os outros e comigo. Que eu saiba ouvir antes de responder.',
      'Acompanha as pessoas que eu amo. Amém.',
    ],
  }),
  conteudo({
    id: 'cont-oracao-noite',
    titulo: 'Oração da noite',
    descricao: 'Para descansar o coração antes de dormir.',
    categoriaId: idCategoria('espiritualidade', 'oracoes'),
    midia: 'noite',
    pratica: 'oracao_noite',
    texto: [
      'Senhor, o dia terminou.',
      'Agradeço pelo que foi bom, mesmo o que passou quase sem eu perceber.',
      'Peço perdão pelo que não fiz bem e entrego o que ficou sem solução.',
      'Guarda o meu descanso e o de quem eu amo. Amém.',
    ],
  }),
  conteudo({
    id: 'cont-exame',
    titulo: 'Exame de consciência da noite',
    descricao: 'Um roteiro em cinco passos, sem pressa e sem cobrança.',
    categoriaId: idCategoria('espiritualidade', 'exame-de-consciencia'),
    tipoMidia: 'exercicio',
    pratica: 'exame_consciencia',
    texto: ['Procure um lugar tranquilo. Você pode parar quando quiser e continuar depois.', 'Não é preciso escrever nada. As perguntas servem para você conversar com Deus em silêncio.'],
    roteiro: [
      { titulo: 'Agradecer', texto: ['Pelo que você é grato hoje?', 'Pense em uma pessoa, um momento ou algo simples.'] },
      { titulo: 'Pedir luz', texto: ['Peça a Deus um olhar honesto e misericordioso sobre o seu dia.'] },
      { titulo: 'Rever o dia', texto: ['Percorra o dia com calma, do começo ao fim.', 'Onde você sentiu paz? Onde sentiu inquietação?'] },
      { titulo: 'Reconhecer', texto: ['Houve algo que você gostaria de ter feito de outro jeito?', 'Olhe para isso sem se condenar.'] },
      { titulo: 'Recomeçar', texto: ['Peça perdão pelo que for preciso e escolha um pequeno propósito para amanhã.'] },
    ],
  }),
  conteudo({
    id: 'cont-leitura-1',
    titulo: 'Ler devagar',
    descricao: 'Sobre a leitura feita com calma, que deixa espaço para Deus falar.',
    categoriaId: LEITURAS,
    texto: [
      'Nem toda leitura precisa ser rápida. Algumas pedem que a gente pare em uma frase e fique ali.',
      'Escolha um texto curto. Leia uma vez inteira. Depois leia de novo, mais devagar, e veja qual palavra chama sua atenção.',
      'Fique com essa palavra durante o dia. Ela pode ser companhia.',
    ],
  }),
  conteudo({ id: 'cont-esp-1', titulo: 'Fé nos dias comuns', descricao: 'A fé também mora na rotina: na fila, na cozinha, no trânsito.', categoriaId: idCategoria('espiritualidade', 'conteudos-espirituais'), midia: 'entardecer', autorId: 'autor-convidada' }),

  // Minha Mente
  conteudo({ id: 'cont-mente-autoestima-1', titulo: 'Olhar para si com mais gentileza', descricao: 'Como falar consigo mesmo com o respeito que você oferece aos outros.', categoriaId: idCategoria('mente', 'autoestima'), midia: 'entardecer' }),
  conteudo({
    id: 'cont-mente-ansiedade-1',
    titulo: 'Respirar antes de responder',
    descricao: 'Um exercício curto para momentos de tensão.',
    categoriaId: idCategoria('mente', 'ansiedade'),
    tipoMidia: 'exercicio',
    roteiro: [
      { titulo: 'Parar', texto: ['Perceba que você está tenso. Só perceber já ajuda.'] },
      { titulo: 'Respirar', texto: ['Inspire contando até quatro. Solte o ar contando até seis. Repita três vezes.'] },
      { titulo: 'Escolher', texto: ['Agora decida com mais calma o que dizer ou fazer.'] },
    ],
  }),
  conteudo({ id: 'cont-mente-ansiedade-2', titulo: 'Quando a mente acelera', descricao: 'Para as noites em que os pensamentos não param.', categoriaId: idCategoria('mente', 'ansiedade'), midia: 'noite' }),
  conteudo({
    id: 'cont-mente-limites-1',
    titulo: 'Dizer não sem culpa',
    descricao: 'Limites saudáveis também são uma forma de cuidado.',
    categoriaId: idCategoria('mente', 'limites-saudaveis'),
    texto: ['Dizer não a um pedido não é dizer não à pessoa.', 'Quando você respeita seus limites, o sim que você dá passa a ser verdadeiro.', 'Comece por situações pequenas e observe como se sente depois.'],
  }),
  conteudo({ id: 'cont-mente-relac-1', titulo: 'Conversas difíceis em família', descricao: 'Algumas atitudes que ajudam quando o assunto é delicado.', categoriaId: idCategoria('mente', 'relacionamentos'), midia: 'amanhecer', autorId: 'autor-convidada' }),
  conteudo({ id: 'cont-mente-solidao-1', titulo: 'Estar só não é estar abandonado', descricao: 'Sobre a diferença entre solidão e solitude.', categoriaId: idCategoria('mente', 'solidao'), midia: 'noite' }),
  conteudo({ id: 'cont-mente-recomecos-1', titulo: 'Recomeçar depois de uma perda', descricao: 'Recomeçar no seu ritmo, sem apagar o que foi vivido.', categoriaId: idCategoria('mente', 'recomecos'), texto: ['Toda perda muda alguma coisa por dentro.', 'Recomeçar não exige esquecer. Exige dar um passo de cada vez, com paciência.', 'Se a dor estiver muito pesada, procure também ajuda profissional.'] }),
  conteudo({ id: 'cont-fortemente-1', titulo: 'Fortemente: o que é força emocional', descricao: 'Primeira etapa do treinamento (estrutura demonstrativa).', categoriaId: idCategoria('mente', 'autoconhecimento'), midia: 'amanhecer', classificacaoTemporal: 'sequencial', planosAutorizados: [PLANO_ANUAL] }),
  conteudo({ id: 'cont-fortemente-2', titulo: 'Fortemente: reconhecer o que sinto', descricao: 'Segunda etapa do treinamento (estrutura demonstrativa).', categoriaId: idCategoria('mente', 'autoconhecimento'), midia: 'entardecer', classificacaoTemporal: 'sequencial', planosAutorizados: [PLANO_ANUAL] }),
  conteudo({ id: 'cont-fortemente-3', titulo: 'Fortemente: pequenos passos', descricao: 'Terceira etapa do treinamento (estrutura demonstrativa).', categoriaId: idCategoria('mente', 'autoconhecimento'), midia: 'noite', classificacaoTemporal: 'sequencial', planosAutorizados: [PLANO_ANUAL] }),

  // Preciso de uma Pausa
  conteudo({ id: 'cont-pausa-relac', titulo: 'Quando a convivência pesa', descricao: 'Um momento para respirar antes de voltar para perto de quem você ama.', categoriaId: idCategoria('pausa', 'relacionamentos'), midia: 'entardecer' }),
  conteudo({ id: 'cont-pausa-solidao', titulo: 'Companhia para um momento só', descricao: 'Para lembrar que você não está esquecido.', categoriaId: idCategoria('pausa', 'solidao'), midia: 'noite' }),
  conteudo({ id: 'cont-pausa-fe', titulo: 'Quando a fé parece pequena', descricao: 'Uma fé pequena ainda é fé.', categoriaId: idCategoria('pausa', 'fe'), midia: 'amanhecer' }),
  conteudo({ id: 'cont-pausa-ansiedade', titulo: 'Um minuto para respirar', descricao: 'Pausa curta para quando tudo parece urgente.', categoriaId: idCategoria('pausa', 'ansiedade'), midia: 'noite' }),
  conteudo({ id: 'cont-pausa-ansiedade-2', titulo: 'Desacelerar o pensamento', descricao: 'Para trazer a atenção de volta ao agora.', categoriaId: idCategoria('pausa', 'ansiedade'), midia: 'entardecer' }),
  conteudo({ id: 'cont-pausa-cansaco', titulo: 'Descansar sem culpa', descricao: 'Descansar também faz parte do cuidado.', categoriaId: idCategoria('pausa', 'cansaco'), midia: 'noite' }),
  conteudo({ id: 'cont-pausa-recomecos', titulo: 'Um passo de cada vez', descricao: 'Para quando recomeçar parece grande demais.', categoriaId: idCategoria('pausa', 'recomecos'), midia: 'amanhecer' }),
];

export const jornadas: Jornada[] = [
  {
    id: 'jor-retiro-quaresmal',
    tipo: 'retiro',
    modulo: 'espiritualidade',
    slug: 'retiro-quaresmal',
    titulo: 'Retiro Quaresmal',
    descricao: 'Um caminho de preparação para a Páscoa, com oração, reflexão e exame de consciência.',
    finalidade: 'Viver a Quaresma com mais silêncio e verdade.',
    autorId: 'autor-equipe',
    capaUrl: null,
    etapas: [
      { numero: 1, titulo: 'Começar com verdade', conteudoIds: ['cont-quaresma-1'] },
      { numero: 2, titulo: 'Rezar pela manhã', conteudoIds: ['cont-oracao-manha'] },
      { numero: 3, titulo: 'Olhar para o dia', conteudoIds: ['cont-exame'] },
    ],
    planosAutorizados: [],
    janela: JANELAS.quaresma2027,
    demonstrativo: true,
  },
  {
    id: 'jor-retiro-advento',
    tipo: 'retiro',
    modulo: 'espiritualidade',
    slug: 'retiro-de-advento',
    titulo: 'Retiro de Advento',
    descricao: 'Pequenas pausas para esperar o Natal com o coração atento.',
    finalidade: 'Preparar o coração para o Natal.',
    autorId: 'autor-equipe',
    capaUrl: null,
    etapas: [
      { numero: 1, titulo: 'Preparar', conteudoIds: ['cont-advento-1'] },
      { numero: 2, titulo: 'Esperar', conteudoIds: ['cont-advento-2'] },
      { numero: 3, titulo: 'Acender uma luz', conteudoIds: ['cont-advento-3'] },
    ],
    planosAutorizados: [],
    janela: JANELAS.advento2026,
    demonstrativo: true,
  },
  {
    id: 'jor-fortemente',
    tipo: 'treinamento',
    modulo: 'mente',
    slug: 'fortemente',
    titulo: 'Fortemente',
    descricao: 'Treinamento sobre força emocional. Estrutura demonstrativa: duração, aulas e planos ainda serão definidos.',
    finalidade: 'Reconhecer emoções e dar pequenos passos de cuidado.',
    autorId: 'autor-equipe',
    capaUrl: null,
    etapas: [
      { numero: 1, titulo: 'O que é força emocional', conteudoIds: ['cont-fortemente-1'] },
      { numero: 2, titulo: 'Reconhecer o que sinto', conteudoIds: ['cont-fortemente-2'] },
      { numero: 3, titulo: 'Pequenos passos', conteudoIds: ['cont-fortemente-3'] },
    ],
    planosAutorizados: [PLANO_ANUAL],
    janela: null,
    demonstrativo: true,
  },
];

/** Calendário editorial demonstrativo (RN-04, passo 3). */
export const calendarioEditorial: Array<{ data: DataCivil; espaco: 'audio_do_dia'; conteudoId: string }> = [{ data: '2026-12-13', espaco: 'audio_do_dia', conteudoId: 'cont-domingo' }];

/** Mensagens de acolhimento. Uma por dia, na ordem, cadastráveis no PROMPT 10. */
export const mensagensAcolhimento: string[] = [
  'Você não precisa resolver a vida inteira hoje.',
  'Comece pelo que está ao seu alcance. O resto pode esperar um pouco.',
  'Hoje também cabe uma pausa, mesmo curta.',
  'Cuidar de si é o que permite cuidar dos outros.',
  'Nem todo dia é leve. Ainda assim, há companhia no caminho.',
  'Respire com calma antes da próxima tarefa.',
  'O que foi possível ontem já foi suficiente.',
];

/**
 * Evangelho: só a estrutura. O texto bíblico depende de fonte e tradução autorizadas
 * (PD-032); nada é inventado. Há registros apenas para o período de homologação.
 */
function evangelho(data: DataCivil): EvangelhoDoDia {
  return {
    data,
    tempoLiturgico: data <= '2026-12-24' ? 'Tempo do Advento' : 'Tempo do Natal',
    referencia: null,
    texto: null,
    fonte: null,
    traducao: null,
    reflexao: {
      autorId: 'autor-equipe',
      texto: ['Antes de ler, faça um instante de silêncio.', 'Depois da leitura, pergunte: o que esta palavra diz para a minha vida hoje?'],
    },
    audioConteudoId: null,
    demonstrativo: true,
  };
}

export const evangelhos: EvangelhoDoDia[] = Array.from({ length: 33 }, (_, i) => {
  const dia = new Date(Date.UTC(2026, 10, 29 + i));
  return evangelho(dia.toISOString().slice(0, 10));
});

/** Histórico de distribuição já existente da assinante de demonstração (RN-04.2). */
export const distribuicoesSemente: Distribuicao[] = [
  ['2026-11-29', 'cont-advento-1', 'sazonal'],
  ['2026-11-30', 'cont-advento-2', 'sazonal'],
  ['2026-12-01', 'cont-advento-3', 'sazonal'],
  ['2026-12-02', 'cont-atemp-1', 'atemporal'],
  ['2026-12-03', 'cont-atemp-2', 'atemporal'],
  ['2026-12-04', 'cont-atemp-3', 'atemporal'],
  ['2026-12-05', 'cont-atemp-4', 'atemporal'],
].map(([data, conteudoId, regra]) => ({
  assinanteId: ASSINANTE_DEMO,
  data: data as string,
  espaco: 'audio_do_dia' as const,
  conteudoId: conteudoId as string,
  regra: regra as Distribuicao['regra'],
  criadaEm: `${data as string}T09:00:00.000Z`,
}));
