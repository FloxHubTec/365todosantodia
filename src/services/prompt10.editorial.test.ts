/**
 * PROMPT 10 · Gestão editorial sobre a base compartilhada. Os cenários da diretriz de gestão
 * integral: o que a equipe cadastra e publica aparece no aplicativo pelas mesmas leituras,
 * com permissões verificadas nas ações e sem acesso a registros íntimos.
 */
import { IDBFactory } from 'fake-indexeddb';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { repositoriosMock as repo } from '@/adapters/mock/index';
import { confirmarPrevia, simularPedidoDePrevia } from '@/adapters/previa';
import { administradores, funcoes, IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import type { Categoria, Conteudo } from '@/types';
import { ErroEditorial } from '@/types/erros';
import { somarDias } from '@/utils/datas';
import { calcularIndicadores, calcularNecessidades, faltasDoConteudo, situacaoEditorial } from '@/utils/editorial';
import { dataCivil } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';
import {
  cadastrarMidia,
  conteudoEmBranco,
  excluirItem,
  executarAcao,
  exportarConteudos,
  exportarPendencias,
  jornadaEmBranco,
  moverCategoria,
  novaEtapa,
  obterBaseEditorial,
  obterHistorico,
  perguntaEmBranco,
  programarAudioDoDia,
  programarPergunta,
  removerMidia,
  salvarCategoria,
  salvarConteudo,
  salvarEvangelho,
  salvarJornada,
  salvarPergunta,
  substituirArquivo,
} from './editorial';
import type { Operador } from './gestao';

const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: administradores.find((a) => a.id === IDS.administradorDemo) ?? null, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};
const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const MARIA = IDS.assinanteDemo;
const HOJE = dataCivil();
const semPermissao = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ motivo: 'sem_permissao' });

const bytes = (...inicio: number[]) => new Uint8Array([...inicio, ...new Array<number>(64).fill(0)]).buffer;
const MP3 = { nome: 'oracao-da-tarde.mp3', tipo: 'audio/mpeg', tamanhoBytes: 2048, conteudo: bytes(0x49, 0x44, 0x33, 3) };
const dadosMidia = { nome: 'Oração da tarde', origem: 'Gravação da equipe', direitos: 'Próprio', autor: 'Equipe editorial 365', permiteDownload: true, duracaoSegundos: 90, paginas: null };
const categoria = async (modulo: string, slug: string) => (await obterBaseEditorial(MASTER)).categorias.find((c) => c.modulo === modulo && c.slug === slug)?.id ?? '';
const dadosBasicos = async (modulo: string, slug: string): Promise<Partial<Conteudo>> => ({ titulo: 'Oração da tarde', descricao: 'Uma pausa curta para rezar no meio do dia.', autorId: 'autor-equipe', categoriaId: await categoria(modulo, slug) });

let criarUrl: typeof URL.createObjectURL | undefined;
beforeAll(() => {
  criarUrl = URL.createObjectURL;
  URL.createObjectURL = () => 'blob:teste';
});
afterAll(() => {
  if (criarUrl) URL.createObjectURL = criarUrl;
});
beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
});

