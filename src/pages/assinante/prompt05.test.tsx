import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usoMock } from '@/adapters/mock/conteudos';
import { IDS } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { lerPreferencia } from '@/storage/preferenciasLocais';
import { audioSimulado } from '@/tests/audio';
import { ConexaoContexto, renderizarApp } from '@/tests/auxiliares';

const MARIA = IDS.assinanteDemo;
const titulo = (nome: string | RegExp) => screen.findByRole('heading', { name: nome }, { timeout: 3000 });
/** Botões de conteúdo trazem o título em texto para leitores de tela: "Ouvir: título". */
const nomeBotao = (nome: string | RegExp) => (typeof nome === 'string' ? new RegExp(`^${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(:|$)`) : nome);
const botao = async (nome: string | RegExp) => within(await screen.findByRole('main', {}, { timeout: 3000 })).findByRole('button', { name: nomeBotao(nome) }, { timeout: 3000 });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  // Só o relógio de datas é fixado: domingo, 6 de dezembro de 2026, 9h em Recife.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-06T09:00:00-03:00'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  ConexaoContexto.ficarOnline();
});

describe('Hoje (A16)', () => {
  it('mostra saudação, mensagem, pausa diária, humor e os seis módulos', async () => {
    renderizarApp('/app/hoje', 'assinante');
    await titulo('Bom dia, Maria!');
    expect(screen.getByText('domingo, 6 de dezembro')).toBeInTheDocument();
    expect(await titulo('Perdoar no seu tempo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: nomeBotao('Ouvir áudio de hoje') })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Como você está hoje?' })).toBeInTheDocument();
    for (const modulo of ['Minha Espiritualidade', 'Minha Mente', 'Meu Diário', 'Meu Planner', 'Preciso de uma Pausa', 'Escola da Vida']) {
      expect(screen.getByRole('link', { name: new RegExp(modulo) })).toBeInTheDocument();
    }
    // O avatar do cabeçalho leva ao perfil da própria assinante.
    expect(screen.getByRole('link', { name: 'Meu Perfil' })).toHaveAttribute('href', '/app/perfil');
  });

  it('o áudio começa com um toque, segue no mini player e registra o progresso', async () => {
    const { roteador } = renderizarApp('/app/hoje', 'assinante');
    await userEvent.click(await botao('Ouvir áudio de hoje'));
    expect(await botao('Pausar')).toBeInTheDocument();
    await act(() => roteador.navigate('/app/mente'));
    await titulo('Minha Mente');
    const mini = screen.getByRole('region', { name: 'Áudio em reprodução' });
    expect(within(mini).getByText('Perdoar no seu tempo')).toBeInTheDocument();
    await userEvent.click(within(mini).getByRole('button', { name: nomeBotao('Pausar') }));
    expect(within(mini).getByRole('button', { name: nomeBotao('Ouvir') })).toBeInTheDocument();
    await waitFor(async () => expect((await usoMock.listarProgresso(MARIA)).map((p) => p.conteudoId)).toContain('cont-atemp-5'));
    await userEvent.click(within(mini).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('region', { name: 'Áudio em reprodução' })).not.toBeInTheDocument();
  });

  it('ouvir até o fim marca como ouvido, sem tocar o próximo sozinho', async () => {
    renderizarApp('/app/hoje', 'assinante');
    await userEvent.click(await botao('Ouvir áudio de hoje'));
    await botao('Pausar');
    act(() => audioSimulado.terminar());
    expect(await screen.findByText('Você já ouviu o áudio de hoje.')).toBeInTheDocument();
    await waitFor(async () => expect((await usoMock.listarProgresso(MARIA))[0]?.concluidoEm).toBeTruthy());
  });

  it('registro de humor é opcional, editável e fica só neste aparelho', async () => {
    const primeiro = renderizarApp('/app/hoje', 'assinante');
    const grupo = await screen.findByRole('group', { name: 'Como você está hoje?' });
    await userEvent.click(within(grupo).getByLabelText(/Bem$/));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Registrado. Obrigado por compartilhar.')).toBeInTheDocument();
    expect(screen.getByText('Bem')).toBeInTheDocument();
    expect((await usoMock.obterHumor(MARIA, '2026-12-06'))?.humor).toBe('bem');
    primeiro.unmount();

    renderizarApp('/app/hoje', 'assinante');
    await userEvent.click(await botao('Mudar minha resposta'));
    await userEvent.click(within(screen.getByRole('group', { name: 'Como você está hoje?' })).getByLabelText(/Muito bem/));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(async () => expect((await usoMock.obterHumor(MARIA, '2026-12-06'))?.humor).toBe('muito_bem'));
  });
});

