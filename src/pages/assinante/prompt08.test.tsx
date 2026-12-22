import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { simularAssinatura } from '@/adapters/mock/demonstracao';
import { repositoriosMock } from '@/adapters/mock/index';
import { conteudos } from '@/mocks/conteudos';
import { IDS, assinantes } from '@/mocks/dados';
import { fecharBanco } from '@/storage/bancoLocal';
import { ConexaoContexto, renderizarApp } from '@/tests/auxiliares';

const MARIA = IDS.assinanteDemo;
const NUMERO = assinantes.find((a) => a.id === MARIA)?.numeroPublico ?? 'sem-numero';
const repo = repositoriosMock;
const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 4000 });
const principal = () => screen.findByRole('main', {}, { timeout: 4000 });
const botao = async (nome: string | RegExp) => within(await principal()).findByRole('button', { name: nome }, { timeout: 4000 });
const link = async (nome: string | RegExp) => within(await principal()).findByRole('link', { name: nome }, { timeout: 4000 });
/** Termos de bastidores financeiros que nunca aparecem para o assinante (seção 31). */
const INTERNO = /split|floxhub|repasse|benefici[áa]ri|carteira|saque|regra financeira|demonstracao-1/i;

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-07T09:00:00-03:00'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  ConexaoContexto.ficarOnline();
});

describe('Meu Perfil (A60)', () => {
  it('organiza caminhada, conteúdos, assinatura e conta, com ações da situação atual', async () => {
    renderizarApp('/app/perfil', 'assinante');
    await titulo('Meu Perfil');
    for (const grupo of ['Minha caminhada', 'Meus conteúdos', 'Minha assinatura', 'Minha conta']) expect(await screen.findByRole('heading', { level: 2, name: grupo })).toBeInTheDocument();
    expect(await screen.findByText(NUMERO)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Renovar assinatura/ })).toHaveAttribute('href', '/app/planos?acao=renovar');
    expect(screen.queryByRole('link', { name: /Reativar minha assinatura/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Meus comprovantes/ })).toHaveAttribute('href', '/app/perfil/pagamentos?situacao=confirmado');
  });

  it('conta da equipe não vê o grupo de assinatura', async () => {
    renderizarApp('/app/perfil', 'administrador');
    await titulo('Meu Perfil');
    await screen.findByRole('heading', { level: 2, name: 'Minha conta' });
    expect(screen.queryByRole('heading', { level: 2, name: 'Minha assinatura' })).not.toBeInTheDocument();
  });
});

describe('Editar meus dados (A61)', () => {
  it('salva o nome na mesma base da sessão e não deixa editar o número', async () => {
    renderizarApp('/app/perfil/editar', 'assinante');
    await titulo('Editar meus dados');
    expect(screen.getByText(NUMERO)).toBeInTheDocument();
    expect(screen.queryByDisplayValue(NUMERO)).not.toBeInTheDocument();
    const nome = screen.getByLabelText(/Nome completo/);
    await userEvent.clear(nome);
    await userEvent.type(nome, 'Maria Aparecida Souza Lima');
    await userEvent.click(await botao('Salvar alterações'));
    expect(await screen.findByText('Seus dados foram atualizados.')).toBeInTheDocument();
    expect((await repo.assinantes.obter(MARIA))?.assinante.nome).toBe('Maria Aparecida Souza Lima');
  });

  it('troca de e-mail pede confirmação demonstrativa e não diz que foi verificada', async () => {
    renderizarApp('/app/perfil/editar', 'assinante');
    await titulo('Editar meus dados');
    const email = screen.getByLabelText(/E-mail/);
    await userEvent.clear(email);
    await userEvent.type(email, 'maria.nova@exemplo.invalid');
    await userEvent.click(await botao('Salvar alterações'));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText(/nenhuma mensagem é enviada/)).toBeInTheDocument();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar troca' }));
    expect(await screen.findByText('Seus dados foram atualizados.')).toBeInTheDocument();
    expect(screen.queryByText(/verificad/i)).not.toBeInTheDocument();
    expect((await repo.assinantes.obter(MARIA))?.email).toBe('maria.nova@exemplo.invalid');
  });

  it('mostra o erro no campo quando o celular está incompleto', async () => {
    renderizarApp('/app/perfil/editar', 'assinante');
    await titulo('Editar meus dados');
    const cel = screen.getByLabelText(/Celular com DDD/);
    await userEvent.clear(cel);
    await userEvent.type(cel, '8199');
    await userEvent.click(await botao('Salvar alterações'));
    expect(await screen.findByText(/Confira o celular/)).toBeInTheDocument();
  });
});