describe('cenários da diretriz de gestão integral', () => {
  it('Master cadastra um áudio, publica, e ele aparece na área do aplicativo', async () => {
    const midia = await cadastrarMidia(MASTER, 'audio', MP3, dadosMidia);
    const rascunho = conteudoEmBranco('audio', { ...(await dadosBasicos('espiritualidade', 'oracoes')), midiaId: midia.id }, HOJE);
    const { conteudo, faltas } = await salvarConteudo(MASTER, rascunho);
    expect(faltas).toEqual([]);
    expect(conteudo.statusEditorial).toBe('rascunho');
    expect((await repo.conteudos.listar({ modulo: 'espiritualidade' })).some((c) => c.id === conteudo.id)).toBe(false);

    await executarAcao(MASTER, 'conteudo', conteudo.id, 'publicar');
    const noApp = await repo.conteudos.obter(conteudo.id);
    expect(noApp).toMatchObject({ titulo: 'Oração da tarde', arquivoUrl: 'blob:teste', formato: 'audio/mpeg', tamanhoBytes: 2048 });
    expect((await repo.conteudos.listar({ modulo: 'espiritualidade' })).some((c) => c.id === conteudo.id)).toBe(true);
    const historico = await obterHistorico(MASTER, 'conteudo', conteudo.id);
    expect(historico.alteracoes.map((a) => a.acao)).toEqual(['publicar', 'criar']);
    expect(historico.alteracoes[0]?.autor.nome).toBe('Operação FloxHub');
  });

  it('Administração 365 cadastra um vídeo; publicar o próprio rascunho exige aprovação', async () => {
    const rascunho = conteudoEmBranco('video', {
      ...(await dadosBasicos('escola', 'fe-no-cotidiano')),
      titulo: 'Conversa sobre a fé no trabalho',
      midiaId: 'midia-video-escola',
      legendas: [{ idioma: 'pt-BR', rotulo: 'Português', midiaId: 'midia-legenda-escola', url: '/midias-demo/video-escola-demo.vtt' }],
      bibliotecas: ['videos'],
    }, HOJE);
    const { conteudo } = await salvarConteudo(CARLA, rascunho);
    expect(conteudo.statusEditorial).toBe('rascunho');
    await semPermissao(executarAcao(CARLA, 'conteudo', conteudo.id, 'publicar'));
    await executarAcao(MASTER, 'conteudo', conteudo.id, 'aprovar');
    await executarAcao(CARLA, 'conteudo', conteudo.id, 'publicar');
    expect((await repo.conteudos.listar({ biblioteca: 'videos' })).some((c) => c.id === conteudo.id)).toBe(true);
  });

  it('Master cadastra um e-book e ele aparece na biblioteca de e-books', async () => {
    const { conteudo } = await salvarConteudo(MASTER, conteudoEmBranco('pdf', { ...(await dadosBasicos('espiritualidade', 'conteudos-espirituais')), titulo: 'Guia de oração em família', midiaId: 'midia-ebook-oracao', bibliotecas: ['ebooks'] }, HOJE));
    await executarAcao(MASTER, 'conteudo', conteudo.id, 'publicar');
    expect((await repo.conteudos.listar({ biblioteca: 'ebooks' })).map((c) => c.id)).toContain(conteudo.id);
  });

  it('Administração cria uma série com aulas; aprovada e publicada, as aulas aparecem na série', async () => {
    const base = await obterBaseEditorial(CARLA);
    const video = base.conteudos.find((c) => c.tipoMidia === 'video');
    const serie = jornadaEmBranco('serie', 'escola');
    const etapas = [novaEtapa(1), novaEtapa(2)].map((e, i) => ({ ...e, titulo: `Aula ${i + 1}: começar com calma`, conteudoIds: video ? [video.id] : [], texto: ['Um texto curto da aula.'] }));
    const { jornada, faltas } = await salvarJornada(CARLA, { ...serie, titulo: 'Recomeçar com calma', descricao: 'Série curta sobre recomeços.', finalidade: 'Ajudar a dar o primeiro passo depois de uma perda.', autorId: 'autor-equipe', etapas });
    expect(faltas).toEqual([]);
    expect(jornada.etapas.map((e) => e.numero)).toEqual([1, 2]);
    await executarAcao(MASTER, 'jornada', jornada.id, 'aprovar');
    await executarAcao(CARLA, 'jornada', jornada.id, 'publicar');
    const noApp = await repo.conteudos.obterJornada(jornada.slug);
    expect(noApp?.etapas).toHaveLength(2);
    expect(await repo.conteudos.obterEtapa(jornada.etapas[1]?.id ?? '')).toMatchObject({ etapa: { titulo: 'Aula 2: começar com calma' } });
  });

  it('Administração programa uma pergunta e ela é a pergunta do diário naquele dia', async () => {
    const dia = somarDias(HOJE, 3);
    const { pergunta } = await salvarPergunta(MASTER, { ...perguntaEmBranco(), texto: 'O que você quer agradecer hoje?', categoriaId: 'cat-perg-2', modo: 'calendario' });
    await executarAcao(MASTER, 'pergunta', pergunta.id, 'publicar');
    await programarPergunta(CARLA, dia, pergunta.id);
    expect(await repo.diario.obterPerguntaDoDia(MARIA, dia, { jornadasAtivas: [], planoId: null })).toMatchObject({ perguntaId: pergunta.id, texto: 'O que você quer agradecer hoje?' });
  });

  it('publicação futura não aparece antes da hora; despublicar tira do aplicativo', async () => {
    const { conteudo } = await salvarConteudo(MASTER, conteudoEmBranco('texto', { ...(await dadosBasicos('mente', 'recomecos')), texto: ['Primeiro parágrafo.'] }, HOJE));
    await executarAcao(MASTER, 'conteudo', conteudo.id, 'programar', { quando: new Date(Date.now() + 3_600_000).toISOString() });
    expect(await repo.conteudos.obter(conteudo.id)).toBeNull();
    expect(await repo.conteudos.obter(conteudo.id, { incluirNaoPublicados: true })).not.toBeNull();
    await expect(executarAcao(MASTER, 'conteudo', conteudo.id, 'programar', { quando: new Date(Date.now() - 60_000).toISOString() })).rejects.toBeInstanceOf(ErroEditorial);

    await executarAcao(MASTER, 'conteudo', conteudo.id, 'publicar');
    expect(await repo.conteudos.obter(conteudo.id)).not.toBeNull();
    await executarAcao(CARLA, 'conteudo', conteudo.id, 'despublicar');
    expect(await repo.conteudos.obter(conteudo.id)).toBeNull();
    expect((await repo.conteudos.listar({ modulo: 'mente' })).some((c) => c.id === conteudo.id)).toBe(false);
  });

  it('não publica sem as informações essenciais e não deixa um item no ar ficar incompleto', async () => {
    const { conteudo, faltas } = await salvarConteudo(MASTER, conteudoEmBranco('audio', { titulo: 'Só o título' }, HOJE));
    expect(conteudo.statusEditorial).toBe('incompleto');
    expect(faltas.map((f) => f.campo)).toEqual(expect.arrayContaining(['descricao', 'autorId', 'categoriaId', 'midiaId']));
    await expect(executarAcao(MASTER, 'conteudo', conteudo.id, 'publicar')).rejects.toMatchObject({ faltas: expect.arrayContaining([expect.objectContaining({ campo: 'midiaId' })]) });

    const publicado = (await obterBaseEditorial(MASTER)).conteudos.find((c) => c.statusEditorial === 'publicado' && c.tipoMidia === 'audio') as Conteudo;
    await expect(salvarConteudo(MASTER, { ...publicado, midiaId: null })).rejects.toBeInstanceOf(ErroEditorial);
  });

  it('sanitiza o texto: marcação e código não entram na base', async () => {
    const { conteudo } = await salvarConteudo(MASTER, conteudoEmBranco('texto', { ...(await dadosBasicos('mente', 'culpa')), titulo: 'Perdoar <script>alert(1)</script>a si', texto: ['<b>Primeiro</b> parágrafo\u0007'] }, HOJE));
    expect(conteudo.titulo).toBe('Perdoar alert(1)a si');
    expect(conteudo.texto).toEqual(['Primeiro parágrafo']);
  });
});

