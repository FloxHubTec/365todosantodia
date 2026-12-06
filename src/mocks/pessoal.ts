/**
 * PROMPT 07: acervo editorial do Diário e do Planner, e registros pessoais fictícios da conta
 * de demonstração. Perguntas e modelos foram escritos pela equipe do aplicativo como exemplo:
 * nenhum é atribuído ao Padre Alex. Os registros pessoais são inventados, cotidianos e sem
 * conteúdo íntimo. Na Fase 2 o editorial vem do banco (gestão no PROMPT 10) e o pessoal, da
 * conta de cada pessoa.
 */
import type {
  CategoriaPergunta,
  Habito,
  Lembrete,
  Meta,
  ModeloPlanner,
  ObservacaoDia,
  PerguntaDiario,
  ProgramacaoPergunta,
  RegistroDiario,
  RegistroHumor,
  Tarefa,
  AtribuicaoPergunta,
} from '@/types';

/* ---------- Editorial ---------- */

export const categoriasPergunta: CategoriaPergunta[] = [
  { id: 'cat-perg-1', nome: 'Autoconhecimento' },
  { id: 'cat-perg-2', nome: 'Gratidão' },
  { id: 'cat-perg-3', nome: 'Fé e espiritualidade' },
  { id: 'cat-perg-4', nome: 'Relações' },
];

const pergunta = (p: Pick<PerguntaDiario, 'id' | 'texto' | 'categoriaId'> & Partial<PerguntaDiario>): PerguntaDiario => ({
  titulo: null,
  descricao: null,
  modo: 'atemporal',
  dataReferencia: null,
  janela: null,
  jornadaId: null,
  autorId: 'autor-equipe',
  statusEditorial: 'publicado',
  publicarEm: null,
  planosAutorizados: [],
  materiais: [],
  demonstrativo: true,
  ...p,
});

export const perguntasDiario: PerguntaDiario[] = [
  pergunta({ id: 'perg-1', texto: 'O que mais ocupou seus pensamentos hoje?', categoriaId: 'cat-perg-1', descricao: 'Escreva sem se preocupar com a forma. Ninguém além de você vai ler.' }),
  pergunta({ id: 'perg-2', texto: 'Pelo que você se sente grato neste momento?', categoriaId: 'cat-perg-2' }),
  pergunta({ id: 'perg-3', texto: 'Existe algo que você gostaria de deixar para trás?', categoriaId: 'cat-perg-1' }),
  pergunta({ id: 'perg-4', texto: 'O que trouxe tranquilidade ao seu dia?', categoriaId: 'cat-perg-1' }),
  pergunta({ id: 'perg-5', texto: 'Que conversa você gostaria de ter e ainda não teve?', categoriaId: 'cat-perg-4' }),
  pergunta({
    id: 'perg-advento',
    titulo: 'Advento',
    texto: 'O que você quer preparar no seu coração para o Natal?',
    categoriaId: 'cat-perg-3',
    modo: 'tematica',
    janela: { nome: 'Advento', inicio: '2026-11-29', fim: '2026-12-24' },
    materiais: ['cont-advento-1'],
  }),
  pergunta({ id: 'perg-natal', texto: 'O que o Natal deste ano trouxe de novo para você?', categoriaId: 'cat-perg-3', modo: 'data_especifica', dataReferencia: '2026-12-25' }),
  pergunta({ id: 'perg-semana', texto: 'Que pequena alegria você percebeu nesta semana?', categoriaId: 'cat-perg-2', modo: 'calendario' }),
  pergunta({ id: 'perg-gratidao-travessia', texto: 'O que esta travessia está mostrando sobre a sua vida?', categoriaId: 'cat-perg-2', modo: 'jornada', jornadaId: 'jor-travessia-gratidao' }),
  // Estados editoriais: nunca chegam ao assinante.
  pergunta({ id: 'perg-rascunho', texto: 'Pergunta em rascunho, ainda em revisão.', categoriaId: 'cat-perg-1', statusEditorial: 'rascunho' }),
  pergunta({ id: 'perg-programada', texto: 'O que você espera do ano que vai começar?', categoriaId: 'cat-perg-1', statusEditorial: 'programado', publicarEm: '2026-12-31T00:00:00-03:00' }),
];

