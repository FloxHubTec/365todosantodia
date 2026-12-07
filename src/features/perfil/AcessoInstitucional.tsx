/**
 * Contas administrativas usando o aplicativo (diretriz de acesso unificado). Identificação
 * sem número de assinante e atalhos para os painéis que a conta pode abrir.
 */
import { ChevronRight, LayoutDashboard, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useSessao } from '@/contexts/SessaoContext';
import { atalhosDeAmbiente, type AmbienteNavegacao } from '@/routes/destinos';
import { podeAcessarAmbiente } from '@/services/permissoes';
import type { TipoUsuario } from '@/types';

export const NOME_FUNCAO: Record<TipoUsuario, string> = {
  assinante: 'Assinante',
  administrador: 'Administrador 365 Todo Santo Dia',
  master: 'ADM Master FloxHub',
};

const ICONE: Record<AmbienteNavegacao, LucideIcon> = { assinante: ChevronRight, admin: LayoutDashboard, master: ShieldCheck };
const DESCRICAO: Partial<Record<AmbienteNavegacao, string>> = {
  admin: 'Conteúdos, assinantes e demais módulos liberados para você',
  master: 'Controle integral da plataforma',
};

/** Identificação de quem usa o app com acesso institucional, sem assinatura comercial. */
export function IdentificacaoInstitucional() {
  const { sessao } = useSessao();
  if (!sessao) return null;
  const { usuario, perfil } = sessao;
  return (
    <section aria-label="Seus dados" className="flex flex-col gap-4 rounded-grande border border-borda bg-card p-5">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar nome={usuario.nome} fotoUrl={usuario.fotoUrl} tamanho={96} decorativo />
        <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1 wrap-break-word">
          <p className="font-titulo text-titulo-destaque font-semibold">{usuario.nome}</p>
          <p className="text-apoio text-texto-secundario">{NOME_FUNCAO[perfil]}</p>
        </div>
      </div>
      <p className="border-t border-divisor pt-4 text-apoio">
        Você usa o aplicativo com acesso da equipe. Não há assinatura nem cobrança ligada à sua conta, e o seu diário e o seu planner são só seus.
      </p>
    </section>
  );
}

/** Seção "Área administrativa" do perfil. Só aparece para contas com acesso aos painéis. */
export function AreaAdministrativa() {
  const { sessao } = useSessao();
  if (!sessao) return null;
  const atalhos = atalhosDeAmbiente((a) => podeAcessarAmbiente(sessao.perfil, a), 'assinante');
  if (atalhos.length === 0) return null;
  return (
    <section aria-labelledby="titulo-area-administrativa" className="mt-8">
      <CabecalhoSecao id="titulo-area-administrativa" titulo="Área administrativa" descricao="Você continua conectado ao abrir os painéis." />
      <ul className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
        {atalhos.map(({ ambiente, para, texto }) => {
          const Icone = ICONE[ambiente];
          return (
            <li key={para}>
              <Link to={para} className="flex min-h-16 items-center gap-4 px-5 py-3 foco-visivel rounded-grande hover:bg-card-selecionado">
                <Icone aria-hidden size={24} strokeWidth={1.75} className="shrink-0 text-destaque" />
                <span className="flex flex-1 flex-col">
                  <span className="text-titulo-item font-semibold">{texto}</span>
                  {DESCRICAO[ambiente] && <span className="text-apoio text-texto-secundario">{DESCRICAO[ambiente]}</span>}
                </span>
                <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