describe('biblioteca de mídias', () => {
  it('recusa formato errado, conteúdo disfarçado e SVG', async () => {
    await expect(cadastrarMidia(MASTER, 'audio', { ...MP3, conteudo: bytes(0x25, 0x50, 0x44, 0x46, 0x2d) }, dadosMidia)).rejects.toThrow(/não corresponde/);
    await expect(cadastrarMidia(MASTER, 'imagem', { nome: 'capa.svg', tipo: 'image/svg+xml', tamanhoBytes: 100, conteudo: bytes(0x3c) }, dadosMidia)).rejects.toThrow(/Formato não aceito/);
    await expect(cadastrarMidia(MASTER, 'pdf', { nome: 'grande.pdf', tipo: 'application/pdf', tamanhoBytes: 31 * 1024 * 1024, conteudo: bytes(0x25, 0x50, 0x44, 0x46, 0x2d) }, dadosMidia)).rejects.toThrow(/maior que o permitido/);
    await expect(cadastrarMidia(MASTER, 'audio', MP3, { ...dadosMidia, direitos: '' })).rejects.toThrow(/direitos/);
  });

  it('a mesma mídia serve a vários conteúdos; mídia em uso não é removida e mostra onde está', async () => {
    const midia = await cadastrarMidia(MASTER, 'audio', MP3, dadosMidia);
    for (const slug of ['oracoes', 'conteudos-espirituais']) await salvarConteudo(MASTER, conteudoEmBranco('audio', { ...(await dadosBasicos('espiritualidade', slug)), midiaId: midia.id }, HOJE));
    expect((await obterBaseEditorial(MASTER)).midias.filter((m) => m.id === midia.id)).toHaveLength(1);
    await expect(removerMidia(MASTER, midia.id)).rejects.toThrow(/usada em 2 conteúdos ativos: Oração da tarde; Oração da tarde/);
    await semPermissao(removerMidia(CARLA, midia.id));
  });

  it('trocar o arquivo mantém a identidade, guarda a versão anterior e a distribuição registra a versão entregue', async () => {
    const midia = await cadastrarMidia(MASTER, 'audio', MP3, dadosMidia);
    const nova = await substituirArquivo(MASTER, midia.id, { ...MP3, tamanhoBytes: 4096 }, 'Áudio regravado com menos ruído');
    expect(nova).toMatchObject({ id: midia.id, versao: 2, tamanhoBytes: 4096 });
    expect((await obterHistorico(MASTER, 'midia', midia.id)).versoes[0]).toMatchObject({ versao: 1, dados: { tamanhoBytes: 2048 } });
    const d = await repo.distribuicao.obterAudioDoDia(MARIA, somarDias(HOJE, 1));
    if (d.conteudoId) expect(d.midiaVersao).toBeTypeOf('number');
  });
});

