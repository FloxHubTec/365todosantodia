import { useId, useMemo, useState } from 'react';
import { BookOpen, CalendarDays, ChevronRight, Download, FileDown, Heart, History, Lock, MessageCircleQuestion, NotebookPen, Pencil, SearchX, Star, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CalendarioMensal } from '@/components/ui/CalendarioMensal';
import { Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando, EsqueletoLista } from '@/components/ui/Carregando';
import { CaixaSelecao, GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useAvisos } from '@/components/feedback/Avisos';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { CardConteudo } from '@/features/conteudos/CardConteudo';
import { rotaDaEtapa } from '@/features/conteudos/jornadas';
import { useAutores } from '@/features/conteudos/useAcervo';
import { EditorRegistro, type ValoresIniciais } from '@/features/diario/EditorRegistro';
import { OPCOES_TIPO_REGISTRO, TIPO_REGISTRO } from '@/features/diario/rotulos';
import { useRegistrosDiario } from '@/features/diario/useDiario';
import { OPCOES_HUMOR } from '@/features/hoje/humor';
import { SeletorHumor } from '@/features/hoje/SeletorHumor';
import { TextoPrivado } from '@/features/privacidade/ModoSuporte';
import { useConsulta } from '@/hooks/useConsulta';
import { listarConteudos, obterEtapa } from '@/services/conteudos';
import { excluirRegistro, filtrarRegistros, listarHumores, listarRegistros, obterPergunta, obterPerguntaDoDia, resumoEmocional } from '@/services/diario';
import { gerarCsv, gerarTexto, montarLinhas, ROTULO_EXPORTAVEL, type ItemExportavel } from '@/services/exportacao';
import { listarModelos, planner } from '@/services/planner';
import type { DataCivil, RegistroDiario, TipoRegistroDiario } from '@/types';
import { salvarNoAparelho } from '@/utils/arquivo';
import { diasDoMes, mesDe, primeiroDia, type MesCivil } from '@/utils/datas';
import { dataCivil, deDataCivil, formatarDataExtenso, formatarDataHora, formatarDiaMes } from '@/utils/formatacao';

const voltarDiario = <BotaoVoltar destinoPadrao="/app/diario" />;
const dataExtensa = (d: DataCivil) => formatarDataExtenso(deDataCivil(d));
const TIPOS_ESCRITA: TipoRegistroDiario[] = ['pergunta', 'livre', 'jornada', 'gratidao'];

