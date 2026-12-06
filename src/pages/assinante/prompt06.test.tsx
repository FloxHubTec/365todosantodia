import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { diagnosticoMock, usoMock } from '@/adapters/mock/conteudos';
import { IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { audioSimulado } from '@/tests/audio';
import { ConexaoContexto, renderizarApp } from '@/tests/auxiliares';

const MARIA = IDS.assinanteDemo;
const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 3000 });
const principal = () => screen.findByRole('main', {}, { timeout: 3000 });
const botao = async (nome: string | RegExp) => within(await principal()).findByRole('button', { name: nome }, { timeout: 3000 });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-06T09:00:00-03:00'));
  audioSimulado.reiniciar();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  ConexaoContexto.ficarOnline();
});

describe('Explorar (A54) e busca (A55)', () => {
  it('mostra busca, destaques publicados, as sete áreas e a Escola da Vida', async () => {
    renderizarApp('/app/explorar', 'assinante');
    await titulo('Explorar');
    expect(screen.getByRole('searchbox', { name: 'Buscar conteúdo, tema ou série' })).toBeInTheDocument();
    const destaques = await screen.findByRole('list', { name: 'Em destaque' });
    expect(within(destaques).queryByText(/Natal/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Próximo/ })).toBeInTheDocument();
    for (const area of ['Travessias', 'Biblioteca de Áudios', 'Biblioteca de Vídeos', 'Leituras e Reflexões', 'Ferramentas Práticas', 'E-books', 'Séries e Aulas']) {
      expect(await screen.findByRole('link', { name: new RegExp(area) })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: /^Séries e Aulas/ })).toHaveAttribute('href', '/app/escola');
  });

  it('busca sem acento encontra conteúdos com acento e leva a pesquisa para o endereço', async () => {
    const { roteador } = renderizarApp('/app/explorar', 'assinante');
    await titulo('Explorar');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar conteúdo, tema ou série' }), 'perdao{Enter}');
    await titulo('Buscar');
    expect(roteador.state.location.search).toBe('?q=perdao');
    expect(await screen.findByText(/resultados? para "perdao"/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Áudios' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Travessia do perdão/ })).toHaveAttribute('href', '/app/travessias/travessia-do-perdao');
  });

  it('filtros por tipo e estado vazio orientam a pessoa', async () => {
    renderizarApp('/app/explorar/busca?q=fam%C3%ADlia', 'assinante');
    await titulo('Buscar');
    const aulas = await screen.findByRole('button', { name: 'Aulas' });
    await userEvent.click(aulas);
    expect(aulas).toHaveAttribute('aria-pressed', 'true');
    const link = await screen.findByRole('link', { name: /Falar com cuidado/ });
    expect(link).toHaveAttribute('href', '/app/escola/aulas/aula-familia-3');
    expect(screen.queryByRole('heading', { name: 'Áudios' })).not.toBeInTheDocument();
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'xyzabc{Enter}');
    expect(await screen.findByText('Não encontramos conteúdos com esse nome. Tente pesquisar outro assunto.')).toBeInTheDocument();
  });
});

