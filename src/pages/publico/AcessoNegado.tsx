import { Lock } from 'lucide-react';
import { BotaoLink } from '@/components/ui/Botao';
import { EstadoVazio } from '@/components/ui/Estados';
import { useSessao } from '@/contexts/SessaoContext';
import { useAmbienteVisual } from '@/hooks/useAmbienteVisual';
import { INICIO_APLICATIVO, painelDoPerfil } from '@/routes/destinos';

interface Props {
  contexto: 'assinante' | 'painel';
  /** Dentro de um layout já existente (sem tela cheia). */
  embutido?: boolean;
}

function Conteudo({ contexto }: Props) {
  const { sessao } = useSessao();
  const inicio = sessao ? INICIO_APLICATIVO : '/';
  // Painel negado: volta ao painel que a conta pode abrir, sem perder a sessão.
  const painel = sessao ? painelDoPerfil(sessao.perfil) : '/';
  return contexto === 'assinante' ? (
    <EstadoVazio
      nivelTitulo={1}
      icone={Lock}
      titulo="Esta página não está disponível para a sua conta"
      descricao="Volte ao início para continuar usando o aplicativo."
      acao={<BotaoLink to={inicio}>Voltar ao início</BotaoLink>}
    />
  ) : (
    <EstadoVazio
      nivelTitulo={1}
      icone={Lock}
      titulo="Você não tem acesso a esta área"
      descricao="O acesso a cada módulo é concedido pela FloxHub. Se precisar dele, fale com a equipe FloxHub."
      acao={
        <BotaoLink to={painel} tamanho="admin">
          {painel === INICIO_APLICATIVO ? 'Voltar ao aplicativo' : 'Voltar ao painel'}
        </BotaoLink>
      }
    />
  );
}

function TelaCheia(props: Props) {
  useAmbienteVisual(props.contexto === 'assinante' ? 'assinante' : 'admin');
  return (
    <main id="conteudo" className="flex min-h-dvh items-center justify-center p-6">
      <Conteudo {...props} />
    </main>
  );
}

/** Acesso negado sem revelar detalhes técnicos. */
export function AcessoNegado(props: Props) {
  return props.embutido ? <Conteudo {...props} /> : <TelaCheia {...props} />;
}
