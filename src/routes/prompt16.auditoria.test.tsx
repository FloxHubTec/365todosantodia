/**
 * PROMPT 16 · Auditoria: rotas do catálogo que ainda não eram abertas por endereço em nenhum teste
 * (INVENTARIO_TELAS_FASE_1), o cenário 6 da correspondência administrativa (contratar e ver na
 * ficha da administração) e a entrada sem senha restrita ao desenvolvimento.
 */
import { cleanup, screen } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { repositorios } from '@/adapters';
import { administradores, assinantes, funcoes, IDS } from '@/mocks/dados';
import { iniciarPagamento, pagarComCartao } from '@/services/comercial';
import { obterAcesso, type Operador } from '@/services/gestao';
import { iniciarSessaoSuporte } from '@/services/sessaoSuporte';
import { fecharBanco } from '@/storage/bancoLocal';
import { renderizarApp } from '@/tests/auxiliares';

const MASTER: Operador = { ctx: { perfil: 'master', administrador: null, funcoes }, autor: { id: IDS.usuarioMasterDemo, nome: 'Operação FloxHub' }, perfil: 'master' };
const CARLA: Operador = {
  ctx: { perfil: 'administrador', administrador: administradores.find((a) => a.id === IDS.administradorDemo) ?? null, funcoes },
  autor: { id: IDS.usuarioAdminDemo, nome: 'Carla Mendes' },
  perfil: 'administrador',
};
const titulo = () => screen.findByRole('heading', { level: 1 }, { timeout: 5000 });

beforeEach(async () => {
  await fecharBanco();
  globalThis.indexedDB = new IDBFactory();
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => cleanup());

describe('rotas sem teste direto no inventário (seção 3)', () => {
  it.each<[string, 'assinante' | 'master' | undefined, string | RegExp]>([
    ['/app/espiritualidade/categoria/oracoes', 'assinante', 'Orações'],
    ['/app/escola/tema/familia-e-relacionamentos', 'assinante', 'Família e relacionamentos'],
    ['/admin/planos/novo', 'master', /plano/i],
    ['/admin/suporte/historico', 'master', /hist/i],
  ])('%s abre a tela própria', async (caminho, perfil, nome) => {
    renderizarApp(caminho, perfil);
    const h1 = await titulo();
    expect(h1).toHaveTextContent(nome);
    expect(screen.queryByText('Não encontramos esta página')).not.toBeInTheDocument();
  });

  it('/redefinir-senha sem código explica que o link não vale mais', async () => {
    renderizarApp('/redefinir-senha');
    expect(await screen.findByRole('heading', { name: 'Este link não vale mais' }, { timeout: 5000 })).toBeInTheDocument();
  });

  it('/master/suporte/sessao/:id abre a sessão de suporte registrada', async () => {
    const maria = assinantes[0];
    if (!maria) throw new Error('semente sem assinante');
    const s = await iniciarSessaoSuporte(MASTER, { tipo: 'assinante', alvoId: maria.id, motivo: 'Conferência da auditoria final', chamadoId: null });
    renderizarApp(`/master/suporte/sessao/${s.id}`, 'master');
    expect(await titulo()).toHaveTextContent(/^Vendo como assinante/);
    expect(screen.getByTitle(/Tela real como assinante/)).toBeInTheDocument();
  });
});

describe('correspondência administrativa (seção 13, cenário 6)', () => {
  it('a assinatura contratada no aplicativo aparece na ficha da administração', async () => {
    const pessoa = assinantes.find((a) => a.id === '11000000-0000-4000-8000-000000000002');
    if (!pessoa) throw new Error('semente sem a pessoa do teste');
    const p = await iniciarPagamento({ assinanteId: pessoa.id, planoId: IDS.planoTrimestral, operacao: 'renovacao', metodo: 'cartao', parcelas: 1, chaveIdempotencia: 'p16-correspondencia' });
    await pagarComCartao(pessoa.id, p.id, 'aprovado');
    const ficha = await obterAcesso(CARLA, pessoa.id);
    expect(ficha?.registro.plano?.id).toBe(IDS.planoTrimestral);
    expect(ficha?.registro.assinatura?.situacao).toBe('ativa');
    expect((await repositorios.pagamentos.listar(pessoa.id)).some((x) => x.id === p.id && x.situacao === 'confirmado')).toBe(true);
  });
});

describe('recursos de desenvolvimento (seção 27)', () => {
  it('a entrada sem senha só existe no desenvolvimento; no teste, o ambiente é de desenvolvimento', async () => {
    expect(import.meta.env.DEV).toBe(true);
    expect((await repositorios.autenticacao.listarPerfisDemonstracao()).length).toBeGreaterThan(0);
  });
});
