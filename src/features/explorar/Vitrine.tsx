import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CardLink } from '@/components/ui/Card';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { CapaConteudo } from '@/features/conteudos/CapaConteudo';
import { capaDaArea, capaDaJornada, useCapaDe } from '@/features/conteudos/capas';
import { iconeDe, iconeDoConteudo, ICONE_JORNADA } from '@/features/conteudos/icones';
import { rotaDaJornada, tamanhoJornada } from '@/features/conteudos/jornadas';
import { TIPO_MIDIA, VOCABULARIO } from '@/features/conteudos/rotulos';
import { useComConteudo } from '@/features/conteudos/useComConteudo';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import type { AreaExplorar, Conteudo, Jornada, ReferenciaItem } from '@/types';
import { formatarDuracaoCurta } from '@/utils/formatacao';

export interface ItemVitrine {
  chave: string;
  para: string;
  icone: LucideIcon;
  sobretitulo: string;
  titulo: string;
  descricao: string;
  origem: { conteudo: Conteudo } | { jornada: Jornada };
}

export const itemDeConteudo = (c: Conteudo): ItemVitrine => ({
  chave: c.id,
  para: `/app/conteudo/${c.id}`,
  icone: iconeDoConteudo(c.tipoMidia, 'explorar'),
  sobretitulo: [TIPO_MIDIA[c.tipoMidia], c.duracaoSegundos ? formatarDuracaoCurta(c.duracaoSegundos) : null].filter(Boolean).join(' · '),
  titulo: c.titulo,
  descricao: c.descricao,
  origem: { conteudo: c },
});

export const itemDeJornada = (j: Jornada): ItemVitrine => ({
  chave: j.id,
  para: rotaDaJornada(j),
  icone: ICONE_JORNADA[j.tipo],
  sobretitulo: `${VOCABULARIO[j.tipo].tipo} · ${tamanhoJornada(j)}`,
  titulo: j.titulo,
  descricao: j.descricao,
  origem: { jornada: j },
});

/** Resolve referências editoriais (destaques, recomendados) nos itens publicados, na ordem cadastrada. */
export function useItensReferenciados(refs: ReferenciaItem[] | undefined) {
  const chave = (refs ?? []).map((r) => `${r.tipo}:${r.id}`).join(',');
  return useConsulta(async () => {
    if (!refs?.length) return [];
    const ids = refs.filter((r) => r.tipo === 'conteudo').map((r) => r.id);
    const [conteudos, jornadas] = await Promise.all([ids.length ? listarConteudos({ ids }) : Promise.resolve([]), listarJornadas()]);
    return refs.flatMap((r) => {
      const c = r.tipo === 'conteudo' ? conteudos.find((x) => x.id === r.id) : undefined;
      const j = r.tipo === 'jornada' ? jornadas.find((x) => x.id === r.id) : undefined;
      return c ? [itemDeConteudo(c)] : j ? [itemDeJornada(j)] : [];
    });
  }, [chave]);
}

export function CardVitrine({ item, compacto }: { item: ItemVitrine; compacto?: boolean }) {
  const capaDe = useCapaDe();
  const tamanho = compacto ? 'grande' : 'pequena';
  const capa = 'conteudo' in item.origem ? capaDe(item.origem.conteudo, tamanho) : capaDaJornada(item.origem.jornada, tamanho);
  return (
    <CardLink to={item.para} className={compacto ? 'flex h-full flex-col gap-3 p-4' : 'flex items-center gap-4 p-4'}>
      <CapaConteudo url={capa} icone={item.icone} proporcao={compacto ? 'larga' : 'quadrada'} className={compacto ? undefined : 'w-16 shrink-0 celular:w-20'} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-legenda font-semibold text-destaque">{item.sobretitulo}</span>
        <span className="hyphens-auto break-words text-titulo-item font-semibold">{item.titulo}</span>
        <span className="text-apoio text-texto-secundario">{item.descricao}</span>
      </span>
      {!compacto && <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />}
    </CardLink>
  );
}

