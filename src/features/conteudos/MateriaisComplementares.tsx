import { FileText } from 'lucide-react';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos } from '@/services/conteudos';
import { ListaConteudos } from './ListaConteudos';

/** Materiais complementares: outros conteúdos do acervo (em geral PDF), sem cópia do arquivo. */
export function MateriaisComplementares({ ids, id = 'titulo-materiais', titulo = 'Materiais complementares' }: { ids: string[]; id?: string; titulo?: string }) {
  const chave = ids.join(',');
  const consulta = useConsulta(async () => {
    const lista = await listarConteudos({ ids });
    return ids.flatMap((i) => lista.find((c) => c.id === i) ?? []);
  }, [chave]);
  if (ids.length === 0) return null;
  return (
    <section aria-labelledby={id} id={id === 'titulo-materiais' ? 'materiais' : undefined} className="scroll-mt-24">
      <CabecalhoSecao id={id} titulo={titulo} />
      <ListaConteudos consulta={consulta} modulo="explorar" rotulo={titulo} vazio={{ icone: FileText, titulo: 'Nenhum material por enquanto' }} />
    </section>
  );
}
