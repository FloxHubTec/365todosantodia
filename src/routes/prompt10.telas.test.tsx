/**
 * PROMPT 10 · Telas da gestão editorial: cada rota abre, a central leva às listas, as
 * permissões aparecem nos botões e o que a equipe salva chega ao aplicativo. Regras e
 * serviços estão em services/prompt10.editorial.test.ts.
 */
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOGO_ROTAS } from '@/config/rotas';
import { fecharBanco } from '@/storage/bancoLocal';
import { renderizarApp } from '@/tests/auxiliares';

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 4000 });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  sessionStorage.clear();
});
afterEach(() => cleanup());

const TELAS: Array<[string, string | RegExp]> = [
  ['/admin/conteudos', 'Central editorial'],
  ['/admin/conteudos/alimentacao', 'Alimentação do aplicativo'],
  ['/admin/conteudos/pendencias', 'Pendências editoriais'],
  ['/admin/conteudos/lista', 'Biblioteca de conteúdos'],
  ['/admin/conteudos/novo?tipo=audio', 'Novo conteúdo'],
  ['/admin/conteudos/cont-advento-1', 'Preparar o coração no Advento'],
  ['/admin/conteudos/audios-diarios', 'Áudios diários'],
  ['/admin/midias', 'Biblioteca de mídias'],
  ['/admin/midias/midia-amanhecer', 'Trilha ambiente: amanhecer'],
  ['/admin/series', 'Séries e aulas'],
  ['/admin/travessias', 'Travessias e retiros'],
  ['/admin/jornadas/nova?tipo=serie', /^Nova coleção/],
  ['/admin/jornadas/jor-retiro-quaresmal', 'Retiro Quaresmal'],
  ['/admin/categorias', 'Categorias'],
  ['/admin/autores', 'Autores'],
  ['/admin/editorial/calendario', 'Calendário editorial'],
  ['/admin/previa', 'Pré-visualização'],
  ['/admin/hoje', 'Tela Hoje'],
  ['/admin/evangelho', 'Evangelho do dia'],
  ['/admin/modulos/espiritualidade', 'Minha Espiritualidade'],
  ['/admin/modulos/mente', 'Minha Mente'],
  ['/admin/modulos/pausa', 'Preciso de uma Pausa'],
  ['/admin/modulos/escola', 'Escola da Vida'],
  ['/admin/explorar', 'Explorar'],
  ['/admin/diario/perguntas', 'Perguntas do diário'],
  ['/admin/diario/perguntas/nova', 'Nova pergunta do diário'],
  ['/admin/diario/perguntas/perg-1', 'Pergunta do diário'],
  ['/admin/planner/modelos', 'Modelos do Planner'],
  ['/admin/planner/modelos/novo', 'Novo modelo do Planner'],
  ['/admin/planner/modelos/mod-semana', 'Organização da semana'],
  ['/admin/institucional', 'Institucional'],
];

describe('rotas da gestão editorial', () => {
  it('toda tela do PROMPT 10 no catálogo está coberta aqui', () => {
    const cobertas = new Set(TELAS.map(([c]) => c.split('?')[0]));
    const doPrompt = CATALOGO_ROTAS.filter((r) => r.prompt === '10' && r.ambiente === 'admin' && r.situacao === 'implementada' && !r.caminho.includes(':') && r.caminho !== '/admin/retiros');
    expect(doPrompt.filter((r) => !cobertas.has(r.caminho)).map((r) => r.caminho)).toEqual([]);
  });

  it.each(TELAS)('%s abre para o ADM Master', async (caminho, nome) => {
    renderizarApp(caminho, 'master');
    expect(await titulo(nome)).toBeInTheDocument();
  });

  it('o endereço antigo de retiros leva à lista filtrada', async () => {
    const { roteador } = renderizarApp('/admin/retiros', 'master');
    await titulo('Travessias e retiros');
    expect(roteador.state.location.search).toBe('?tipo=retiro');
  });

  it('área inexistente informa, sem quebrar', async () => {
    renderizarApp('/admin/modulos/qualquer', 'master');
    expect(await titulo('Área não encontrada')).toBeInTheDocument();
  });
});