describe('permissões, categorias e calendário', () => {
  it('quem não tem permissão é bloqueado nas ações, não só no menu', async () => {
    const qualquer = (await obterBaseEditorial(MASTER)).conteudos[0] as Conteudo;
    await semPermissao(executarAcao(CARLA, 'conteudo', qualquer.id, 'arquivar'));
    await semPermissao(salvarCategoria(CARLA, { ...((await obterBaseEditorial(MASTER)).categorias[0] as Categoria), nome: 'Outro nome' }));
    await semPermissao(excluirItem(CARLA, 'conteudo', qualquer.id));
    await semPermissao(obterBaseEditorial(null));
    await semPermissao(salvarEvangelho(CARLA, { data: HOJE, tempoLiturgico: null, referencia: 'Lc 1,26-38', texto: null, fonte: null, traducao: null, reflexao: null, audioConteudoId: null, autorId: null, demonstrativo: true }));
  });

  it('reordenar categorias muda a ordem no aplicativo', async () => {
    const antes = await repo.categorias.listar('pausa');
    await moverCategoria(MASTER, antes[1]?.id ?? '', -1);
    const depois = await repo.categorias.listar('pausa');
    expect(depois.slice(0, 2).map((c) => c.id)).toEqual([antes[1]?.id, antes[0]?.id]);
  });

  it('o Evangelho não aceita áudio atemporal e o áudio do dia só aceita item publicado na data', async () => {
    const atemporal = (await obterBaseEditorial(MASTER)).conteudos.find((c) => c.tipoMidia === 'audio' && c.classificacaoTemporal === 'atemporal') as Conteudo;
    await expect(salvarEvangelho(MASTER, { data: HOJE, tempoLiturgico: 'Advento', referencia: 'Mt 3,1-12', texto: null, fonte: null, traducao: null, reflexao: null, audioConteudoId: atemporal.id, autorId: null, demonstrativo: true })).rejects.toMatchObject({ faltas: [expect.objectContaining({ campo: 'audioConteudoId' })] });
    const { conteudo } = await salvarConteudo(MASTER, conteudoEmBranco('audio', { ...(await dadosBasicos('espiritualidade', 'oracoes')), midiaId: 'midia-noite', espacos: ['audio_do_dia'] }, HOJE));
    await expect(programarAudioDoDia(MASTER, somarDias(HOJE, 2), conteudo.id)).rejects.toThrow(/não estará publicado/);
    await executarAcao(MASTER, 'conteudo', conteudo.id, 'publicar');
    await programarAudioDoDia(MASTER, somarDias(HOJE, 2), conteudo.id);
    expect((await obterBaseEditorial(MASTER)).calendarioAudio).toContainEqual({ data: somarDias(HOJE, 2), espaco: 'audio_do_dia', conteudoId: conteudo.id });
  });

  it('excluir só o que nunca foi ao ar; o que foi publicado se arquiva', async () => {
    const { conteudo } = await salvarConteudo(MASTER, conteudoEmBranco('texto', { titulo: 'Rascunho descartável' }, HOJE));
    await excluirItem(MASTER, 'conteudo', conteudo.id);
    expect((await obterBaseEditorial(MASTER)).conteudos.some((c) => c.id === conteudo.id)).toBe(false);
    const publicado = (await obterBaseEditorial(MASTER)).conteudos.find((c) => c.statusEditorial === 'publicado') as Conteudo;
    const gestao = { ...MASTER, perfil: 'administrador' as const };
    await expect(excluirItem(gestao, 'conteudo', publicado.id)).rejects.toThrow(/arquive/);
  });

  it('o ADM Master apaga conteúdo publicado que não está em uso', async () => {
    const { conteudo } = await salvarConteudo(MASTER, conteudoEmBranco('audio', { ...(await dadosBasicos('espiritualidade', 'oracoes')), midiaId: 'midia-noite' }, HOJE));
    await executarAcao(MASTER, 'conteudo', conteudo.id, 'publicar');
    await excluirItem(MASTER, 'conteudo', conteudo.id);
    expect((await obterBaseEditorial(MASTER)).conteudos.some((c) => c.id === conteudo.id)).toBe(false);
  });
});

