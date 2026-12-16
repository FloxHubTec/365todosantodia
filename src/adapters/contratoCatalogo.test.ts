/**
 * Contrato do catálogo: as mesmas verificações valem para o adaptador simulado
 * e, quando habilitado, para o Supabase real.
 *
 * Integração (opcional, exige rede e dados de teste):
 *   VITE_TESTE_INTEGRACAO=supabase npx vitest run src/adapters/contratoCatalogo.test.ts
 */
import { describe, expect, it } from 'vitest';
import type { CategoriasRepository, ConteudosRepository } from './contratos';
import { repositoriosMock } from './mock';

function contratoDeConteudos(nome: string, repo: ConteudosRepository) {
  describe(`contrato de conteúdos: ${nome}`, () => {
    it('lista conteúdos com os campos essenciais e sem item de coleção solto', async () => {
      const lista = await repo.listar({});
      expect(Array.isArray(lista)).toBe(true);
      for (const conteudo of lista.slice(0, 5)) {
        expect(conteudo.id).toBeTruthy();
        expect(conteudo.titulo).toBeTruthy();
        expect(['audio', 'video', 'texto', 'pdf', 'exercicio']).toContain(conteudo.tipoMidia);
        expect(conteudo.somenteEmColecao).toBe(false);
      }
    });

    it('obtém pelo id o mesmo item da lista', async () => {
      const [primeiro] = await repo.listar({});
      if (!primeiro) return;
      expect(await repo.obter(primeiro.id)).toMatchObject({ id: primeiro.id, titulo: primeiro.titulo });
    });

    it('devolve null para id inexistente', async () => {
      expect(await repo.obter('00000000-0000-4000-8000-000000000000')).toBeNull();
    });

    it('filtra pela lista de ids pedida', async () => {
      const [primeiro] = await repo.listar({});
      if (!primeiro) return;
      const lista = await repo.listar({ ids: [primeiro.id] });
      expect(lista.map((c) => c.id)).toContain(primeiro.id);
    });

    it('lista jornadas visíveis e obtém uma pelo slug', async () => {
      const jornadas = await repo.listarJornadas({});
      const primeira = jornadas[0];
      if (!primeira) return;
      expect(await repo.obterJornada(primeira.slug)).toMatchObject({ id: primeira.id });
    });

    it('devolve a etapa junto com a jornada', async () => {
      const etapas = (await repo.listarJornadas({})).flatMap((j) => j.etapas);
      const etapa = etapas[0];
      if (!etapa) return;
      const achada = await repo.obterEtapa(etapa.id);
      expect(achada?.etapa.id).toBe(etapa.id);
      expect(achada?.jornada.etapas.some((e) => e.id === etapa.id)).toBe(true);
    });

    it('busca sem serviço externo e devolve lista', async () => {
      const resultado = await repo.buscar({ termo: 'a' });
      expect(Array.isArray(resultado)).toBe(true);
    });

    it('lista mídias e não inventa evangelho para data antiga', async () => {
      expect(Array.isArray(await repo.listarMidias())).toBe(true);
      expect(await repo.obterEvangelho('1900-01-01')).toBeNull();
    });

    it('devolve a vitrine só com áreas ativas', async () => {
      const vitrine = await repo.obterVitrine();
      expect(vitrine.areas.every((a) => a.ativa)).toBe(true);
    });
  });
}

function contratoDeCategorias(nome: string, repo: CategoriasRepository) {
  describe(`contrato de categorias: ${nome}`, () => {
    it('lista categorias ativas e ordenadas', async () => {
      const categorias = await repo.listar();
      expect(categorias.every((c) => c.ativa)).toBe(true);
      const ordens = categorias.map((c) => c.ordem);
      expect([...ordens].sort((a, b) => a - b)).toEqual(ordens);
    });

    it('filtra pelo módulo pedido', async () => {
      const categorias = await repo.listar('mente');
      expect(categorias.every((c) => c.modulo === 'mente')).toBe(true);
    });
  });
}

contratoDeConteudos('simulado', repositoriosMock.conteudos);
contratoDeCategorias('simulado', repositoriosMock.categorias);

if (import.meta.env.VITE_TESTE_INTEGRACAO === 'supabase') {
  const { categoriasSupabase, conteudosSupabase } = await import('./supabase/catalogo');
  contratoDeConteudos('Supabase', conteudosSupabase);
  contratoDeCategorias('Supabase', categoriasSupabase);
}
