import { ChevronRight, Type } from 'lucide-react';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CardLink } from '@/components/ui/Card';
import { useSessao } from '@/contexts/SessaoContext';
import { MENSAGEM_ACOLHIMENTO_DEMO } from '@/mocks/conteudoDemo';
import { formatarDataExtenso, primeiroNome, saudacao } from '@/utils/formatacao';

/** A16 (visualização da fundação). A tela Hoje completa é construída no PROMPT 05. */
export function Hoje() {
  const { sessao } = useSessao();
  const agora = new Date();
  return (
    <>
      <header className="mb-8 flex flex-col gap-2">
        <p className="sobretitulo text-sobretitulo text-texto-secundario">{formatarDataExtenso(agora)}</p>
        <h1 className="font-titulo text-saudacao font-semibold">
          {saudacao(agora)}, {primeiroNome(sessao?.usuario.nome ?? '')}.
        </h1>
        <p className="text-texto-secundario">{MENSAGEM_ACOLHIMENTO_DEMO}</p>
      </header>
      <section aria-labelledby="titulo-comecar">
        <CabecalhoSecao id="titulo-comecar" titulo="Para começar" />
        <CardLink to="/app/perfil/visualizacao" className="flex items-center gap-4">
          <Type aria-hidden size={32} strokeWidth={1.5} className="shrink-0 text-destaque" />
          <span className="flex flex-1 flex-col gap-1">
            <span className="text-titulo-item font-semibold">Ajustar visualização</span>
            <span className="text-apoio text-texto-secundario">Deixe o texto do tamanho mais confortável para você.</span>
          </span>
          <ChevronRight aria-hidden size={24} className="shrink-0 text-destaque" />
        </CardLink>
      </section>
    </>
  );
}