describe('indicadores e necessidades vêm da base', () => {
  it('cada contagem corresponde aos registros', async () => {
    const base = await obterBaseEditorial(MASTER);
    const ind = calcularIndicadores(base);
    expect(ind.cadastrados).toBe(base.conteudos.length);
    expect(ind.porStatus.publicado).toBe(base.conteudos.filter((c) => situacaoEditorial(c) === 'publicado').length);
    expect(ind.incompletos).toBe(base.conteudos.filter((c) => c.statusEditorial !== 'arquivado' && faltasDoConteudo(c, base).length > 0).length);
    expect(Object.values(ind.porStatus).reduce((a, b) => a + b, 0)).toBe(ind.cadastrados);
  });

  it('datas sem Evangelho viram pendências que abrem o registro da data', async () => {
    const base = await obterBaseEditorial(MASTER);
    const ultimo = base.evangelhos.at(-1)?.data ?? HOJE;
    const agora = new Date(`${somarDias(ultimo, -2)}T12:00:00-03:00`);
    const lista = calcularNecessidades(base, agora).filter((n) => n.tipo === 'sem_evangelho');
    expect(lista[0]).toMatchObject({ titulo: `Sem Evangelho em ${formatarDataCivil(somarDias(ultimo, 1))}`, destino: `/admin/evangelho?data=${somarDias(ultimo, 1)}` });
  });
});

describe('privacidade', () => {
  it('a base editorial não contém diário nem registros emocionais', async () => {
    await repo.diario.registros.salvar(MARIA, { id: 'reg-privado', tipo: 'livre', data: HOJE, titulo: null, texto: 'Texto íntimo que não pode vazar', humor: null, perguntaId: null, perguntaTexto: null, vinculo: null, favorito: false, criadoEm: new Date().toISOString(), atualizadoEm: new Date().toISOString() } as never);
    await repo.uso.salvarHumor(MARIA, { data: HOJE, humor: 'triste', registradoEm: new Date().toISOString() } as never);
    const base = JSON.stringify(await obterBaseEditorial(MASTER));
    expect(base).not.toContain('Texto íntimo que não pode vazar');
    expect(base).not.toContain(MARIA);
  });
});

describe('indicador e lista usam o mesmo critério', () => {
  it('cada número da central é o total da lista que ele abre', async () => {
    const { filtrarConteudos } = await import('@/utils/editorial');
    const base = await obterBaseEditorial(MASTER);
    const ind = calcularIndicadores(base);
    expect(filtrarConteudos(base, { status: 'publicado' })).toHaveLength(ind.porStatus.publicado);
    expect(filtrarConteudos(base, { filtro: 'incompletos' })).toHaveLength(ind.incompletos);
    expect(filtrarConteudos(base, { tipo: 'audio', disponivel: true })).toHaveLength(ind.audios);
    expect(filtrarConteudos(base, { tipo: 'video', disponivel: true })).toHaveLength(ind.videos);
    expect(filtrarConteudos(base, { tipo: 'ebook', disponivel: true })).toHaveLength(ind.ebooks);
    expect(filtrarConteudos(base, { filtro: 'materiais', disponivel: true })).toHaveLength(ind.materiais);
  });
});

