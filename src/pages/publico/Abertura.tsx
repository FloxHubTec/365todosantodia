import { Navigate } from 'react-router';
import logo from '@/assets/logotipo-365-256.webp';
import { useSessao } from '@/contexts/SessaoContext';
import { INICIO_POR_PERFIL } from '@/routes/destinos';

/**
 * A01 Abertura. Mostra a marca só enquanto a sessão é verificada (sem espera artificial)
 * e segue: com sessão, para o início do perfil; sem sessão, para as boas-vindas.
 */
export function Abertura() {
  const { sessao, carregando } = useSessao();
  if (!carregando) return <Navigate to={sessao ? INICIO_POR_PERFIL[sessao.perfil] : '/boas-vindas'} replace />;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center" role="status">
      <img src={logo} alt="" width={160} height={160} className="entrada-suave rounded-total" />
      <p className="entrada-suave font-titulo text-titulo-secao font-semibold">365 Todo Santo Dia</p>
      <span className="sr-only">Abrindo o aplicativo</span>
    </div>
  );
}