describe('Bibliotecas (A56)', () => {
  it('áudios: o mesmo áudio aparece uma vez, com a coleção de que faz parte, e filtra por favoritos', async () => {
    renderizarApp('/app/explorar/biblioteca/audios', 'assinante');
    await titulo('Biblioteca de Áudios');
    const lista = await screen.findByRole('region', { name: 'Biblioteca de Áudios' });
    expect(within(lista).getAllByRole('link', { name: /O perdão como caminho/ })).toHaveLength(1);
    expect(within(lista).getByText(/Em: .*Travessia do perdão/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Mostrar'), 'favoritos');
    expect(await screen.findByText('Nenhum áudio encontrado com estes filtros.')).toBeInTheDocument();
  });

  it('os áudios do dia já recebidos ficam disponíveis para ouvir de novo', async () => {
    renderizarApp('/app/explorar/biblioteca/audios', 'assinante');
    expect(await screen.findByRole('heading', { name: 'Áudios do dia que você já recebeu' }, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getAllByText(/^Recebido em/).length).toBeGreaterThan(0);
  });

  it('e-books mostram tamanho do arquivo; ferramentas trazem checklist; biblioteca inexistente orienta', async () => {
    const { roteador } = renderizarApp('/app/explorar/biblioteca/ebooks', 'assinante');
    await titulo('E-books');
    expect(await screen.findByRole('link', { name: /guia de oração pessoal/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /planejar a semana/ })).toBeInTheDocument();
    await act(() => roteador.navigate('/app/explorar/biblioteca/ferramentas'));
    await titulo('Ferramentas Práticas');
    expect(await screen.findByRole('link', { name: /noite/i })).toBeInTheDocument();
    await act(() => roteador.navigate('/app/explorar/biblioteca/qualquer'));
    expect(await titulo('Biblioteca não encontrada')).toBeInTheDocument();
  });
});

describe('Escola da Vida (A50 a A53)', () => {
  it('lista séries e o Fortemente sem cópia; curso de outro plano aparece identificado', async () => {
    renderizarApp('/app/escola', 'assinante');
    await titulo('Escola da Vida');
    expect(await screen.findByRole('link', { name: /Conversar melhor em família/ })).toHaveAttribute('href', '/app/escola/series/conversar-melhor-em-familia');
    expect(screen.getByRole('link', { name: /Fortemente/ })).toHaveAttribute('href', '/app/escola/series/fortemente');
    expect(screen.getByRole('link', { name: /Disponível em outro plano/ })).toBeInTheDocument();
  });

  it('série: módulos, aula fora do plano e começar pela primeira aula', async () => {
    renderizarApp('/app/escola/series/conversar-melhor-em-familia', 'assinante');
    await titulo('Conversar melhor em família');
    expect(screen.getByRole('heading', { name: /Módulo 1:/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Módulo 2:/ })).toBeInTheDocument();
    expect(screen.getByText('Não incluída no seu plano')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Preparar uma conversa difícil/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver materiais' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Começar' }));
    expect(await titulo('Ouvir de verdade')).toBeInTheDocument();
    expect(screen.getByText('Aula 1 de 4')).toBeInTheDocument();
  });

  it('aula: vídeo pausa o áudio, anotação privada e conclusão alimentam o progresso', async () => {
    const { roteador } = renderizarApp('/app/hoje', 'assinante');
    await userEvent.click(await botao(/^Ouvir áudio de hoje/));
    await act(() => roteador.navigate('/app/escola/aulas/aula-familia-1'));
    await titulo('Ouvir de verdade');
    expect(await screen.findByLabelText('Vídeo: Ouvir de verdade')).toBeInTheDocument();
    await userEvent.click(await botao(/^Assistir/));
    const mini = screen.getByRole('region', { name: 'Áudio em reprodução' });
    await waitFor(() => expect(within(mini).getByRole('button', { name: /^Ouvir/ })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /Legendas/ })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Escreva o que quiser lembrar desta aula'), 'Lembrar de ouvir até o fim.');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar anotação' }));
    expect(await screen.findByText('Anotação salva neste aparelho.')).toBeInTheDocument();
    expect((await usoMock.obterAnotacao(MARIA, 'aula-familia-1'))?.texto).toBe('Lembrar de ouvir até o fim.');

    await userEvent.click(screen.getByRole('button', { name: 'Marcar aula como concluída' }));
    expect(await screen.findByText(/Aula concluída em/)).toBeInTheDocument();
    await act(() => roteador.navigate('/app/escola/progresso'));
    await titulo('Meu progresso na Escola');
    expect(await screen.findByText('1 de 3 aulas concluídas')).toBeInTheDocument();
    // A anotação nunca vai para o diagnóstico técnico.
    expect(JSON.stringify(await diagnosticoMock.listar(MARIA))).not.toContain('Lembrar');
  });

  it('progresso sem séries começadas mostra orientação', async () => {
    renderizarApp('/app/escola/progresso', 'assinante');
    expect(await screen.findByText('Você ainda não começou nenhuma série')).toBeInTheDocument();
  });

  it('curso de outro plano explica e leva à assinatura', async () => {
    renderizarApp('/app/escola/series/organizar-a-rotina-com-calma', 'assinante');
    await titulo(/rotina/i);
    expect(await screen.findByText('Disponível em outro plano')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver minha assinatura' })).toHaveAttribute('href', '/app/perfil/assinatura');
    expect(screen.queryByRole('link', { name: 'Começar' })).not.toBeInTheDocument();
  });
});