/**
 * Destaques em rolagem horizontal com botões "Anterior" e "Próximo" visíveis (DESIGN_SYSTEM
 * 18.2): nunca só por arrasto. Cada cartão também é alcançado pelo teclado.
 */
export function CarrosselDestaques({ itens, titulo, id }: { itens: ItemVitrine[]; titulo: string; id: string }) {
  const trilho = useRef<HTMLUListElement>(null);
  const [limites, setLimites] = useState({ inicio: true, fim: false });
  useEffect(() => {
    const el = trilho.current;
    if (!el) return undefined;
    const medir = () => setLimites({ inicio: el.scrollLeft <= 4, fim: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    medir();
    el.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    return () => {
      el.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
    };
  }, [itens.length]);
  const mover = (direcao: 1 | -1) => trilho.current?.scrollBy({ left: direcao * trilho.current.clientWidth * 0.85, behavior: 'smooth' });
  if (itens.length === 0) return null;
  const botao = 'inline-flex toque-minimo items-center gap-1 rounded-medio border-[1.5px] border-borda-controle px-3 font-semibold foco-visivel pressionavel hover:bg-card-selecionado disabled:opacity-50';
  return (
    <section aria-labelledby={id}>
      <CabecalhoSecao
        id={id}
        titulo={titulo}
        acao={
          <span className="flex flex-wrap gap-2">
            <button type="button" className={botao} onClick={() => mover(-1)} disabled={limites.inicio}>
              <ChevronLeft aria-hidden size={20} /> Anterior
            </button>
            <button type="button" className={botao} onClick={() => mover(1)} disabled={limites.fim}>
              Próximo <ChevronRight aria-hidden size={20} />
            </button>
          </span>
        }
      />
      <ul ref={trilho} className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2" aria-label={titulo}>
        {itens.map((item) => (
          <li key={item.chave} className="w-64 shrink-0 snap-start texto-ampliado:w-72">
            <CardVitrine item={item} compacto />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Lista de itens editoriais em coluna (recomendados, novidades). */
export function ListaVitrine({ refs, titulo, id }: { refs: ReferenciaItem[] | undefined; titulo: string; id: string }) {
  const consulta = useItensReferenciados(refs);
  if (consulta.situacao === 'carregando' && !consulta.dados) return <EsqueletoLista linhas={2} rotulo={`Carregando ${titulo.toLowerCase()}`} />;
  if (!consulta.dados?.length) return null;
  return (
    <section aria-labelledby={id}>
      <CabecalhoSecao id={id} titulo={titulo} />
      <ul className="flex flex-col gap-3">
        {consulta.dados.map((item) => (
          <li key={item.chave}>
            <CardVitrine item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Áreas do Explorar: fotografia (ou ícone) à esquerda, título, descrição e seta (DESIGN_SYSTEM 18.2). */
export function ListaAreas({ areas }: { areas: AreaExplorar[] }) {
  const tem = useComConteudo();
  if (!tem.pronto) return <EsqueletoLista linhas={4} rotulo="Carregando áreas" />;
  return (
    <ul className="flex flex-col gap-3">
      {areas.filter((a) => tem.destino(a.destino)).map((a) => {
        const Icone = iconeDe(a.icone, 'explorar');
        const capa = capaDaArea(a);
        return (
          <li key={a.id}>
            <Link to={a.destino} className="flex min-h-20 items-center gap-4 rounded-grande border border-borda bg-card p-3 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
              {capa ? (
                <img src={capa} alt="" loading="lazy" className="aspect-[4/3] w-20 shrink-0 rounded-medio object-cover" />
              ) : (
                <span aria-hidden className="capa-editorial flex aspect-[4/3] w-20 shrink-0 items-center justify-center rounded-medio">
                  <Icone size={28} strokeWidth={1.5} className="text-destaque" />
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="hyphens-auto break-words text-titulo-item font-semibold">{a.titulo}</span>
                <span className="text-apoio text-texto-secundario">{a.descricao}</span>
              </span>
              <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
