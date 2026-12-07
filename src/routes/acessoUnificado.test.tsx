/**
 * Diretriz de acesso unificado, seção 12: um login, destino Hoje para todos os perfis,
 * navegação entre ambientes sem novo login e permissões preservadas.
 */
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { planoDoTitular, SENHA_DEMONSTRACAO } from '@/adapters/mock/baseLocal';
import { IDS } from '@/mocks/dados';
import { contarAssinantes, listarAssinantes } from '@/services/assinantes';
import { listarRegistros, salvarRegistro } from '@/services/diario';
import { lerPreferencia } from '@/storage/preferenciasLocais';
import { renderizarApp, type PerfilTeste } from '@/tests/auxiliares';
import { ACESSO_INSTITUCIONAL, planoLibera, temAcessoInstitucional } from '@/utils/acessoInstitucional';

const titulo = (nome: string | RegExp) => screen.findByRole('heading', { level: 1, name: nome }, { timeout: 3000 });
function primeiro<T>(lista: T[]): T {
  const [item] = lista;
  if (item === undefined) throw new Error('Lista vazia');
  return item;
}
const ehTexto = (v: unknown): v is string => typeof v === 'string';
const sessaoGravada = () => lerPreferencia('sessao-demonstrativa', ehTexto);
const SAUDACAO: Record<PerfilTeste, RegExp> = { assinante: /, Maria!$/, administrador: /, Carla!$/, master: /, Operação!$/ };
const EMAIL: Record<PerfilTeste, string> = {
  assinante: 'maria.aparecida.souza@exemplo.invalid',
  administrador: 'carla.mendes@exemplo.invalid',
  master: 'operacao@exemplo.invalid',
};

describe('login unificado', () => {
  it.each<PerfilTeste>(['assinante', 'administrador', 'master'])('%s entra e chega a Hoje', async (perfil) => {
    const { roteador } = renderizarApp('/entrar');
    await titulo('Entrar na minha conta');
    await userEvent.type(screen.getByLabelText('E-mail'), EMAIL[perfil]);
    await userEvent.type(screen.getByLabelText('Senha'), SENHA_DEMONSTRACAO);
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(roteador.state.location.pathname).toBe('/app/hoje'));
    await titulo(SAUDACAO[perfil]);
    expect(screen.getByRole('navigation', { name: /principal/i })).toBeInTheDocument();
  });
});

describe('assinante', () => {
  it('não vê a Área administrativa e não abre os painéis', async () => {
    renderizarApp('/app/perfil', 'assinante');
    await titulo('Meu Perfil');
    await screen.findByText('Maria Aparecida Souza');
    expect(screen.queryByText('Área administrativa')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Acessar painel administrativo 365|Acessar ADM Master/ })).not.toBeInTheDocument();
  });

  it('não abre o ADM Master pelo endereço', async () => {
    renderizarApp('/master', 'assinante');
    await titulo('Esta página não está disponível para a sua conta');
  });
});