describe('Minha Jornada 365, histórico e favoritos', () => {
  it('cada indicador leva ao histórico com a mesma contagem', async () => {
    const audio = conteudos.find((c) => c.tipoMidia === 'audio' && c.planosAutorizados.length === 0);
    expect(audio).toBeDefined();
    const em = '2026-12-06T10:00:00.000Z';
    await repo.uso.salvarProgresso(MARIA, { conteudoId: audio?.id ?? '', posicaoSegundos: 300, duracaoSegundos: 300, iniciadoEm: em, atualizadoEm: em, concluidoEm: em });
    renderizarApp('/app/perfil/jornada', 'assinante');
    await titulo('Minha Jornada 365');
    const indicador = await link(/Áudios ouvidos até o fim: 1\. Ver a lista/);
    expect(indicador.getAttribute('href')).toMatch(/\/app\/perfil\/historico\?.*indicador=audios/);
    await userEvent.click(indicador);
    await titulo('Meu histórico');
    const lista = await screen.findByRole('list', { name: 'Registros do histórico' });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(1);
    expect(within(lista).getByText(audio?.titulo ?? '')).toBeInTheDocument();
  });

  it('favorito que saiu do acervo continua listado e pode ser removido', async () => {
    await repo.uso.definirFavorito(MARIA, 'conteudo-que-saiu', true, 'conteudo');
    renderizarApp('/app/perfil/favoritos', 'assinante');
    await titulo('Meus favoritos');
    const lista = await screen.findByRole('list', { name: 'Favoritos' });
    const item = within(lista).getByText('Conteúdo que não está mais disponível').closest('li');
    expect(item).not.toBeNull();
    await userEvent.click(within(item as HTMLElement).getByRole('button', { name: 'Remover dos favoritos' }));
    await waitFor(async () => expect(await repo.uso.listarFavoritos(MARIA)).not.toContain('conteudo-que-saiu'));
  });
});