describe('player completo (A18)', () => {
  it('pausa, retoma, pula 15 segundos e guarda a velocidade', async () => {
    renderizarApp('/app/ouvir/cont-pausa-fe', 'assinante');
    await titulo('Quando a fé parece pequena');
    await userEvent.click(await botao('Ouvir'));
    await userEvent.click(await botao('Avançar 15 s'));
    expect(screen.getByRole('slider')).toHaveValue('15');
    await userEvent.click(screen.getByRole('button', { name: 'Voltar 15 s' }));
    expect(screen.getByRole('slider')).toHaveValue('0');
    await userEvent.selectOptions(screen.getByLabelText('Velocidade'), '1.25');
    expect(lerPreferencia('velocidade-audio', (v): v is number => typeof v === 'number')).toBe(1.25);
    await userEvent.click(screen.getByRole('button', { name: nomeBotao('Pausar') }));
    expect(await botao('Continuar')).toBeInTheDocument();
  });

  it('sem internet e sem download, explica que o áudio volta com a conexão', async () => {
    renderizarApp('/app/ouvir/cont-pausa-fe', 'assinante');
    await titulo('Quando a fé parece pequena');
    act(() => ConexaoContexto.ficarOffline());
    await userEvent.click(await botao('Ouvir'));
    expect(await screen.findByText('Este áudio não foi baixado para ouvir sem internet.')).toBeInTheDocument();
  });

  it('arquivo indisponível mostra erro claro com nova tentativa', async () => {
    audioSimulado.falharMidia();
    renderizarApp('/app/ouvir/cont-pausa-fe', 'assinante');
    await userEvent.click(await botao('Ouvir'));
    expect(await screen.findByText('Não conseguimos reproduzir este áudio')).toBeInTheDocument();
    audioSimulado.falharMidia(false);
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await botao('Pausar')).toBeInTheDocument();
  });
});