/** A33. Meu Diário: pergunta de hoje, escrever, registros (DESIGN_SYSTEM 18.3). */
export function Diario() {
  const { sessao, assinatura } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const hoje = dataCivil();
  const registros = useRegistrosDiario();
  const pergunta = useConsulta(async () => {
    const a = assinanteId ? await obterPerguntaDoDia(assinanteId, hoje, assinatura?.planoId ?? null) : null;
    return { atribuicao: a, detalhe: a ? await obterPergunta(a.perguntaId) : null };
  }, [assinanteId, hoje]);
  const lista = registros.dados ?? [];
  const respostaHoje = pergunta.dados?.atribuicao ? lista.find((r) => r.tipo === 'pergunta' && r.data === hoje && r.pergunta?.id === pergunta.dados?.atribuicao?.perguntaId) : undefined;

  return (
    <div className="flex flex-col gap-8">
      <CabecalhoPagina icone={BookOpen} sobretitulo="Diário da Vida Real" titulo="Meu Diário" descricao="Um espaço para pensar, sentir e escrever." />
      <p className="-mt-6 text-texto-secundario first-letter:uppercase">{dataExtensa(hoje)}</p>

      <section aria-labelledby="titulo-pergunta" className="flex flex-col gap-4 rounded-grande bg-superficie-clara p-5 text-texto-sobre-claro">
        <p className="sobretitulo text-sobretitulo">Pergunta de hoje</p>
        {pergunta.situacao === 'carregando' && !pergunta.dados ? (
          <Carregando />
        ) : pergunta.dados?.atribuicao ? (
          <>
            <h2 id="titulo-pergunta" className="hyphens-auto break-words font-titulo text-titulo-destaque font-semibold">
              {pergunta.dados.atribuicao.texto}
            </h2>
            {pergunta.dados.detalhe?.descricao && <p>{pergunta.dados.detalhe.descricao}</p>}
            {respostaHoje ? (
              <div className="flex flex-wrap gap-3">
                <BotaoLink to={`/app/diario/${respostaHoje.id}`} icone={BookOpen}>
                  Ler minha resposta
                </BotaoLink>
                <BotaoLink to={`/app/diario/${respostaHoje.id}/editar`} variante="secundario" icone={Pencil}>
                  Continuar escrevendo
                </BotaoLink>
              </div>
            ) : (
              <BotaoLink to="/app/diario/escrever?tipo=pergunta" icone={MessageCircleQuestion} className="self-start">
                Responder à pergunta de hoje
              </BotaoLink>
            )}
          </>
        ) : (
          <h2 id="titulo-pergunta" className="font-titulo text-titulo-destaque font-semibold">
            Hoje não há uma pergunta nova. Escreva o que quiser.
          </h2>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <BotaoLink to="/app/diario/escrever" icone={NotebookPen}>
          Escrever no meu diário
        </BotaoLink>
        <BotaoLink to="/app/diario/reflexoes" variante="secundario" icone={BookOpen}>
          Ler minhas anotações
        </BotaoLink>
      </div>

      <p className="inline-flex items-center gap-2 text-texto-secundario">
        <Lock aria-hidden size={18} className="shrink-0 text-destaque" /> Só você vê o que escreve aqui.{' '}
        <Link to="/app/diario/privacidade" className="font-semibold text-link underline underline-offset-4 foco-visivel">
          Como seus registros são guardados
        </Link>
      </p>

      <section aria-labelledby="titulo-meus-registros">
        <CabecalhoSecao id="titulo-meus-registros" titulo="Meus registros" />
        <ul className="flex flex-col gap-3">
          {[
            { para: '/app/diario/reflexoes', icone: History, titulo: 'Minhas reflexões', descricao: registros.dados ? `${lista.length} ${lista.length === 1 ? 'registro' : 'registros'}` : 'Tudo o que você escreveu' },
            { para: '/app/diario/calendario', icone: CalendarDays, titulo: 'Como me sinto', descricao: 'Calendário emocional' },
            { para: '/app/planner/gratidao', icone: Heart, titulo: 'Minha gratidão', descricao: 'Momentos e pessoas que fazem bem' },
            { para: '/app/diario/favoritos', icone: Star, titulo: 'Favoritos', descricao: 'Exercícios e modelos que você salvou' },
            { para: '/app/diario/exportar', icone: FileDown, titulo: 'Exportar meus registros', descricao: 'Gerar um arquivo neste aparelho' },
          ].map(({ para, icone: Icone, titulo, descricao }) => (
            <li key={para}>
              <Link to={para} className="flex min-h-16 items-center gap-4 rounded-grande border border-borda bg-card p-4 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
                <Icone aria-hidden size={26} className="shrink-0 text-destaque" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{titulo}</span>
                  <span className="text-apoio text-texto-secundario">{descricao}</span>
                </span>
                <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {lista.length > 0 && (
        <section aria-labelledby="titulo-recentes">
          <CabecalhoSecao id="titulo-recentes" titulo="Escritos recentes" />
          <ListaRegistros registros={lista.slice(0, 3)} />
        </section>
      )}
    </div>
  );
}

/** Lista de registros com tipo, data, título e começo do texto. */
function ListaRegistros({ registros }: { registros: RegistroDiario[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {registros.map((r) => {
        const { icone: Icone, texto } = TIPO_REGISTRO[r.tipo];
        return (
          <li key={r.id}>
            <Link to={`/app/diario/${r.id}`} className="flex min-h-16 items-start gap-3 rounded-grande border border-borda bg-card p-4 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
              <Icone aria-hidden size={22} className="mt-0.5 shrink-0 text-destaque" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-legenda font-semibold text-destaque">
                  {texto} · {formatarDiaMes(r.data)}
                </span>
                <span className="hyphens-auto break-words font-semibold">
                  <TextoPrivado curto>{r.titulo ?? r.pergunta?.texto ?? r.vinculo?.titulo ?? 'Sem título'}</TextoPrivado>
                </span>
                <span className="line-clamp-2 text-apoio text-texto-secundario">
                  <TextoPrivado>{r.texto}</TextoPrivado>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** A34 (novo). Escrita livre, resposta à pergunta, reflexão de jornada ou gratidão. */
export function Escrever() {
  const [parametros] = useSearchParams();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const { sessao, assinatura } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const pedido = parametros.get('tipo') as TipoRegistroDiario | null;
  const etapaId = parametros.get('etapa');
  const modeloId = parametros.get('modelo');
  const tipo: TipoRegistroDiario = etapaId ? 'jornada' : pedido && TIPOS_ESCRITA.includes(pedido) ? pedido : 'livre';
  const hoje = dataCivil();

  const preparo = useConsulta(async () => {
    const base: ValoresIniciais = { tipo, titulo: '', texto: '', data: hoje, pergunta: null, vinculo: null };
    let existente: RegistroDiario | undefined;
    let descricao: string | null = null;
    if (tipo === 'pergunta') {
      const a = await obterPerguntaDoDia(assinanteId, hoje, assinatura?.planoId ?? null);
      if (a) {
        base.pergunta = { id: a.perguntaId, texto: a.texto };
        descricao = (await obterPergunta(a.perguntaId))?.descricao ?? null;
        existente = (await listarRegistros(assinanteId)).find((r) => r.tipo === 'pergunta' && r.data === hoje && r.pergunta?.id === a.perguntaId);
      }
    }
    if (etapaId) {
      const r = await obterEtapa(etapaId);
      if (r) {
        base.vinculo = { jornadaId: r.jornada.id, etapaId, conteudoId: null, titulo: `${r.jornada.titulo}: ${r.etapa.titulo}`, rota: rotaDaEtapa(r.jornada, r.etapa) };
        if (r.etapa.pergunta) base.pergunta = { id: `etapa-${etapaId}`, texto: r.etapa.pergunta };
      }
    }
    if (modeloId) {
      const m = (await listarModelos()).find((x) => x.id === modeloId && x.tipo === 'reflexao');
      if (m) {
        base.titulo = m.titulo;
        base.texto = m.itens.map((i) => `${i}\n`).join('\n');
        base.vinculo = { jornadaId: null, etapaId: null, conteudoId: null, titulo: `Modelo: ${m.titulo}`, rota: '/app/planner/modelos' };
      }
    }
    return { base, existente, descricao };
  }, [assinanteId, tipo, etapaId, modeloId, hoje]);

  const titulos: Record<TipoRegistroDiario, string> = { pergunta: 'Responder à pergunta de hoje', livre: 'Escrever no meu diário', jornada: 'Minha reflexão', aula: 'Anotação de aula', gratidao: 'Registrar gratidão' };
  const salvo = (r: RegistroDiario) => {
    mostrar({ tom: 'sucesso', mensagem: 'Anotação salva neste aparelho.' });
    void navegar(`/app/diario/${r.id}`, { replace: true });
  };
  const p = preparo.dados;

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo={titulos[tipo]} icone={NotebookPen} antes={voltarDiario} />
      {preparo.situacao === 'carregando' && !p ? (
        <Carregando />
      ) : preparo.situacao === 'erro' || !p ? (
        <EstadoErro titulo="Não conseguimos abrir o diário agora" aoTentarNovamente={preparo.recarregar} />
      ) : (
        <>
          {p.base.vinculo?.rota && tipo === 'jornada' && (
            <Link to={p.base.vinculo.rota} className="inline-flex toque-minimo items-center gap-2 self-start rounded-medio font-semibold text-link underline underline-offset-4 foco-visivel">
              {p.base.vinculo.titulo}
            </Link>
          )}
          {p.base.pergunta && (
            <div className="rounded-grande bg-superficie-clara p-5 text-texto-sobre-claro">
              <p className="font-titulo text-titulo-destaque font-semibold">{p.base.pergunta.texto}</p>
              {p.descricao && <p className="mt-2">{p.descricao}</p>}
            </div>
          )}
          {tipo === 'pergunta' && !p.base.pergunta && <Alerta tom="informacao" titulo="Hoje não há uma pergunta nova">Você pode escrever livremente no seu diário.</Alerta>}
          <EditorRegistro
            registro={p.existente ?? null}
            inicial={p.existente ? { ...p.base, titulo: p.existente.titulo ?? '', texto: p.existente.texto } : p.base}
            chaveRascunho={p.existente ? `editar-${p.existente.id}` : ['novo', tipo, hoje, etapaId, modeloId].filter(Boolean).join('-')}
            rotuloTexto={tipo === 'pergunta' ? 'Sua resposta' : tipo === 'gratidao' ? 'Pelo que você é grato?' : 'O que você quer escrever?'}
            comTitulo={tipo === 'livre' || tipo === 'jornada'}
            aoSalvar={salvo}
          />
        </>
      )}
    </div>
  );
}

/** Registro pelo id, entre os da própria pessoa. */
function useRegistro() {
  const { id } = useParams();
  const registros = useRegistrosDiario();
  return { ...registros, registro: registros.dados?.find((r) => r.id === id) ?? null };
}

/** A34 (edição). */
export function EditarRegistro() {
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const { registro, situacao, dados, recarregar } = useRegistro();
  if (situacao === 'carregando' && !dados) return <Carregando />;
  if (situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir esta anotação agora" aoTentarNovamente={recarregar} />;
  if (!registro) return <RegistroNaoEncontrado />;
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Editar anotação" icone={Pencil} antes={<BotaoVoltar destinoPadrao={`/app/diario/${registro.id}`} />} />
      {registro.pergunta && <p className="rounded-grande bg-superficie-clara p-5 font-titulo text-titulo-destaque font-semibold text-texto-sobre-claro">{registro.pergunta.texto}</p>}
      <EditorRegistro
        registro={registro}
        inicial={{ tipo: registro.tipo, titulo: registro.titulo ?? '', texto: registro.texto, data: registro.data, pergunta: registro.pergunta, vinculo: registro.vinculo }}
        chaveRascunho={`editar-${registro.id}`}
        rotuloTexto="Texto"
        comTitulo={registro.tipo === 'livre' || registro.tipo === 'jornada'}
        textoSalvar="Salvar alterações"
        aoSalvar={(r) => {
          mostrar({ tom: 'sucesso', mensagem: 'Suas alterações foram salvas.' });
          void navegar(`/app/diario/${r.id}`, { replace: true });
        }}
      />
    </div>
  );
}

function RegistroNaoEncontrado() {
  return (
    <>
      <div className="mb-4">{voltarDiario}</div>
      <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Anotação não encontrada" descricao="Ela pode ter sido excluída deste aparelho." />
    </>
  );
}

/** A35. Leitura de um registro, com editar, baixar e excluir. */
export function Registro() {
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const { assinanteId, registro, situacao, dados, recarregar } = useRegistro();
  const [confirmar, setConfirmar] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  if (situacao === 'carregando' && !dados) return <Carregando />;
  if (situacao === 'erro') return <EstadoErro titulo="Não conseguimos abrir esta anotação agora" aoTentarNovamente={recarregar} />;
  if (!registro) return <RegistroNaoEncontrado />;
  const { icone: Icone, texto: tipo } = TIPO_REGISTRO[registro.tipo];

  const excluir = async () => {
    setExcluindo(true);
    try {
      await excluirRegistro(assinanteId, registro.id);
      mostrar({ tom: 'sucesso', mensagem: 'Anotação excluída deste aparelho.' });
      void navegar('/app/diario/reflexoes', { replace: true });
    } catch {
      mostrar({ tom: 'erro', mensagem: 'Não foi possível excluir. Tente novamente.' });
      setExcluindo(false);
      setConfirmar(false);
    }
  };

  return (
    <article className="flex flex-col gap-6">
      <div>
        <BotaoVoltar destinoPadrao="/app/diario/reflexoes" />
      </div>
      <header className="flex flex-col gap-2">
        <p className="sobretitulo inline-flex items-center gap-2 text-sobretitulo text-destaque">
          <Icone aria-hidden size={18} /> {tipo}
        </p>
        <h1 className="hyphens-auto break-words font-titulo text-titulo-tela font-semibold">
          <TextoPrivado curto>{registro.titulo ?? (registro.tipo === 'pergunta' ? 'Minha resposta' : registro.tipo === 'gratidao' ? 'Gratidão' : registro.vinculo?.titulo ?? 'Anotação')}</TextoPrivado>
        </h1>
        <p className="text-apoio text-texto-secundario first-letter:uppercase">
          {dataExtensa(registro.data)} · Criado em {formatarDataHora(registro.criadoEm)}
          {registro.atualizadoEm !== registro.criadoEm ? ` · Alterado em ${formatarDataHora(registro.atualizadoEm)}` : ''}
        </p>
      </header>
      {registro.pergunta && <p className="rounded-grande bg-superficie-clara p-5 font-titulo text-titulo-destaque font-semibold text-texto-sobre-claro">{registro.pergunta.texto}</p>}
      {registro.vinculo && registro.vinculo.rota && registro.tipo !== 'pergunta' && (
        <p>
          Origem:{' '}
          <Link to={registro.vinculo.rota} className="font-semibold text-link underline underline-offset-4 foco-visivel">
            {registro.vinculo.titulo}
          </Link>
        </p>
      )}
      <div className="max-w-leitura whitespace-pre-line text-leitura">
        <TextoPrivado>{registro.texto}</TextoPrivado>
      </div>
      <div className="flex flex-wrap gap-3">
        <BotaoLink to={`/app/diario/${registro.id}/editar`} icone={Pencil} variante="secundario">
          Editar
        </BotaoLink>
        <Botao variante="secundario" icone={Download} onClick={() => salvarNoAparelho(`anotacao-${registro.data}.txt`, gerarTexto(montarLinhas({ registros: [registro], humores: [], tarefas: [], metas: [], habitos: [] }, [registro.tipo], '', '')), 'text/plain')}>
          Baixar esta anotação
        </Botao>
        <Botao variante="critico" icone={Trash2} onClick={() => setConfirmar(true)}>
          Excluir
        </Botao>
      </div>
      <DialogoConfirmacao aberto={confirmar} aoFechar={() => setConfirmar(false)} aoConfirmar={() => void excluir()} titulo="Deseja excluir esta anotação?" mensagem="Ela será apagada deste aparelho e não poderá ser recuperada." textoConfirmar="Excluir anotação" textoCancelar="Manter anotação" critico carregando={excluindo} />
    </article>
  );
}

/** Minhas reflexões: histórico em lista ou calendário, com busca e filtro (seções 10 e 11). */
export function Reflexoes() {
  const [parametros, setParametros] = useSearchParams();
  const registros = useRegistrosDiario();
  const termo = parametros.get('q') ?? '';
  const tipo = (parametros.get('tipo') ?? '') as TipoRegistroDiario | '';
  const ver = parametros.get('ver') === 'calendario' ? 'calendario' : 'lista';
  const hoje = dataCivil();
  const [dia, setDia] = useState<DataCivil | null>(parametros.get('data'));
  const [mes, setMes] = useState<MesCivil>(mesDe(dia ?? hoje));
  const mudar = (m: Record<string, string | null>) => {
    const novo = new URLSearchParams(parametros);
    for (const [k, v] of Object.entries(m)) if (v) novo.set(k, v);
    else novo.delete(k);
    setParametros(novo, { replace: true });
  };
  const filtrados = filtrarRegistros(registros.dados ?? [], { termo, tipo });
  const porDia = useMemo(() => {
    const mapa = new Map<DataCivil, RegistroDiario[]>();
    for (const r of filtrados) mapa.set(r.data, [...(mapa.get(r.data) ?? []), r]);
    return mapa;
  }, [filtrados]);

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Minhas reflexões" descricao="Tudo o que você escreveu, do mais recente ao mais antigo." icone={History} antes={voltarDiario} />
      <CampoBusca key={termo} rotulo="Buscar nos meus registros" valorInicial={termo} placeholder="Uma palavra que você lembra" aoBuscar={(t) => mudar({ q: t || null })} />
      <div className="grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
        <Seletor rotulo="Tipo de registro" value={tipo} opcaoVazia="Todos os tipos" opcoes={OPCOES_TIPO_REGISTRO} onChange={(e) => mudar({ tipo: e.target.value || null })} />
        <div className="flex flex-col gap-1">
          <span className="font-semibold">Ver como</span>
          <div className="flex flex-wrap gap-2">
            {(['lista', 'calendario'] as const).map((v) => (
              <Botao key={v} variante={ver === v ? 'primario' : 'secundario'} tamanho="compacto" aria-pressed={ver === v} icone={v === 'lista' ? History : CalendarDays} onClick={() => mudar({ ver: v === 'lista' ? null : v })}>
                {v === 'lista' ? 'Lista' : 'Calendário'}
              </Botao>
            ))}
          </div>
        </div>
      </div>

      {registros.situacao === 'carregando' && !registros.dados ? (
        <EsqueletoLista rotulo="Carregando seus registros" />
      ) : registros.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir seus registros agora" aoTentarNovamente={registros.recarregar} />
      ) : (registros.dados ?? []).length === 0 ? (
        <EstadoVazio icone={NotebookPen} titulo="Você ainda não escreveu nada" descricao="Quando quiser, comece pelo botão abaixo." acao={<BotaoLink to="/app/diario/escrever">Escrever no meu diário</BotaoLink>} />
      ) : ver === 'calendario' ? (
        <>
          <CalendarioMensal
            rotulo="Calendário dos meus registros"
            mes={mes}
            aoMudarMes={setMes}
            hoje={hoje}
            selecionado={dia}
            aoSelecionar={(d) => (setDia(d), mudar({ data: d }))}
            marca={(d) => {
              const n = porDia.get(d)?.length ?? 0;
              return n ? { texto: `${n} ${n === 1 ? 'registro' : 'registros'}`, sinal: n } : null;
            }}
          />
          {dia && (
            <section aria-labelledby="titulo-dia" className="flex flex-col gap-3">
              <h2 id="titulo-dia" className="font-titulo text-titulo-secao font-semibold first-letter:uppercase">
                {dataExtensa(dia)}
              </h2>
              {porDia.get(dia)?.length ? <ListaRegistros registros={porDia.get(dia) ?? []} /> : <p className="text-texto-secundario">Nenhum registro neste dia.</p>}
            </section>
          )}
        </>
      ) : filtrados.length === 0 ? (
        <EstadoVazio icone={SearchX} titulo="Nada encontrado" descricao="Tente outra palavra ou mostre todos os tipos." />
      ) : (
        <div className="flex flex-col gap-6">
          <p role="status" className="text-texto-secundario">
            {filtrados.length === 1 ? '1 registro' : `${filtrados.length} registros`}
          </p>
          {[...porDia.entries()].map(([d, lista]) => (
            <section key={d} aria-labelledby={`dia-${d}`} className="flex flex-col gap-3">
              <h2 id={`dia-${d}`} className="font-titulo text-titulo-destaque font-semibold first-letter:uppercase">
                {dataExtensa(d)}
              </h2>
              <ListaRegistros registros={lista} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

/** A36. Calendário emocional sobre o registro de humor do PROMPT 05 (mesma base). */
export function CalendarioEmocional() {
  const { sessao } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const hoje = dataCivil();
  const [mes, setMes] = useState<MesCivil>(mesDe(hoje));
  const [dia, setDia] = useState<DataCivil | null>(null);
  const humores = useConsulta(() => (assinanteId ? listarHumores(assinanteId) : Promise.resolve([])), [assinanteId]);
  const registros = useRegistrosDiario();
  const porData = new Map((humores.dados ?? []).map((h) => [h.data, h]));
  const opcao = (d: DataCivil) => OPCOES_HUMOR.find((o) => o.valor === porData.get(d)?.humor);
  const dias = diasDoMes(mes);
  const resumo = resumoEmocional(humores.dados ?? [], primeiroDia(mes), dias.at(-1) ?? primeiroDia(mes));

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Como me sinto" descricao="Os sentimentos que você registrou, dia a dia. Só você vê." icone={CalendarDays} antes={voltarDiario} />
      {humores.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir seu calendário agora" aoTentarNovamente={humores.recarregar} />
      ) : (
        <>
          <CalendarioMensal
            rotulo="Calendário emocional"
            mes={mes}
            aoMudarMes={setMes}
            hoje={hoje}
            selecionado={dia}
            aoSelecionar={setDia}
            marca={(d) => {
              const o = opcao(d);
              return o ? { texto: o.texto, sinal: o.emoji } : null;
            }}
          />
          <section aria-labelledby="titulo-legenda" className="flex flex-col gap-2">
            <h2 id="titulo-legenda" className="font-semibold">
              Legenda
            </h2>
            <ul className="flex flex-wrap gap-x-4 gap-y-2">
              {OPCOES_HUMOR.map((o) => (
                <li key={o.valor} className="inline-flex items-center gap-1.5">
                  <span aria-hidden>{o.emoji}</span> {o.texto}
                </li>
              ))}
              <li className="inline-flex items-center gap-1.5 text-texto-secundario">Dia sem marca: sem registro</li>
            </ul>
          </section>

          {dia && (
            <section aria-labelledby="titulo-dia-emocional" className="flex flex-col gap-4 rounded-grande border border-borda bg-card p-5">
              <h2 id="titulo-dia-emocional" className="font-titulo text-titulo-secao font-semibold first-letter:uppercase">
                {dataExtensa(dia)}
              </h2>
              {!opcao(dia) && <p>Sem registro neste dia. Registrar é sempre opcional.</p>}
              {dia <= hoje && <SeletorHumor key={dia} assinanteId={assinanteId} data={dia} titulo={opcao(dia) ? 'Mudar o registro deste dia' : 'Registrar este dia'} nivelTitulo={3} aoSalvar={humores.recarregar} />}
              {(registros.dados ?? []).some((r) => r.data === dia) && (
                <Link to={`/app/diario/reflexoes?ver=calendario&data=${dia}`} className="inline-flex toque-minimo items-center gap-2 self-start font-semibold text-link underline underline-offset-4 foco-visivel">
                  Ver o que escrevi neste dia
                </Link>
              )}
            </section>
          )}

          <section aria-labelledby="titulo-acompanhamento" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-acompanhamento" titulo="Neste mês" />
            <p>{resumo.diasRegistrados === 0 ? 'Nenhum registro neste mês.' : `Você registrou como se sentia em ${resumo.diasRegistrados} ${resumo.diasRegistrados === 1 ? 'dia' : 'dias'}.`}</p>
            {resumo.diasRegistrados > 0 && (
              <ul className="flex flex-col gap-1">
                {OPCOES_HUMOR.filter((o) => resumo.porHumor[o.valor] > 0).map((o) => (
                  <li key={o.valor}>
                    <span aria-hidden>{o.emoji}</span> {o.texto}: {resumo.porHumor[o.valor]} {resumo.porHumor[o.valor] === 1 ? 'dia' : 'dias'}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-apoio text-texto-secundario">Este resumo só descreve o que você marcou. Ele não avalia nem diagnostica nada, e dias sem registro não significam nada de ruim.</p>
          </section>
        </>
      )}
    </div>
  );
}

const ITENS_EXPORTAVEIS = Object.keys(ROTULO_EXPORTAVEL) as ItemExportavel[];

/** A37. Exportar meus registros: só os da pessoa, gerados neste aparelho. */
export function ExportarRegistros() {
  const { sessao } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const idPeriodo = useId();
  const [itens, setItens] = useState<ItemExportavel[]>(['pergunta', 'livre', 'jornada', 'aula', 'gratidao']);
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [formato, setFormato] = useState('txt');
  const [gerado, setGerado] = useState<number | null>(null);
  const dados = useConsulta(async () => {
    if (!assinanteId) return null;
    const [registros, humores, tarefas, metas, habitos] = await Promise.all([listarRegistros(assinanteId), listarHumores(assinanteId), planner.tarefas.listar(assinanteId), planner.metas.listar(assinanteId), planner.habitos.listar(assinanteId)]);
    return { registros, humores, tarefas, metas, habitos };
  }, [assinanteId]);
  const linhas = dados.dados ? montarLinhas(dados.dados, itens, inicio, fim) : [];
  const periodoInvalido = Boolean(inicio && fim && inicio > fim);

  const gerar = () => {
    const nome = `meus-registros-365-${dataCivil()}.${formato}`;
    if (formato === 'csv') salvarNoAparelho(nome, gerarCsv(linhas), 'text/csv');
    else salvarNoAparelho(nome, gerarTexto(linhas), 'text/plain');
    setGerado(linhas.length);
  };

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Exportar meus registros" descricao="Gere um arquivo com o que você escolher. Ele é criado neste aparelho e não é enviado a ninguém." icone={FileDown} antes={voltarDiario} />
      <Alerta tom="informacao" titulo="O arquivo pode conter informações pessoais">
        Guarde-o em local seguro e só compartilhe se quiser.
      </Alerta>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">O que incluir</legend>
        {ITENS_EXPORTAVEIS.map((i) => (
          <CaixaSelecao key={i} rotulo={ROTULO_EXPORTAVEL[i]} checked={itens.includes(i)} onChange={(e) => setItens(e.target.checked ? [...itens, i] : itens.filter((x) => x !== i))} />
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-3" aria-describedby={idPeriodo}>
        <legend className="mb-1 font-semibold">Período</legend>
        <p id={idPeriodo} className="text-apoio text-texto-secundario">
          Deixe em branco para incluir tudo.
        </p>
        <div className="grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
          <Campo rotulo="De" type="date" value={inicio} max={fim || undefined} onChange={(e) => setInicio(e.target.value)} />
          <Campo rotulo="Até" type="date" value={fim} min={inicio || undefined} onChange={(e) => setFim(e.target.value)} erro={periodoInvalido ? 'A data final vem antes da inicial.' : undefined} />
        </div>
      </fieldset>
      <GrupoOpcoes
        legenda="Formato do arquivo"
        nome="formato"
        valor={formato}
        aoMudar={setFormato}
        opcoes={[
          { valor: 'txt', texto: 'Texto (.txt)', descricao: 'Abre em qualquer aparelho, bom para ler e guardar.' },
          { valor: 'csv', texto: 'Planilha (.csv)', descricao: 'Abre no Excel ou em outros programas de planilha.' },
        ]}
      />
      <p role="status" className="font-semibold">
        {dados.dados ? `${linhas.length} ${linhas.length === 1 ? 'item' : 'itens'} no arquivo.` : 'Preparando seus registros...'}
      </p>
      <Botao icone={Download} className="self-start" disabled={!dados.dados || itens.length === 0 || periodoInvalido} onClick={gerar}>
        Gerar arquivo
      </Botao>
      {gerado !== null && <Alerta tom="sucesso" titulo="Arquivo gerado">Procure o arquivo na pasta de downloads deste aparelho.</Alerta>}
      <p className="text-apoio text-texto-secundario">Para guardar em PDF, abra o arquivo de texto e use a opção imprimir do aparelho, escolhendo "Salvar como PDF".</p>
    </div>
  );
}

/** Como os registros são guardados, em linguagem simples (seções 14, 32 a 35). */
export function PrivacidadeDiario() {
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Como seus registros são guardados" icone={Lock} antes={voltarDiario} />
      <ul className="flex max-w-leitura flex-col gap-4 text-leitura">
        <li>Só você vê o que escreve no diário, o que registra sobre como se sente e o que organiza no planner.</li>
        <li>A equipe do aplicativo não tem acesso aos seus textos, respostas, sentimentos, tarefas, metas ou hábitos. Eles não são usados para propaganda nem para nenhum outro fim.</li>
        <li>Por enquanto, tudo fica guardado neste aparelho. Funciona mesmo sem internet. Se você usar outro celular ou computador, os registros não aparecem lá ainda.</li>
        <li>Se outra pessoa entrar com a conta dela neste aparelho, ela não vê os seus registros. Em aparelho compartilhado, lembre de sair da sua conta ao terminar.</li>
        <li>Seus registros continuam guardados mesmo que a assinatura mude ou vença.</li>
        <li>Você pode editar, excluir e exportar seus registros quando quiser.</li>
      </ul>
      <BotaoLink to="/app/diario/exportar" variante="secundario" icone={FileDown} className="self-start">
        Exportar meus registros
      </BotaoLink>
    </div>
  );
}

/** Favoritos do diário: exercícios, reflexões e modelos salvos (conteúdo editorial, nunca registros pessoais). */
export function FavoritosDiario() {
  const { favoritos } = useBibliotecaPessoal();
  const autores = useAutores();
  const consulta = useConsulta(async () => {
    const [conteudos, modelos] = await Promise.all([favoritos.length ? listarConteudos({ ids: favoritos }) : Promise.resolve([]), listarModelos()]);
    return { conteudos: conteudos.filter((c) => c.tipoMidia === 'exercicio' || c.tipoMidia === 'texto' || c.tipoMidia === 'pdf'), modelos: modelos.filter((m) => favoritos.includes(m.id)) };
  }, [favoritos.join(',')]);
  const vazio = consulta.dados && consulta.dados.conteudos.length === 0 && consulta.dados.modelos.length === 0;
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Favoritos" descricao="Exercícios, leituras e modelos que você salvou para voltar depois." icone={Star} antes={voltarDiario} />
      {consulta.situacao === 'carregando' && !consulta.dados ? (
        <EsqueletoLista rotulo="Carregando favoritos" />
      ) : vazio ? (
        <EstadoVazio icone={Star} titulo="Nenhum favorito por aqui" descricao="Toque em Favoritar num exercício, numa leitura ou num modelo do planner." acao={<BotaoLink to="/app/planner/modelos" variante="secundario">Ver modelos do planner</BotaoLink>} />
      ) : (
        <>
          {consulta.dados?.conteudos.length ? (
            <ul className="flex flex-col gap-3">
              {consulta.dados.conteudos.map((c) => (
                <li key={c.id}>
                  <CardConteudo conteudo={c} autor={autores.get(c.autorId)} modulo="explorar" />
                </li>
              ))}
            </ul>
          ) : null}
          {consulta.dados?.modelos.length ? (
            <section aria-labelledby="titulo-modelos-fav">
              <CabecalhoSecao id="titulo-modelos-fav" titulo="Modelos do planner" />
              <ul className="flex flex-col gap-2">
                {consulta.dados.modelos.map((m) => (
                  <li key={m.id}>
                    <Link to={`/app/planner/modelos#${m.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded-grande border border-borda bg-card p-4 font-semibold foco-visivel hover:bg-card-selecionado">
                      {m.titulo}
                      <ChevronRight aria-hidden size={20} className="shrink-0 text-destaque" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
