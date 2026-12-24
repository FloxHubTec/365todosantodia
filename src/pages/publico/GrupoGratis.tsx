import { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, classesBotao, tamanhoIcone } from '@/components/ui/Botao';
import { Carregando } from '@/components/ui/Carregando';
import { GRUPO_GRATIS_WHATSAPP } from '@/config/comunidade';
import { useSessao } from '@/contexts/SessaoContext';
import { INICIO_APLICATIVO } from '@/routes/destinos';
import { confirmarGrupoGratis } from '@/services/acessoAssinatura';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import { mensagemDeErro } from '@/types/erros';
import { faltaEntrarNoGrupo } from '@/utils/acesso';

const verdadeiro = (v: unknown): v is true => v === true;

/**
 * Convite ao grupo do WhatsApp, logo depois do cadastro dos 3 dias grátis. O aplicativo só abre
 * depois de tocar no convite e confirmar. O WhatsApp não informa quem entrou: o que fica
 * registrado é a confirmação da pessoa.
 */
export function GrupoGratis() {
  const { sessao, carregando, assinatura, recarregar } = useSessao();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de ?? INICIO_APLICATIVO;
  const chave = `grupo_gratis_aberto.${sessao?.assinante?.id ?? ''}`;
  const [tocou, setTocou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (carregando) return <Carregando />;
  const assinante = sessao?.assinante;
  if (!assinante) return <Navigate to="/gratis" replace />;
  if (!enviando && !faltaEntrarNoGrupo(assinatura)) return <Navigate to={destino} replace />;
  // O celular pode recarregar a página ao voltar do WhatsApp: o toque no convite fica lembrado.
  const abriu = tocou || lerPreferencia(chave, verdadeiro) === true;

  const continuar = async () => {
    setEnviando(true);
    setErro(null);
    try {
      await confirmarGrupoGratis(assinante.id);
      await recarregar();
      void navegar(destino, { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="sobretitulo text-sobretitulo text-destaque">3 dias grátis</p>
        <h1 className="font-titulo text-titulo-tela font-semibold">Entre no nosso grupo do WhatsApp</h1>
        <p>É por lá que a gente conversa e avisa o que tem de novo nos seus 3 dias. É necessário entrar no grupo para avançar.</p>
      </header>
      {erro && <Alerta tom="erro" titulo={erro} urgente />}
      <div className="flex flex-col gap-4">
        <a
          href={GRUPO_GRATIS_WHATSAPP}
          target="_blank"
          rel="noopener noreferrer"
          className={classesBotao({ variante: abriu ? 'secundario' : 'primario', larguraTotal: true })}
          onClick={() => {
            salvarPreferencia(chave, true);
            setTocou(true);
          }}
        >
          <MessageCircle aria-hidden size={tamanhoIcone('app')} strokeWidth={1.75} />
          <span>Clique aqui e entre no grupo</span>
        </a>
        <Botao variante={abriu ? 'primario' : 'secundario'} larguraTotal iconeDireita={ArrowRight} disabled={!abriu} carregando={enviando} textoCarregando="Abrindo o aplicativo..." onClick={() => void continuar()}>
          Já entrei no grupo, continuar
        </Botao>
        <p className="text-center text-texto-secundario">{abriu ? 'Depois de entrar no grupo, volte aqui e toque em continuar.' : 'O botão de continuar é liberado depois que você abrir o convite do grupo.'}</p>
      </div>
    </div>
  );
}
