import { BookOpenText, CalendarCheck, Church, ChevronRight, ClipboardCheck, Feather, History, Moon, Share2, Sun, type LucideIcon } from 'lucide-react';
import { useParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CardLink } from '@/components/ui/Card';
import { Carregando, EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { useAvisos } from '@/components/feedback/Avisos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { AutorConteudo } from '@/features/conteudos/AutorConteudo';
import { BotaoFavorito } from '@/features/conteudos/BotaoFavorito';
import { DetalheConteudo } from '@/features/conteudos/DetalheConteudo';
import { GradeCategorias } from '@/features/conteudos/GradeCategorias';
import { CardJornada } from '@/features/conteudos/jornadas';
import { PRATICA } from '@/features/conteudos/rotulos';
import { FavoritosDoModulo, HistoricoDoModulo } from '@/features/conteudos/SecoesPessoais';
import { useAutores } from '@/features/conteudos/useAcervo';
import { ControlesPlayer } from '@/features/player/ControlesPlayer';
import { useComConteudo } from '@/features/conteudos/useComConteudo';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, listarHomilias, listarJornadas, obterConteudo, obterEvangelho } from '@/services/conteudos';
import type { TipoPratica } from '@/types';
import { dataCivil, deDataCivil, formatarDataExtenso, periodoDoDia } from '@/utils/formatacao';

const voltar = <BotaoVoltar destinoPadrao="/app/espiritualidade" />;

interface Entrada {
  para: string;
  titulo: string;
  descricao: string;
  icone: LucideIcon;
}
const ENTRADAS: Entrada[] = [
  { para: '/app/espiritualidade/evangelho', titulo: 'Evangelho do dia', descricao: 'A leitura de hoje e uma reflexão.', icone: BookOpenText },
  { para: '/app/espiritualidade/homilia', titulo: 'Homilia dominical', descricao: 'A palavra do Padre Alex para o domingo.', icone: Church },
  { para: PRATICA.oracao_manha.rota, titulo: 'Oração da manhã', descricao: 'Entregar o dia antes que ele comece.', icone: Sun },
  { para: PRATICA.oracao_noite.rota, titulo: 'Oração da noite', descricao: 'Descansar o coração antes de dormir.', icone: Moon },
  { para: PRATICA.exame_consciencia.rota, titulo: 'Exame de consciência', descricao: 'Rever o dia em etapas, sem pressa.', icone: ClipboardCheck },
  { para: '/app/espiritualidade/retiros', titulo: 'Retiros digitais', descricao: 'Caminhos de oração para tempos especiais.', icone: Feather },
  { para: '/app/espiritualidade/historico', titulo: 'Minhas práticas', descricao: 'Orações e exames que você marcou.', icone: CalendarCheck },
];