describe('Travessias (A57 a A59)', () => {
  it('começar uma travessia diária abre a etapa 1 e mostra quando a 2 abre', async () => {
    renderizarApp('/app/travessias', 'assinante');
    await titulo('Travessias');
    expect(await screen.findByRole('heading', { name: 'Para começar' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('link', { name: /7 dias de gratidão/ }));
    await titulo('7 dias de gratidão');
    await userEvent.click(screen.getByRole('link', { name: 'Começar minha travessia' }));
    await titulo('Perceber o que já está aqui');
    expect(screen.getByText('Etapa 1 de 7')).toBeInTheDocument();
    expect(await screen.findByText(/Próxima: Esta etapa fica disponível em 7 de dezembro\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Concluir etapa' }));
    expect(await screen.findByText(/Etapa concluída em/)).toBeInTheDocument();
    await waitFor(async () => expect((await usoMock.listarParticipacoes(MARIA))[0]?.etapasConcluidas).toHaveProperty('grat-1'));
  });

  it('sequencial: a etapa 2 só abre depois da 1', async () => {
    renderizarApp('/app/travessias/travessia-do-perdao/etapa/2', 'assinante');
    await titulo('Olhar para a própria história');
    expect(await screen.findByText('Esta etapa abre quando você concluir a etapa anterior.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para a etapa anterior' })).toHaveAttribute('href', '/app/travessias/travessia-do-perdao/etapa/1');
  });

  it('por datas: etapa futura mostra o dia em que abre', async () => {
    renderizarApp('/app/travessias/caminho-do-advento/etapa/3', 'assinante');
    await titulo('Alegrar-se');
    expect(await screen.findByText('Esta etapa fica disponível em 13 de dezembro.')).toBeInTheDocument();
  });

  it('retiro: etapa liberada pelo calendário coletivo abre na rota própria', async () => {
    renderizarApp('/app/espiritualidade/retiros/retiro-de-advento/etapa/1', 'assinante');
    expect(await titulo('Preparar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Concluir etapa' })).toBeInTheDocument();
  });
});

describe('Leitor (A31) e acesso sem internet', () => {
  it('PDF sem visualizador no navegador oferece abrir o material', async () => {
    renderizarApp('/app/conteudo/cont-ebook-oracao/ler', 'assinante');
    await titulo(/oração pessoal/);
    expect(await screen.findByRole('link', { name: /Abrir o material/ })).toHaveAttribute('href', expect.stringContaining('.pdf'));
  });

  it('texto: ajuste de letra fica guardado', async () => {
    renderizarApp('/app/conteudo/cont-leitura-tempo/ler', 'assinante');
    await titulo(/tempo/i);
    await userEvent.click(await screen.findByRole('button', { name: /Aumentar/ }));
    await waitFor(() => expect(localStorage.getItem('365tsd.v1.tamanho-leitura')).toMatch(/grande|maior/));
    expect(screen.getByRole('button', { name: 'Marcar como lido' })).toBeInTheDocument();
  });

  it('sem internet, vídeo não baixado avisa com clareza', async () => {
    ConexaoContexto.ficarOffline();
    renderizarApp('/app/conteudo/cont-aula-ouvir', 'assinante');
    expect(await screen.findByText('Disponível quando a internet voltar')).toBeInTheDocument();
  });

  it('conteúdo temporariamente indisponível não quebra a tela', async () => {
    renderizarApp('/app/conteudo/cont-meditacao-indisponivel', 'assinante');
    expect(await screen.findByText('Temporariamente indisponível')).toBeInTheDocument();
  });
});
