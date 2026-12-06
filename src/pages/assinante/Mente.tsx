import { SearchX } from 'lucide-react';
import { useState } from 'react';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { AvisoCuidado } from '@/features/conteudos/AvisoCuidado';
import { GradeCategorias } from '@/features/conteudos/GradeCategorias';
import { CardJornada } from '@/features/conteudos/jornadas';
import { ListaConteudos } from '@/features/conteudos/ListaConteudos';
import { FavoritosDoModulo, HistoricoDoModulo } from '@/features/conteudos/SecoesPessoais';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import type { Conteudo } from '@/types';

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const combina = (c: Conteudo, termo: string) => normalizar([c.titulo, c.descricao, ...c.palavrasChave].join(' ')).includes(normalizar(termo));

/** A27. Conteúdo educativo e de acolhimento. Não diagnostica e não substitui cuidado profissional. */
export function Mente() {
  const [termo, setTermo] = useState('');
  const treinamentos = useConsulta(async () => (await listarJornadas('mente')).filter((j) => j.tipo === 'treinamento'), []);
  const busca = useConsulta(async () => (termo ? (await listarConteudos({ modulo: 'mente' })).filter((c) => combina(c, termo)) : []), [termo]);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <CabecalhoPagina titulo="Minha Mente" descricao="Cuidar das minhas emoções." />
        <AvisoCuidado />
      </div>
      <CampoBusca rotulo="Buscar em Minha Mente" placeholder="Por exemplo: ansiedade" aoBuscar={setTermo} />
      {termo && (
        <section aria-labelledby="titulo-busca">
          <CabecalhoSecao id="titulo-busca" titulo={`Resultados para "${termo}"`} />
          <ListaConteudos consulta={busca} modulo="mente" rotulo="Resultados da busca" vazio={{ icone: SearchX, titulo: 'Nada encontrado', descricao: 'Tente outra palavra ou escolha uma categoria abaixo.' }} />
        </section>
      )}
      {treinamentos.dados && treinamentos.dados.length > 0 && (
        <section aria-labelledby="titulo-treinamentos">
          <CabecalhoSecao id="titulo-treinamentos" titulo="Em destaque" />
          <ul className="flex flex-col gap-4">
            {treinamentos.dados.map((j) => (
              <li key={j.id}>
                <CardJornada jornada={j} para={`/app/mente/treinamentos/${j.slug}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="titulo-temas">
        <CabecalhoSecao id="titulo-temas" titulo="Temas" />
        <GradeCategorias modulo="mente" base="/app/mente" />
      </section>
      <FavoritosDoModulo modulo="mente" />
      <HistoricoDoModulo modulo="mente" titulo="Vistos recentemente" />
    </div>
  );
}