describe('conteúdo, favoritos e downloads (A30)', () => {
  it('favoritar persiste e aparece nos favoritos do módulo', async () => {
    const { roteador } = renderizarApp('/app/conteudo/cont-mente-limites-1', 'assinante');
    await titulo('Dizer não sem culpa');
    await userEvent.click(screen.getByRole('button', { name: nomeBotao('Favoritar') }));
    expect(await screen.findByRole('button', { name: nomeBotao('Favorito'), pressed: true })).toBeInTheDocument();
    expect(await usoMock.listarFavoritos(MARIA)).toEqual(['cont-mente-limites-1']);
    await act(() => roteador.navigate('/app/mente'));
    const favoritos = (await titulo('Meus favoritos')).closest('section') as HTMLElement;
    expect(await within(favoritos).findByText('Dizer não sem culpa')).toBeInTheDocument();
  });

  it('abrir não conclui; concluir a leitura exige um toque', async () => {
    renderizarApp('/app/conteudo/cont-mente-limites-1', 'assinante');
    await titulo('Dizer não sem culpa');
    expect(await usoMock.listarProgresso(MARIA)).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Marcar como lido' }));
    expect(await screen.findByText('Você concluiu esta leitura.')).toBeInTheDocument();
  });

  it('baixa o áudio para ouvir sem internet e permite remover', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(new Uint8Array(500), { headers: { 'content-length': '500', 'content-type': 'audio/webm' } }));
    renderizarApp('/app/conteudo/cont-pausa-fe', 'assinante');
    await titulo('Quando a fé parece pequena');
    await userEvent.click(await botao('Baixar para ouvir sem internet'));
    expect(await screen.findByText('Disponível sem internet')).toBeInTheDocument();
    act(() => ConexaoContexto.ficarOffline());
    await userEvent.click(screen.getByRole('button', { name: nomeBotao('Ouvir') }));
    expect(await botao('Pausar')).toBeInTheDocument();
    expect(audioSimulado.ultimo()?.getAttribute('src')).toMatch(/^blob:/); // toca o arquivo guardado no aparelho
    await userEvent.click(screen.getByRole('button', { name: nomeBotao('Remover download') }));
    expect(await botao('Baixar para ouvir sem internet')).toBeInTheDocument();
  });

  it('download com falha avisa e oferece nova tentativa', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('sem rede'));
    renderizarApp('/app/conteudo/cont-pausa-fe', 'assinante');
    await userEvent.click(await botao('Baixar para ouvir sem internet'));
    expect(await screen.findByText('Não conseguimos baixar agora.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});

describe('Minha Espiritualidade (A20 a A26)', () => {
  it('oração da manhã: marcar como realizada entra no histórico', async () => {
    const { roteador } = renderizarApp('/app/espiritualidade/oracao/manha', 'assinante');
    await titulo('Oração da manhã');
    expect(screen.getByText('Senhor, obrigado por este novo dia.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Marcar como realizada' }));
    expect(await screen.findByText('Você marcou esta prática hoje.')).toBeInTheDocument();
    await act(() => roteador.navigate('/app/espiritualidade/historico'));
    await titulo('Minhas práticas');
    expect(screen.getByText('Oração da manhã')).toBeInTheDocument();
  });

  it('oração da noite fica aberta a qualquer hora', async () => {
    renderizarApp('/app/espiritualidade/oracao/noite', 'assinante');
    expect(await titulo('Oração da noite')).toBeInTheDocument();
  });

  it('exame de consciência pode parar e continuar da mesma etapa, sem pontuação', async () => {
    const primeiro = renderizarApp('/app/espiritualidade/exame', 'assinante');
    await titulo('Exame de consciência da noite');
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(await titulo('Pedir luz')).toBeInTheDocument();
    primeiro.unmount();

    renderizarApp('/app/espiritualidade/exame', 'assinante');
    expect(await titulo('Pedir luz')).toBeInTheDocument();
    for (let i = 0; i < 3; i++) await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Concluir prática' }));
    expect(await titulo('Prática concluída')).toBeInTheDocument();
    expect(screen.queryByText(/pontos|nota/i)).not.toBeInTheDocument();
    expect((await usoMock.listarPraticas(MARIA))[0]?.tipo).toBe('exame_consciencia');
  });

  it('Evangelho sem fonte autorizada não inventa texto bíblico', async () => {
    renderizarApp('/app/espiritualidade/evangelho', 'assinante');
    await titulo('Evangelho do dia');
    expect(await screen.findByText('Leitura em preparação')).toBeInTheDocument();
    expect(screen.getByText('Tempo do Advento')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Compartilhar' })).not.toBeInTheDocument();
  });

  it('Homilia dominical mostra a reflexão do domingo e os domingos anteriores', async () => {
    renderizarApp('/app/espiritualidade/homilia', 'assinante');
    await titulo('Homilia dominical');
    expect(await screen.findByText('Antes de ler, faça um instante de silêncio.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Domingos anteriores' })).toBeInTheDocument();
  });

  it('Evangelho sem registro para a data mostra estado vazio', async () => {
    vi.setSystemTime(new Date('2027-03-01T09:00:00-03:00'));
    renderizarApp('/app/espiritualidade/evangelho', 'assinante');
    expect(await screen.findByText('O Evangelho de hoje ainda não foi publicado')).toBeInTheDocument();
  });

  it('retiros listam o Retiro Quaresmal e abrem as etapas', async () => {
    renderizarApp('/app/espiritualidade/retiros', 'assinante');
    // A edição de 2027 ainda não começou: aparece com a data e as etapas fechadas (PROMPT 06).
    const links = await screen.findAllByRole('link', { name: /Retiro Quaresmal/ });
    expect(links).toHaveLength(2);
    await userEvent.click(links.find((l) => !l.textContent?.includes('2026')) as HTMLElement);
    await titulo('Retiro Quaresmal');
    expect(await screen.findByText('Começa em 10 de fevereiro')).toBeInTheDocument();
    expect(screen.getByText('Etapa 1:')).toBeInTheDocument();
    expect(screen.getByText('Começar com verdade')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Começar com verdade/ })).not.toBeInTheDocument();
  });
});

