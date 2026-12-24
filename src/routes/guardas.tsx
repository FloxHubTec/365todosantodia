/**
 * Proteção DEMONSTRATIVA de rotas (Fase 1). Esconder ou bloquear na interface não é
 * segurança: a Fase 2 valida tudo no backend (RN-08.6).
 */
import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { registrarEvento } from '@/services/registroAuditoria';
import { Carregando } from '@/components/ui/Carregando';
import { useSessao } from '@/contexts/SessaoContext';
import { pode, podeAcessarAmbiente, type AmbienteProtegido } from '@/services/permissoes';
import { faltaEntrarNoGrupo } from '@/utils/acesso';
import type { Acao, ModuloChave } from '@/types';
import { AcessoNegado } from '@/pages/publico/AcessoNegado';
import { AcessoRestrito } from '@/features/assinaturas/AcessoRestrito';

/** Tentativa negada vai para a Central de Logs (PROMPT 14): quem, qual endereço e qual módulo. */
function RegistrarNegacao({ modulo }: { modulo: ModuloChave | null }) {
  const { sessao, suporte } = useSessao();
  const { pathname } = useLocation();
  useEffect(() => {
    if (!sessao || suporte) return;
    const origem = sessao.perfil === 'master' ? 'adm_master' : sessao.perfil === 'administrador' ? 'administracao_365' : 'aplicativo';
    void registrarEvento({ categoria: 'acesso', acao: 'rota_negada', responsavel: { id: sessao.usuario.id, nome: sessao.usuario.nome, perfil: sessao.perfil }, modulo, recurso: { tipo: 'rota', id: null, rotulo: pathname }, resultado: 'negado', origem, detalhe: 'Tentou abrir uma área sem permissão.' });
  }, [sessao, suporte, pathname, modulo]);
  return null;
}

export function ExigirAmbiente({ ambiente, children }: { ambiente: AmbienteProtegido; children: ReactNode }) {
  const { sessao, carregando } = useSessao();
  const local = useLocation();
  if (carregando) return <Carregando texto="Abrindo o aplicativo..." className="min-h-dvh" />;
  if (!sessao) return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />;
  if (!podeAcessarAmbiente(sessao.perfil, ambiente))
    return (
      <>
        <RegistrarNegacao modulo={ambiente === 'master' ? 'governanca' : null} />
        <AcessoNegado contexto={sessao.perfil === 'assinante' ? 'assinante' : 'painel'} />
      </>
    );
  return <>{children}</>;
}

/** Nos 3 dias grátis, o grupo do WhatsApp vem antes do aplicativo. Contratar nunca fica preso aqui. */
export function ExigirGrupoGratis({ children }: { children: ReactNode }) {
  const { assinatura, suporte } = useSessao();
  const { pathname, search } = useLocation();
  const contratando = /^\/app\/(planos|checkout)(\/|$)/.test(pathname);
  if (!suporte && !contratando && faltaEntrarNoGrupo(assinatura)) return <Navigate to="/gratis/grupo" replace state={{ de: pathname + search }} />;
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
  if (!pode(autorizacao, modulo, acao))
    return (
      <>
        <RegistrarNegacao modulo={modulo} />
        <AcessoNegado contexto="painel" embutido />
      </>
    );
  return <>{children}</>;
}
