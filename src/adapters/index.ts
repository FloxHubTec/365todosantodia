/** Ponto único de seleção de adaptadores (ARQUITETURA seção 3). */
import { provedorDados } from '@/config/ambiente';
import { repositoriosMock } from './mock';
import { repositorioSobDemanda } from './mock/sobDemanda';
import type { Repositorios } from './contratos';
import { comPrevia } from './previa';
import { comSuporte } from './suporte';

/**
 * VITE_PROVEDOR_DADOS=supabase troca só o que já tem adaptador real. Sem a
 * variável (ou nos testes e na demonstração), vale o simulado. O adaptador real
 * é carregado na primeira chamada, fora do pacote principal.
 */
const base: Repositorios =
  provedorDados === 'supabase'
    ? {
        ...repositoriosMock,
        autenticacao: repositorioSobDemanda(() => import('./supabase').then((m) => m.autenticacaoSupabase)),
        categorias: repositorioSobDemanda(() => import('./supabase/catalogo').then((m) => m.categoriasSupabase)),
        conteudos: repositorioSobDemanda(() => import('./supabase/catalogo').then((m) => m.conteudosSupabase)),
        sincronizacao: repositorioSobDemanda(() => import('./supabase/sincronizacao').then((m) => m.sincronizacaoSupabase)),
        assinantes: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.assinantesSupabase)),
        planos: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.planosSupabase)),
        assinaturas: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.assinaturasSupabase)),
        pagamentos: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.pagamentosSupabase)),
        privacidade: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.privacidadeSupabase)),
        administracao: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.administracaoSupabase)),
        governanca: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.governancaSupabase)),
        integracoes: repositorioSobDemanda(() => import('./supabase/integracoes').then((m) => m.integracoesSupabase)),
        crm: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.crmSupabase)),
        suporte: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.suporteSupabase)),
        acessos: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.acessosSupabase)),
        notificacoes: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.notificacoesSupabase)),
        relacionamento: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.relacionamentoSupabase)),
        financeiro: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.financeiroSupabase)),
        split: repositorioSobDemanda(() => import('./supabase/administracao').then((m) => m.splitSupabase)),
        uso: repositorioSobDemanda(() => import('./supabase/pessoais').then((m) => m.usoSupabase)),
        diario: repositorioSobDemanda(() => import('./supabase/pessoais').then((m) => m.diarioSupabase)),
        planner: repositorioSobDemanda(() => import('./supabase/pessoais').then((m) => m.plannerSupabase)),
        downloads: repositorioSobDemanda(() => import('./supabase/pessoais').then((m) => m.downloadsSupabase)),
        diagnostico: repositorioSobDemanda(() => import('./supabase/pessoais').then((m) => m.diagnosticoSupabase)),
        editorial: repositorioSobDemanda(() => import('./supabase/editorial').then((m) => m.editorialSupabase)),
        distribuicao: repositorioSobDemanda(() => import('./supabase/distribuicao').then((m) => m.distribuicaoSupabase)),
      }
    : repositoriosMock;

/**
 * Na pré-visualização administrativa e na sessão de suporte do ADM Master, os mesmos repositórios
 * sem gravar uso; na sessão de suporte, também sem registros íntimos (adapters/previa.ts e suporte.ts).
 */
export const repositorios: Repositorios = comSuporte(comPrevia(base));
export type * from './contratos';