/** Calendário editorial das perguntas (gerido no PROMPT 10). */
export const programacaoPerguntas: ProgramacaoPergunta[] = [{ data: '2026-12-13', perguntaId: 'perg-semana' }];

const modelo = (m: Pick<ModeloPlanner, 'id' | 'tipo' | 'titulo' | 'descricao' | 'itens'> & Partial<ModeloPlanner>): ModeloPlanner => ({
  categoriaMeta: null,
  statusEditorial: 'publicado',
  publicarEm: null,
  versao: 1,
  demonstrativo: true,
  ...m,
});

export const modelosPlanner: ModeloPlanner[] = [
  modelo({ id: 'mod-semana', tipo: 'semana', titulo: 'Organização da semana', descricao: 'Quatro passos simples para começar a semana com calma.', itens: ['Escolher as coisas mais importantes da semana', 'Reservar um momento de descanso', 'Marcar um encontro com alguém querido', 'Separar um tempo para oração'] }),
  modelo({ id: 'mod-mes', tipo: 'mes', titulo: 'Planejamento do mês', descricao: 'Um olhar para o mês inteiro, sem pressa.', itens: ['Anotar as datas importantes do mês', 'Conferir as contas do mês', 'Escolher uma coisa boa para fazer por mim'] }),
  modelo({ id: 'mod-reflexao', tipo: 'reflexao', titulo: 'Roteiro de reflexão da semana', descricao: 'Três perguntas para olhar a semana que passou.', itens: ['O que foi bom nesta semana?', 'O que foi difícil?', 'O que eu quero levar para a próxima semana?'] }),
  modelo({ id: 'mod-prioridades', tipo: 'checklist', titulo: 'Checklist de prioridades', descricao: 'Para decidir o que vem primeiro hoje.', itens: ['O que precisa ser feito hoje?', 'O que pode esperar até amanhã?', 'O que eu posso pedir ajuda para fazer?'] }),
  modelo({ id: 'mod-metas', tipo: 'metas', titulo: 'Definir uma meta com calma', descricao: 'Uma meta pequena, dividida em passos possíveis.', itens: ['Escrever o que eu quero alcançar', 'Pensar no primeiro passo', 'Escolher quando vou começar'], categoriaMeta: 'Desenvolvimento pessoal' }),
  modelo({ id: 'mod-habitos', tipo: 'habitos', titulo: 'Sugestões de hábitos', descricao: 'Ideias opcionais. Escolha só o que fizer sentido para você.', itens: ['Fazer uma oração', 'Ouvir uma reflexão', 'Ler', 'Caminhar', 'Escrever no diário', 'Reservar um momento de descanso', 'Organizar o dia'] }),
  modelo({ id: 'mod-rascunho', tipo: 'checklist', titulo: 'Modelo em revisão', descricao: 'Ainda não publicado.', itens: ['Item'], statusEditorial: 'rascunho' }),
];

/** Categorias de metas oferecidas. A pessoa também pode escrever a sua. */
export const categoriasMeta: string[] = ['Espiritualidade', 'Família', 'Relacionamentos', 'Saúde e bem-estar', 'Desenvolvimento pessoal', 'Organização', 'Estudos', 'Vida profissional', 'Finanças pessoais', 'Outras'];

/* ---------- Registros pessoais fictícios da conta de demonstração ---------- */

const em = (data: string, hora = '20:00') => new Date(`${data}T${hora}:00-03:00`).toISOString();

export interface SementePessoal {
  registros: RegistroDiario[];
  humores: RegistroHumor[];
  atribuicoes: AtribuicaoPergunta[];
  tarefas: Tarefa[];
  metas: Meta[];
  habitos: Habito[];
  lembretes: Lembrete[];
  observacoes: ObservacaoDia[];
}

const registro = (r: Pick<RegistroDiario, 'id' | 'tipo' | 'texto' | 'data'> & Partial<RegistroDiario>): RegistroDiario => ({
  titulo: null,
  pergunta: null,
  vinculo: null,
  criadoEm: em(r.data),
  atualizadoEm: em(r.data),
  ...r,
});