describe('central editorial', () => {
  it('os 16 indicadores e as pendências abrem a lista correspondente', async () => {
    const { roteador } = renderizarApp('/admin/conteudos', 'master');
    await titulo('Central editorial');
    const principal = screen.getByRole('main');
    const incompletos = await within(principal).findByRole('link', { name: /Incompletos/ }, { timeout: 4000 });
    expect(incompletos).toHaveAttribute('href', '/admin/conteudos/lista?filtro=incompletos');
    for (const nome of ['Conteúdos cadastrados', 'Publicados', 'Programados', 'Aguardando publicação', 'Rascunhos', 'Despublicados', 'Arquivados', 'Áudios', 'Vídeos', 'E-books', 'Materiais complementares', 'Aulas', 'Travessias e retiros', 'Perguntas do diário', 'Datas sem programação', 'Categorias sem conteúdo'])
      expect(within(principal).getByRole('link', { name: new RegExp(`^${nome}`) })).toBeInTheDocument();
    await userEvent.click(within(principal).getByRole('link', { name: /^Publicados/ }));
    await titulo('Biblioteca de conteúdos');
    expect(roteador.state.location.search).toBe('?status=publicado');
    expect(screen.getByRole('combobox', { name: 'Situação' })).toHaveValue('publicado');
  });

  it('alimentação do aplicativo lista as áreas com gerenciar e pré-visualizar', async () => {
    renderizarApp('/admin/conteudos/alimentacao', 'master');
    await titulo('Alimentação do aplicativo');
    const tabela = await screen.findByRole('table', {}, { timeout: 4000 });
    for (const area of ['Hoje', 'Minha Espiritualidade', 'Minha Mente', 'Preciso de uma Pausa', 'Escola da Vida', 'Travessias e retiros', 'Explorar', 'Meu Diário', 'Meu Planner', 'Ajuda com o aplicativo']) expect(within(tabela).getByRole('rowheader', { name: area })).toBeInTheDocument();
    expect(within(tabela).getAllByRole('link', { name: /Gerenciar/ }).length).toBe(10);
  });
});

