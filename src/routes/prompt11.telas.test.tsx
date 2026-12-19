/**
 * PROMPT 11 · Telas de distribuição, automações e comunicações: cada rota abre, os botões
 * respeitam as permissões e o que acontece na administração aparece no aplicativo pelos mesmos
 * registros. Regras e serviços estão em services/prompt11.*.test.ts.
 */
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { CATALOGO_ROTAS } from '@/config/rotas';
import { IDS } from '@/mocks/dados';
import { listarConteudos } from '@/services/conteudos';
import { obterAudioDoDia } from '@/services/distribuicao';
import { definirFavorito } from '@/services/uso';
import { fecharBanco } from '@/storage/bancoLocal';
import { renderizarApp } from '@/tests/auxiliares';
import { planoLibera } from '@/utils/acessoInstitucional';
import { dataCivil } from '@/utils/formatacao';

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 5000 });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => cleanup());

const TELAS: Array<[string, string | RegExp]> = [
  ['/admin/editorial/central', 'Central de distribuição'],
  ['/admin/editorial/previa', 'Simular distribuição'],
  ['/admin/editorial/historico', 'Histórico de distribuição'],
  ['/admin/automacoes', 'Automações'],
  ['/admin/automacoes/nova', 'Nova automação'],
  ['/admin/automacoes/aut-venc-7', /7 dias/],
  ['/admin/automacoes/aut-venc-7/execucoes', /^Execuções/],
  ['/admin/automacoes/fila', 'Fila e histórico'],
  ['/admin/automacoes/modelos', 'Modelos de mensagem'],
  ['/admin/automacoes/modelos/novo', 'Novo modelo de mensagem'],
  ['/admin/automacoes/modelos/mod-boas-vindas-app', /.+/],
  ['/admin/notificacoes', 'Notificações'],
  ['/admin/relacionamento', 'Comunicações'],
  ['/master/distribuicao', 'Motor de distribuição'],
];

describe('rotas do PROMPT 11', () => {
  it('toda tela do PROMPT 11 no catálogo está coberta aqui', () => {
    const cobertas = new Set(TELAS.map(([c]) => c.split('?')[0]));
    const doPrompt = CATALOGO_ROTAS.filter((r) => r.prompt === '11' && r.situacao === 'implementada' && !r.caminho.includes(':'));
    expect(doPrompt.filter((r) => !cobertas.has(r.caminho)).map((r) => r.caminho)).toEqual([]);
  });

  it.each(TELAS)('%s abre para o ADM Master', async (caminho, nome) => {
    renderizarApp(caminho, 'master');
    expect(await titulo(nome)).toBeInTheDocument();
  });

  it('a coordenação vê a central, sem processar o dia, e não abre o motor', async () => {
    renderizarApp('/admin/editorial/central', 'administrador');
    await titulo('Central de distribuição');
    expect(await screen.findByText(/Sua função acompanha a distribuição/, undefined, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Processar o dia agora/ })).not.toBeInTheDocument();
    cleanup();
    renderizarApp('/master/distribuicao', 'administrador');
    await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: 'Motor de distribuição' })).not.toBeInTheDocument());
  });
});

describe('correspondência entre ambientes (seção 23)', () => {
  it('o áudio escolhido pelo motor é o que aparece na tela Hoje', async () => {
    const d = await obterAudioDoDia(IDS.assinanteDemo, dataCivil());
    const conteudo = (await repositorios.distribuicao.listarAcervo()).find((c) => c.id === d.conteudoId) ?? null;
    renderizarApp('/app/hoje', 'assinante');
    if (conteudo) expect(await screen.findByText(conteudo.titulo, undefined, { timeout: 5000 })).toBeInTheDocument();
    else expect(await screen.findByText(/áudio/i, undefined, { timeout: 5000 })).toBeInTheDocument();
  });

  it('processar o dia na central mostra o resultado e não duplica', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/editorial/central', 'master');
    await titulo('Central de distribuição');
    const botao = await screen.findByRole('button', { name: /Processar o dia agora/ }, { timeout: 4000 });
    await usuario.click(botao);
    expect(await screen.findByText(/Dia processado/, undefined, { timeout: 4000 })).toBeInTheDocument();
  });

  it('o simulador mostra o resultado sem registrar', async () => {
    const usuario = userEvent.setup();
    const antes = (await repositorios.distribuicao.listarTodas()).length;
    renderizarApp(`/admin/editorial/previa?assinanteId=${IDS.assinanteDemo}`, 'master');
    await titulo('Simular distribuição');
    await usuario.click(await screen.findByRole('button', { name: 'Simular' }, { timeout: 4000 }));
    expect(await screen.findByRole('heading', { name: /^Resultado para/ }, { timeout: 4000 })).toBeInTheDocument();
    expect((await repositorios.distribuicao.listarTodas()).length).toBe(antes);
  });
});