const tarefa = (t: Pick<Tarefa, 'id' | 'titulo' | 'data'> & Partial<Tarefa>): Tarefa => ({
  tipo: 'tarefa',
  descricao: null,
  horario: null,
  prioridade: false,
  ordem: 0,
  categoria: null,
  status: 'pendente',
  recorrencia: 'nenhuma',
  ocorrenciasConcluidas: {},
  dataOriginal: null,
  origem: null,
  criadaEm: em('2026-12-01', '08:00'),
  atualizadaEm: em('2026-12-01', '08:00'),
  concluidaEm: null,
  ...t,
});

export const sementeDemonstracao: SementePessoal = {
  registros: [
    registro({ id: 'reg-demo-1', tipo: 'pergunta', data: '2026-12-05', pergunta: { id: 'perg-4', texto: 'O que trouxe tranquilidade ao seu dia?' }, texto: 'Hoje a tranquilidade veio de uma caminhada curta no fim da tarde.' }),
    registro({ id: 'reg-demo-2', tipo: 'livre', data: '2026-12-05', titulo: 'Planos para o domingo', texto: 'Quero visitar minha irmã e levar aquele bolo de fubá.', criadoEm: em('2026-12-05', '21:10'), atualizadoEm: em('2026-12-05', '21:10') }),
    registro({ id: 'reg-demo-3', tipo: 'gratidao', data: '2026-12-04', texto: 'Pela conversa boa com a vizinha no portão.' }),
    registro({ id: 'reg-demo-4', tipo: 'livre', data: '2026-11-28', titulo: 'Um dia comprido', texto: 'O dia foi cheio, mas consegui descansar à noite.' }),
    registro({ id: 'reg-demo-5', tipo: 'gratidao', data: '2026-11-30', texto: 'Pelo almoço em família.' }),
  ],
  humores: (
    [
      ['2026-11-28', 'regular'],
      ['2026-11-30', 'bem'],
      ['2026-12-01', 'bem'],
      ['2026-12-02', 'muito_bem'],
      ['2026-12-03', 'triste'],
      ['2026-12-04', 'bem'],
      ['2026-12-05', 'regular'],
    ] as const
  ).map(([data, humor]) => ({ data, humor, registradoEm: em(data, '21:00') })),
  atribuicoes: [{ data: '2026-12-05', perguntaId: 'perg-4', texto: 'O que trouxe tranquilidade ao seu dia?', regra: 'atemporal', atribuidaEm: em('2026-12-05', '07:00') }],
  tarefas: [
    tarefa({ id: 'tar-demo-1', titulo: 'Ligar para a minha irmã', data: '2026-12-06', prioridade: true, ordem: 1 }),
    tarefa({ id: 'tar-demo-2', titulo: 'Separar a roupa da semana', data: '2026-12-06', ordem: 2 }),
    tarefa({ id: 'tar-demo-3', tipo: 'compromisso', titulo: 'Missa com a família', data: '2026-12-06', horario: '10:00', ordem: 3 }),
    tarefa({ id: 'tar-demo-4', tipo: 'compromisso', titulo: 'Consulta no posto de saúde', data: '2026-12-08', horario: '09:30' }),
    tarefa({ id: 'tar-demo-5', titulo: 'Pagar a conta de luz', data: '2026-12-04', status: 'concluida', concluidaEm: em('2026-12-04', '11:00') }),
    tarefa({ id: 'tar-demo-6', titulo: 'Regar as plantas', data: '2026-12-01', recorrencia: 'diaria', ocorrenciasConcluidas: { '2026-12-01': em('2026-12-01', '08:30'), '2026-12-02': em('2026-12-02', '08:30'), '2026-12-04': em('2026-12-04', '08:30') } }),
    tarefa({ id: 'tar-demo-7', titulo: 'Arrumar o armário', data: '2026-12-07', status: 'reprogramada', dataOriginal: '2026-12-03' }),
  ],
  metas: [
    {
      id: 'meta-demo-1',
      titulo: 'Ler um livro por mês',
      descricao: 'Voltar a ter o hábito da leitura.',
      categoria: 'Desenvolvimento pessoal',
      inicio: '2026-12-01',
      prazo: '2026-12-31',
      acompanhamento: 'etapas',
      etapas: [
        { id: 'etp-1', titulo: 'Escolher o livro', concluidaEm: em('2026-12-01') },
        { id: 'etp-2', titulo: 'Ler as primeiras 50 páginas', concluidaEm: null },
        { id: 'etp-3', titulo: 'Terminar a leitura', concluidaEm: null },
      ],
      progressoManual: 0,
      status: 'ativa',
      origem: null,
      criadaEm: em('2026-12-01'),
      atualizadaEm: em('2026-12-01'),
      concluidaEm: null,
    },
    { id: 'meta-demo-2', titulo: 'Caminhar com mais frequência', descricao: null, categoria: 'Saúde e bem-estar', inicio: '2026-11-15', prazo: null, acompanhamento: 'manual', etapas: [], progressoManual: 40, status: 'ativa', origem: null, criadaEm: em('2026-11-15'), atualizadaEm: em('2026-12-04'), concluidaEm: null },
    {
      id: 'meta-demo-3',
      titulo: 'Organizar as fotos da família',
      descricao: null,
      categoria: 'Família',
      inicio: '2026-11-01',
      prazo: null,
      acompanhamento: 'etapas',
      etapas: [
        { id: 'etp-4', titulo: 'Juntar as fotos impressas', concluidaEm: em('2026-11-05') },
        { id: 'etp-5', titulo: 'Separar por ano', concluidaEm: null },
      ],
      progressoManual: 0,
      status: 'pausada',
      origem: null,
      criadaEm: em('2026-11-01'),
      atualizadaEm: em('2026-11-20'),
      concluidaEm: null,
    },
  ],
  habitos: [
    { id: 'hab-demo-1', titulo: 'Fazer uma oração', descricao: null, frequencia: 'diaria', diasSemana: [], vezesPorSemana: 0, horario: '07:00', inicio: '2026-11-25', status: 'ativo', registros: ['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05'], pausas: [], criadoEm: em('2026-11-25'), atualizadoEm: em('2026-12-05') },
    { id: 'hab-demo-2', titulo: 'Caminhar', descricao: 'Uma volta no quarteirão já vale.', frequencia: 'dias', diasSemana: [1, 3, 5], vezesPorSemana: 0, horario: null, inicio: '2026-11-25', status: 'ativo', registros: ['2026-12-02', '2026-12-04'], pausas: [], criadoEm: em('2026-11-25'), atualizadoEm: em('2026-12-04') },
    { id: 'hab-demo-3', titulo: 'Ler', descricao: null, frequencia: 'semanal', diasSemana: [], vezesPorSemana: 3, horario: null, inicio: '2026-11-25', status: 'ativo', registros: ['2026-11-30', '2026-12-03'], pausas: [], criadoEm: em('2026-11-25'), atualizadoEm: em('2026-12-03') },
  ],
  lembretes: [
    { id: 'lem-demo-1', titulo: 'Oração da noite', tipo: 'oracao', data: '2026-12-01', horario: '21:00', recorrencia: 'diaria', ativo: true, criadoEm: em('2026-12-01'), atualizadoEm: em('2026-12-01') },
    { id: 'lem-demo-2', titulo: 'Consulta no posto de saúde', tipo: 'compromisso', data: '2026-12-08', horario: '08:30', recorrencia: 'nenhuma', ativo: true, criadoEm: em('2026-12-01'), atualizadoEm: em('2026-12-01') },
    { id: 'lem-demo-3', titulo: 'Beber água', tipo: 'pessoal', data: '2026-12-01', horario: '15:00', recorrencia: 'diaria', ativo: false, criadoEm: em('2026-12-01'), atualizadoEm: em('2026-12-01') },
  ],
  observacoes: [{ id: '2026-12-05', texto: 'Dia tranquilo.', atualizadoEm: em('2026-12-05') }],
};
