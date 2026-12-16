/**
 * Matriz de acesso: todas as rotas do catálogo avaliadas pela mesma função das
 * guardas (podeAcessarAmbiente + pode), com as contas reais da demonstração.
 *
 * Contas vindas de src/mocks/dados.ts: Maria (assinante), Carla (Administração 365
 * com Coordenação 365 + Editorial e negação individual de relatórios) e Operação
 * FloxHub (ADM Master). Não abre o navegador: verifica a autorização, que decide a rota.
 */
import { describe, expect, it } from 'vitest';
import { CATALOGO_ROTAS, type EntradaCatalogo } from '@/config/rotas';
import { MODULOS } from '@/config/modulos';
import { administradores, funcoes, IDS, usuarios } from '@/mocks/dados';
import { pode, podeAcessarAmbiente, type ContextoAutorizacao } from '@/services/permissoes';
import type { Usuario } from '@/types';

function conta(id: string): Usuario {
  const usuario = usuarios.find((u) => u.id === id);
  if (!usuario) throw new Error(`Conta ausente na demonstração: ${id}`);
  return usuario;
}

const contexto = (usuario: Usuario): ContextoAutorizacao => ({
  perfil: usuario.tipo,
  administrador: administradores.find((a) => a.usuarioId === usuario.id) ?? null,
  funcoes,
});

const perfis = {
  assinante: contexto(conta(IDS.usuarioAssinanteDemo)),
  administracao: contexto(conta(IDS.usuarioAdminDemo)),
  master: contexto(conta(IDS.usuarioMasterDemo)),
};

const acessa = (ctx: ContextoAutorizacao, rota: EntradaCatalogo): boolean =>
  podeAcessarAmbiente(ctx.perfil, rota.ambiente as 'assinante' | 'admin' | 'master') &&
  (!rota.modulo || pode(ctx, rota.modulo, rota.acao ?? 'visualizar'));

const ids = (rotas: EntradaCatalogo[]) => rotas.map((r) => r.id);

/** Mesmo filtro de PainelLayout.montarMenu, para cada painel aberto. */
const menu = (ambiente: 'admin' | 'master', ctx: ContextoAutorizacao): string[] =>
  CATALOGO_ROTAS.filter(
    (r) => r.ambiente === ambiente && r.menu !== false && !r.caminho.includes(':') && (!r.modulo || pode(ctx, r.modulo, r.acao ?? 'visualizar')),
  ).map((r) => r.titulo);

describe('matriz de acesso por perfil', () => {
  it('cobre o catálogo inteiro', () => {
    expect(CATALOGO_ROTAS.length).toBeGreaterThan(200);
  });

  it('o Master abre todas as rotas dos três ambientes', () => {
    const negadas = CATALOGO_ROTAS.filter((r) => ['assinante', 'admin', 'master'].includes(r.ambiente) && !acessa(perfis.master, r));
    expect(ids(negadas)).toEqual([]);
  });

  it('o assinante não abre nenhuma rota de painel', () => {
    const abertas = CATALOGO_ROTAS.filter((r) => (r.ambiente === 'admin' || r.ambiente === 'master') && acessa(perfis.assinante, r));
    expect(ids(abertas)).toEqual([]);
  });

  it('nenhum administrador comum abre o ambiente do Master', () => {
    expect(CATALOGO_ROTAS.filter((r) => r.ambiente === 'master' && acessa(perfis.administracao, r)).map((r) => r.id)).toEqual([]);
  });

  it('a Administração 365 não alcança módulos exclusivos do Master', () => {
    const exclusivos = new Set((Object.keys(MODULOS) as Array<keyof typeof MODULOS>).filter((m) => !MODULOS[m].delegavel));
    const abertas = CATALOGO_ROTAS.filter((r) => r.modulo && exclusivos.has(r.modulo) && acessa(perfis.administracao, r));
    expect(ids(abertas)).toEqual([]);
  });

  it('a negação individual de relatórios vence a função Coordenação 365', () => {
    expect(funcoes.find((f) => f.id === IDS.funcaoCoordenacao)?.permissoes.some((p) => p.modulo === 'relatorios')).toBe(true);
    expect(pode(perfis.administracao, 'relatorios', 'visualizar')).toBe(false);
  });

  it('Coordenação 365 + Editorial alcança conteúdos, mídias, jornadas e central editorial', () => {
    for (const [modulo, acao] of [['conteudos', 'editar'], ['midias', 'criar'], ['jornadas', 'publicar'], ['editorial', 'visualizar'], ['suporte', 'editar']] as const) {
      expect(pode(perfis.administracao, modulo, acao)).toBe(true);
    }
  });

  it('o menu de /admin do Master inclui a gestão de conteúdos', () => {
    const titulos = menu('admin', perfis.master);
    expect(titulos).toContain('Central editorial');
    expect(titulos).toContain('Biblioteca de mídias');
    expect(titulos).toContain('Séries e aulas');
  });

  it('o menu de /master do Master não mistura rotas da Administração 365', () => {
    expect(menu('master', perfis.master)).not.toContain('Central editorial');
  });

  it('o menu de /admin da Administração 365 mostra conteúdos e esconde relatórios', () => {
    const titulos = menu('admin', perfis.administracao);
    expect(titulos).toContain('Central editorial');
    expect(titulos).not.toContain('Relatórios');
  });
});
