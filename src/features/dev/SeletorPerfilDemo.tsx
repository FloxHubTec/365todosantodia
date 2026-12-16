/**
 * SOMENTE DESENVOLVIMENTO. Escolha de perfil fictício para testar os três ambientes.
 * Não faz parte da experiência de produção e não é autenticação.
 */
import { useNavigate } from 'react-router';
import { listarPerfisDemonstracao } from '@/services/autenticacao';
import { Botao } from '@/components/ui/Botao';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { useSessao } from '@/contexts/SessaoContext';
import { useConsulta } from '@/hooks/useConsulta';
import { INICIO_APLICATIVO } from '@/routes/destinos';
import type { TipoUsuario } from '@/types';

// Sem fixar funções aqui: elas vêm da ficha e podem mudar na governança.
const DESCRICAO: Record<TipoUsuario, string> = {
  assinante: 'Assinante',
  administrador: 'Administrador 365',
  master: 'ADM Master FloxHub',
};

export function SeletorPerfilDemo({ destino, aoEscolher }: { destino?: string; aoEscolher?: () => void }) {
  const perfis = useConsulta(listarPerfisDemonstracao, []);
  const { sessao, entrarDemonstracao } = useSessao();
  const navegar = useNavigate();

  const escolher = async (usuarioId: string) => {
    await entrarDemonstracao(usuarioId);
    aoEscolher?.();
    void navegar(destino ?? INICIO_APLICATIVO, { replace: true });
  };

  if (!perfis.dados) return <EsqueletoLista linhas={3} rotulo="Carregando perfis" />;
  return (
    <ul className="flex flex-col gap-3">
      {perfis.dados.map((u) => (
        <li key={u.id}>
          <Botao
            variante={sessao?.usuario.id === u.id ? 'primario' : 'secundario'}
            tamanho="compacto"
            larguraTotal
            onClick={() => void escolher(u.id)}
            aria-pressed={sessao?.usuario.id === u.id}
          >
            {DESCRICAO[u.tipo]}: {u.nome}
          </Botao>
        </li>
      ))}
    </ul>
  );
}
