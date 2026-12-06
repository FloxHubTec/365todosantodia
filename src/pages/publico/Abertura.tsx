import { Navigate } from 'react-router';
import logo from '@/assets/logotipo-365-256.webp';
import { BotaoLink } from '@/components/ui/Botao';
import { Carregando } from '@/components/ui/Carregando';
import { useSessao } from '@/contexts/SessaoContext';
import { INICIO_POR_PERFIL } from '@/routes/destinos';

/** A01 (fundação). Com sessão, segue para o início do perfil. */
export function Abertura() {
  const { sessao, carregando } = useSessao();
  if (carregando) return <Carregando texto="Abrindo o aplicativo..." />;
  if (sessao) return <Navigate to={INICIO_POR_PERFIL[sessao.perfil]} replace />;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <img src={logo} alt="365 Todo Santo Dia" width={176} height={176} className="rounded-total" />
      <h1 className="font-titulo text-titulo-tela font-semibold">Um lugar para cuidar da vida enquanto ela acontece.</h1>
      <p className="text-texto-secundario">Espiritualidade, saúde emocional e vida cotidiana, todo santo dia.</p>
      <BotaoLink to="/entrar" larguraTotal>
        Entrar
      </BotaoLink>
    </div>
  );
}
