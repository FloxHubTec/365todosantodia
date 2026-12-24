import { BotaoOuvir } from '@/features/player/BotaoOuvir';
import type { Conteudo } from '@/types';
import { formatarDuracaoCurta } from '@/utils/formatacao';

/** Áudio de boas-vindas: abre a tela Hoje todos os dias, antes da pausa diária. */
export function CardBoasVindas({ conteudo }: { conteudo: Conteudo }) {
  return (
    <section aria-labelledby="titulo-boas-vindas" className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-5">
      <p className="sobretitulo text-sobretitulo text-destaque">Boas-vindas</p>
      <h2 id="titulo-boas-vindas" className="font-titulo text-titulo-secao font-semibold">
        {conteudo.titulo}
      </h2>
      {conteudo.duracaoSegundos && <p className="text-apoio text-texto-secundario">Áudio do Padre Alex · {formatarDuracaoCurta(conteudo.duracaoSegundos)}</p>}
      <BotaoOuvir conteudo={conteudo} textoInicial="Ouvir boas-vindas" larguraTotal />
    </section>
  );
}