describe('exportação editorial (seção 22)', () => {
  it('a Carla não exporta; o Master exporta a lista filtrada, só com dados editoriais, e fica registrado', async () => {
    await semPermissao(exportarConteudos(CARLA, {}, ['titulo'], 'nenhum'));
    await semPermissao(exportarPendencias(CARLA, { tipo: null, area: null }, ['tipo'], 'nenhum'));
    const { filtrarConteudos } = await import('@/utils/editorial');
    const criterios = { status: 'publicado' as const, tipo: 'audio' as const };
    const esperados = filtrarConteudos(await obterBaseEditorial(MASTER), criterios);
    expect(esperados.length).toBeGreaterThan(0);

    const csv = await exportarConteudos(MASTER, criterios, ['titulo', 'situacao'], 'situação publicado, tipo áudio');
    expect(csv.quantidade).toBe(esperados.length);
    const linhas = csv.conteudo.trimEnd().split('\r\n');
    expect(linhas).toHaveLength(esperados.length + 1);
    // Só as colunas escolhidas; a exportação não tem coluna de assinante.
    expect(linhas[0]).toBe('\uFEFF"Título";"Situação"');
    expect(csv.nome).toMatch(/^conteudos-365-\d{4}-\d{2}-\d{2}\.csv$/);
    const [registro] = await repo.administracao.listarOperacoes();
    expect(registro).toMatchObject({ modulo: 'conteudos', acao: 'exportar', alvo: { tipo: 'exportacao' }, autor: { perfil: 'master' } });
    expect(registro?.detalhe).toContain(`${esperados.length} registros`);
  });

  it('pendências exportadas são as da tela, com o filtro; sem coluna ou sem resultado não gera arquivo', async () => {
    const todas = calcularNecessidades(await obterBaseEditorial(MASTER));
    const tipo = todas[0]?.tipo ?? null;
    expect(tipo).not.toBeNull();
    const esperadas = todas.filter((n) => n.tipo === tipo);
    const csv = await exportarPendencias(MASTER, { tipo, area: null }, ['gravidade', 'tipo'], 'um tipo');
    expect(csv.quantidade).toBe(esperadas.length);
    expect(csv.conteudo.trimEnd().split('\r\n')).toHaveLength(esperadas.length + 1);
    const [registro] = await repo.administracao.listarOperacoes();
    expect(registro).toMatchObject({ modulo: 'editorial', acao: 'exportar' });

    await expect(exportarConteudos(MASTER, {}, [], 'nenhum')).rejects.toMatchObject({ motivo: 'dados_invalidos' });
    await expect(exportarConteudos(MASTER, { termo: 'termo-que-nao-existe-na-base' }, ['titulo'], 'busca')).rejects.toMatchObject({ motivo: 'dados_invalidos' });
  });
});

describe('pré-visualização', () => {
  afterEach(() => simularPedidoDePrevia(null));

  it('só a equipe entra; mostra o rascunho e não grava uso', async () => {
    const { conteudo } = await salvarConteudo(MASTER, conteudoEmBranco('texto', { ...(await dadosBasicos('espiritualidade', 'oracoes')), titulo: 'Rascunho para conferir' }, HOJE));
    expect(await repositorios.conteudos.obter(conteudo.id)).toBeNull();

    simularPedidoDePrevia({ planoId: null, textoAmpliado: true });
    expect(confirmarPrevia('assinante')).toBeNull();
    expect(await repositorios.conteudos.obter(conteudo.id)).toBeNull();

    expect(confirmarPrevia('administrador')).toEqual({ planoId: null, textoAmpliado: true });
    expect((await repositorios.conteudos.obter(conteudo.id))?.titulo).toBe('Rascunho para conferir');
    await repositorios.uso.definirFavorito(MARIA, conteudo.id, true);
    const antes = (await repo.distribuicao.listarHistorico(MARIA)).length;
    await repositorios.distribuicao.obterAudioDoDia(MARIA, somarDias(HOJE, 40));

    simularPedidoDePrevia(null);
    expect(await repo.uso.listarFavoritos(MARIA)).not.toContain(conteudo.id);
    expect(await repo.distribuicao.listarHistorico(MARIA)).toHaveLength(antes);
  });
});
