import { ChevronRight, PlayCircle, Type, type LucideIcon } from 'lucide-react';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CardLink } from '@/components/ui/Card';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoAssinatura } from '@/features/assinaturas/AvisoAssinatura';
import { ConviteNotificacoes } from '@/features/notificacoes/ConviteNotificacoes';
import { tutorialResolvido } from '@/features/tutorial/estado';
import { MENSAGEM_ACOLHIMENTO_DEMO } from '@/mocks/conteudoDemo';
import { formatarDataExtenso, primeiroNome, saudacao } from '@/utils/formatacao';

interface Atalho {
  para: string;
  titulo: string;
  descricao: string;
  icone: LucideIcon;
}
const APRESENTACAO: Atalho = { para: '/tutorial', titulo: 'Conheça o aplicativo', descricao: 'Uma apresentação curta de cada parte do 365.', icone: PlayCircle };
const VISUALIZACAO: Atalho = { para: '/app/perfil/visualizacao', titulo: 'Ajustar visualização', descricao: 'Deixe o texto do tamanho mais confortável para você.', icone: Type };

/** A16 (visualização da fundação). A tela Hoje completa é construída no PROMPT 05. */
export function Hoje() {
  const { sessao } = useSessao();
  const agora = new Date();
  const atalhos: Atalho[] = [...(tutorialResolvido() ? [] : [APRESENTACAO]), VISUALIZACAO];
  return (
    <>
      <header className="mb-8 flex flex-col gap-2">
        <p className="sobretitulo text-sobretitulo text-texto-secundario">{formatarDataExtenso(agora)}</p>
        <h1 className="font-titulo text-saudacao font-semibold">
          {saudacao(agora)}, {primeiroNome(sessao?.usuario.nome ?? '')}.
        </h1>
        <p className="text-texto-secundario">{MENSAGEM_ACOLHIMENTO_DEMO}</p>
      </header>
      <AvisoAssinatura />
      <ConviteNotificacoes />
      <section aria-labelledby="titulo-comecar">
        <CabecalhoSecao id="titulo-comecar" titulo="Para começar" />
        <ul className="flex flex-col gap-3">
          {atalhos.map(({ para, titulo, descricao, icone: Icone }) => (
            <li key={para}>
              <CardLink to={para} className="flex items-center gap-4">
                <Icone aria-hidden size={32} strokeWidth={1.5} className="shrink-0 text-destaque" />
                <span className="flex flex-1 flex-col gap-1">
                  <span className="text-titulo-item font-semibold">{titulo}</span>
                  <span className="text-apoio text-texto-secundario">{descricao}</span>
                </span>
                <ChevronRight aria-hidden size={24} className="shrink-0 text-destaque" />
              </CardLink>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