describe('Minha Mente e Preciso de uma Pausa', () => {
  it('Minha Mente mostra as 11 categorias, o aviso de cuidado e busca', async () => {
    renderizarApp('/app/mente', 'assinante');
    await titulo('Minha Mente');
    expect(screen.getByRole('link', { name: 'Quando procurar ajuda' })).toBeInTheDocument();
    for (const nome of ['Autoestima', 'Identidade', 'Autoconhecimento', 'Relacionamentos', 'Ansiedade', 'Limites saudáveis', 'Culpa', 'Perdão', 'Solidão', 'Cansaço emocional', 'Recomeços']) {
      expect(await screen.findByRole('link', { name: new RegExp(`^${nome}`) })).toBeInTheDocument();
    }
    expect(await screen.findByRole('link', { name: /Fortemente/ })).toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar em Minha Mente' }), 'respirar');
    expect(await screen.findByRole('link', { name: /Respirar antes de responder/ })).toBeInTheDocument();
  });

  it('Pausa: escolher um tema traz um áudio recomendado e conteúdos relacionados', async () => {
    renderizarApp('/app/pausa', 'assinante');
    await titulo('Preciso de uma Pausa');
    expect(screen.getByRole('heading', { name: 'O que você precisa ouvir hoje?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ajuda com o aplicativo' })).toHaveAttribute('href', '/app/ajuda');
    await userEvent.click(await screen.findByRole('link', { name: /^Ansiedade/ }));
    await titulo('Ansiedade');
    expect(await titulo('Um minuto para respirar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: nomeBotao('Ouvir') })).toBeInTheDocument();
    expect(await titulo('Para continuar cuidando')).toBeInTheDocument();
  });

  it('a orientação de apoio não inventa contatos', async () => {
    renderizarApp('/app/apoio', 'assinante');
    await titulo('Quando procurar ajuda');
    expect(screen.getByRole('main').textContent).not.toMatch(/\b(1\d{2}|0800[\d ]*)\b/); // nenhum número de atendimento até a validação (PD-095)
  });

  it('Meu Planner deixou de estar em preparação (PROMPT 07)', async () => {
    renderizarApp('/app/planner', 'assinante');
    await titulo('Meu Planner');
    expect(screen.queryByText('Este espaço está em preparação')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Prioridades' })).toBeInTheDocument();
  });
});

describe('avisos (A17)', () => {
  it('marcar todos como lidos zera o contador do cabeçalho', async () => {
    renderizarApp('/app/avisos', 'assinante');
    await titulo('Avisos');
    const contador = await screen.findByRole('button', { name: /^Avisos, \d+ novos?$/ });
    expect(contador).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Marcar todos como lidos' }));
    expect((await screen.findAllByText('Nenhum aviso novo.')).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Avisos' })).toBeInTheDocument();
  });
});
