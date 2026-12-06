import { Compass } from 'lucide-react';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { EstadoVazio } from '@/components/ui/Estados';

/** A54 (visualização da fundação). Construída no PROMPT 06. */
export function Explorar() {
  return (
    <>
      <CabecalhoPagina titulo="Explorar" descricao="Conteúdos, jornadas e recursos para cada momento." />
      <EstadoVazio icone={Compass} titulo="Os conteúdos aparecem aqui" descricao="Em breve você poderá explorar Travessias, séries, áudios e leituras." />
    </>
  );
}
