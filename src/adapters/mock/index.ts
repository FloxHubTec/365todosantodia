/**
 * Adaptadores simulados da Fase 1. Leem a base central (mocks/dados) e respondem com
 * latência curta para exercitar os estados de carregamento. Não executam nada real.
 */
import { latenciaSimuladaMs } from '@/config/ambiente';
import * as dados from '@/mocks/dados';
import { lerPreferencia, removerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import type { Sessao, Usuario } from '@/types';
import type { AssinanteResumo, Repositorios } from '../contratos';

const esperar = <T,>(valor: T): Promise<T> =>
  new Promise((resolver) => setTimeout(() => resolver(structuredClone(valor)), latenciaSimuladaMs));

const CHAVE_SESSAO = 'sessao-demonstrativa';
const perfisDemonstracao: readonly string[] = [dados.IDS.usuarioAssinanteDemo, dados.IDS.usuarioAdminDemo, dados.IDS.usuarioMasterDemo];
const notificacoesLidas = new Set<string>();

function montarSessao(usuario: Usuario): Sessao {
  return {
    usuario,
    perfil: usuario.tipo,
    assinante: dados.assinantes.find((a) => a.usuarioId === usuario.id) ?? null,
    administrador: dados.administradores.find((a) => a.usuarioId === usuario.id) ?? null,
    iniciadaEm: new Date().toISOString(),
    demonstrativa: true,
  };
}

function resumo(assinanteId: string): AssinanteResumo | null {
  const assinante = dados.assinantes.find((a) => a.id === assinanteId);
  if (!assinante) return null;
  const usuario = dados.usuarios.find((u) => u.id === assinante.usuarioId);
  const assinatura = dados.assinaturas.find((s) => s.assinanteId === assinanteId) ?? null;
  return {
    assinante,
    email: usuario?.email ?? '',
    telefone: usuario?.telefone ?? '',
    assinatura,
    plano: dados.planos.find((p) => p.id === assinatura?.planoId) ?? null,
  };
}

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const repositoriosMock: Repositorios = {
  autenticacao: {
    listarPerfisDemonstracao: () => esperar(dados.usuarios.filter((u) => perfisDemonstracao.includes(u.id))),
    async entrarDemonstracao(usuarioId) {
      const usuario = dados.usuarios.find((u) => u.id === usuarioId && perfisDemonstracao.includes(u.id));
      if (!usuario) throw new Error('Perfil de demonstração inexistente.');
      salvarPreferencia(CHAVE_SESSAO, usuario.id);
      return esperar(montarSessao(usuario));
    },
    async restaurarSessao() {
      const id = lerPreferencia<string>(CHAVE_SESSAO, (v): v is string => typeof v === 'string');
      const usuario = id ? dados.usuarios.find((u) => u.id === id) : undefined;
      return usuario ? montarSessao(usuario) : null;
    },
    async sair() {
      removerPreferencia(CHAVE_SESSAO);
    },
  },
  assinantes: {
    listar(filtro, { pagina, tamanho }) {
      const busca = filtro.busca ? normalizar(filtro.busca.trim()) : '';
      const todos = dados.assinantes
        .flatMap((a) => resumo(a.id) ?? [])
        .filter((r) => !filtro.situacao || r.assinatura?.situacao === filtro.situacao)
        .filter((r) => !filtro.planoId || r.plano?.id === filtro.planoId)
        .filter(
          (r) =>
            !busca ||
            normalizar(r.assinante.nome).includes(busca) ||
            r.email.includes(busca) ||
            r.telefone.includes(busca.replace(/\D/g, '') || '§') ||
            r.assinante.numeroPublico.includes(busca),
        )
        .sort((a, b) => a.assinante.nome.localeCompare(b.assinante.nome, 'pt-BR'));
      const inicio = (pagina - 1) * tamanho;
      return esperar({ itens: todos.slice(inicio, inicio + tamanho), total: todos.length, pagina, tamanho });
    },
    obter: (id) => esperar(resumo(id)),
  },
  planos: { listar: () => esperar(dados.planos) },
  assinaturas: { obterAtual: (id) => esperar(dados.assinaturas.find((s) => s.assinanteId === id) ?? null) },
  administracao: {
    obterAdministrador: (usuarioId) => esperar(dados.administradores.find((a) => a.usuarioId === usuarioId) ?? null),
    listarFuncoes: () => esperar(dados.funcoes),
  },
  notificacoes: {
    listar: (usuarioId) =>
      esperar(
        dados.notificacoes
          .filter((n) => n.usuarioId === usuarioId)
          .map((n) => (notificacoesLidas.has(n.id) && !n.lidaEm ? { ...n, lidaEm: new Date().toISOString() } : n)),
      ),
    async marcarComoLida(id) {
      notificacoesLidas.add(id);
      await esperar(undefined);
    },
  },
  categorias: { listar: (modulo) => esperar(dados.categorias.filter((c) => !modulo || c.modulo === modulo)) },
};
