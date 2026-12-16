/**
 * Smoke test do modo real: nenhuma rota deve quebrar por falta de adaptador.
 * Usa a chave pública e a RLS, portanto listas privadas vêm vazias sem sessão.
 */
import { existsSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Repositorios } from '../contratos';

function ambienteLocal(nome: string): string {
  if (!existsSync('.env')) return '';
  const linhas = readFileSync('.env', 'utf8').split(/\r?\n/);
  const linha = linhas.find((l: string) => l.startsWith(`${nome}=`));
  return linha?.slice(nome.length + 1).trim() ?? '';
}

describe('modo supabase', () => {
  let repositorios: Repositorios;

  beforeAll(async () => {
    // Chaves públicas vêm do .env local: não são segredos e não entram no repositório.
    vi.stubEnv('VITE_SUPABASE_URL', ambienteLocal('VITE_SUPABASE_URL'));
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', ambienteLocal('VITE_SUPABASE_ANON_KEY'));
    vi.stubEnv('VITE_PROVEDOR_DADOS', 'supabase');
    vi.resetModules();
    repositorios = (await import('../index')).repositorios;
  });

  afterAll(() => vi.unstubAllEnvs());

  it('tem adaptador real para todos os repositórios', async () => {
    const verificacoes: Array<[string, () => Promise<unknown>]> = [
      ['autenticacao', () => repositorios.autenticacao.listarPerfisDemonstracao()],
      ['assinantes', () => repositorios.assinantes.listar({}, { pagina: 1, tamanho: 5 })],
      ['planos', () => repositorios.planos.listar()],
      ['planos.catalogo', () => repositorios.planos.listarCatalogo()],
      ['planos.itens', () => repositorios.planos.listarItensVinculaveis()],
      ['assinaturas', () => repositorios.assinaturas.obterAtual('00000000-0000-4000-8000-000000000001')],
      ['pagamentos', () => repositorios.pagamentos.listar('00000000-0000-4000-8000-000000000001')],
      ['financeiro', () => repositorios.financeiro.listarOcorrencias()],
      ['split', () => repositorios.split.listarRegras()],
      ['governanca', () => repositorios.governanca.listarFichas()],
      ['privacidade', () => repositorios.privacidade.listarSolicitacoesExclusao()],
      ['administracao', () => repositorios.administracao.carregarBase()],
      ['crm', () => repositorios.crm.listarObservacoes('00000000-0000-4000-8000-000000000001')],
      ['suporte', () => repositorios.suporte.listar()],
      ['acessos', () => repositorios.acessos.listar()],
      ['notificacoes', () => repositorios.notificacoes.listar('00000000-0000-4000-8000-000000000001')],
      ['relacionamento', () => repositorios.relacionamento.listarAutomacoes()],
      ['categorias', () => repositorios.categorias.listar()],
      ['conteudos', () => repositorios.conteudos.listar({})],
      ['editorial', () => repositorios.editorial.obterBase()],
      ['distribuicao', () => repositorios.distribuicao.listarTodas()],
      ['uso', () => repositorios.uso.listarFavoritos('00000000-0000-4000-8000-000000000001')],
      ['downloads', () => repositorios.downloads.listar('00000000-0000-4000-8000-000000000001')],
      ['diagnostico', () => repositorios.diagnostico.listarTodas()],
      ['diario', () => repositorios.diario.listarCategoriasPergunta()],
      ['planner', () => repositorios.planner.listarModelos()],
      ['sincronizacao', () => repositorios.sincronizacao?.sincronizarPendentes() ?? Promise.resolve({ enviados: 0, falhas: 0 })],
    ];

    const resultados = await Promise.allSettled(verificacoes.map(([, executar]) => executar()));
    // Sem sessão, a RLS nega tabelas privadas: isso é esperado. O teste existe
    // para detectar método ausente ou erro de implementação, não dado vazio.
    const inesperados = resultados.flatMap((resultado, indice) => {
      if (resultado.status === 'fulfilled') return [];
      const motivo = resultado.reason as { name?: string } | null;
      const permitido = motivo?.name === 'ErroAcesso';
      return permitido ? [] : [`${verificacoes[indice]?.[0]}: ${String(motivo)}`];
    });
    expect(inesperados).toEqual([]);
  });

  it('entrega a vitrine com dados do catálogo real', async () => {
    const vitrine = await repositorios.conteudos.obterVitrine();
    expect(Array.isArray(vitrine.areas)).toBe(true);
    expect(Array.isArray(vitrine.destaques)).toBe(true);
  });
});
