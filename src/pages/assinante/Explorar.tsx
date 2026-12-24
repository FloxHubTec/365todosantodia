import { useId, useMemo, useState } from 'react';
import { BookText, ChevronRight, Compass, Route, SearchX, type LucideIcon } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { CardConteudo } from '@/features/conteudos/CardConteudo';
import { iconeDoConteudo, ICONE_BIBLIOTECA, ICONE_JORNADA, ICONE_MODULO } from '@/features/conteudos/icones';
import { CardJornada, rotaDaEtapa, rotaDaJornada } from '@/features/conteudos/jornadas';
import { BIBLIOTECAS, TIPO_RESULTADO } from '@/features/conteudos/rotulos';
import { useAutores, useCategorias } from '@/features/conteudos/useAcervo';
import { useComConteudo } from '@/features/conteudos/useComConteudo';
import { ContinuarDeOndeParei } from '@/features/explorar/Continuidade';
import { ParaVoce } from '@/features/explorar/ParaVoce';
import { CarrosselDestaques, ListaAreas, ListaVitrine, useItensReferenciados } from '@/features/explorar/Vitrine';
import { useConsulta } from '@/hooks/useConsulta';
import { buscarConteudos, listarConteudos, listarJornadas, obterVitrine } from '@/services/conteudos';
import { listarHistoricoDistribuicao } from '@/services/distribuicao';
import { resumoJornada } from '@/services/jornadas';
import type { Biblioteca as TipoBiblioteca, Conteudo, Jornada, OrdemBusca, ResultadoBusca, TipoResultadoBusca } from '@/types';
import { cx } from '@/utils/classes';
import { dataCivil, deDataCivil, formatarData } from '@/utils/formatacao';

const voltarExplorar = <BotaoVoltar destinoPadrao="/app/explorar" />;

/** A54. Central de descoberta: tudo vem da vitrine cadastrável (VitrineExplorar). */
export function Explorar() {
  const navegar = useNavigate();
  const vitrine = useConsulta(() => obterVitrine(), []);
  const destaques = useItensReferenciados(vitrine.dados?.destaques);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <CabecalhoPagina titulo="Explorar" descricao="Conteúdos, jornadas e recursos para cada momento." />
        <CampoBusca
          rotulo="Buscar conteúdo, tema ou série"
          placeholder="Por exemplo: perdão, família, oração"
          aoBuscar={(termo) => {
            if (termo) void navegar(`/app/explorar/busca?q=${encodeURIComponent(termo)}`);
          }}
        />
      </div>
      <ContinuarDeOndeParei />
      {vitrine.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir o Explorar agora" aoTentarNovamente={vitrine.recarregar} />
      ) : (
        <>
          <section aria-labelledby="titulo-areas">
            <CabecalhoSecao id="titulo-areas" titulo="O que você procura?" />
            {vitrine.dados ? <ListaAreas areas={vitrine.dados.areas} /> : <EsqueletoLista linhas={4} rotulo="Carregando áreas" />}
          </section>
          {destaques.dados && <CarrosselDestaques itens={destaques.dados} titulo="Em destaque" id="titulo-destaques" />}
          <ListaVitrine refs={vitrine.dados?.recomendados} titulo="Recomendados para você" id="titulo-recomendados" />
          <ParaVoce />
          <ListaVitrine refs={vitrine.dados?.novidades} titulo="Novidades" id="titulo-novidades" />
          <Temas />
        </>
      )}
    </div>
  );
}

