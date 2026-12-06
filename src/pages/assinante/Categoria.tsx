import { Headphones, SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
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
import { CardJornada } from '@/features/conteudos/jornadas';
import { ListaConteudos } from '@/features/conteudos/ListaConteudos';
import { useAutores, useCategorias } from '@/features/conteudos/useAcervo';
import { BotaoOuvir } from '@/features/player/BotaoOuvir';
import { useConsulta } from '@/hooks/useConsulta';
import { liberadoNoPlano, listarConteudos, listarJornadas } from '@/services/conteudos';
import type { Categoria as TipoCategoria, Conteudo, ModuloConteudo } from '@/types';
import { formatarDuracaoCurta } from '@/utils/formatacao';

const VOLTAR: Partial<Record<ModuloConteudo, string>> = { espiritualidade: '/app/espiritualidade', mente: '/app/mente', pausa: '/app/pausa', explorar: '/app/explorar', escola: '/app/escola' };

/** A28, A49 e temas do Explorar e da Escola: página de categoria, a mesma para todos os módulos. */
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
      <Subtemas categoria={categoria} todas={categorias.dados ?? []} modulo={modulo} />
      <ColecoesDaCategoria categoria={categoria} />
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

const BASE_TEMA: Partial<Record<ModuloConteudo, string>> = { explorar: '/app/explorar/tema', escola: '/app/escola/tema' };

/** Subcategorias cadastradas (RN-03.4), como atalhos. */
function Subtemas({ categoria, todas, modulo }: { categoria: TipoCategoria; todas: TipoCategoria[]; modulo: ModuloConteudo }) {
  const filhas = todas.filter((c) => c.paiId === categoria.id && c.ativa);
  const base = BASE_TEMA[modulo];
  if (!base || filhas.length === 0) return null;
  return (
    <nav aria-label={`Subtemas de ${categoria.nome}`}>
      <ul className="flex flex-wrap gap-2">
        {filhas.map((c) => (
          <li key={c.id}>
            <Link to={`${base}/${c.slug}`} className="inline-flex toque-minimo items-center rounded-total border-[1.5px] border-borda-controle px-4 font-semibold foco-visivel pressionavel hover:bg-card-selecionado">
              {c.nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Séries, cursos e Travessias classificados neste tema. */
function ColecoesDaCategoria({ categoria }: { categoria: TipoCategoria }) {
  const consulta = useConsulta(() => listarJornadas(), []);
  const lista = (consulta.dados ?? []).filter((j) => j.categoriaId === categoria.id);
  if (lista.length === 0) return null;
  return (
    <section aria-labelledby="titulo-colecoes-tema">
      <CabecalhoSecao id="titulo-colecoes-tema" titulo="Séries e jornadas" />
      <ul className="flex flex-col gap-4">
        {lista.map((j) => (
          <li key={j.id}>
            <CardJornada jornada={j} />
          </li>
        ))}
      </ul>
    </section>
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
