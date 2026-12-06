import { CircleCheck, Library } from 'lucide-react';
import { Link } from 'react-router';
import { BotaoLink } from '@/components/ui/Botao';
import { Esqueleto } from '@/components/ui/Carregando';
import { EstadoErro } from '@/components/ui/Estados';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { BotaoDownload } from '@/features/conteudos/BotaoDownload';
import { BotaoFavorito } from '@/features/conteudos/BotaoFavorito';
import { BotaoOuvir } from '@/features/player/BotaoOuvir';
import { usePlayer } from '@/features/player/ProvedorPlayer';
import type { Autor, Conteudo } from '@/types';
import { formatarDuracaoCurta } from '@/utils/formatacao';

interface Props {
  situacao: 'carregando' | 'sucesso' | 'erro';
  conteudo: Conteudo | null;
  autor: Autor | undefined;
  aoTentarNovamente: () => void;
}

/**
 * "Sua pausa diária" (A16): destaque principal da tela. O áudio começa com um toque, sem
 * páginas intermediárias. Sem conteúdo inédito, não repete: orienta para a biblioteca.
 */
export function CardPausaDiaria({ situacao, conteudo, autor, aoTentarNovamente }: Props) {
  const player = usePlayer();
  const { progresso } = useBibliotecaPessoal();
  const titulo = 'titulo-pausa-diaria';

  if (situacao === 'carregando')
    return (
      <div role="status" aria-label="Carregando sua pausa diária">
        <Esqueleto className="h-72 rounded-grande" />
      </div>
    );
  if (situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir sua pausa diária agora" aoTentarNovamente={aoTentarNovamente} />;

  if (!conteudo) {
    return (
      <section aria-labelledby={titulo} className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-5">
        <p className="sobretitulo text-sobretitulo text-destaque">Sua pausa diária</p>
        <h2 id={titulo} className="font-titulo text-titulo-secao font-semibold">
          Hoje não há uma pausa nova para você
        </h2>
        <p className="text-texto-secundario">Enquanto isso, você pode ouvir de novo uma reflexão de que gostou ou escolher um tema em Preciso de uma Pausa.</p>
        <BotaoLink to="/app/pausa" variante="secundario" icone={Library}>
          Escolher uma reflexão
        </BotaoLink>
      </section>
    );
  }

  const ehAtual = player.atual?.id === conteudo.id;
  const concluido = Boolean(progresso.get(conteudo.id)?.concluidoEm) || (ehAtual && player.terminou);
  const pct = ehAtual && player.duracao > 0 ? Math.min(100, (player.posicao / player.duracao) * 100) : 0;

  return (
    <section aria-labelledby={titulo} className="overflow-hidden rounded-grande border border-borda bg-card">
      <div className="relative border-b border-borda bg-card-selecionado">
        <div className="flex min-h-40 flex-col justify-end gap-2 p-5">
          <p className="sobretitulo text-sobretitulo text-destaque">Sua pausa diária</p>
          <h2 id={titulo} className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold text-texto">
            {conteudo.titulo}
          </h2>
          <p className="text-apoio text-texto-secundario">
            Áudio do dia{conteudo.duracaoSegundos ? ` · ${formatarDuracaoCurta(conteudo.duracaoSegundos)}` : ''}
            {autor ? ` · ${autor.nome}` : ''}
          </p>
        </div>
        {ehAtual && (
          <div aria-hidden className="h-1 bg-fundo-secundario">
            <div className="h-full bg-destaque" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-4 p-5">
        {conteudo.descricao && <p className="text-texto-secundario">{conteudo.descricao}</p>}
        <BotaoOuvir conteudo={conteudo} textoInicial="Ouvir áudio de hoje" larguraTotal />
        {concluido && (
          <p className="inline-flex items-center gap-2 font-semibold text-sucesso">
            <CircleCheck aria-hidden size={20} /> Você já ouviu o áudio de hoje.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <BotaoFavorito conteudoId={conteudo.id} titulo={conteudo.titulo} />
          <Link to={`/app/ouvir/${conteudo.id}`} className="inline-flex altura-botao-compacto items-center rounded-medio px-2 font-semibold text-link underline underline-offset-4 foco-visivel">
            Abrir player completo
          </Link>
        </div>
        <BotaoDownload conteudo={conteudo} />
      </div>
    </section>
  );
}
