import { BookOpen, NotebookPen } from 'lucide-react';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { EstadoVazio } from '@/components/ui/Estados';

/** A33 (visualização da fundação). Construída no PROMPT 07. */
export function Diario() {
  return (
    <>
      <CabecalhoPagina icone={BookOpen} titulo="Diário" descricao="Um espaço para pensar, sentir e escrever." />
      <EstadoVazio icone={NotebookPen} titulo="Seu diário fica aqui" descricao="Em breve você poderá escrever, registrar como se sente e rever seus registros." />
    </>
  );
}
