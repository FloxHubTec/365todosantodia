import type { LucideIcon } from 'lucide-react';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import type { EstadoConsulta } from '@/hooks/useConsulta';
import type { Conteudo, ModuloConteudo } from '@/types';
import { CardConteudo } from './CardConteudo';
import { useAutores } from './useAcervo';

interface Props {
  consulta: EstadoConsulta<Conteudo[]> & { recarregar: () => void };
  modulo: ModuloConteudo;
  vazio: { titulo: string; descricao?: string; icone?: LucideIcon };
  rotulo: string;
}

/** Lista com carregamento, erro e vazio, para qualquer módulo. */
export function ListaConteudos({ consulta, modulo, vazio, rotulo }: Props) {
  const autores = useAutores();
  if (consulta.situacao === 'carregando' && !consulta.dados) return <EsqueletoLista linhas={3} rotulo={`Carregando ${rotulo.toLowerCase()}`} />;
  if (consulta.situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir estes conteúdos agora" aoTentarNovamente={consulta.recarregar} />;
  const itens = consulta.dados ?? [];
  if (itens.length === 0) return <EstadoVazio titulo={vazio.titulo} descricao={vazio.descricao} icone={vazio.icone} />;
  return (
    <ul className="flex flex-col gap-3" aria-label={rotulo}>
      {itens.map((c) => (
        <li key={c.id}>
          <CardConteudo conteudo={c} autor={autores.get(c.autorId)} modulo={modulo} />
        </li>
      ))}
    </ul>
  );
}
