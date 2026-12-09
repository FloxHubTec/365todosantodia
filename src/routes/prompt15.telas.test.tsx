/**
 * PROMPT 15 · Telas do uso sem internet: aviso de conexão com o caminho para "Sem internet",
 * tela A79, Meus downloads (ordenar, remover todos sem tocar no diário, remover antigos pela
 * preferência, falta de espaço), download automático do áudio do dia e diagnóstico no pedido de
 * ajuda. O service worker e a reabertura sem internet são testados no navegador real
 * (tests-pwa/pwa.spec.ts), porque só existem no build de produção.
 */
import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { repositorios } from '@/adapters';
import { CATALOGO_ROTAS } from '@/config/rotas';
import { IDS } from '@/mocks/dados';
import { coletarContextoTecnico } from '@/services/suporte';
import { fecharBanco } from '@/storage/bancoLocal';
import { salvarPreferencia } from '@/storage/preferenciasLocais';
import { ConexaoContexto, renderizarApp } from '@/tests/auxiliares';

const MARIA = IDS.assinanteDemo;
const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 5000 });
const respostaAudio = () => new Response(new Uint8Array(500), { headers: { 'content-length': '500', 'content-type': 'audio/webm' } });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  sessionStorage.clear();
  localStorage.clear();
  ConexaoContexto.ficarOnline();
});
afterEach(() => {
  cleanup();
  ConexaoContexto.ficarOnline();
});

/** Guarda um download de verdade (arquivo na base local), como o botão Baixar faz. */
async function baixar(conteudoId: string) {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(respostaAudio());
  const conteudo = await repositorios.conteudos.obter(conteudoId);
  if (!conteudo) throw new Error('conteúdo da semente ausente');
  await repositorios.downloads.baixar(MARIA, conteudo, { aoProgresso: () => undefined, sinal: new AbortController().signal });
}

describe('rotas do PROMPT 15', () => {
  it('A79 e A11 estão no catálogo como implementadas', () => {
    const ids = CATALOGO_ROTAS.filter((r) => r.prompt === '15' && r.situacao === 'implementada').map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining(['A11', 'A79']));
  });

  it('sem internet: o aviso leva à tela que explica o que funciona e o que precisa de conexão', async () => {
    const usuario = userEvent.setup();
    renderizarApp('/app/hoje', 'assinante');
    await titulo(/Maria/);
    act(() => ConexaoContexto.ficarOffline());
    await usuario.click(await screen.findByRole('link', { name: 'Ver o que funciona sem internet' }));
    expect(await titulo('Sem internet')).toBeInTheDocument();
    expect(screen.getByText('Você está sem internet', { selector: 'strong, p, span, h2, h3, div' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Meu Diário/ })).toHaveAttribute('href', '/app/diario');
    expect(screen.getByText(/Assinar, pagar ou renovar/)).toBeInTheDocument();
    expect(await screen.findByText('Nada baixado ainda')).toBeInTheDocument();
  });

  it('a tela Sem internet lista o que está guardado neste aparelho', async () => {
    await baixar('cont-pausa-fe');
    renderizarApp('/app/sem-internet', 'assinante');
    await titulo('Sem internet');
    expect(await screen.findByRole('link', { name: /Quando a fé parece pequena/ })).toHaveAttribute('href', '/app/ouvir/cont-pausa-fe');
  });
});

describe('Meus downloads (seção 15)', () => {
  it('remover todos pede confirmação e preserva o diário', async () => {
    const usuario = userEvent.setup();
    await baixar('cont-pausa-fe');
    const diarioAntes = (await repositorios.diario.registros.listar(MARIA)).length;
    renderizarApp('/app/perfil/downloads', 'assinante');
    await titulo('Meus downloads');
    expect(await screen.findByText('Disponível sem internet')).toBeInTheDocument();
    await usuario.selectOptions(screen.getByLabelText('Ordenar'), 'maiores');
    await usuario.click(screen.getByRole('button', { name: 'Remover todos os downloads' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText(/Seu diário, seu planner, seus favoritos e seu progresso continuam guardados/)).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Remover todos' }));
    expect(await screen.findByText(/Todos os downloads foram removidos deste aparelho/)).toBeInTheDocument();
    expect(await repositorios.downloads.listar(MARIA)).toEqual([]);
    expect((await repositorios.diario.registros.listar(MARIA)).length).toBe(diarioAntes);
  });

  it('a preferência de remover downloads antigos é aplicada', async () => {
    await baixar('cont-pausa-fe');
    salvarPreferencia(`downloads.${MARIA}`, { automaticoAudioDiario: false, somenteWifi: true, removerAposDias: 30 });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(Date.now() + 40 * 86_400_000));
    renderizarApp('/app/perfil/downloads', 'assinante');
    await titulo('Meus downloads');
    expect(await screen.findByText(/1 download antigo foi removido conforme sua preferência/)).toBeInTheDocument();
    vi.useRealTimers();
    expect(await repositorios.downloads.listar(MARIA)).toEqual([]);
  });

  it('o download automático explica quando espera o Wi-Fi', async () => {
    salvarPreferencia(`downloads.${MARIA}`, { automaticoAudioDiario: true, somenteWifi: true, removerAposDias: null });
    renderizarApp('/app/hoje', 'assinante');
    await titulo(/Maria/);
    expect(await screen.findByText(/Este navegador não informa se a conexão é Wi-Fi/, undefined, { timeout: 5000 })).toBeInTheDocument();
  });

  it('com Wi-Fi não exigido, o áudio do dia é baixado ao abrir Hoje', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(respostaAudio());
    salvarPreferencia(`downloads.${MARIA}`, { automaticoAudioDiario: true, somenteWifi: false, removerAposDias: null });
    renderizarApp('/app/hoje', 'assinante');
    await titulo(/Maria/);
    await waitFor(async () => expect((await repositorios.downloads.listar(MARIA)).some((d) => d.situacao === 'concluido')).toBe(true), { timeout: 5000 });
  });

  it('sem internet, o download automático não tenta', async () => {
    const espiao = vi.spyOn(globalThis, 'fetch');
    salvarPreferencia(`downloads.${MARIA}`, { automaticoAudioDiario: true, somenteWifi: false, removerAposDias: null });
    act(() => ConexaoContexto.ficarOffline());
    renderizarApp('/app/hoje', 'assinante');
    await titulo(/Maria/);
    await new Promise((r) => setTimeout(r, 300));
    expect(espiao).not.toHaveBeenCalled();
  });
});

describe('diagnóstico do aparelho no pedido de ajuda (seção 25)', () => {
  it('leva instalação, uso sem internet, downloads e pendências, sem nomes de arquivos', async () => {
    await baixar('cont-pausa-fe');
    const ctx = await coletarContextoTecnico(MARIA);
    expect(ctx.aplicativo).toMatchObject({ instalado: false, downloads: 1, bytesDownloads: 500 });
    expect(['ativo', 'inativo', 'indisponivel']).toContain(ctx.aplicativo?.serviceWorker);
    expect(JSON.stringify(ctx)).not.toMatch(/cont-pausa-fe|Quando a fé/);
  });
});
