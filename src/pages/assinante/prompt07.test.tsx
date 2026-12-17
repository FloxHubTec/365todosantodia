import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diagnosticoMock, usoMock } from '@/adapters/mock/conteudos';
import { diarioMock, plannerMock } from '@/adapters/mock/pessoal';
import { ProvedorModoSuporte, TextoPrivado } from '@/features/privacidade/ModoSuporte';
import { IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { ConexaoContexto, renderizarApp } from '@/tests/auxiliares';

const arquivos = vi.hoisted(() => [] as Array<{ nome: string; conteudo: string }>);
vi.mock('@/utils/arquivo', () => ({ salvarNoAparelho: (nome: string, conteudo: string) => void arquivos.push({ nome, conteudo }) }));

const MARIA = IDS.assinanteDemo;
const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 3000 });
const principal = () => screen.findByRole('main', {}, { timeout: 3000 });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-06T09:00:00-03:00'));
  arquivos.length = 0;
  sessionStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  ConexaoContexto.ficarOnline();
});

describe('Meu Diário (A33 a A37)', () => {
  it('abre com data, pergunta de hoje, ações principais, privacidade e registros', async () => {
    renderizarApp('/app/diario', 'assinante');
    await titulo('Meu Diário');
    expect(screen.getByText(/^domingo, 6 de dezembro/)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'O que você quer preparar no seu coração para o Natal?' })).toBeInTheDocument();
    for (const acao of ['Responder à pergunta de hoje', 'Escrever no meu diário', 'Ler minhas anotações']) expect(screen.getByRole('link', { name: new RegExp(acao) })).toBeInTheDocument();
    expect(screen.getByText(/Só você vê o que escreve aqui/)).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Minhas reflexões\s*5 registros/ })).toBeInTheDocument();
  });

  it('responde a pergunta, guarda o texto da pergunta e não duplica ao voltar', async () => {
    const { roteador } = renderizarApp('/app/diario', 'assinante');
    await userEvent.click(await screen.findByRole('link', { name: /Responder à pergunta de hoje/ }));
    await titulo('Responder à pergunta de hoje');
    await userEvent.type(await screen.findByLabelText('Sua resposta'), 'Quero mais paciência em casa.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar anotação' }));
    await titulo('Minha resposta');
    expect(screen.getByText('O que você quer preparar no seu coração para o Natal?')).toBeInTheDocument();
    expect(screen.getByText('Quero mais paciência em casa.')).toBeInTheDocument();
    await act(() => roteador.navigate('/app/diario'));
    expect(await screen.findByRole('link', { name: 'Ler minha resposta' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Responder à pergunta de hoje/ })).not.toBeInTheDocument();
    const respostas = (await diarioMock.registros.listar(MARIA)).filter((r) => r.tipo === 'pergunta' && r.data === '2026-12-06');
    expect(respostas).toHaveLength(1);
    expect(respostas[0]?.pergunta).toEqual({ id: 'perg-advento', texto: 'O que você quer preparar no seu coração para o Natal?' });
  });

  it('escrita livre: salvar, vários no mesmo dia, editar e excluir com confirmação', async () => {
    const { roteador } = renderizarApp('/app/diario/escrever', 'assinante');
    await titulo('Escrever no meu diário');
    await userEvent.type(await screen.findByLabelText('Título (opcional)'), 'Manhã de domingo');
    await userEvent.type(screen.getByLabelText('O que você quer escrever?'), 'Acordei cedo e tomei café com calma.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar anotação' }));
    await titulo('Manhã de domingo');
    expect(await screen.findByText('Anotação salva neste aparelho.')).toBeInTheDocument();
    await act(() => roteador.navigate('/app/diario/escrever'));
    await titulo('Escrever no meu diário');
    await userEvent.type(await screen.findByLabelText('O que você quer escrever?'), 'Segundo registro do dia.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar anotação' }));
    await titulo('Anotação');
    expect((await diarioMock.registros.listar(MARIA)).filter((r) => r.data === '2026-12-06')).toHaveLength(2);

    await userEvent.click(screen.getByRole('link', { name: 'Editar' }));
    await titulo('Editar anotação');
    const campo = screen.getByLabelText('Texto');
    await userEvent.clear(campo);
    await userEvent.type(campo, 'Segundo registro, revisado.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await titulo('Anotação');
    expect(await screen.findByText('Segundo registro, revisado.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Deseja excluir esta anotação?' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Manter anotação' }));
    expect(screen.getByText('Segundo registro, revisado.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Excluir anotação' }));
    await titulo('Minhas reflexões');
    expect(screen.queryByText('Segundo registro, revisado.')).not.toBeInTheDocument();
  });

  it('rascunho: guarda sozinho, pergunta antes de sair e recupera ao voltar', async () => {
    const { roteador } = renderizarApp('/app/diario/escrever', 'assinante');
    await titulo('Escrever no meu diário');
    await userEvent.type(await screen.findByLabelText('O que você quer escrever?'), 'Texto ainda sem salvar');
    expect(await screen.findByText('Rascunho guardado neste aparelho', {}, { timeout: 3000 })).toBeInTheDocument();
    await userEvent.click(within(await principal()).getByRole('button', { name: /Voltar/ }));
    const dialogo = await screen.findByRole('dialog', { name: 'Sair sem salvar?' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sair' }));
    await titulo('Meu Diário');
    await act(() => roteador.navigate('/app/diario/escrever'));
    expect(await screen.findByText('Recuperamos o que você estava escrevendo')).toBeInTheDocument();
    expect(screen.getByLabelText('O que você quer escrever?')).toHaveValue('Texto ainda sem salvar');
  });

  it('Minhas reflexões: busca sem acento, filtro por tipo, calendário e persistência ao reabrir', async () => {
    renderizarApp('/app/diario/reflexoes?q=irma', 'assinante');
    await titulo('Minhas reflexões');
    expect(await screen.findByText('1 registro')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Planos para o domingo/ })).toBeInTheDocument();
    cleanup();
    renderizarApp('/app/diario/reflexoes?tipo=gratidao', 'assinante');
    expect(await screen.findByText('2 registros')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Calendário' }));
    await userEvent.click(await screen.findByRole('button', { name: /^4 de dezembro, 1 registro/ }));
    expect(await screen.findByRole('heading', { name: /4 de dezembro/ })).toBeInTheDocument();
    expect(screen.getByText('Pela conversa boa com a vizinha no portão.')).toBeInTheDocument();
  });

  it('calendário emocional: mesma base do humor, legenda em texto, alteração e resumo descritivo', async () => {
    renderizarApp('/app/diario/calendario', 'assinante');
    await titulo('Como me sinto');
    expect(await screen.findByRole('button', { name: '3 de dezembro, Triste' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '7 de dezembro, sem registro' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '6 de dezembro, hoje, sem registro' })).toHaveAttribute('aria-current', 'date');
    expect(screen.getByText('Você registrou como se sentia em 5 dias.')).toBeInTheDocument();
    expect(screen.getByText(/não avalia nem diagnostica/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '5 de dezembro, Regular' }));
    expect(await screen.findByText((_, el) => el?.tagName === 'P' && el.textContent === 'Você marcou: Regular.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mudar minha resposta' }));
    await userEvent.click(screen.getByRole('radio', { name: /^Bem/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('button', { name: '5 de dezembro, Bem' })).toBeInTheDocument();
    expect((await usoMock.obterHumor(MARIA, '2026-12-05'))?.humor).toBe('bem');
    await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(await screen.findByRole('button', { name: '28 de novembro, Regular' })).toBeInTheDocument();
  });

  it('exportação: escolhe tipos e período, gera arquivo só com os registros da pessoa', async () => {
    await diarioMock.registros.salvar('outra-pessoa', { id: 'x', tipo: 'livre', titulo: 'De outra conta', texto: 'Não deve sair', data: '2026-12-05', pergunta: null, vinculo: null, criadoEm: '2026-12-05T10:00:00Z', atualizadoEm: '2026-12-05T10:00:00Z' });
    renderizarApp('/app/diario/exportar', 'assinante');
    await titulo('Exportar meus registros');
    expect(screen.getByText('O arquivo pode conter informações pessoais')).toBeInTheDocument();
    expect(await screen.findByText('5 itens no arquivo.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('De'), '2026-12-04');
    expect(await screen.findByText('3 itens no arquivo.')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/Planilha/));
    await userEvent.click(screen.getByRole('button', { name: 'Gerar arquivo' }));
    expect(arquivos[0]?.nome).toBe('meus-registros-365-2026-12-06.csv');
    expect(arquivos[0]?.conteudo).toContain('Planos para o domingo');
    expect(arquivos[0]?.conteudo).not.toContain('Um dia comprido');
    expect(arquivos[0]?.conteudo).not.toContain('Não deve sair');
  });

  it('sem internet, escreve e salva normalmente neste aparelho', async () => {
    ConexaoContexto.ficarOffline();
    renderizarApp('/app/diario/escrever?tipo=gratidao', 'assinante');
    await titulo('Registrar gratidão');
    expect(await screen.findByText(/Você está sem internet\. Pode escrever e salvar normalmente/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Pelo que você é grato?'), 'Pela chuva de ontem.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar anotação' }));
    await titulo('Gratidão');
    expect((await diarioMock.registros.listar(MARIA)).some((r) => r.texto === 'Pela chuva de ontem.')).toBe(true);
  });

  it('falha de armazenamento avisa com clareza e registra só o código técnico', async () => {
    vi.spyOn(diarioMock.registros, 'salvar').mockRejectedValueOnce(new Error('cota'));
    renderizarApp('/app/diario/escrever', 'assinante');
    await titulo('Escrever no meu diário');
    await userEvent.type(await screen.findByLabelText('O que você quer escrever?'), 'Texto que não pode vazar');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar anotação' }));
    expect(await screen.findByText('Não foi possível salvar. Tente novamente.')).toBeInTheDocument();
    expect(screen.getByLabelText('O que você quer escrever?')).toHaveValue('Texto que não pode vazar');
    await waitFor(async () => expect(await diagnosticoMock.listar(MARIA)).toHaveLength(1));
    expect(JSON.stringify(await diagnosticoMock.listar(MARIA))).not.toContain('vazar');
  });

  it('reflexão de uma etapa abre o editor do diário com a origem preservada', async () => {
    renderizarApp('/app/escola/aulas/aula-familia-1', 'assinante');
    await userEvent.click(await screen.findByRole('link', { name: 'Escrever minha reflexão no diário' }, { timeout: 3000 }));
    await titulo('Minha reflexão');
    expect(await screen.findByRole('link', { name: 'Conversar melhor em família: Ouvir de verdade' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('O que você quer escrever?'), 'Preciso ouvir mais.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar anotação' }));
    expect(await screen.findByText('Origem:', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Conversar melhor em família: Ouvir de verdade' })).toHaveAttribute('href', '/app/escola/aulas/aula-familia-1');
  });
});

describe('Meu Planner (A38 a A47)', () => {
  it('meu dia: prioridades, adicionar, marcar como realizada e organizar sem arrastar', async () => {
    renderizarApp('/app/planner', 'assinante');
    await titulo('Meu Planner');
    const prioridades = await screen.findByRole('region', { name: 'Prioridades' });
    expect(within(prioridades).getByLabelText(/Ligar para a minha irmã/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Nova tarefa para este dia'), 'Comprar pão');
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar tarefa' }));
    expect(await screen.findByLabelText(/Comprar pão/)).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/Separar a roupa da semana/));
    await waitFor(async () => expect((await plannerMock.tarefas.listar(MARIA)).find((t) => t.id === 'tar-demo-2')?.status).toBe('concluida'));
    expect(await screen.findByText(/Realizada/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Organizar meu dia' }));
    await userEvent.click(screen.getByRole('button', { name: 'Subir Comprar pão' }));
    await waitFor(async () => {
      const t = await plannerMock.tarefas.listar(MARIA);
      expect((t.find((x) => x.titulo === 'Comprar pão')?.ordem ?? 0) < (t.find((x) => x.id === 'tar-demo-3')?.ordem ?? 0)).toBe(true);
    });
  });

  it('tarefa com detalhes: criar compromisso, reprogramar e excluir com confirmação', async () => {
    const { roteador } = renderizarApp('/app/planner/tarefas/nova?data=2026-12-06', 'assinante');
    await titulo('Adicionar tarefa');
    await userEvent.click(screen.getByLabelText(/Compromisso/));
    await userEvent.type(screen.getByLabelText(/^Nome/), 'Almoço com a família');
    await userEvent.type(screen.getByLabelText('Horário (opcional)'), '12:30');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar tarefa' }));
    await titulo('Meu Planner');
    expect(await screen.findByText(/12:30 · Compromisso/)).toBeInTheDocument();
    const id = (await plannerMock.tarefas.listar(MARIA)).find((t) => t.titulo === 'Almoço com a família')?.id;
    await act(() => roteador.navigate(`/app/planner/tarefas/${id}`));
    await titulo('Editar tarefa');
    await userEvent.type(screen.getByLabelText('Levar para outro dia'), '2026-12-08');
    await userEvent.click(screen.getByRole('button', { name: 'Reprogramar' }));
    expect(await screen.findByText(/Reprogramada de 6 de dezembro/)).toBeInTheDocument();
    await act(() => roteador.navigate(`/app/planner/tarefas/${id}`));
    await userEvent.click(await screen.findByRole('button', { name: 'Excluir tarefa' }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Deseja excluir esta tarefa?' })).getByRole('button', { name: 'Excluir tarefa' }));
    await waitFor(async () => expect((await plannerMock.tarefas.listar(MARIA)).some((t) => t.id === id)).toBe(false));
  });

  it('semana em lista vertical e mês com detalhes do dia escolhido', async () => {
    const { roteador } = renderizarApp('/app/planner/semana?data=2026-12-06', 'assinante');
    await titulo('Minha semana');
    expect(await screen.findByRole('heading', { name: /domingo, 6 de dezembro/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /sábado, 12 de dezembro/ })).toBeInTheDocument();
    expect(screen.getByText(/atividades planejadas nesta semana\./)).toBeInTheDocument();
    await act(() => roteador.navigate('/app/planner/mes?data=2026-12-06'));
    await titulo('Meu mês');
    await userEvent.click(await screen.findByRole('button', { name: /^8 de dezembro, \d+ atividades/ }));
    expect(await screen.findByLabelText(/Consulta no posto de saúde/)).toBeInTheDocument();
    expect(screen.getByText('Ler um livro por mês', { exact: false })).toBeInTheDocument();
  });

  it('metas: etapas, pausar, retomar e acompanhamento manual sem número inventado', async () => {
    const { roteador } = renderizarApp('/app/planner/metas/meta-demo-1', 'assinante');
    await titulo('Ler um livro por mês');
    expect(await screen.findByText('1 de 3 etapas concluídas')).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Ler as primeiras 50 páginas'));
    expect(await screen.findByText('2 de 3 etapas concluídas')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }));
    expect(await screen.findByText(/Meta pausada/)).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Retomar' }));
    expect(await screen.findByRole('button', { name: 'Pausar' })).toBeInTheDocument();

    await act(() => roteador.navigate('/app/planner/metas/nova'));
    await titulo('Criar uma meta');
    await userEvent.type(screen.getByLabelText(/Nome da meta/), 'Aprender a fazer pão');
    await userEvent.click(screen.getByLabelText(/Eu informo o andamento/));
    await userEvent.click(screen.getByRole('button', { name: 'Criar meta' }));
    await titulo('Aprender a fazer pão');
    const campo = await screen.findByLabelText('Quanto você já avançou? (0 a 100)');
    await userEvent.clear(campo);
    await userEvent.type(campo, '50');
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar andamento' }));
    expect(await screen.findByText('50% do caminho')).toBeInTheDocument();
  });

  it('hábitos: registrar hoje, frase do mês, corrigir um dia, pausar e retomar', async () => {
    renderizarApp('/app/planner/habitos', 'assinante');
    await titulo('Meus hábitos');
    const cartao = (await screen.findByRole('heading', { name: 'Fazer uma oração' })).closest('article') as HTMLElement;
    expect(within(cartao).getByText('Você registrou este hábito em 4 dias neste mês.')).toBeInTheDocument();
    await userEvent.click(within(cartao).getByRole('button', { name: /Toque para registrar/ }));
    expect(await within(cartao).findByText('Você registrou este hábito em 5 dias neste mês.')).toBeInTheDocument();
    await userEvent.click(within(cartao).getByRole('button', { name: 'quinta-feira, 3 de dezembro: sem registro' }));
    expect(await within(cartao).findByRole('button', { name: 'quinta-feira, 3 de dezembro: registrado' })).toBeInTheDocument();
    await userEvent.click(within(cartao).getByRole('button', { name: 'Pausar' }));
    expect(await within(cartao).findByText(/Pausado/)).toBeInTheDocument();
    await userEvent.click(within(cartao).getByRole('button', { name: 'Retomar' }));
    expect(await within(cartao).findByRole('button', { name: 'Pausar' })).toBeInTheDocument();
    expect(screen.queryByText(/fracass|falhou|perdeu/i)).not.toBeInTheDocument();
  });

  it('hábitos: criar com dias escolhidos a partir de uma sugestão', async () => {
    renderizarApp('/app/planner/habitos', 'assinante');
    await userEvent.click(await screen.findByRole('button', { name: 'Ler' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Criar hábito' });
    expect(within(dialogo).getByLabelText(/Nome do hábito/)).toHaveValue('Ler');
    await userEvent.click(within(dialogo).getByLabelText('Em dias escolhidos'));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Salvar hábito' }));
    expect(await within(dialogo).findByText('Escolha pelo menos um dia da semana.')).toBeInTheDocument();
    await userEvent.click(within(dialogo).getByLabelText('terça'));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Salvar hábito' }));
    await waitFor(async () => expect((await plannerMock.habitos.listar(MARIA)).some((h) => h.titulo === 'Ler' && h.diasSemana.join() === '2')).toBe(true));
  });

  it('gratidão: registra, edita e exclui; usa a mesma base do diário', async () => {
    renderizarApp('/app/planner/gratidao', 'assinante');
    await titulo('Minha gratidão');
    await userEvent.type(screen.getByLabelText('Pelo que você é grato hoje?'), 'Pelo telefonema da minha filha.');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar gratidão' }));
    expect((await diarioMock.registros.listar(MARIA)).filter((r) => r.tipo === 'gratidao')).toHaveLength(3);
    // Espera a lista recarregada: o texto no campo de escrita também casa com getByText.
    const secao = await screen.findByRole('region', { name: 'Registros anteriores' });
    const item = (await within(secao).findByText('Pelo telefonema da minha filha.')).closest('li') as HTMLElement;
    await userEvent.click(within(item).getByRole('button', { name: 'Editar' }));
    const campo = within(item).getByLabelText('Editar gratidão');
    await userEvent.type(campo, ' E pela visita.');
    await userEvent.click(within(item).getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Pelo telefonema da minha filha. E pela visita.')).toBeInTheDocument();
    const editado = screen.getByText('Pelo telefonema da minha filha. E pela visita.').closest('li') as HTMLElement;
    await userEvent.click(within(editado).getByRole('button', { name: 'Excluir' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Excluir registro' }));
    await waitFor(() => expect(screen.queryByText(/telefonema/)).not.toBeInTheDocument());
  });

  it('lembretes: criar, desativar e explicar que o aviso é só no aplicativo', async () => {
    renderizarApp('/app/planner/lembretes', 'assinante');
    await titulo('Meus lembretes');
    expect(screen.getByText(/Avisos no celular com o aplicativo fechado chegam numa próxima etapa/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Criar lembrete' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Criar lembrete' });
    await userEvent.type(within(dialogo).getByLabelText(/Lembrar de/), 'Tomar o remédio');
    await userEvent.selectOptions(within(dialogo).getByLabelText('Repetir'), 'diaria');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Salvar lembrete' }));
    const interruptor = await screen.findByRole('switch', { name: /Tomar o remédio/ });
    expect(interruptor).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(interruptor);
    await waitFor(async () => expect((await plannerMock.lembretes.listar(MARIA)).find((l) => l.titulo === 'Tomar o remédio')?.ativo).toBe(false));
  });

  it('lembrete ativo aparece dentro do aplicativo no horário', async () => {
    vi.setSystemTime(new Date('2026-12-06T21:05:00-03:00'));
    renderizarApp('/app/hoje', 'assinante');
    expect(await screen.findByText('Lembrete: Oração da noite', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it('histórico vem do que foi realizado; modelos criam cópia pessoal', async () => {
    const { roteador } = renderizarApp('/app/planner/historico', 'assinante');
    await titulo('Histórico de atividades');
    expect(await screen.findByText(/Tarefa realizada: Pagar a conta de luz/)).toBeInTheDocument();
    await act(() => roteador.navigate('/app/planner/modelos'));
    await titulo('Modelos de planejamento');
    expect(screen.queryByText('Modelo em revisão')).not.toBeInTheDocument();
    const modelo = (await screen.findByRole('heading', { name: 'Checklist de prioridades' })).closest('article') as HTMLElement;
    await userEvent.click(within(modelo).getByRole('button', { name: 'Adicionar ao meu dia' }));
    await titulo('Meu Planner');
    expect(await screen.findByLabelText(/O que pode esperar até amanhã/)).toBeInTheDocument();
    const criadas = (await plannerMock.tarefas.listar(MARIA)).filter((t) => t.origem?.titulo === 'Modelo: Checklist de prioridades');
    expect(criadas).toHaveLength(3);
  });

  it('checklist de um conteúdo vira tarefas pessoais no planner', async () => {
    renderizarApp('/app/conteudo/cont-checklist-noite', 'assinante');
    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar ao meu planner' }, { timeout: 3000 }));
    expect(await screen.findByRole('link', { name: 'Ver no meu planner' })).toBeInTheDocument();
    expect((await plannerMock.tarefas.listar(MARIA)).filter((t) => t.origem?.conteudoId === 'cont-checklist-noite').length).toBeGreaterThan(0);
  });
});

describe('privacidade dos registros pessoais', () => {
  it('na sessão de suporte o conteúdo íntimo aparece mascarado', () => {
    render(
      <ProvedorModoSuporte ativo>
        <TextoPrivado>Texto íntimo do diário</TextoPrivado>
      </ProvedorModoSuporte>,
    );
    expect(screen.queryByText('Texto íntimo do diário')).not.toBeInTheDocument();
    expect(screen.getByText('Conteúdo pessoal protegido')).toBeInTheDocument();
  });

  it('a administração não mostra nada do diário nem do planner', async () => {
    await diarioMock.registros.listar(MARIA);
    renderizarApp('/admin', 'administrador');
    await titulo('Dashboard');
    expect((await principal()).textContent).not.toMatch(/Planos para o domingo|Ligar para a minha irmã|Muito bem|Triste/);
  });
});