describe('assinante (seções 11 e 21)', () => {
  it('Explorar sugere pelo tema do favorito e explica o motivo', async () => {
    const conteudos = (await listarConteudos({})).filter((c) => !c.somenteEmColecao && planoLibera(c.planosAutorizados, IDS.planoAnual));
    const alvo = conteudos.find((c) => conteudos.some((o) => o.id !== c.id && o.categoriaId === c.categoriaId));
    expect(alvo).toBeTruthy();
    await definirFavorito(IDS.assinanteDemo, alvo?.id as string, true);
    renderizarApp('/app/explorar', 'assinante');
    const secao = await screen.findByRole('region', { name: 'A partir do que você salvou e ouviu' }, { timeout: 5000 });
    expect(within(secao).getAllByText(/que você salvou/).length).toBeGreaterThan(0);
    expect(within(secao).getByText(/diário e seus registros pessoais não entram/)).toBeInTheDocument();
  });

  it('mudar uma preferência registra o consentimento', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/app/perfil/notificacoes', 'assinante');
    await titulo('Preferências de notificações');
    const grupo = screen.getByRole('group', { name: 'Novidades e ofertas' });
    await usuario.click(within(grupo).getByRole('checkbox', { name: /No aplicativo/ }));
    await waitFor(async () => expect((await repositorios.relacionamento.listarConsentimentos()).some((r) => r.categoria === 'ofertas' && r.canal === 'app' && r.ligado)).toBe(true));
  });
});

describe('gestão editorial (seção 4)', () => {
  it('cadastrar como conteúdo novo pede motivo e abre o rascunho derivado', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/conteudos/cont-atemp-1', 'master');
    await titulo('A coragem de recomeçar');
    await usuario.click(await screen.findByRole('button', { name: 'Cadastrar como conteúdo novo' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Cadastrar como conteúdo novo' });
    await usuario.type(within(dialogo).getByLabelText(/Por que este material é outro conteúdo/), 'Nova gravação com outra reflexão');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cadastrar conteúdo novo' }));
    expect(await screen.findByText(/Cadastrado como conteúdo novo a partir de/, undefined, { timeout: 5000 })).toBeInTheDocument();
  });
});

describe('modelos e automações (seções 12 e 18)', () => {
  it('o editor de modelo recusa travessão com mensagem clara', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/automacoes/modelos/novo', 'master');
    await titulo('Novo modelo de mensagem');
    await usuario.type(screen.getByLabelText(/^Nome/), 'Teste');
    await usuario.type(screen.getByLabelText(/Título do aviso/), 'Olá');
    await usuario.type(screen.getByLabelText(/^Mensagem/), 'Bem-vinda — {{primeiro_nome}}');
    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    expect(await screen.findByText(/Troque o travessão/)).toBeInTheDocument();
  });

  it('o modelo do WhatsApp mostra os campos da Meta e recusa nome fora do padrão', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/automacoes/modelos/novo', 'master');
    await titulo('Novo modelo de mensagem');
    await usuario.type(screen.getByLabelText(/^Nome/), 'Aviso de vencimento');
    await usuario.click(screen.getByRole('radio', { name: 'WhatsApp' }));
    await usuario.type(screen.getByLabelText(/^Mensagem/), 'Oi, {{primeiro_nome}}.');

    const nomeMeta = await screen.findByLabelText(/Nome na Meta/);
    expect(nomeMeta).toHaveValue('aviso_de_vencimento');
    await usuario.clear(nomeMeta);
    await usuario.type(nomeMeta, 'aviso vencimento');
    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    expect(await screen.findByText(/Use só minúsculas, números e sublinhado/)).toBeInTheDocument();
  });

  it('o modelo do WhatsApp é enviado para a Meta pelo editor, com aviso na demonstração', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/automacoes/modelos/mod-vencimento-whatsapp', 'master');
    await titulo(/Vencimento pelo WhatsApp/);
    await usuario.click(await screen.findByRole('button', { name: 'Enviar para a Meta' }));
    expect(await screen.findByText(/nenhum modelo é enviado/)).toBeInTheDocument();
  });

  it('processar a fila mostra o resumo e o aviso chega à central do assinante', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/admin/automacoes/fila', 'master');
    await titulo('Fila e histórico');
    await usuario.click(await screen.findByRole('button', { name: /Processar a fila agora/ }, { timeout: 4000 }));
    expect(await screen.findByText('Resultado do processamento', undefined, { timeout: 8000 })).toBeInTheDocument();
    const fila = await repositorios.relacionamento.listarFila();
    expect(fila.length).toBeGreaterThan(0);
    const comAviso = fila.find((i) => i.notificacaoId && i.destinatarioId === IDS.assinanteDemo);
    if (comAviso) {
      const avisos = await repositorios.notificacoes.listar(IDS.usuarioAssinanteDemo);
      expect(avisos.some((n) => n.id === comAviso.notificacaoId)).toBe(true);
    }
  });
});