/** Categorias principais do Explorar e da Escola da Vida, vindas do cadastro (RN-03.4). */
function Temas() {
  const tem = useComConteudo();
  const categorias = useCategorias();
  const lista = (categorias.dados ?? []).filter((c) => (c.modulo === 'explorar' || c.modulo === 'escola') && c.ativa && !c.paiId && tem.categoria(c.id));
  if (lista.length === 0) return null;
  return (
    <section aria-labelledby="titulo-temas">
      <CabecalhoSecao id="titulo-temas" titulo="Temas" />
      <ul className="flex flex-wrap gap-2">
        {lista.map((c) => (
          <li key={c.id}>
            <Link to={`/app/${c.modulo === 'escola' ? 'escola' : 'explorar'}/tema/${c.slug}`} className="inline-flex toque-minimo items-center rounded-total border-[1.5px] border-borda-controle px-4 font-semibold foco-visivel pressionavel hover:bg-card-selecionado">
              {c.nome}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

const TIPOS_BUSCA: TipoResultadoBusca[] = ['audio', 'video', 'texto', 'ebook', 'serie', 'aula', 'jornada', 'retiro', 'ferramenta'];
const ORDENS: Array<{ valor: OrdemBusca; texto: string }> = [
  { valor: 'relevancia', texto: 'Mais relevantes' },
  { valor: 'recentes', texto: 'Mais recentes' },
  { valor: 'alfabetica', texto: 'Ordem alfabética' },
];

function destinoDoResultado(r: ResultadoBusca, jornadas: Map<string, Jornada>): string {
  const j = r.jornadaId ? jornadas.get(r.jornadaId) : undefined;
  if (j && r.etapaId) {
    const etapa = j.etapas.find((e) => e.id === r.etapaId);
    if (etapa) return rotaDaEtapa(j, etapa);
  }
  if (j) return rotaDaJornada(j);
  return `/app/conteudo/${r.id}`;
}

/** A55. Busca local nos metadados, com filtros por tipo e ordenação. A pesquisa fica no endereço. */
export function Busca() {
  const [parametros, setParametros] = useSearchParams();
  const termo = parametros.get('q') ?? '';
  const tipos = (parametros.get('tipo') ?? '').split(',').filter((t): t is TipoResultadoBusca => (TIPOS_BUSCA as string[]).includes(t));
  const ordem = (ORDENS.find((o) => o.valor === parametros.get('ordem'))?.valor ?? 'relevancia') as OrdemBusca;
  const idOrdem = useId();
  const resultados = useConsulta(() => buscarConteudos({ termo, tipos, ordem }), [termo, tipos.join(','), ordem]);
  const jornadas = useConsulta(() => listarJornadas(), []);
  const mapaJornadas = useMemo(() => new Map((jornadas.dados ?? []).map((j) => [j.id, j])), [jornadas.dados]);
  const atualizar = (mudanca: Record<string, string | null>) => {
    const novo = new URLSearchParams(parametros);
    for (const [k, v] of Object.entries(mudanca)) if (v) novo.set(k, v);
    else novo.delete(k);
    setParametros(novo, { replace: true });
  };
  const alternarTipo = (t: TipoResultadoBusca) => atualizar({ tipo: (tipos.includes(t) ? tipos.filter((x) => x !== t) : [...tipos, t]).join(',') || null });
  const grupos = TIPOS_BUSCA.map((t) => ({ tipo: t, itens: (resultados.dados ?? []).filter((r) => r.tipo === t) })).filter((g) => g.itens.length > 0);
  const total = resultados.dados?.length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Buscar" descricao="Procure por título, autor, tema, série ou palavra." antes={voltarExplorar} />
      <CampoBusca key={termo} rotulo="Buscar conteúdo, tema ou série" valorInicial={termo} placeholder="Por exemplo: perdão, família, oração" aoBuscar={(t) => atualizar({ q: t || null })} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">Mostrar só</legend>
        <div className="flex flex-wrap gap-2">
          {TIPOS_BUSCA.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tipos.includes(t)}
              onClick={() => alternarTipo(t)}
              className={cx(
                'inline-flex toque-minimo items-center rounded-total border-[1.5px] px-4 font-semibold foco-visivel pressionavel',
                tipos.includes(t) ? 'border-destaque bg-card-selecionado text-destaque' : 'border-borda-controle hover:bg-card-selecionado',
              )}
            >
              {TIPO_RESULTADO[t].plural}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor={idOrdem} className="text-apoio font-semibold">
          Ordenar por
        </label>
        <select id={idOrdem} value={ordem} onChange={(e) => atualizar({ ordem: e.target.value === 'relevancia' ? null : e.target.value })} className="altura-botao-compacto max-w-xs rounded-medio border-[1.5px] border-borda-controle bg-superficie px-3 text-corpo text-texto foco-visivel">
          {ORDENS.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
      </div>

      {!termo ? (
        <EstadoVazio icone={Compass} titulo="O que você quer encontrar?" descricao="Digite um assunto, por exemplo: perdão, família, oração ou ansiedade." />
      ) : resultados.situacao === 'carregando' && !resultados.dados ? (
        <EsqueletoLista linhas={3} rotulo="Buscando" />
      ) : resultados.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos buscar agora" aoTentarNovamente={resultados.recarregar} />
      ) : total === 0 ? (
        <EstadoVazio icone={SearchX} titulo="Nada encontrado" descricao="Não encontramos conteúdos com esse nome. Tente pesquisar outro assunto." />
      ) : (
        <div className="flex flex-col gap-8">
          <p role="status" className="text-texto-secundario">
            {total === 1 ? '1 resultado' : `${total} resultados`} para "{termo}".
          </p>
          {grupos.map(({ tipo, itens }) => (
            <section key={tipo} aria-labelledby={`resultados-${tipo}`}>
              <CabecalhoSecao id={`resultados-${tipo}`} titulo={TIPO_RESULTADO[tipo].plural} />
              <ul className="flex flex-col gap-3">
                {itens.map((r) => (
                  <li key={`${r.tipo}-${r.id}`}>
                    <ItemResultado resultado={r} para={destinoDoResultado(r, mapaJornadas)} jornada={r.jornadaId ? mapaJornadas.get(r.jornadaId) : undefined} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

const ICONE_RESULTADO: Record<TipoResultadoBusca, LucideIcon> = {
  audio: iconeDoConteudo('audio', 'explorar'),
  video: iconeDoConteudo('video', 'explorar'),
  texto: BookText,
  ebook: iconeDoConteudo('pdf', 'explorar'),
  ferramenta: iconeDoConteudo('exercicio', 'explorar'),
  serie: ICONE_JORNADA.serie,
  aula: ICONE_MODULO.escola,
  jornada: ICONE_JORNADA.travessia,
  retiro: ICONE_JORNADA.retiro,
};

function ItemResultado({ resultado: r, para, jornada }: { resultado: ResultadoBusca; para: string; jornada?: Jornada }) {
  const Icone = jornada && r.tipo !== 'aula' ? ICONE_JORNADA[jornada.tipo] : ICONE_RESULTADO[r.tipo];
  return (
    <Link to={para} className="flex min-h-20 items-center gap-4 rounded-grande border border-borda bg-card p-4 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
      <Icone aria-hidden size={28} strokeWidth={1.5} className="shrink-0 text-destaque" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-legenda font-semibold text-destaque">{TIPO_RESULTADO[r.tipo].singular}</span>
        <span className="hyphens-auto break-words text-titulo-item font-semibold">{r.titulo}</span>
        <span className="text-apoio text-texto-secundario">{r.descricao}</span>
        {r.contexto && r.tipo !== 'aula' && <span className="text-legenda text-texto-secundario">Em: {r.contexto}</span>}
      </span>
      <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
    </Link>
  );
}

const MOSTRAR = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'favoritos', texto: 'Meus favoritos' },
  { valor: 'baixados', texto: 'Baixados' },
  { valor: 'andamento', texto: 'Em andamento' },
  { valor: 'vistos', texto: 'Já concluídos' },
] as const;
const DURACOES = [
  { valor: '', texto: 'Qualquer duração' },
  { valor: 'curta', texto: 'Até 5 minutos' },
  { valor: 'media', texto: 'De 5 a 20 minutos' },
  { valor: 'longa', texto: 'Mais de 20 minutos' },
] as const;
const ehBiblioteca = (t: string | undefined): t is TipoBiblioteca => Boolean(t && t in BIBLIOTECAS);

/** A56. Bibliotecas de áudios, vídeos, leituras, e-books e ferramentas: um componente, cinco visões. */
export function Biblioteca() {
  const { tipo } = useParams();
  if (!ehBiblioteca(tipo))
    return (
      <>
        <div className="mb-4">{voltarExplorar}</div>
        <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Biblioteca não encontrada" descricao="Volte ao Explorar e escolha uma das áreas." />
      </>
    );
  return <PaginaBiblioteca key={tipo} tipo={tipo} />;
}

function PaginaBiblioteca({ tipo }: { tipo: TipoBiblioteca }) {
  const info = BIBLIOTECAS[tipo];
  const biblioteca = useBibliotecaPessoal();
  const autores = useAutores();
  const categorias = useCategorias();
  const consulta = useConsulta(() => listarConteudos({ biblioteca: tipo }), [tipo]);
  const jornadas = useConsulta(() => listarJornadas(), []);
  const [filtro, setFiltro] = useState({ categoria: '', autor: '', colecao: '', duracao: '', mostrar: 'todos', ordem: 'recentes' });
  const ids = { categoria: useId(), autor: useId(), colecao: useId(), duracao: useId(), mostrar: useId(), ordem: useId() };
  const itens = consulta.dados ?? [];
  const colecoesDe = (c: Conteudo) => (jornadas.dados ?? []).filter((j) => j.etapas.some((e) => e.conteudoIds.includes(c.id)));
  const opcoes = {
    categoria: [...new Set(itens.map((c) => c.categoriaId))].flatMap((id) => categorias.dados?.find((c) => c.id === id) ?? []),
    autor: [...new Set(itens.map((c) => c.autorId))].flatMap((id) => autores.get(id) ?? []),
    colecao: (jornadas.dados ?? []).filter((j) => itens.some((c) => j.etapas.some((e) => e.conteudoIds.includes(c.id)))),
  };
  const temDuracao = tipo === 'audios' || tipo === 'videos';
  const minutos = (c: Conteudo) => (c.duracaoSegundos ?? 0) / 60;
  const filtrados = itens
    .filter((c) => !filtro.categoria || c.categoriaId === filtro.categoria || c.categoriasSecundarias.includes(filtro.categoria))
    .filter((c) => !filtro.autor || c.autorId === filtro.autor)
    .filter((c) => !filtro.colecao || colecoesDe(c).some((j) => j.id === filtro.colecao))
    .filter((c) => !filtro.duracao || (filtro.duracao === 'curta' ? minutos(c) <= 5 : filtro.duracao === 'media' ? minutos(c) > 5 && minutos(c) <= 20 : minutos(c) > 20))
    .filter((c) => {
      const p = biblioteca.progresso.get(c.id);
      if (filtro.mostrar === 'favoritos') return biblioteca.ehFavorito(c.id);
      if (filtro.mostrar === 'baixados') return biblioteca.downloads.get(c.id)?.situacao === 'concluido';
      if (filtro.mostrar === 'andamento') return Boolean(p && !p.concluidoEm);
      if (filtro.mostrar === 'vistos') return Boolean(p?.concluidoEm);
      return true;
    })
    .sort((a, b) => (filtro.ordem === 'alfabetica' ? a.titulo.localeCompare(b.titulo, 'pt-BR') : filtro.ordem === 'curtos' ? (a.duracaoSegundos ?? 0) - (b.duracaoSegundos ?? 0) : b.dataPublicacao.localeCompare(a.dataPublicacao)));
  const mudar = (campo: keyof typeof filtro) => (e: React.ChangeEvent<HTMLSelectElement>) => setFiltro({ ...filtro, [campo]: e.target.value });
  const seletor = 'altura-botao-compacto w-full rounded-medio border-[1.5px] border-borda-controle bg-superficie px-3 text-corpo text-texto foco-visivel';
  const Campo = ({ campo, rotulo, children }: { campo: keyof typeof filtro; rotulo: string; children: React.ReactNode }) => (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={ids[campo]} className="text-apoio font-semibold">
        {rotulo}
      </label>
      <select id={ids[campo]} value={filtro[campo]} onChange={mudar(campo)} className={seletor}>
        {children}
      </select>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo={info.titulo} descricao={info.descricao} icone={ICONE_BIBLIOTECA[tipo]} antes={voltarExplorar} />
      <details className="rounded-grande border border-borda bg-card p-4" open>
        <summary className="toque-minimo flex cursor-pointer items-center font-semibold foco-visivel rounded-medio">Filtrar e ordenar</summary>
        <div className="mt-3 grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
          {Campo({
            campo: 'mostrar',
            rotulo: 'Mostrar',
            children: MOSTRAR.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            )),
          })}
          {Campo({
            campo: 'categoria',
            rotulo: 'Tema',
            children: [
              <option key="" value="">
                Todos os temas
              </option>,
              ...opcoes.categoria.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              )),
            ],
          })}
          {Campo({
            campo: 'autor',
            rotulo: 'Autor',
            children: [
              <option key="" value="">
                Todos os autores
              </option>,
              ...opcoes.autor.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              )),
            ],
          })}
          {opcoes.colecao.length > 0 &&
            Campo({
              campo: 'colecao',
              rotulo: 'Série ou jornada',
              children: [
                <option key="" value="">
                  Todas
                </option>,
                ...opcoes.colecao.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.titulo}
                  </option>
                )),
              ],
            })}
          {temDuracao &&
            Campo({
              campo: 'duracao',
              rotulo: 'Duração',
              children: DURACOES.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.texto}
                </option>
              )),
            })}
          {Campo({
            campo: 'ordem',
            rotulo: 'Ordenar por',
            children: [
              <option key="recentes" value="recentes">
                Mais recentes
              </option>,
              <option key="alfabetica" value="alfabetica">
                Ordem alfabética
              </option>,
              ...(temDuracao
                ? [
                    <option key="curtos" value="curtos">
                      Mais curtos primeiro
                    </option>,
                  ]
                : []),
            ],
          })}
        </div>
      </details>
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <EsqueletoLista linhas={3} rotulo={`Carregando ${info.titulo.toLowerCase()}`} />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir esta biblioteca agora" aoTentarNovamente={consulta.recarregar} />
      ) : filtrados.length === 0 ? (
        <EstadoVazio icone={SearchX} titulo="Nada por aqui" descricao={info.vazio} />
      ) : (
        <section aria-label={info.titulo}>
          <p role="status" className="mb-3 text-texto-secundario">
            {filtrados.length === 1 ? '1 item' : `${filtrados.length} itens`}
          </p>
          <ul className="flex flex-col gap-3">
            {filtrados.map((c) => (
              <li key={c.id}>
                <CardConteudo conteudo={c} autor={autores.get(c.autorId)} modulo="explorar" nota={colecoesDe(c).length ? `Em: ${colecoesDe(c).map((j) => j.titulo).join(', ')}` : undefined} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {tipo === 'audios' && <AudiosRecebidos />}
    </div>
  );
}

/**
 * Áudios do dia que a pessoa já recebeu, para ouvir de novo quando quiser. Ouvir de novo por
 * vontade própria não muda a distribuição: o áudio do dia continua sem repetir (RN-04).
 */
function AudiosRecebidos() {
  const { titularId } = useSessao();
  const autores = useAutores();
  const assinanteId = titularId ?? '';
  const consulta = useConsulta(async () => {
    const historico = (await listarHistoricoDistribuicao(assinanteId)).filter((d) => d.conteudoId);
    const conteudos = await listarConteudos({ ids: historico.map((d) => d.conteudoId ?? '') });
    return historico.flatMap((d) => {
      const c = conteudos.find((x) => x.id === d.conteudoId);
      return c ? [{ c, data: d.data }] : [];
    });
  }, [assinanteId]);
  if (!consulta.dados?.length) return null;
  return (
    <section aria-labelledby="titulo-recebidos">
      <CabecalhoSecao id="titulo-recebidos" titulo="Áudios do dia que você já recebeu" descricao="Ouça de novo quando quiser. Isso não muda o áudio de amanhã." />
      <ul className="flex flex-col gap-3">
        {consulta.dados.map(({ c, data }) => (
          <li key={`${c.id}-${data}`}>
            <CardConteudo conteudo={c} autor={autores.get(c.autorId)} modulo="espiritualidade" nota={`Recebido em ${formatarData(deDataCivil(data))}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A57. Travessias: em andamento, disponíveis e concluídas, calculadas dos registros. */
export function Travessias() {
  const tem = useComConteudo();
  const consulta = useConsulta(() => listarJornadas({ tipos: ['travessia'] }), []);
  return (
    <div className="flex flex-col gap-8">
      <CabecalhoPagina titulo="Travessias" descricao="Jornadas temáticas com começo, meio e fim. Você pode parar e continuar quando quiser." icone={Route} antes={voltarExplorar} />
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <EsqueletoLista rotulo="Carregando travessias" />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir as travessias agora" aoTentarNovamente={consulta.recarregar} />
      ) : consulta.dados?.length ? (
        <GruposDeJornadas jornadas={consulta.dados} />
      ) : (
        <EstadoVazio icone={Route} titulo="Nenhuma travessia disponível agora" descricao="Quando uma nova travessia for publicada, ela aparece aqui." />
      )}
      {tem.destino('/app/espiritualidade/retiros') && (
        <Link to="/app/espiritualidade/retiros" className="inline-flex toque-minimo items-center gap-2 self-start rounded-medio font-semibold text-link underline underline-offset-4 foco-visivel">
          <ICONE_JORNADA.retiro aria-hidden size={20} /> Ver também os retiros digitais
        </Link>
      )}
    </div>
  );
}

/** Separa por situação da pessoa: em andamento, para começar e concluídas. */
export function GruposDeJornadas({ jornadas }: { jornadas: Jornada[] }) {
  const { participacoes } = useBibliotecaPessoal();
  const { planoAcesso } = useSessao();
  const contexto = { hoje: dataCivil(), planoId: planoAcesso };
  const grupos: Record<'andamento' | 'disponiveis' | 'concluidas', Jornada[]> = { andamento: [], disponiveis: [], concluidas: [] };
  for (const j of jornadas) {
    const resumo = resumoJornada(j, participacoes.get(j.id), contexto);
    (resumo.concluida ? grupos.concluidas : resumo.iniciada ? grupos.andamento : grupos.disponiveis).push(j);
  }
  return (
    <>
      <ListaGrupo titulo="Em andamento" id="grupo-andamento" jornadas={grupos.andamento} />
      <ListaGrupo titulo="Para começar" id="grupo-disponiveis" jornadas={grupos.disponiveis} />
      <ListaGrupo titulo="Concluídas" id="grupo-concluidas" jornadas={grupos.concluidas} />
    </>
  );
}

function ListaGrupo({ titulo, id, jornadas }: { titulo: string; id: string; jornadas: Jornada[] }) {
  if (jornadas.length === 0) return null;
  return (
    <section aria-labelledby={id}>
      <CabecalhoSecao id={id} titulo={titulo} />
      <ul className="flex flex-col gap-4">
        {jornadas.map((j) => (
          <li key={j.id}>
            <CardJornada jornada={j} />
          </li>
        ))}
      </ul>
    </section>
  );
}
