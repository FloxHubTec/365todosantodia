import { Headphones, SearchX } from 'lucide-react';
import { useParams } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoCuidado } from '@/features/conteudos/AvisoCuidado';
import { BotaoDownload } from '@/features/conteudos/BotaoDownload';
import { BotaoFavorito } from '@/features/conteudos/BotaoFavorito';
import { CardConteudo } from '@/features/conteudos/CardConteudo';
import { iconeDe } from '@/features/conteudos/icones';
import { ListaConteudos } from '@/features/conteudos/ListaConteudos';
import { useAutores, useCategorias } from '@/features/conteudos/useAcervo';
import { BotaoOuvir } from '@/features/player/BotaoOuvir';
import { useConsulta } from '@/hooks/useConsulta';
import { liberadoNoPlano, listarConteudos } from '@/services/conteudos';
import type { Categoria as TipoCategoria, Conteudo, ModuloConteudo } from '@/types';
import { formatarDuracaoCurta } from '@/utils/formatacao';

const VOLTAR: Partial<Record<ModuloConteudo, string>> = { espiritualidade: '/app/espiritualidade', mente: '/app/mente', pausa: '/app/pausa' };

/** A28 e A49: página de categoria, a mesma para todos os módulos. */
export function Categoria({ modulo }: { modulo: ModuloConteudo }) {
  const { slug } = useParams();
  const categorias = useCategorias();
  const voltar = <BotaoVoltar destinoPadrao={VOLTAR[modulo] ?? '/app/hoje'} />;
  if (categorias.situacao === 'carregando' && !categorias.dados) return <Carregando />;
  if (categorias.situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir esta categoria agora" aoTentarNovamente={categorias.recarregar} />;
  const categoria = categorias.dados?.find((c) => c.modulo === modulo && c.slug === slug && c.ativa);
  if (!categoria)
    return (
      <>
        <div className="mb-4">{voltar}</div>
        <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Categoria não encontrada" descricao="Ela pode ter sido reorganizada. Volte e escolha outra." />
      </>
    );
  const relacionada = modulo === 'pausa' ? categorias.dados?.find((c) => c.modulo === 'mente' && c.slug === categoria.slug && c.ativa) : undefined;
  return (
    <div className="flex flex-col gap-8">
      <CabecalhoPagina titulo={categoria.nome} descricao={categoria.descricao ?? undefined} icone={iconeDe(categoria.icone, modulo)} sobretitulo={modulo === 'pausa' ? 'Preciso de uma Pausa' : undefined} antes={voltar} />
      <ConteudosDaCategoria categoria={categoria} modulo={modulo} />
      {relacionada && (
        <section aria-labelledby="titulo-continuar-cuidando">
          <CabecalhoSecao id="titulo-continuar-cuidando" titulo="Para continuar cuidando" descricao={`Em Minha Mente: ${relacionada.nome}`} />
          <ConteudosDaCategoria categoria={relacionada} modulo="mente" lista />
        </section>
      )}
      {(modulo === 'mente' || modulo === 'pausa') && <AvisoCuidado />}
    </div>
  );
}

function ConteudosDaCategoria({ categoria, modulo, lista }: { categoria: TipoCategoria; modulo: ModuloConteudo; lista?: boolean }) {
  const consulta = useConsulta(() => listarConteudos({ categoriaId: categoria.id }), [categoria.id]);
  const vazio = { icone: Headphones, titulo: 'Ainda não há conteúdos aqui', descricao: 'Novos conteúdos são publicados com frequência.' };
  if (modulo !== 'pausa' || lista) return <ListaConteudos consulta={consulta} modulo={modulo} rotulo={`Conteúdos de ${categoria.nome}`} vazio={vazio} />;
  // Pausa: um áudio recomendado pronto para ouvir com um toque, e os demais abaixo.
  const [recomendado, ...outros] = (consulta.dados ?? []).filter((c) => c.arquivoUrl);
  if (consulta.situacao !== 'sucesso' || !recomendado) return <ListaConteudos consulta={consulta} modulo={modulo} rotulo={`Conteúdos de ${categoria.nome}`} vazio={vazio} />;
  return (
    <>
      <Recomendado conteudo={recomendado} />
      {outros.length > 0 && (
        <section aria-labelledby="titulo-outros">
          <CabecalhoSecao id="titulo-outros" titulo="Outras pausas" />
          <ListaConteudos consulta={{ ...consulta, dados: outros }} modulo={modulo} rotulo="Outras pausas" vazio={vazio} />
        </section>
      )}
    </>
  );
}

function Recomendado({ conteudo: c }: { conteudo: Conteudo }) {
  const autores = useAutores();
  const { assinatura } = useSessao();
  if (!liberadoNoPlano(c, assinatura?.planoId ?? null)) return <CardConteudo conteudo={c} autor={autores.get(c.autorId)} modulo="pausa" />;
  return (
    <section aria-labelledby="titulo-recomendado" className="flex flex-col gap-4 rounded-grande border border-borda bg-card p-5">
      <p className="sobretitulo text-sobretitulo text-destaque">Recomendado para agora</p>
      <h2 id="titulo-recomendado" className="font-titulo text-titulo-secao font-semibold">{c.titulo}</h2>
      <p className="text-apoio text-texto-secundario">
        {[c.duracaoSegundos ? formatarDuracaoCurta(c.duracaoSegundos) : null, autores.get(c.autorId)?.nome].filter(Boolean).join(' · ')}
      </p>
      {c.descricao && <p className="text-texto-secundario">{c.descricao}</p>}
      <BotaoOuvir conteudo={c} larguraTotal />
      <div className="flex flex-wrap gap-3">
        <BotaoFavorito conteudoId={c.id} titulo={c.titulo} />
        <BotaoDownload conteudo={c} />
      </div>
    </section>
  );
}