describe('Minha assinatura (A65) e planos (A66)', () => {
  it('separa conta, assinatura, pagamento, renovação e acesso, e mostra só as ações cabíveis', async () => {
    renderizarApp('/app/perfil/assinatura', 'assinante');
    await titulo('Minha assinatura');
    const situacao = await screen.findByRole('region', { name: 'Situação em detalhe' });
    for (const rotulo of ['Conta', 'Assinatura', 'Último pagamento', 'Renovação', 'Acesso aos conteúdos']) expect(within(situacao).getByText(rotulo)).toBeInTheDocument();
    expect(within(situacao).getByText('Liberado')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Seu plano' })).getByText('Valor contratado')).toBeInTheDocument();
    expect(await link('Renovar minha assinatura')).toHaveAttribute('href', '/app/planos?acao=renovar');
    expect(await link('Alterar meu plano')).toBeInTheDocument();
    expect(await link('Solicitar cancelamento')).toBeInTheDocument();
    // Plano anual é pagamento único: não tem renovação automática para gerenciar.
    expect(screen.queryByRole('link', { name: 'Gerenciar renovação' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Reativar minha assinatura' })).not.toBeInTheDocument();
    const historico = await screen.findByRole('list', { name: 'Histórico da assinatura' });
    expect(within(historico).getByText('Assinatura contratada')).toBeInTheDocument();
    expect((await principal()).textContent).not.toMatch(INTERNO);
  });

  it('assinatura vencida oferece reativação, mantém o número e não oferece cancelamento', async () => {
    await simularAssinatura(MARIA, 'expirada');
    renderizarApp('/app/perfil/assinatura', 'assinante');
    await titulo('Minha assinatura');
    expect(await link('Reativar minha assinatura')).toHaveAttribute('href', '/app/planos');
    expect(screen.getByText(NUMERO)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Solicitar cancelamento' })).not.toBeInTheDocument();
  });

  it('compara os planos pelo valor total, duração e cobrança, sem apelos de urgência', async () => {
    renderizarApp('/app/planos?acao=renovar', 'assinante');
    await titulo('Renovar assinatura');
    const lista = await screen.findByRole('list', { name: 'Planos' });
    const cartoes = within(lista).getAllByRole('article');
    expect(cartoes).toHaveLength(3);
    // Renovar: o plano atual aparece primeiro e identificado.
    expect(within(cartoes[0] as HTMLElement).getByText('Seu plano atual')).toBeInTheDocument();
    expect(within(cartoes[0] as HTMLElement).getByRole('link', { name: 'Renovar este plano: Anual' })).toHaveAttribute('href', `/app/checkout/${IDS.planoAnual}`);
    expect(within(lista).getByRole('link', { name: 'Trocar para este plano: Mensal' })).toBeInTheDocument();
    expect(within(lista).getAllByText(/Não é uma mensalidade/).length).toBeGreaterThan(0);
    expect(within(lista).getAllByText(/Valor só para comparar/).length).toBeGreaterThan(0);
    expect((await principal()).textContent).not.toMatch(/mais popular|últimas vagas|só hoje|desconto|oferta imperdível/i);
  });

  it('conta da equipe vê que planos e pagamentos não se aplicam', async () => {
    renderizarApp('/app/planos', 'administrador');
    await titulo('Planos disponíveis');
    expect(await screen.findByText(/Planos, pagamentos e comprovantes não se aplicam/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Planos' })).not.toBeInTheDocument();
  });
});

describe('Checkout demonstrativo (A67 a A70)', () => {
  it('contratação por PIX: resumo, código fictício, verificação, confirmação simulada e acesso', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    renderizarApp(`/app/checkout/${IDS.planoMensal}`, 'assinante');
    await titulo('Mensal');
    const resumo = screen.getByLabelText('Resumo da contratação');
    expect(within(resumo).getByText('Valor total')).toBeInTheDocument();
    expect(within(resumo).getAllByText(/R\$\s120,00/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Começa quando o pagamento for confirmado/)).toBeInTheDocument();
    await userEvent.click(await botao('Confirmar e pagar com PIX'));

    await titulo('Pagar com PIX');
    expect(await screen.findByRole('img', { name: /Não serve para pagar/ })).toBeInTheDocument();
    expect(screen.getByText(/DEMONSTRACAO\.365TODOSANTODIA\..*NAO-PAGAVEL/)).toBeInTheDocument();
    expect(screen.getByText('Abra o aplicativo do seu banco e escolha pagar com PIX.')).toBeInTheDocument();
    // Dizer que pagou não libera nada: só a confirmação.
    await userEvent.click(await botao('Verificar pagamento'));
    expect(await screen.findByText(/Ainda não recebemos a confirmação/)).toBeInTheDocument();
    expect((await repo.assinaturas.obterAtual(MARIA))?.situacao).toBe('pendente');

    await userEvent.click(await botao('Simular pagamento confirmado'));
    await titulo('Resultado do pagamento');
    expect(await screen.findByRole('heading', { name: 'Sua assinatura está ativa' })).toBeInTheDocument();
    expect(await link('Começar minha jornada')).toHaveAttribute('href', '/app/hoje');
    expect(await link('Entrar no grupo do WhatsApp')).toHaveAttribute('href', 'https://chat.whatsapp.com/C7ZPYCPVhtU6A06SZMeCO4');
    expect((await repo.assinaturas.obterAtual(MARIA))?.situacao).toBe('ativa');
    expect(screen.getByText(/Nenhuma cobrança real foi feita/)).toBeInTheDocument();
  });

  it('cartão recusado não libera acesso e oferece tentar de novo', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    renderizarApp(`/app/checkout/${IDS.planoAnual}`, 'assinante');
    await titulo('Anual');
    await userEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/ }));
    await userEvent.selectOptions(screen.getByLabelText(/Em quantas vezes/), '12');
    expect(within(screen.getByLabelText('Resumo da contratação')).getByText(/12 parcelas de/)).toBeInTheDocument();
    await userEvent.click(await botao('Confirmar e pagar com cartão'));
    await titulo('Pagar com cartão');
    expect(screen.queryByLabelText(/número do cartão|código de segurança|cvv/i)).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('radio', { name: /final 0002/ }));
    await userEvent.click(await botao(/^Pagar R\$/));
    await titulo('Resultado do pagamento');
    expect(await screen.findByText('O pagamento não foi aprovado')).toBeInTheDocument();
    expect(await link('Tentar de novo')).toHaveAttribute('href', `/app/checkout/${IDS.planoAnual}`);
    expect((await repo.assinaturas.obterAtual(MARIA))?.situacao).toBe('pendente');
  });

  it('falha de comunicação com o banco não cobra e mantém a pessoa na tela', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    renderizarApp(`/app/checkout/${IDS.planoAnual}`, 'assinante');
    await titulo('Anual');
    await userEvent.click(screen.getByRole('radio', { name: /Cartão de crédito/ }));
    await userEvent.click(await botao('Confirmar e pagar com cartão'));
    await titulo('Pagar com cartão');
    await userEvent.click(await screen.findByRole('radio', { name: /final 0003/ }));
    await userEvent.click(await botao(/^Pagar R\$/));
    expect(await screen.findByText('Não conseguimos falar com o banco')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Pagar com cartão' })).toBeInTheDocument();
  });

  it('toque duplo em confirmar cria um só pagamento', async () => {
    await simularAssinatura(MARIA, 'sem_assinatura');
    renderizarApp(`/app/checkout/${IDS.planoMensal}`, 'assinante');
    await titulo('Mensal');
    await userEvent.dblClick(await botao('Confirmar e pagar com PIX'));
    await titulo('Pagar com PIX');
    const abertos = (await repo.pagamentos.listar(MARIA)).filter((p) => p.situacao === 'aguardando');
    expect(abertos).toHaveLength(1);
  });

  it('troca de plano informa que começa no fim do período e não cobra proporcional', async () => {
    renderizarApp(`/app/checkout/${IDS.planoTrimestral}`, 'assinante');
    await titulo('Trimestral');
    expect(screen.getByText('Trocar de plano')).toBeInTheDocument();
    expect(screen.getByText(/Seu plano atual continua até 05\/12\/2027.*Não há cobrança proporcional/)).toBeInTheDocument();
  });

  it('sem internet, o pagamento não começa', async () => {
    ConexaoContexto.ficarOffline();
    renderizarApp(`/app/checkout/${IDS.planoMensal}`, 'assinante');
    await titulo('Mensal');
    expect(screen.getByText(/Para contratar, renovar ou trocar de plano, é preciso estar conectado/)).toBeInTheDocument();
    expect(await botao(/Confirmar e pagar/)).toBeDisabled();
  });
});

describe('Pagamentos (A72), comprovante (A73) e reembolso', () => {
  it('filtra comprovantes, abre o detalhe e baixa um documento sem validade fiscal', async () => {
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blobs.push(b as Blob);
      return 'blob:teste';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    renderizarApp('/app/perfil/pagamentos?situacao=confirmado', 'assinante');
    await titulo('Meus comprovantes');
    const lista = await screen.findByRole('list', { name: 'Pagamentos' });
    const itens = within(lista).getAllByRole('link');
    expect(itens.length).toBeGreaterThan(0);
    for (const i of itens) expect(i.textContent).toMatch(/Pagamento confirmado/);
    expect((await principal()).textContent).not.toMatch(INTERNO);
    await userEvent.click(itens[0] as HTMLElement);
    await titulo('Comprovante');
    expect(screen.getByText(/Sem validade financeira. Não é nota fiscal/)).toBeInTheDocument();
    await userEvent.click(await botao('Baixar comprovante'));
    const texto = await blobs[0]?.text();
    expect(texto).toMatch(/COMPROVANTE DEMONSTRATIVO/);
    expect(texto).toMatch(/Não é nota fiscal/);
    expect(texto).toMatch(new RegExp(NUMERO));
    expect(texto).not.toMatch(INTERNO);
  });

  it('o pagamento recusado aparece no filtro de situação', async () => {
    renderizarApp('/app/perfil/pagamentos', 'assinante');
    await titulo('Meus pagamentos');
    await screen.findByRole('list', { name: 'Pagamentos' });
    await userEvent.selectOptions(screen.getByLabelText('Situação'), 'recusado');
    const lista = await screen.findByRole('list', { name: 'Pagamentos' });
    expect(within(lista).getAllByRole('link')).toHaveLength(1);
    expect(within(lista).getByText('Pagamento recusado')).toBeInTheDocument();
  });

  it('pedido de reembolso fica em análise, sem aprovação automática', async () => {
    const confirmado = (await repo.pagamentos.listar(MARIA)).find((p) => p.situacao === 'confirmado');
    renderizarApp(`/app/perfil/pagamentos/${confirmado?.id ?? ''}/reembolso`, 'assinante');
    await titulo('Pedir reembolso');
    expect(await screen.findByText('O pedido passa por análise. A aprovação não é automática.')).toBeInTheDocument();
    await userEvent.click(await botao('Registrar pedido de reembolso'));
    expect(await screen.findByText('Pedido em análise')).toBeInTheDocument();
    // PROMPT 12: o pedido chega à equipe financeira; a assinatura não muda até a resposta.
    expect(screen.getByText(/a equipe analisa cada pedido/)).toBeInTheDocument();
    expect(screen.getByText(/sua assinatura continua como está/)).toBeInTheDocument();
  });
});

describe('Gerenciamento: cancelamento e renovação', () => {
  it('cancela sem obstáculo, com motivo opcional, e mantém o acesso até o vencimento', async () => {
    renderizarApp('/app/perfil/assinatura/cancelar', 'assinante');
    await titulo('Cancelar assinatura');
    expect(screen.getByText(/Cancelar não exclui sua conta/)).toBeInTheDocument();
    expect(screen.getByText(/Cancelar não devolve valores já pagos/)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Prefiro não dizer' })).toBeChecked();
    await userEvent.click(await botao('Cancelar minha assinatura'));
    expect(await screen.findByText('Cancelamento registrado')).toBeInTheDocument();
    expect(screen.getByText(/continua até 05\/12\/2027/)).toBeInTheDocument();
    expect((await repo.assinaturas.obterAtual(MARIA))?.situacao).toBe('cancelada');
  });

  it('plano de pagamento único explica que não renova sozinho', async () => {
    renderizarApp('/app/perfil/assinatura/renovacao', 'assinante');
    await titulo('Gerenciar renovação');
    expect(screen.getByText(/pagamento único. Ele não renova sozinho/)).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });
});

describe('Segurança e privacidade (A76, A77) e notificações (A74)', () => {
  it('senha atual errada é recusada; exclusão da conta é separada do cancelamento', async () => {
    renderizarApp('/app/perfil/seguranca', 'assinante');
    await titulo('Segurança e privacidade');
    await userEvent.type(screen.getByLabelText('Senha atual'), 'senha-errada');
    await userEvent.type(screen.getByLabelText(/^Nova senha/), 'nova-senha-365');
    await userEvent.type(screen.getByLabelText('Repita a nova senha'), 'nova-senha-365');
    await userEvent.click(await botao('Alterar senha'));
    expect(await screen.findByText('A senha atual não confere. Confira e tente de novo.')).toBeInTheDocument();

    expect(screen.getByText('Excluir a conta é diferente de cancelar a assinatura.')).toBeInTheDocument();
    await userEvent.click(await botao('Pedir a exclusão da minha conta'));
    const dialogo = await screen.findByRole('dialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Pedir exclusão' }));
    expect(await screen.findByText('Pedido de exclusão registrado')).toBeInTheDocument();
    expect(screen.getByText(/guardado só neste aparelho: nada é excluído e nada é enviado/)).toBeInTheDocument();
    expect((await repo.assinaturas.obterAtual(MARIA))?.situacao).toBe('ativa');
  });

  it('a cópia dos dados não leva senha, cartão nem diário', async () => {
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blobs.push(b as Blob);
      return 'blob:teste';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    renderizarApp('/app/perfil/seguranca', 'assinante');
    await titulo('Segurança e privacidade');
    await userEvent.click(await botao('Baixar uma cópia dos meus dados'));
    expect(await screen.findByText('A cópia dos seus dados foi salva neste aparelho.')).toBeInTheDocument();
    const json = (await blobs[0]?.text()) ?? '';
    expect(json).toMatch(new RegExp(NUMERO));
    expect(json).not.toMatch(/senha|hash|cvv|regraFinanceiraVersao|"diario"|humor/i);
  });

  it('ofertas começam desligadas e avisos da conta ficam ligados no aplicativo', async () => {
    renderizarApp('/app/perfil/notificacoes', 'assinante');
    await titulo('Preferências de notificações');
    const ofertas = screen.getByRole('group', { name: 'Novidades e ofertas' });
    for (const caixa of within(ofertas).getAllByRole('checkbox')) expect(caixa).not.toBeChecked();
    const conta = screen.getByRole('group', { name: 'Avisos da assinatura' });
    const noApp = within(conta).getByRole('checkbox', { name: /No aplicativo/ });
    expect(noApp).toBeChecked();
    expect(noApp).toBeDisabled();
    await userEvent.click(within(ofertas).getByRole('checkbox', { name: /Por e-mail/ }));
    expect(await screen.findByText('Preferência guardada.')).toBeInTheDocument();
    expect(within(ofertas).getByRole('checkbox', { name: /Por e-mail/ })).toBeChecked();
  });
});
