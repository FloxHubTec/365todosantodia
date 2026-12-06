/**
 * Proteção DEMONSTRATIVA de rotas (Fase 1). Esconder ou bloquear na interface não é
 * segurança: a Fase 2 valida tudo no backend (RN-08.6).
 */
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Carregando } from '@/components/ui/Carregando';
import { useSessao } from '@/contexts/SessaoContext';
import { pode, podeAcessarAmbiente, type AmbienteProtegido } from '@/services/permissoes';
import type { Acao, ModuloChave } from '@/types';
import { AcessoNegado } from '@/pages/publico/AcessoNegado';
import { AcessoRestrito } from '@/features/assinaturas/AcessoRestrito';

export function ExigirAmbiente({ ambiente, children }: { ambiente: AmbienteProtegido; children: ReactNode }) {
  const { sessao, carregando } = useSessao();
  const local = useLocation();
  if (carregando) return <Carregando texto="Abrindo o aplicativo..." className="min-h-dvh" />;
  if (!sessao) return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />;
  if (!podeAcessarAmbiente(sessao.perfil, ambiente)) return <AcessoNegado contexto={sessao.perfil === 'assinante' ? 'assinante' : 'painel'} />;
  return <>{children}</>;
}

/**
 * Conteúdos só com assinatura que dá acesso (RN-02). Sem acesso, explica a situação no
 * lugar da tela, sem esconder a navegação. Perfil, Diário e Ajuda continuam abertos.
 */
export function ExigirAcessoConteudo({ children }: { children: ReactNode }) {
  const { acesso } = useSessao();
  if (acesso && !acesso.acessoConteudo) return <AcessoRestrito acesso={acesso} />;
  return <>{children}</>;
}

export function ExigirModulo({ modulo, acao = 'visualizar', children }: { modulo: ModuloChave; acao?: Acao; children: ReactNode }) {
  const { autorizacao } = useSessao();
  if (!pode(autorizacao, modulo, acao)) return <AcessoNegado contexto="painel" embutido />;
  return <>{children}</>;
}
