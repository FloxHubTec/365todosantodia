import { Heart, History } from 'lucide-react';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos } from '@/services/conteudos';
import type { ModuloConteudo } from '@/types';
import { ListaConteudos } from './ListaConteudos';

/** Favoritos de um módulo, lidos da lista única de favoritos (DT-045). */
export function FavoritosDoModulo({ modulo, titulo = 'Meus favoritos' }: { modulo: ModuloConteudo; titulo?: string }) {
  const { favoritos } = useBibliotecaPessoal();
  const chave = favoritos.join(',');
  const consulta = useConsulta(async () => {
    const lista = await listarConteudos({ modulo, ids: favoritos });
    return favoritos.flatMap((id) => lista.find((c) => c.id === id) ?? []);
  }, [modulo, chave]);
  return (
    <section aria-labelledby={`favoritos-${modulo}`}>
      <CabecalhoSecao id={`favoritos-${modulo}`} titulo={titulo} />
      <ListaConteudos consulta={consulta} modulo={modulo} rotulo={titulo} vazio={{ icone: Heart, titulo: 'Nenhum favorito ainda', descricao: 'Toque em Favoritar em um conteúdo para encontrá-lo aqui.' }} />
    </section>
  );
}

/** Últimos conteúdos ouvidos ou lidos no módulo (histórico de consumo, não de distribuição). */
export function HistoricoDoModulo({ modulo, titulo = 'Ouvidos recentemente', limite = 5 }: { modulo: ModuloConteudo; titulo?: string; limite?: number }) {
  const { progresso } = useBibliotecaPessoal();
  const ordem = [...progresso.values()].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)).map((p) => p.conteudoId);
  const chave = ordem.join(',');
  const consulta = useConsulta(async () => {
    const lista = await listarConteudos({ modulo, ids: ordem });
    return ordem.flatMap((id) => lista.find((c) => c.id === id) ?? []).slice(0, limite);
  }, [modulo, chave, limite]);
  return (
    <section aria-labelledby={`historico-${modulo}`}>
      <CabecalhoSecao id={`historico-${modulo}`} titulo={titulo} />
      <ListaConteudos consulta={consulta} modulo={modulo} rotulo={titulo} vazio={{ icone: History, titulo: 'Nada por aqui ainda', descricao: 'Os conteúdos que você ouvir ou ler aparecem aqui.' }} />
    </section>
  );
}