function ListaEntradas({ itens }: { itens: Entrada[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {itens.map(({ para, titulo, descricao, icone: Icone }) => (
        <li key={para}>
          <CardLink to={para} className="flex items-center gap-4">
            <Icone aria-hidden size={30} strokeWidth={1.5} className="shrink-0 text-destaque" />
            <span className="flex flex-1 flex-col gap-1">
              <span className="text-titulo-item font-semibold">{titulo}</span>
              <span className="text-apoio text-texto-secundario">{descricao}</span>
            </span>
            <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
          </CardLink>
        </li>
      ))}
    </ul>
  );
}

/** A20. Sugestão conforme o horário, sem bloquear nada: as orações ficam sempre abertas. */
export function Espiritualidade() {
  const tem = useComConteudo();
  const periodo = periodoDoDia();
  const sugestao = ENTRADAS[periodo === 'manha' ? 1 : periodo === 'noite' ? 2 : 0];
  return (
    <div className="flex flex-col gap-8">
      <CabecalhoPagina titulo="Meu minuto com Deus" descricao="Rezar e fortalecer minha fé." />
      {sugestao && (
        <section aria-labelledby="titulo-agora">
          <CabecalhoSecao id="titulo-agora" titulo="Para este momento" />
          <ListaEntradas itens={[sugestao]} />
        </section>
      )}
      <section aria-labelledby="titulo-caminhos">
        <CabecalhoSecao id="titulo-caminhos" titulo="Para rezar" />
        <ListaEntradas itens={ENTRADAS.filter((e) => e !== sugestao && tem.destino(e.para))} />
      </section>
      <section aria-labelledby="titulo-categorias-esp">
        <CabecalhoSecao id="titulo-categorias-esp" titulo="Leituras e conteúdos" />
        <GradeCategorias modulo="espiritualidade" base="/app/espiritualidade/categoria" colunas={1} />
      </section>
      <FavoritosDoModulo modulo="espiritualidade" />
      <HistoricoDoModulo modulo="espiritualidade" />
    </div>
  );
}

/** A21. Nada de texto bíblico inventado: sem fonte autorizada, só a estrutura e a reflexão. */
export function Evangelho() {
  const hoje = dataCivil();
  const autores = useAutores();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(async () => {
    const e = await obterEvangelho(hoje);
    const audio = e?.audioConteudoId ? await obterConteudo(e.audioConteudoId) : null;
    return { evangelho: e, audio };
  }, [hoje]);
  const cabecalho = <CabecalhoPagina titulo="Evangelho do dia" sobretitulo={formatarDataExtenso(deDataCivil(hoje))} antes={voltar} />;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <>{cabecalho}<Carregando /></>;
  if (consulta.situacao === 'erro') return <>{cabecalho}<EstadoErro titulo="Não conseguimos abrir o Evangelho agora" aoTentarNovamente={consulta.recarregar} /></>;
  const { evangelho: e, audio } = consulta.dados ?? { evangelho: null, audio: null };
  if (!e)
    return (
      <>
        {cabecalho}
        <EstadoVazio icone={BookOpenText} titulo="O Evangelho de hoje ainda não foi publicado" descricao="Volte mais tarde. Enquanto isso, você pode rezar com a Oração do momento." />
      </>
    );

  const compartilhar = async () => {
    const texto = `${e.referencia ?? 'Evangelho do dia'}. Leia no 365 Todo Santo Dia.`;
    try {
      if (navigator.share) await navigator.share({ title: 'Evangelho do dia', text: texto, url: window.location.href });
      else {
        await navigator.clipboard.writeText(`${texto} ${window.location.href}`);
        mostrar({ tom: 'sucesso', mensagem: 'Link copiado. Agora é só colar onde quiser.' });
      }
    } catch {
      // Compartilhamento cancelado pela pessoa: nada a fazer.
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {cabecalho}
      <p className="sobretitulo text-sobretitulo text-destaque">{e.tempoLiturgico}</p>
      {e.texto && e.referencia ? (
        <section aria-labelledby="titulo-leitura" className="flex flex-col gap-4">
          <h2 id="titulo-leitura" className="font-titulo text-titulo-secao font-semibold">{e.referencia}</h2>
          {e.texto.map((p) => (
            <p key={p} className="text-leitura">{p}</p>
          ))}
          {e.autorId && <AutorConteudo autor={autores.get(e.autorId)} />}
          {(e.fonte || e.traducao) && <p className="text-legenda text-texto-secundario">Referência: {[e.fonte, e.traducao].filter(Boolean).join(' · ')}</p>}
          <div className="flex flex-wrap gap-3">
            <BotaoFavorito conteudoId={`evangelho:${e.data}`} titulo="Evangelho do dia" />
            <Botao variante="secundario" tamanho="compacto" icone={Share2} onClick={() => void compartilhar()}>
              Compartilhar
            </Botao>
          </div>
        </section>
      ) : (
        <Alerta tom="informacao" titulo="Leitura em preparação">
          O texto do Evangelho será publicado aqui a partir de uma tradução autorizada. Enquanto isso, você pode acompanhar a leitura do dia na sua Bíblia.
        </Alerta>
      )}
      {audio && <ControlesPlayer conteudo={audio} />}
      {e.reflexao && (
        <section aria-labelledby="titulo-reflexao" className="flex flex-col gap-4">
          <CabecalhoSecao id="titulo-reflexao" titulo={ehDomingo(e.data) ? 'Homilia dominical' : 'Reflexão'} />
          {e.reflexao.texto.map((p) => (
            <p key={p} className="text-leitura">{p}</p>
          ))}
          <AutorConteudo autor={autores.get(e.reflexao.autorId)} />
        </section>
      )}
      {e.demonstrativo && <AvisoDemonstracao titulo="Conteúdo de demonstração">A reflexão é um exemplo escrito pela equipe do aplicativo.</AvisoDemonstracao>}
    </div>
  );
}

const ehDomingo = (data: string) => deDataCivil(data).getDay() === 0;

/** Homilia dominical: a reflexão do Evangelho de domingo, com histórico dos domingos anteriores. */
export function Homilia() {
  const { data: escolhida } = useParams();
  const hoje = dataCivil();
  const autores = useAutores();
  const consulta = useConsulta(async () => {
    const lista = await listarHomilias(hoje);
    const atual = (escolhida ? lista.find((h) => h.data === escolhida) : lista[0]) ?? null;
    const audio = atual?.audioConteudoId ? await obterConteudo(atual.audioConteudoId) : null;
    return { lista, atual, audio };
  }, [hoje, escolhida]);
  const voltarHomilia = escolhida ? <BotaoVoltar destinoPadrao="/app/espiritualidade/homilia" /> : voltar;
  const atual = consulta.dados?.atual ?? null;
  const cabecalho = <CabecalhoPagina titulo="Homilia dominical" sobretitulo={atual ? formatarDataExtenso(deDataCivil(atual.data)) : undefined} antes={voltarHomilia} />;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <>{cabecalho}<Carregando /></>;
  if (consulta.situacao === 'erro') return <>{cabecalho}<EstadoErro titulo="Não conseguimos abrir a homilia agora" aoTentarNovamente={consulta.recarregar} /></>;
  const { lista, audio } = consulta.dados ?? { lista: [], audio: null };
  if (!atual?.reflexao)
    return (
      <>
        {cabecalho}
        <EstadoVazio icone={Church} titulo="A homilia deste domingo ainda não foi publicada" descricao="Toda semana, no domingo, uma nova palavra sobre o Evangelho chega aqui." />
      </>
    );
  const anteriores = lista.filter((h) => h.data !== atual.data);
  return (
    <div className="flex flex-col gap-6">
      {cabecalho}
      {atual.tempoLiturgico && <p className="sobretitulo text-sobretitulo text-destaque">{atual.tempoLiturgico}</p>}
      <section aria-labelledby="titulo-homilia" className="flex flex-col gap-4">
        {atual.referencia && <h2 id="titulo-homilia" className="font-titulo text-titulo-secao font-semibold">Evangelho: {atual.referencia}</h2>}
        {audio && <ControlesPlayer conteudo={audio} />}
        {atual.reflexao.texto.map((p) => (
          <p key={p} className="text-leitura">{p}</p>
        ))}
        <AutorConteudo autor={autores.get(atual.reflexao.autorId)} />
        {atual.fonte && <p className="text-legenda text-texto-secundario">Referência: {atual.fonte}</p>}
      </section>
      {anteriores.length > 0 && (
        <section aria-labelledby="titulo-anteriores" className="flex flex-col gap-3">
          <CabecalhoSecao id="titulo-anteriores" titulo="Domingos anteriores" />
          <ul className="flex flex-col gap-3">
            {anteriores.map((h) => (
              <li key={h.data}>
                <CardLink to={`/app/espiritualidade/homilia/${h.data}`} className="flex items-center gap-4">
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="text-titulo-item font-semibold">{formatarDataExtenso(deDataCivil(h.data))}</span>
                    {(h.tempoLiturgico || h.referencia) && <span className="text-apoio text-texto-secundario">{[h.tempoLiturgico, h.referencia].filter(Boolean).join(' · ')}</span>}
                  </span>
                  <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
                </CardLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PaginaPratica({ tipo }: { tipo: TipoPratica }) {
  const consulta = useConsulta(async () => (await listarConteudos({ modulo: 'espiritualidade' })).find((c) => c.pratica === tipo) ?? null, [tipo]);
  return (
    <>
      <div className="mb-4">{voltar}</div>
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <Carregando />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir esta oração agora" aoTentarNovamente={consulta.recarregar} />
      ) : consulta.dados ? (
        <DetalheConteudo conteudo={consulta.dados} sobretitulo="Meu minuto com Deus" />
      ) : (
        <EstadoVazio nivelTitulo={1} icone={BookOpenText} titulo={`${PRATICA[tipo].titulo} em preparação`} descricao="Este conteúdo ainda não foi publicado." />
      )}
    </>
  );
}

/** A22. Manhã ou noite, a qualquer hora do dia. */
export function Oracao() {
  const { momento } = useParams();
  if (momento !== 'manha' && momento !== 'noite')
    return <EstadoVazio nivelTitulo={1} titulo="Oração não encontrada" descricao="Escolha a Oração da manhã ou a Oração da noite." />;
  return <PaginaPratica key={momento} tipo={momento === 'manha' ? 'oracao_manha' : 'oracao_noite'} />;
}

/** A23. Roteiro guiado; pode parar e continuar depois. Nada é escrito nem compartilhado. */
export function Exame() {
  return <PaginaPratica tipo="exame_consciencia" />;
}

/** A24. Lista de retiros (mesma estrutura de jornadas do PROMPT 06). */
export function Retiros() {
  const consulta = useConsulta(() => listarJornadas({ tipos: ['retiro'] }), []);
  return (
    <>
      <CabecalhoPagina titulo="Retiros digitais" descricao="Caminhos de oração em etapas, para viver tempos especiais com mais atenção." antes={voltar} />
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <EsqueletoLista rotulo="Carregando retiros" />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir os retiros agora" aoTentarNovamente={consulta.recarregar} />
      ) : consulta.dados?.length ? (
        <ul className="flex flex-col gap-4">
          {consulta.dados.map((j) => (
            <li key={j.id}>
              <CardJornada jornada={j} para={`/app/espiritualidade/retiros/${j.slug}`} />
            </li>
          ))}
        </ul>
      ) : (
        <EstadoVazio icone={Feather} titulo="Nenhum retiro disponível agora" descricao="Quando um novo retiro começar, ele aparece aqui." />
      )}
    </>
  );
}

/** A26. Histórico de práticas marcadas pela pessoa, neste aparelho. */
export function Praticas() {
  const { praticas, carregado } = useBibliotecaPessoal();
  return (
    <>
      <CabecalhoPagina titulo="Minhas práticas" descricao="As orações e os exames que você marcou como realizados." antes={voltar} />
      {!carregado ? (
        <EsqueletoLista rotulo="Carregando suas práticas" />
      ) : praticas.length === 0 ? (
        <EstadoVazio icone={History} titulo="Nenhuma prática marcada ainda" descricao="Ao terminar uma oração ou um exame de consciência, toque em Marcar como realizada." />
      ) : (
        <ul className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
          {praticas.map((p) => (
            <li key={`${p.tipo}-${p.data}`} className="flex flex-col gap-0.5 px-4 py-3">
              <span className="font-semibold">{PRATICA[p.tipo].titulo}</span>
              <span className="text-apoio text-texto-secundario">{formatarDataExtenso(deDataCivil(p.data))}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
