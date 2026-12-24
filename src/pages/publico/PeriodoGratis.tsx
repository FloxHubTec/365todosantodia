import { useState } from 'react';
import { ArrowRight, CalendarCheck, Headphones, LockOpen, type LucideIcon } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { Carregando } from '@/components/ui/Carregando';
import { useSessao } from '@/contexts/SessaoContext';
import { LinksApoio } from '@/features/acesso/LinksApoio';
import { INICIO_APLICATIVO } from '@/routes/destinos';
import { iniciarPeriodoGratis } from '@/services/acessoAssinatura';
import { mensagemDeErro } from '@/types/erros';

const COMO_FUNCIONA: Array<{ icone: LucideIcon; texto: string }> = [
  { icone: CalendarCheck, texto: 'São 3 dias, contando o dia em que você entra.' },
  { icone: Headphones, texto: 'Você ouve uma seleção de áudios do Padre Alex e usa o diário e o planner.' },
  { icone: LockOpen, texto: 'Não pedimos cartão. Depois dos 3 dias, você só continua se escolher um plano.' },
];

/** Entrada dos 3 dias grátis, aberta pelo endereço gratuito. Quem já tem assinatura segue para o início. */
export function PeriodoGratis() {
  const { sessao, carregando, assinatura, recarregar } = useSessao();
  const navegar = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>((useLocation().state as { erro?: string } | null)?.erro ?? null);

  if (carregando) return <Carregando />;
  const assinante = sessao?.assinante ?? null;
  const semContratacao = !assinatura || assinatura.situacao === 'pendente';
  if (sessao && !enviando && (sessao.perfil !== 'assinante' || !assinante || !semContratacao)) return <Navigate to={INICIO_APLICATIVO} replace />;

  const comecar = async () => {
    if (!assinante) return;
    setEnviando(true);
    setErro(null);
    try {
      await iniciarPeriodoGratis(assinante.id);
      await recarregar();
      void navegar('/gratis/grupo', { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="sobretitulo text-sobretitulo text-destaque">365 Todo Santo Dia</p>
        <h1 className="font-titulo text-titulo-tela font-semibold">Conheça o 365 por 3 dias, de graça</h1>
      </header>
      <ul className="flex flex-col gap-4" aria-label="Como funciona">
        {COMO_FUNCIONA.map(({ icone: Icone, texto }) => (
          <li key={texto} className="flex items-start gap-3">
            <Icone aria-hidden size={24} className="shrink-0 text-destaque" />
            <span>{texto}</span>
          </li>
        ))}
      </ul>
      {erro && (
        <Alerta tom="erro" titulo={erro} urgente acao={<BotaoLink to="/app/planos" tamanho="compacto">Quero contratar</BotaoLink>} />
      )}
      {sessao ? (
        <Botao larguraTotal iconeDireita={ArrowRight} carregando={enviando} textoCarregando="Abrindo seus 3 dias..." onClick={() => void comecar()}>
          Começar meus 3 dias grátis
        </Botao>
      ) : (
        <div className="flex flex-col gap-4">
          <BotaoLink to="/cadastro?gratis=1" larguraTotal>
            Começar meus 3 dias grátis
          </BotaoLink>
          <p className="text-center">
            Já tem conta?{' '}
            <Link to="/entrar" state={{ de: '/gratis' }} className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
              Entrar
            </Link>
          </p>
        </div>
      )}
      <LinksApoio />
    </div>
  );
}