describe('Administrador 365', () => {
  it('usa o app, abre o painel, volta ao app e mantém a mesma sessão', async () => {
    const { roteador } = renderizarApp('/app/perfil', 'administrador');
    const sessao = sessaoGravada();
    const area = await screen.findByRole('region', { name: 'Área administrativa' });
    expect(within(area).queryByRole('link', { name: /Acessar ADM Master/ })).not.toBeInTheDocument();
    await userEvent.click(within(area).getByRole('link', { name: /Acessar painel administrativo 365/ }));
    await titulo('Dashboard');
    expect(roteador.state.location.pathname).toBe('/admin');
    expect(screen.queryByRole('link', { name: 'Acessar ADM Master' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Voltar ao aplicativo' }));
    await titulo(SAUDACAO.administrador);
    expect(roteador.state.location.pathname).toBe('/app/hoje');
    expect(sessaoGravada()).toBe(sessao);
  });

  it('não abre o ADM Master pelo endereço', async () => {
    renderizarApp('/master', 'administrador');
    expect(await screen.findByRole('heading', { name: 'Você não tem acesso a esta área' })).toBeInTheDocument();
  });

  it('Minha assinatura identifica o acesso da equipe, sem cobrança', async () => {
    renderizarApp('/app/perfil/assinatura', 'administrador');
    expect(await screen.findByText('Acesso da equipe')).toBeInTheDocument();
  });
});

describe('ADM Master', () => {
  it('abre o aplicativo em Hoje e alterna entre os três ambientes sem novo login', async () => {
    const { roteador } = renderizarApp('/', 'master');
    await titulo(SAUDACAO.master);
    expect(roteador.state.location.pathname).toBe('/app/hoje');
    const sessao = sessaoGravada();

    await userEvent.click(within(screen.getByRole('navigation', { name: /principal/i })).getByRole('link', { name: 'Perfil' }));
    const area = await screen.findByRole('region', { name: 'Área administrativa' });
    expect(within(area).getByRole('link', { name: /Acessar ADM Master/ })).toBeInTheDocument();
    await userEvent.click(within(area).getByRole('link', { name: /Acessar painel administrativo 365/ }));
    await titulo('Dashboard');

    await userEvent.click(primeiro(screen.getAllByRole('link', { name: 'Acessar ADM Master' })));
    await titulo('Painel Master');
    expect(roteador.state.location.pathname).toBe('/master');

    await userEvent.click(primeiro(screen.getAllByRole('link', { name: 'Acessar painel administrativo 365' })));
    await titulo('Dashboard');
    expect(roteador.state.location.pathname).toBe('/admin');

    await userEvent.click(screen.getByRole('link', { name: 'Voltar ao aplicativo' }));
    await titulo(SAUDACAO.master);
    expect(sessaoGravada()).toBe(sessao);
  });

  it('mantém a autoridade do Master depois de usar o aplicativo', async () => {
    const { roteador } = renderizarApp('/app/hoje', 'master');
    await titulo(SAUDACAO.master);
    await roteador.navigate('/master/auditoria');
    await titulo('Logs e auditoria');
  });

  it('continua conectado depois de atualizar a página', async () => {
    const primeira = renderizarApp('/master', 'master');
    await titulo('Painel Master');
    primeira.unmount();
    const { roteador } = renderizarApp('/master');
    await titulo('Painel Master');
    expect(roteador.state.location.pathname).toBe('/master');
  });

  it('acesso institucional libera conteúdo restrito a outro plano', async () => {
    renderizarApp('/app/escola/series/organizar-a-rotina-com-calma', 'master');
    await titulo(/rotina/i);
    expect(await screen.findByRole('link', { name: 'Começar' })).toBeInTheDocument();
    expect(screen.queryByText('Disponível em outro plano')).not.toBeInTheDocument();
  });
});

describe('segurança e consistência', () => {
  it('registros pessoais ficam em cada conta', async () => {
    const modelo = primeiro(await listarRegistros(IDS.assinanteDemo));
    expect(await listarRegistros(IDS.usuarioMasterDemo)).toEqual([]);
    await salvarRegistro(IDS.usuarioMasterDemo, { ...modelo, id: 'registro-do-master' });
    expect((await listarRegistros(IDS.usuarioMasterDemo)).map((r) => r.id)).toEqual(['registro-do-master']);
    expect((await listarRegistros(IDS.assinanteDemo)).some((r) => r.id === 'registro-do-master')).toBe(false);
  });

  it('contas administrativas não entram na lista nem na contagem de assinantes', async () => {
    const total = await contarAssinantes();
    const { itens } = await listarAssinantes({}, { pagina: 1, tamanho: total });
    expect(itens).toHaveLength(total);
    const usuarios = itens.map((i) => i.assinante.usuarioId);
    expect(usuarios).not.toContain(IDS.usuarioAdminDemo);
    expect(usuarios).not.toContain(IDS.usuarioMasterDemo);
  });

  it('o plano de acesso distingue acesso institucional de assinatura contratada', async () => {
    expect(await planoDoTitular(IDS.usuarioMasterDemo)).toBe(ACESSO_INSTITUCIONAL);
    expect(await planoDoTitular(IDS.usuarioAdminDemo)).toBe(ACESSO_INSTITUCIONAL);
    expect(await planoDoTitular(IDS.assinanteDemo)).toBe(IDS.planoAnual);
  });

  it('regra única de plano e de acesso institucional', () => {
    expect(temAcessoInstitucional('master', null)).toBe(true);
    expect(temAcessoInstitucional('administrador', { situacao: 'ativo' } as never)).toBe(true);
    expect(temAcessoInstitucional('administrador', { situacao: 'suspenso' } as never)).toBe(false);
    expect(temAcessoInstitucional('administrador', null)).toBe(false);
    expect(temAcessoInstitucional('assinante', null)).toBe(false);
    expect(planoLibera([], null)).toBe(true);
    expect(planoLibera(['p1'], 'p1')).toBe(true);
    expect(planoLibera(['p1'], 'p2')).toBe(false);
    expect(planoLibera(['p1'], null)).toBe(false);
    expect(planoLibera(['p1'], ACESSO_INSTITUCIONAL)).toBe(true);
  });
});
