import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro } from '@/components/ui/Estados';
import type { ModuloConteudo } from '@/types';
import { iconeDe } from './icones';
import { useCategorias } from './useAcervo';
import { useComConteudo } from './useComConteudo';

/** Categorias vindas do serviço (RN-03.4): a administração cria, ordena e desativa. */
export function GradeCategorias({ modulo, base, colunas = 2 }: { modulo: ModuloConteudo; base: string; colunas?: 1 | 2 }) {
  const consulta = useCategorias();
  const tem = useComConteudo();
  // Os temas de Bem estar e Preciso de uma Pausa são fixos; em Meu minuto com Deus, categoria vazia sai da lista.
  const escondeVazias = modulo === 'espiritualidade';
  if ((consulta.situacao === 'carregando' && !consulta.dados) || (escondeVazias && !tem.pronto)) return <EsqueletoLista linhas={3} rotulo="Carregando categorias" />;
  if (consulta.situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir as categorias agora" aoTentarNovamente={consulta.recarregar} />;
  const lista = (consulta.dados ?? []).filter((c) => c.modulo === modulo && c.ativa && (!escondeVazias || tem.categoria(c.id)));
  return (
    <ul className={colunas === 2 ? 'grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1' : 'flex flex-col gap-3'}>
      {lista.map((c) => {
        const Icone = iconeDe(c.icone, modulo);
        return (
          <li key={c.id} className="flex">
            <Link to={`${base}/${c.slug}`} className="flex min-h-20 w-full items-center gap-3 rounded-grande border border-borda bg-card p-4 transicao-rapida pressionavel foco-visivel hover:bg-card-selecionado">
              <Icone aria-hidden size={28} strokeWidth={1.5} className="shrink-0 text-destaque" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="hyphens-auto font-semibold leading-tight">{c.nome}</span>
                {c.descricao && <span className="text-apoio leading-snug text-texto-secundario">{c.descricao}</span>}
              </span>
              {colunas === 1 && <ChevronRight aria-hidden size={20} className="shrink-0 text-destaque" />}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
