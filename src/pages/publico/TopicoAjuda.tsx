import { useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useParams } from 'react-router';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { Card } from '@/components/ui/Card';
import { ContatoSuporte } from '@/features/ajuda/ContatoSuporte';
import { TOPICOS_AJUDA } from '@/features/ajuda/topicos';
import { useBaseAjuda } from '@/features/ajuda/useBaseAjuda';
import { NaoEncontrada } from './NaoEncontrada';

/** Rotas de destino dos atalhos quando a pessoa já está dentro do app. */
const ATALHOS_NO_APP: Record<string, string> = { '/visualizacao': '/app/perfil/visualizacao' };

/** A13 Tópico de ajuda: passo a passo e "Isso resolveu?". */
export function TopicoAjuda() {
  const { topico } = useParams();
  const base = useBaseAjuda();
  const [resposta, setResposta] = useState<'sim' | 'nao' | null>(null);
  const item = TOPICOS_AJUDA.find((t) => t.id === topico);
  if (!item) return <NaoEncontrada />;
  const atalho = item.atalho && base === '/app/ajuda' ? (ATALHOS_NO_APP[item.atalho.para] ?? item.atalho.para) : item.atalho?.soNoApp ? undefined : item.atalho?.para;

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao={base} />} sobretitulo="Ajuda com o aplicativo" titulo={item.titulo} />
      <div className="flex flex-col gap-6">
        <ol className="flex flex-col gap-4">
          {item.passos.map((passo, i) => (
            <li key={passo} className="flex gap-4">
              <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded-total bg-card-selecionado font-semibold text-destaque numeros-tabulares">
                {i + 1}
              </span>
              <span className="pt-1 text-leitura">
                <span className="sr-only">Passo {i + 1}: </span>
                {passo}
              </span>
            </li>
          ))}
        </ol>
        {item.atalho && atalho && (
          <BotaoLink to={atalho} variante="secundario" larguraTotal>
            {item.atalho.texto}
          </BotaoLink>
        )}

        <Card className="flex flex-col gap-3">
          <h2 className="text-titulo-item font-semibold">Isso resolveu?</h2>
          {resposta === null ? (
            <div className="flex flex-wrap gap-3">
              <Botao tamanho="compacto" variante="secundario" icone={ThumbsUp} onClick={() => setResposta('sim')}>
                Sim, resolveu
              </Botao>
              <Botao tamanho="compacto" variante="secundario" icone={ThumbsDown} onClick={() => setResposta('nao')}>
                Ainda preciso de ajuda
              </Botao>
            </div>
          ) : (
            <p role="status">{resposta === 'sim' ? 'Que bom. Volte aqui sempre que precisar.' : 'Veja abaixo como falar com o suporte.'}</p>
          )}
        </Card>
        {resposta === 'nao' && <ContatoSuporte />}
      </div>
    </>
  );
}