describe('permissões nas telas', () => {
  it('Editorial cadastra, mas não arquiva, não cria categoria e não altera canais', async () => {
    renderizarApp('/admin/conteudos/cont-advento-1', 'administrador');
    await titulo('Preparar o coração no Advento');
    expect(await screen.findByRole('button', { name: 'Salvar alterações' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Arquivar' })).not.toBeInTheDocument();
    cleanup();

    renderizarApp('/admin/categorias', 'administrador');
    await titulo('Categorias');
    await screen.findAllByRole('row', {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: 'Nova categoria' })).not.toBeInTheDocument();
    cleanup();

    renderizarApp('/admin/institucional', 'administrador');
    await titulo('Institucional');
    await screen.findByRole('heading', { name: 'Canais de suporte técnico' });
    expect(screen.queryByRole('button', { name: 'Salvar canais' })).not.toBeInTheDocument();
  });

  it('o menu da administração mostra a gestão de conteúdos e as áreas do aplicativo', async () => {
    renderizarApp('/admin/conteudos', 'administrador');
    await titulo('Central editorial');
    const menu = screen.getByRole('navigation', { name: /principal|Menu/i });
    expect(within(menu).getByRole('link', { name: 'Biblioteca de conteúdos' })).toHaveAttribute('href', '/admin/conteudos/lista');
    expect(within(menu).getByRole('link', { name: 'Perguntas do diário' })).toHaveAttribute('href', '/admin/diario/perguntas');
    expect(within(menu).getByRole('link', { name: 'Pré-visualização' })).toBeInTheDocument();
  });
});

describe('exportação editorial', () => {
  it('só aparece para quem pode exportar e gera o arquivo da lista filtrada', async () => {
    renderizarApp('/admin/conteudos/lista?tipo=audio', 'administrador');
    await titulo('Biblioteca de conteúdos');
    await screen.findAllByRole('row', {}, { timeout: 4000 });
    expect(screen.queryByRole('button', { name: 'Exportar lista' })).not.toBeInTheDocument();
    cleanup();

    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blobs.push(b as Blob);
      return 'blob:teste';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    renderizarApp('/admin/conteudos/pendencias', 'master');
    await titulo('Pendências editoriais');
    await userEvent.click(await screen.findByRole('button', { name: 'Exportar lista' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Exportar pendências editoriais' });
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Exportar CSV' }));
    expect(await screen.findByText(/A exportação ficou registrada/)).toBeInTheDocument();
    expect(blobs).toHaveLength(1);
    vi.restoreAllMocks();
  });
});

describe('o que a equipe salva chega ao aplicativo', () => {
  it('novo conteúdo sem o essencial é salvo como incompleto, com o que falta', async () => {
    const { roteador } = renderizarApp('/admin/conteudos/novo?tipo=audio', 'master');
    await titulo('Novo conteúdo');
    await userEvent.type(await screen.findByRole('textbox', { name: /^Título/ }), 'Respirar antes de responder');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    // O identificador é um UUID desde a Fase 2 (as tabelas reais usam uuid).
    await waitFor(() => expect(roteador.state.location.pathname).toMatch(/^\/admin\/conteudos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/), { timeout: 4000 });
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Respirar antes de responder'), { timeout: 4000 });
    expect(await screen.findByText('Incompleto')).toBeInTheDocument();
  }, 20_000);

  it('canal cadastrado em Institucional aparece na Ajuda com o aplicativo', async () => {
    renderizarApp('/admin/institucional', 'master');
    await titulo('Institucional');
    await userEvent.click(await screen.findByRole('button', { name: 'Incluir canal' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Nome exibido/ }), 'WhatsApp do suporte');
    await userEvent.type(screen.getByRole('textbox', { name: /Endereço/ }), 'https://wa.me/5581900000000');
    await userEvent.click(screen.getByRole('button', { name: 'Salvar canais' }));
    expect(await screen.findByText(/Canais salvos/)).toBeInTheDocument();
    cleanup();

    renderizarApp('/ajuda');
    await titulo(/Ajuda/);
    expect(await screen.findByRole('link', { name: 'WhatsApp do suporte' }, { timeout: 4000 })).toHaveAttribute('href', 'https://wa.me/5581900000000');
  }, 20_000);

  it('endereço de canal fora do formato é recusado', async () => {
    renderizarApp('/admin/institucional', 'master');
    await titulo('Institucional');
    await userEvent.click(await screen.findByRole('button', { name: 'Incluir canal' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Nome exibido/ }), 'Canal errado');
    await userEvent.type(screen.getByRole('textbox', { name: /Endereço/ }), 'javascript:alert(1)');
    expect(screen.getByText(/Use o formato https:\/\/wa\.me/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar canais' }));
    expect(await screen.findByText(/não está no formato esperado/)).toBeInTheDocument();
  }, 20_000);
});

describe('pré-visualização e calendário', () => {
  it('a prévia abre a tela real num quadro marcado e recusa endereço fora do aplicativo', async () => {
    renderizarApp('/admin/previa?caminho=%2Fapp%2Fpausa&texto=ampliado', 'master');
    await titulo('Pré-visualização');
    const quadro = screen.getByTitle(/Pré-visualização de Preciso de uma Pausa/);
    expect(quadro.getAttribute('src')).toBe('/app/pausa?previa=1&texto=ampliado');
    cleanup();

    renderizarApp('/admin/previa?caminho=https%3A%2F%2Fexemplo.com', 'master');
    await titulo('Pré-visualização');
    expect(screen.getByText('Endereço fora do aplicativo')).toBeInTheDocument();
    expect(screen.getByTitle(/Pré-visualização de Hoje/).getAttribute('src')).toBe('/app/hoje?previa=1');
  });

  it('o calendário alterna entre dia, semana, mês e lista pela própria URL', async () => {
    const { roteador } = renderizarApp('/admin/editorial/calendario', 'master');
    await titulo('Calendário editorial');
    expect(await screen.findByRole('table', {}, { timeout: 4000 })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lista' }));
    expect(new URLSearchParams(roteador.state.location.search).get('vista')).toBe('lista');
    expect(screen.getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mostrar datas sem programação' }));
    expect(new URLSearchParams(roteador.state.location.search).get('lacunas')).toBe('1');
  });
});
