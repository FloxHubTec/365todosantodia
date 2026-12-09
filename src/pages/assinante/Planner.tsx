import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { BellRing, CalendarDays, Check, CalendarRange, CheckCheck, ChevronRight, ClipboardList, Heart, History, LayoutTemplate, ListChecks, ListOrdered, Pause, Pencil, Play, Plus, Save, SearchX, Target, Trash2, Repeat, Archive, CircleCheck } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CalendarioMensal } from '@/components/ui/CalendarioMensal';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Carregando, EsqueletoLista } from '@/components/ui/Carregando';
import { CaixaSelecao, GrupoOpcoes, Interruptor } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { Dialogo, DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { useAvisos } from '@/components/feedback/Avisos';
import { BotaoFavorito } from '@/features/conteudos/BotaoFavorito';
import { useRegistrosDiario } from '@/features/diario/useDiario';
import { ItemTarefa, NavegarPeriodo, VisaoPlanner } from '@/features/planner/Componentes';
import { usePlanner, type Planner } from '@/features/planner/usePlanner';
import { TextoPrivado } from '@/features/privacidade/ModoSuporte';
import { useConsulta } from '@/hooks/useConsulta';
import { excluirRegistro, novoId, salvarRegistro } from '@/services/diario';
import {
  alternarRegistro,
  habitoPrevisto,
  historicoAtividades,
  lembreteNoDia,
  listarCategoriasMeta,
  listarModelos,
  moverTarefa,
  pausarHabito,
  progressoMeta,
  registradoEm,
  reprogramar,
  resumoHabitoNoMes,
  retomarHabito,
  tarefasDoDia,
  tarefasPendentes,
  vezesNaSemana,
} from '@/services/planner';
import type { DataCivil, FrequenciaHabito, Habito, Lembrete, Meta, ModeloPlanner, RegistroDiario, Tarefa, TipoLembrete } from '@/types';
import { diasDaSemana, diaSemanaLongo, mesDe, mesmoMes, nomeDoMes, somarDias, type MesCivil } from '@/utils/datas';
import { dataCivil, deDataCivil, formatarDataExtenso, formatarDiaMes } from '@/utils/formatacao';

const voltarPlanner = <BotaoVoltar destinoPadrao="/app/planner" />;
const extenso = (d: DataCivil) => formatarDataExtenso(deDataCivil(d));
const agora = () => new Date().toISOString();
const ehData = (v: string | null): v is DataCivil => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v));

function useDataDoEndereco() {
  const [parametros] = useSearchParams();
  const valor = parametros.get('data');
  return ehData(valor) ? valor : dataCivil();
}

function novaTarefa(titulo: string, data: DataCivil | null, extra: Partial<Tarefa> = {}): Tarefa {
  const em = agora();
  return { id: novoId(), tipo: 'tarefa', titulo, descricao: null, data, horario: null, prioridade: false, ordem: 999, categoria: null, status: 'pendente', recorrencia: 'nenhuma', ocorrenciasConcluidas: {}, dataOriginal: null, origem: null, criadaEm: em, atualizadaEm: em, concluidaEm: null, ...extra };
}

/** Carregamento e erro comuns às telas do planner. */
function ComPlanner({ p, children }: { p: Planner; children: (dados: NonNullable<Planner['dados']>) => ReactNode }) {
  if (p.situacao === 'carregando' && !p.dados) return <EsqueletoLista rotulo="Carregando seu planner" />;
  if (p.situacao === 'erro' || !p.dados) return <EstadoErro titulo="Não conseguimos abrir seu planner agora" aoTentarNovamente={p.recarregar} />;
  return <>{children(p.dados)}</>;
}

/* ---------------- A38 Meu dia ---------------- */

export function Planner() {
  const p = usePlanner();
  const data = useDataDoEndereco();
  const hoje = dataCivil();
  const [organizar, setOrganizar] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={CalendarDays} sobretitulo="Planner 365" titulo="Meu Planner" descricao="Organizar a rotina do seu jeito, no seu ritmo." />
      <VisaoPlanner atual="dia" data={data} />
      <div className="flex flex-col gap-3">
        <h2 className="font-titulo text-titulo-secao font-semibold first-letter:uppercase">
          {data === hoje ? 'Hoje, ' : ''}
          {extenso(data)}
        </h2>
        <NavegarPeriodo anterior={`/app/planner?data=${somarDias(data, -1)}`} proximo={`/app/planner?data=${somarDias(data, 1)}`} hoje={data === hoje ? null : '/app/planner'} textoAnterior="Dia anterior" textoProximo="Próximo dia" textoHoje="Voltar para hoje" />
      </div>
      <ComPlanner p={p}>
        {(d) => {
          const doDia = tarefasDoDia(d.tarefas, data);
          const prioridades = doDia.filter((o) => o.tarefa.prioridade);
          const demais = doDia.filter((o) => !o.tarefa.prioridade);
          const mover = (lista: typeof doDia, id: string, dir: -1 | 1) => void p.salvarTarefas(moverTarefa(lista.map((o) => o.tarefa), id, dir));
          const habitos = d.habitos.filter((h) => h.status === 'ativo' && habitoPrevisto(h, data));
          const lembretes = d.lembretes.filter((l) => lembreteNoDia(l, data)).sort((a, b) => a.horario.localeCompare(b.horario));
          return (
            <>
              <AdicionarRapido aoAdicionar={(titulo) => p.salvarTarefa(novaTarefa(titulo, data, { ordem: doDia.length + 1 }), 'Tarefa adicionada.')} />
              <div className="flex flex-wrap gap-3">
                <BotaoLink to={`/app/planner/tarefas/nova?data=${data}`} variante="secundario" icone={Plus}>
                  Adicionar tarefa com detalhes
                </BotaoLink>
                {doDia.length > 1 && (
                  <Botao variante="secundario" icone={ListOrdered} aria-pressed={organizar} onClick={() => setOrganizar(!organizar)}>
                    {organizar ? 'Pronto' : 'Organizar meu dia'}
                  </Botao>
                )}
              </div>
              {doDia.length === 0 ? (
                <EstadoVazio icone={ListChecks} titulo="Nada planejado para este dia" descricao="Se quiser, adicione uma tarefa ou um compromisso. Dias livres também fazem bem." />
              ) : (
                <>
                  {prioridades.length > 0 && (
                    <section aria-labelledby="titulo-prioridades">
                      <CabecalhoSecao id="titulo-prioridades" titulo="Prioridades" descricao="O que é mais importante para você neste dia." />
                      <ul className="flex flex-col gap-2">
                        {prioridades.map((o) => (
                          <ItemTarefa key={o.tarefa.id} ocorrencia={o} p={p} organizar={organizar} aoMover={(dir) => mover(prioridades, o.tarefa.id, dir)} />
                        ))}
                      </ul>
                    </section>
                  )}
                  {demais.length > 0 && (
                    <section aria-labelledby="titulo-tarefas-dia">
                      <CabecalhoSecao id="titulo-tarefas-dia" titulo="Tarefas e compromissos" />
                      <ul className="flex flex-col gap-2">
                        {demais.map((o) => (
                          <ItemTarefa key={o.tarefa.id} ocorrencia={o} p={p} organizar={organizar} aoMover={(dir) => mover(demais, o.tarefa.id, dir)} />
                        ))}
                      </ul>
                    </section>
                  )}
                </>
              )}
              {habitos.length > 0 && (
                <section aria-labelledby="titulo-habitos-dia">
                  <CabecalhoSecao id="titulo-habitos-dia" titulo="Hábitos deste dia" acao={<Link to="/app/planner/habitos" className="toque-minimo inline-flex items-center rounded-pequeno font-semibold text-link underline underline-offset-4 foco-visivel">Ver todos</Link>} />
                  <ul className="flex flex-col gap-2">
                    {habitos.map((h) => (
                      <li key={h.id}>
                        <BotaoRegistrarHabito h={h} data={data} p={p} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {lembretes.length > 0 && (
                <section aria-labelledby="titulo-lembretes-dia">
                  <CabecalhoSecao id="titulo-lembretes-dia" titulo="Lembretes" />
                  <ul className="flex flex-col gap-1">
                    {lembretes.map((l) => (
                      <li key={l.id} className="inline-flex items-center gap-2">
                        <BellRing aria-hidden size={18} className="shrink-0 text-destaque" /> {l.horario} · <TextoPrivado curto>{l.titulo}</TextoPrivado>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <Observacoes key={data} data={data} p={p} texto={d.observacoes.find((o) => o.id === data)?.texto ?? ''} />
              <section aria-labelledby="titulo-gratidao-dia" className="flex flex-col items-start gap-3 rounded-grande border border-borda bg-card p-5">
                <h2 id="titulo-gratidao-dia" className="inline-flex items-center gap-2 font-titulo text-titulo-destaque font-semibold">
                  <Heart aria-hidden size={22} className="text-destaque" /> Gratidão
                </h2>
                <p className="text-texto-secundario">Se quiser, anote algo bom deste dia.</p>
                <BotaoLink to="/app/planner/gratidao" variante="secundario" tamanho="compacto">
                  Registrar gratidão
                </BotaoLink>
              </section>
            </>
          );
        }}
      </ComPlanner>
      <MaisDoPlanner />
    </div>
  );
}

function AdicionarRapido({ aoAdicionar }: { aoAdicionar: (titulo: string) => Promise<boolean> }) {
  const [titulo, setTitulo] = useState('');
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) return;
    if (await aoAdicionar(titulo.trim())) setTitulo('');
  };
  return (
    <form onSubmit={(e) => void enviar(e)} className="flex flex-col gap-2 tablet:flex-row tablet:items-end texto-ampliado:tablet:flex-col texto-ampliado:tablet:items-stretch">
      <div className="min-w-0 flex-1">
        <Campo rotulo="Nova tarefa para este dia" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Por exemplo: ligar para a farmácia" maxLength={140} />
      </div>
      <Botao type="submit" icone={Plus} disabled={!titulo.trim()}>
        Adicionar tarefa
      </Botao>
    </form>
  );
}

function Observacoes({ data, texto, p }: { data: DataCivil; texto: string; p: Planner }) {
  const [valor, setValor] = useState(texto);
  return (
    <section aria-labelledby="titulo-observacoes" className="flex flex-col gap-3">
      <CabecalhoSecao id="titulo-observacoes" titulo="Observações do dia" />
      <AreaTexto rotulo="Anote o que quiser sobre este dia" rotuloOculto value={valor} rows={3} onChange={(e) => setValor(e.target.value)} />
      <Botao variante="secundario" tamanho="compacto" icone={Save} className="self-start" disabled={valor === texto} onClick={() => void p.salvarObservacao({ id: data, texto: valor, atualizadoEm: agora() })}>
        Salvar observação
      </Botao>
    </section>
  );
}

function MaisDoPlanner() {
  const itens = [
    { para: '/app/planner/tarefas', icone: ListChecks, titulo: 'Minhas tarefas', descricao: 'Pendentes e realizadas' },
    { para: '/app/planner/metas', icone: Target, titulo: 'Minhas metas', descricao: 'Objetivos e etapas' },
    { para: '/app/planner/habitos', icone: Repeat, titulo: 'Meus hábitos', descricao: 'O que você quer cultivar' },
    { para: '/app/planner/gratidao', icone: Heart, titulo: 'Minha gratidão', descricao: 'Momentos e pessoas que fazem bem' },
    { para: '/app/planner/lembretes', icone: BellRing, titulo: 'Meus lembretes', descricao: 'Avisos dentro do aplicativo' },
    { para: '/app/planner/historico', icone: History, titulo: 'Histórico de atividades', descricao: 'O que você já realizou' },
    { para: '/app/planner/modelos', icone: LayoutTemplate, titulo: 'Modelos de planejamento', descricao: 'Sugestões para usar se quiser' },
  ];
  return (
    <section aria-labelledby="titulo-mais-planner">
      <CabecalhoSecao id="titulo-mais-planner" titulo="No seu planner" />
      <ul className="grid grid-cols-1 gap-3 tablet:grid-cols-2">
        {itens.map(({ para, icone: Icone, titulo, descricao }) => (
          <li key={para}>
            <Link to={para} className="flex min-h-16 h-full items-center gap-3 rounded-grande border border-borda bg-card p-4 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
              <Icone aria-hidden size={24} className="shrink-0 text-destaque" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{titulo}</span>
                <span className="text-apoio text-texto-secundario">{descricao}</span>
              </span>
              <ChevronRight aria-hidden size={20} className="shrink-0 text-destaque" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- A39 Semana ---------------- */

export function Semana() {
  const p = usePlanner();
  const data = useDataDoEndereco();
  const hoje = dataCivil();
  const dias = diasDaSemana(data);
  const [inicio, fim] = [dias[0] ?? data, dias[6] ?? data];
  const estaSemana = dias.includes(hoje);
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={CalendarRange} sobretitulo="Planner 365" titulo="Minha semana" descricao={`De ${formatarDiaMes(inicio)} a ${formatarDiaMes(fim)}.`} antes={voltarPlanner} />
      <VisaoPlanner atual="semana" data={data} />
      <NavegarPeriodo anterior={`/app/planner/semana?data=${somarDias(inicio, -7)}`} proximo={`/app/planner/semana?data=${somarDias(inicio, 7)}`} hoje={estaSemana ? null : '/app/planner/semana'} textoAnterior="Semana anterior" textoProximo="Próxima semana" textoHoje="Esta semana" />
      <ComPlanner p={p}>
        {(d) => {
          const ocorrencias = dias.flatMap((dia) => tarefasDoDia(d.tarefas, dia));
          const feitas = ocorrencias.filter((o) => o.concluida).length;
          return (
            <>
              <p role="status" className="font-semibold">
                {ocorrencias.length === 0 ? 'Nada planejado para esta semana ainda.' : feitas === 0 ? `${ocorrencias.length} ${ocorrencias.length === 1 ? 'atividade planejada' : 'atividades planejadas'} nesta semana.` : `${ocorrencias.length - feitas} ${ocorrencias.length - feitas === 1 ? 'pendente' : 'pendentes'} e ${feitas} ${feitas === 1 ? 'realizada' : 'realizadas'} nesta semana.`}
              </p>
              {dias.map((dia) => {
                const doDia = tarefasDoDia(d.tarefas, dia);
                const habitos = d.habitos.filter((h) => h.status === 'ativo' && habitoPrevisto(h, dia));
                const registrados = habitos.filter((h) => registradoEm(h, dia)).length;
                return (
                  <section key={dia} aria-labelledby={`semana-${dia}`} className={`flex flex-col gap-3 rounded-grande border p-4 ${dia === hoje ? 'border-destaque' : 'border-borda'}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 id={`semana-${dia}`} className="font-titulo text-titulo-destaque font-semibold first-letter:uppercase">
                        {diaSemanaLongo(dia)}, {formatarDiaMes(dia)}
                        {dia === hoje && <span className="text-apoio text-destaque"> · hoje</span>}
                      </h2>
                      <Link to={`/app/planner?data=${dia}`} className="inline-flex toque-minimo items-center gap-1 font-semibold text-link underline underline-offset-4 foco-visivel">
                        Abrir este dia<span className="sr-only">: {formatarDiaMes(dia)}</span>
                      </Link>
                    </div>
                    {doDia.length ? (
                      <ul className="flex flex-col gap-2">
                        {doDia.map((o) => (
                          <ItemTarefa key={o.tarefa.id} ocorrencia={o} p={p} />
                        ))}
                      </ul>
                    ) : (
                      <p className="text-texto-secundario">Nenhuma tarefa.</p>
                    )}
                    {habitos.length > 0 && <p className="text-apoio text-texto-secundario">Hábitos: {registrados} de {habitos.length} registrados.</p>}
                    <Link to={`/app/planner/tarefas/nova?data=${dia}`} aria-label={`Adicionar tarefa em ${formatarDiaMes(dia)}`} className="inline-flex toque-minimo items-center gap-2 self-start font-semibold text-link underline underline-offset-4 foco-visivel">
                      <Plus aria-hidden size={18} /> Adicionar tarefa
                    </Link>
                  </section>
                );
              })}
            </>
          );
        }}
      </ComPlanner>
    </div>
  );
}

/* ---------------- A40 Mês ---------------- */

export function Mes() {
  const p = usePlanner();
  const data = useDataDoEndereco();
  const hoje = dataCivil();
  const [mes, setMes] = useState<MesCivil>(mesDe(data));
  const [dia, setDia] = useState<DataCivil>(data);
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={CalendarDays} sobretitulo="Planner 365" titulo="Meu mês" descricao="Escolha um dia para ver o que está planejado." antes={voltarPlanner} />
      <VisaoPlanner atual="mes" data={dia} />
      <ComPlanner p={p}>
        {(d) => {
          const doDia = tarefasDoDia(d.tarefas, dia);
          const lembretes = d.lembretes.filter((l) => lembreteNoDia(l, dia));
          const metasDoMes = d.metas.filter((m) => m.prazo && mesmoMes(m.prazo, mes) && m.status !== 'arquivada');
          return (
            <>
              <CalendarioMensal
                rotulo="Calendário do planner"
                mes={mes}
                aoMudarMes={setMes}
                hoje={hoje}
                selecionado={dia}
                aoSelecionar={setDia}
                marca={(dd) => {
                  const n = tarefasDoDia(d.tarefas, dd).length;
                  const prazo = d.metas.some((m) => m.prazo === dd && m.status !== 'arquivada');
                  if (!n && !prazo) return null;
                  return { texto: [n ? `${n} ${n === 1 ? 'atividade' : 'atividades'}` : null, prazo ? 'prazo de meta' : null].filter(Boolean).join(', '), sinal: n || <Target size={12} /> };
                }}
              />
              <section aria-labelledby="titulo-dia-mes" className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="titulo-dia-mes" className="font-titulo text-titulo-destaque font-semibold first-letter:uppercase">
                    {extenso(dia)}
                  </h2>
                  <Link to={`/app/planner?data=${dia}`} className="inline-flex toque-minimo items-center font-semibold text-link underline underline-offset-4 foco-visivel">
                    Abrir este dia
                  </Link>
                </div>
                {doDia.length ? (
                  <ul className="flex flex-col gap-2">
                    {doDia.map((o) => (
                      <ItemTarefa key={o.tarefa.id} ocorrencia={o} p={p} />
                    ))}
                  </ul>
                ) : (
                  <p className="text-texto-secundario">Nenhuma tarefa ou compromisso neste dia.</p>
                )}
                {lembretes.map((l) => (
                  <p key={l.id} className="inline-flex items-center gap-2">
                    <BellRing aria-hidden size={18} className="text-destaque" /> Lembrete às {l.horario}: <TextoPrivado curto>{l.titulo}</TextoPrivado>
                  </p>
                ))}
              </section>
              <section aria-labelledby="titulo-metas-mes">
                <CabecalhoSecao id="titulo-metas-mes" titulo="Metas com prazo neste mês" />
                {metasDoMes.length ? (
                  <ul className="flex flex-col gap-2">
                    {metasDoMes.map((m) => (
                      <li key={m.id}>
                        <Link to={`/app/planner/metas/${m.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded-grande border border-borda bg-card p-4 foco-visivel hover:bg-card-selecionado">
                          <span>
                            <TextoPrivado curto>{m.titulo}</TextoPrivado> · até {formatarDiaMes(m.prazo ?? dia)}
                          </span>
                          <ChevronRight aria-hidden size={20} className="shrink-0 text-destaque" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-texto-secundario">Nenhuma meta com prazo em {nomeDoMes(mes)}.</p>
                )}
              </section>
            </>
          );
        }}
      </ComPlanner>
    </div>
  );
}

/* ---------------- Tarefas ---------------- */

export function Tarefas() {
  const p = usePlanner();
  const [mostrar, setMostrar] = useState<'pendentes' | 'realizadas' | 'todas'>('pendentes');
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={ListChecks} titulo="Minhas tarefas" descricao="Todas as tarefas e compromissos, organizados por data." antes={voltarPlanner} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Mostrar">
        {(['pendentes', 'realizadas', 'todas'] as const).map((m) => (
          <Botao key={m} variante={mostrar === m ? 'primario' : 'secundario'} tamanho="compacto" aria-pressed={mostrar === m} onClick={() => setMostrar(m)}>
            {{ pendentes: 'Pendentes', realizadas: 'Realizadas', todas: 'Todas' }[m]}
          </Botao>
        ))}
      </div>
      <BotaoLink to="/app/planner/tarefas/nova" icone={Plus} className="self-start">
        Adicionar tarefa
      </BotaoLink>
      <ComPlanner p={p}>
        {(d) => {
          const lista = (mostrar === 'pendentes' ? tarefasPendentes(d.tarefas) : mostrar === 'realizadas' ? d.tarefas.filter((t) => t.status === 'concluida' || Object.keys(t.ocorrenciasConcluidas).length) : d.tarefas).filter((t) => mostrar === 'todas' || t.status !== 'cancelada');
          const grupos = new Map<string, Tarefa[]>();
          for (const t of [...lista].sort((a, b) => (a.data ?? '9999').localeCompare(b.data ?? '9999'))) grupos.set(t.data ?? '', [...(grupos.get(t.data ?? '') ?? []), t]);
          if (lista.length === 0) return <EstadoVazio icone={ListChecks} titulo={mostrar === 'realizadas' ? 'Nenhuma tarefa realizada ainda' : 'Nenhuma tarefa por aqui'} descricao="Quando quiser, adicione uma tarefa." />;
          return (
            <div className="flex flex-col gap-6">
              {[...grupos.entries()].map(([data, tarefas]) => (
                <section key={data || 'sem-data'} aria-labelledby={`grupo-${data || 'sem-data'}`}>
                  <h2 id={`grupo-${data || 'sem-data'}`} className="mb-3 font-titulo text-titulo-destaque font-semibold first-letter:uppercase">
                    {data ? extenso(data) : 'Sem data'}
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {tarefas.map((t) => (
                      <ItemTarefa key={t.id} ocorrencia={{ tarefa: t, data: t.data ?? dataCivil(), concluida: t.recorrencia === 'nenhuma' ? t.status === 'concluida' : Boolean(t.ocorrenciasConcluidas[t.data ?? '']) }} p={p} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          );
        }}
      </ComPlanner>
    </div>
  );
}

/* ---------------- A41 Tarefa ---------------- */

export function FormularioTarefa() {
  const { id } = useParams();
  const p = usePlanner();
  const data = useDataDoEndereco();
  if (p.situacao === 'carregando' && !p.dados) return <Carregando />;
  const existente = id ? p.dados?.tarefas.find((t) => t.id === id) : undefined;
  if (id && p.dados && !existente)
    return (
      <>
        <div className="mb-4">{voltarPlanner}</div>
        <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Tarefa não encontrada" descricao="Ela pode ter sido excluída deste aparelho." />
      </>
    );
  return <EditorTarefa key={existente?.id ?? 'nova'} p={p} tarefa={existente ?? novaTarefa('', data)} nova={!existente} />;
}

function EditorTarefa({ p, tarefa, nova }: { p: Planner; tarefa: Tarefa; nova: boolean }) {
  const navegar = useNavigate();
  const [t, setT] = useState(tarefa);
  const [erro, setErro] = useState<string | null>(null);
  const [novaData, setNovaData] = useState('');
  const [confirmar, setConfirmar] = useState(false);
  const voltar = () => void navegar(t.data ? `/app/planner?data=${t.data}` : '/app/planner/tarefas');
  const mudar = (parcial: Partial<Tarefa>) => setT({ ...t, ...parcial });
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!t.titulo.trim()) return setErro('Escreva o nome da tarefa.');
    if (await p.salvarTarefa({ ...t, titulo: t.titulo.trim(), atualizadaEm: agora() }, nova ? 'Tarefa adicionada.' : 'Suas alterações foram salvas.')) voltar();
  };
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={ClipboardList} titulo={nova ? 'Adicionar tarefa' : 'Editar tarefa'} antes={voltarPlanner} />
      <form onSubmit={(e) => void salvar(e)} className="flex flex-col gap-5">
        <GrupoOpcoes legenda="O que é" nome="tipo" valor={t.tipo} aoMudar={(v) => mudar({ tipo: v as Tarefa['tipo'] })} opcoes={[{ valor: 'tarefa', texto: 'Tarefa' }, { valor: 'compromisso', texto: 'Compromisso', descricao: 'Algo com hora marcada, como uma consulta ou um encontro.' }]} />
        <Campo rotulo="Nome" obrigatorio value={t.titulo} erro={erro ?? undefined} maxLength={140} onChange={(e) => (mudar({ titulo: e.target.value }), setErro(null))} />
        <div className="grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
          <Campo rotulo="Dia (opcional)" type="date" value={t.data ?? ''} onChange={(e) => mudar({ data: e.target.value || null })} />
          <Campo rotulo="Horário (opcional)" type="time" value={t.horario ?? ''} onChange={(e) => mudar({ horario: e.target.value || null })} />
        </div>
        <CaixaSelecao rotulo="É uma prioridade" descricao="Aparece no topo do dia, em destaque." checked={t.prioridade} onChange={(e) => mudar({ prioridade: e.target.checked })} />
        <Seletor rotulo="Repetir" value={t.recorrencia} onChange={(e) => mudar({ recorrencia: e.target.value as Tarefa['recorrencia'] })} opcoes={[{ valor: 'nenhuma', texto: 'Não repetir' }, { valor: 'diaria', texto: 'Todos os dias' }, { valor: 'semanal', texto: 'Toda semana' }, { valor: 'mensal', texto: 'Todo mês' }]} />
        <Campo rotulo="Categoria (opcional)" value={t.categoria ?? ''} placeholder="Por exemplo: casa, saúde, família" onChange={(e) => mudar({ categoria: e.target.value || null })} />
        <AreaTexto rotulo="Detalhes (opcional)" value={t.descricao ?? ''} rows={3} onChange={(e) => mudar({ descricao: e.target.value || null })} />
        <Botao type="submit" icone={Save} className="self-start">
          Salvar tarefa
        </Botao>
      </form>
      {!nova && (
        <section aria-labelledby="titulo-mais-acoes" className="flex flex-col gap-4 border-t border-borda pt-6">
          <h2 id="titulo-mais-acoes" className="font-titulo text-titulo-secao font-semibold">
            Mais opções
          </h2>
          {tarefa.recorrencia === 'nenhuma' && tarefa.status !== 'concluida' && (
            <div className="flex flex-col gap-2 tablet:flex-row tablet:items-end texto-ampliado:tablet:flex-col texto-ampliado:tablet:items-stretch">
              <div className="min-w-0 flex-1">
                <Campo rotulo="Levar para outro dia" type="date" value={novaData} onChange={(e) => setNovaData(e.target.value)} />
              </div>
              <Botao variante="secundario" icone={CalendarDays} disabled={!novaData || novaData === tarefa.data} onClick={() => void p.salvarTarefa(reprogramar(tarefa, novaData), `Tarefa reprogramada para ${formatarDiaMes(novaData)}.`).then((ok) => ok && void navegar(`/app/planner?data=${novaData}`))}>
                Reprogramar
              </Botao>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            {tarefa.status === 'cancelada' ? (
              <Botao variante="secundario" icone={Play} onClick={() => void p.salvarTarefa({ ...tarefa, status: 'pendente', atualizadaEm: agora() }, 'Tarefa retomada.').then((ok) => ok && voltar())}>
                Retomar tarefa
              </Botao>
            ) : (
              <Botao variante="secundario" icone={Pause} onClick={() => void p.salvarTarefa({ ...tarefa, status: 'cancelada', atualizadaEm: agora() }, 'Tarefa cancelada. Ela continua na lista de todas as tarefas.').then((ok) => ok && voltar())}>
                Não vou mais fazer
              </Botao>
            )}
            <Botao variante="critico" icone={Trash2} onClick={() => setConfirmar(true)}>
              Excluir tarefa
            </Botao>
          </div>
          <DialogoConfirmacao aberto={confirmar} aoFechar={() => setConfirmar(false)} aoConfirmar={() => void p.excluirTarefa(tarefa.id).then((ok) => ok && voltar())} titulo="Deseja excluir esta tarefa?" mensagem="Ela será apagada deste aparelho." textoConfirmar="Excluir tarefa" textoCancelar="Manter tarefa" critico />
        </section>
      )}
    </div>
  );
}

/* ---------------- A42 e A43 Metas ---------------- */

const STATUS_META: Record<Meta['status'], string> = { ativa: 'Em andamento', pausada: 'Pausada', concluida: 'Concluída', arquivada: 'Arquivada' };

export function Metas() {
  const p = usePlanner();
  const [arquivadas, setArquivadas] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={Target} titulo="Minhas metas" descricao="Objetivos pessoais, no seu tempo. Sem prazo obrigatório." antes={voltarPlanner} />
      <BotaoLink to="/app/planner/metas/nova" icone={Plus} className="self-start">
        Criar uma meta
      </BotaoLink>
      <ComPlanner p={p}>
        {(d) => {
          const grupos = (['ativa', 'pausada', 'concluida', ...(arquivadas ? (['arquivada'] as const) : [])] as const).map((s) => ({ s, metas: d.metas.filter((m) => m.status === s) }));
          return (
            <>
              {d.metas.filter((m) => m.status !== 'arquivada').length === 0 && <EstadoVazio icone={Target} titulo="Nenhuma meta ainda" descricao="Uma meta pode ser pequena. Comece pelo que fizer sentido para você." />}
              {grupos.map(
                ({ s, metas }) =>
                  metas.length > 0 && (
                    <section key={s} aria-labelledby={`metas-${s}`}>
                      <CabecalhoSecao id={`metas-${s}`} titulo={{ ativa: 'Em andamento', pausada: 'Pausadas', concluida: 'Concluídas', arquivada: 'Arquivadas' }[s]} />
                      <ul className="flex flex-col gap-3">
                        {metas.map((m) => (
                          <li key={m.id}>
                            <CartaoMeta m={m} />
                          </li>
                        ))}
                      </ul>
                    </section>
                  ),
              )}
              {d.metas.some((m) => m.status === 'arquivada') && (
                <Botao variante="terciario" tamanho="compacto" aria-pressed={arquivadas} onClick={() => setArquivadas(!arquivadas)} className="self-start">
                  {arquivadas ? 'Esconder metas arquivadas' : 'Ver metas arquivadas'}
                </Botao>
              )}
            </>
          );
        }}
      </ComPlanner>
    </div>
  );
}

function CartaoMeta({ m }: { m: Meta }) {
  const prog = progressoMeta(m);
  return (
    <Link to={`/app/planner/metas/${m.id}`} className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4 pressionavel foco-visivel transicao-rapida hover:bg-card-selecionado">
      <span className="text-legenda font-semibold text-destaque">
        {m.categoria} · {STATUS_META[m.status]}
      </span>
      <span className="hyphens-auto break-words text-titulo-item font-semibold">
        <TextoPrivado curto>{m.titulo}</TextoPrivado>
      </span>
      <span className="text-apoio text-texto-secundario">{prog === null ? 'Sem etapas ainda' : m.acompanhamento === 'etapas' ? `${m.etapas.filter((e) => e.concluidaEm).length} de ${m.etapas.length} etapas` : `${prog}% do caminho`}{m.prazo ? ` · Prazo: ${formatarDiaMes(m.prazo)}` : ''}</span>
    </Link>
  );
}

export function PaginaMeta() {
  const { id } = useParams();
  const p = usePlanner();
  const categorias = useConsulta(() => listarCategoriasMeta(), []);
  if ((p.situacao === 'carregando' && !p.dados) || !categorias.dados) return <Carregando />;
  if (id === 'nova') {
    const em = agora();
    const vazia: Meta = { id: novoId(), titulo: '', descricao: null, categoria: categorias.dados[0] ?? 'Outras', inicio: dataCivil(), prazo: null, acompanhamento: 'etapas', etapas: [], progressoManual: 0, status: 'ativa', origem: null, criadaEm: em, atualizadaEm: em, concluidaEm: null };
    return <FormularioMeta p={p} meta={vazia} categorias={categorias.dados} nova />;
  }
  const meta = p.dados?.metas.find((m) => m.id === id);
  if (!meta)
    return (
      <>
        <div className="mb-4">
          <BotaoVoltar destinoPadrao="/app/planner/metas" />
        </div>
        <EstadoVazio nivelTitulo={1} icone={SearchX} titulo="Meta não encontrada" descricao="Ela pode ter sido excluída deste aparelho." />
      </>
    );
  return <DetalheMeta key={meta.id} p={p} meta={meta} categorias={categorias.dados} />;
}

function FormularioMeta({ p, meta, categorias, nova, aoTerminar }: { p: Planner; meta: Meta; categorias: string[]; nova?: boolean; aoTerminar?: () => void }) {
  const navegar = useNavigate();
  const [m, setM] = useState(meta);
  const [outra, setOutra] = useState(categorias.includes(meta.categoria) ? '' : meta.categoria);
  const [erro, setErro] = useState<string | null>(null);
  const categoria = categorias.includes(m.categoria) ? m.categoria : '__outra';
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!m.titulo.trim()) return setErro('Escreva o nome da meta.');
    const final = { ...m, titulo: m.titulo.trim(), categoria: categoria === '__outra' ? outra.trim() || 'Outras' : m.categoria, atualizadaEm: agora() };
    if (await p.salvarMeta(final, nova ? 'Meta criada.' : 'Suas alterações foram salvas.')) {
      if (nova) void navegar(`/app/planner/metas/${final.id}`, { replace: true });
      else aoTerminar?.();
    }
  };
  return (
    <div className="flex flex-col gap-6">
      {nova && <CabecalhoPagina icone={Target} titulo="Criar uma meta" antes={<BotaoVoltar destinoPadrao="/app/planner/metas" />} />}
      <form onSubmit={(e) => void salvar(e)} className="flex flex-col gap-5">
        <Campo rotulo="Nome da meta" obrigatorio value={m.titulo} erro={erro ?? undefined} maxLength={140} onChange={(e) => (setM({ ...m, titulo: e.target.value }), setErro(null))} />
        <AreaTexto rotulo="Descrição (opcional)" value={m.descricao ?? ''} rows={3} onChange={(e) => setM({ ...m, descricao: e.target.value || null })} />
        <Seletor rotulo="Área da vida" value={categoria} opcoes={[...categorias.map((c) => ({ valor: c, texto: c })), { valor: '__outra', texto: 'Outra, quero escrever' }]} onChange={(e) => setM({ ...m, categoria: e.target.value === '__outra' ? '' : e.target.value })} />
        {categoria === '__outra' && <Campo rotulo="Nome da área" value={outra} maxLength={60} onChange={(e) => setOutra(e.target.value)} />}
        <div className="grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
          <Campo rotulo="Começo" type="date" value={m.inicio} onChange={(e) => setM({ ...m, inicio: e.target.value || m.inicio })} />
          <Campo rotulo="Prazo (opcional)" type="date" value={m.prazo ?? ''} min={m.inicio} onChange={(e) => setM({ ...m, prazo: e.target.value || null })} />
        </div>
        <GrupoOpcoes
          legenda="Como acompanhar"
          nome="acompanhamento"
          valor={m.acompanhamento}
          aoMudar={(v) => setM({ ...m, acompanhamento: v as Meta['acompanhamento'] })}
          opcoes={[
            { valor: 'etapas', texto: 'Por etapas', descricao: 'O progresso vem das etapas que você marcar como concluídas.' },
            { valor: 'manual', texto: 'Eu informo o andamento', descricao: 'Você diz quanto já avançou, de 0 a 100.' },
          ]}
        />
        <div className="flex flex-wrap gap-3">
          <Botao type="submit" icone={Save}>
            {nova ? 'Criar meta' : 'Salvar alterações'}
          </Botao>
          {!nova && (
            <Botao variante="terciario" onClick={aoTerminar}>
              Voltar sem mudar
            </Botao>
          )}
        </div>
      </form>
    </div>
  );
}

function DetalheMeta({ p, meta: m, categorias }: { p: Planner; meta: Meta; categorias: string[] }) {
  const navegar = useNavigate();
  const [editando, setEditando] = useState(false);
  const [etapa, setEtapa] = useState('');
  const [manual, setManual] = useState(String(m.progressoManual));
  const [confirmar, setConfirmar] = useState(false);
  const prog = progressoMeta(m);
  const salvar = (parcial: Partial<Meta>, msg?: string) => p.salvarMeta({ ...m, ...parcial, atualizadaEm: agora() }, msg);
  if (editando)
    return (
      <div className="flex flex-col gap-6">
        <CabecalhoPagina icone={Pencil} titulo="Editar meta" antes={<BotaoVoltar destinoPadrao="/app/planner/metas" />} />
        <FormularioMeta p={p} meta={m} categorias={categorias} aoTerminar={() => setEditando(false)} />
      </div>
    );
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={Target} sobretitulo={`${m.categoria} · ${STATUS_META[m.status]}`} titulo={m.titulo} descricao={m.descricao ?? undefined} antes={<BotaoVoltar destinoPadrao="/app/planner/metas" />} />
      <p className="text-texto-secundario">
        Começo: {formatarDiaMes(m.inicio)} · {m.prazo ? `Prazo: ${formatarDiaMes(m.prazo)}` : 'Sem prazo'}
      </p>
      <section aria-labelledby="titulo-andamento" className="flex flex-col gap-4">
        <CabecalhoSecao id="titulo-andamento" titulo="Andamento" />
        {prog === null ? (
          <p className="text-texto-secundario">Adicione etapas para acompanhar o andamento.</p>
        ) : m.acompanhamento === 'etapas' ? (
          <IndicadorProgresso rotulo="Andamento da meta" atual={m.etapas.filter((e) => e.concluidaEm).length} total={m.etapas.length} textoValor={`${m.etapas.filter((e) => e.concluidaEm).length} de ${m.etapas.length} etapas concluídas`} />
        ) : (
          <IndicadorProgresso rotulo="Andamento da meta" atual={prog} total={100} textoValor={`${prog}% do caminho`} />
        )}
        {m.acompanhamento === 'etapas' ? (
          <>
            {m.etapas.length > 0 && (
              <ul className="flex flex-col gap-1">
                {m.etapas.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-medio border border-borda px-3">
                    <CaixaSelecao rotulo={e.titulo} checked={Boolean(e.concluidaEm)} onChange={() => void salvar({ etapas: m.etapas.map((x) => (x.id === e.id ? { ...x, concluidaEm: x.concluidaEm ? null : agora() } : x)) })} />
                    <Botao variante="terciario" tamanho="compacto" icone={Trash2} aria-label={`Remover etapa ${e.titulo}`} onClick={() => void salvar({ etapas: m.etapas.filter((x) => x.id !== e.id) })}>
                      Remover
                    </Botao>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="flex flex-col gap-2 tablet:flex-row tablet:items-end texto-ampliado:tablet:flex-col texto-ampliado:tablet:items-stretch"
              onSubmit={(e) => {
                e.preventDefault();
                if (etapa.trim()) void salvar({ etapas: [...m.etapas, { id: novoId(), titulo: etapa.trim(), concluidaEm: null }] }).then((ok) => ok && setEtapa(''));
              }}
            >
              <div className="min-w-0 flex-1">
                <Campo rotulo="Nova etapa" value={etapa} maxLength={120} onChange={(e) => setEtapa(e.target.value)} />
              </div>
              <Botao type="submit" variante="secundario" icone={Plus} disabled={!etapa.trim()}>
                Adicionar etapa
              </Botao>
            </form>
          </>
        ) : (
          <form
            className="flex flex-col gap-2 tablet:flex-row tablet:items-end texto-ampliado:tablet:flex-col texto-ampliado:tablet:items-stretch"
            onSubmit={(e) => {
              e.preventDefault();
              void salvar({ progressoManual: Math.min(100, Math.max(0, Number(manual) || 0)) }, 'Andamento atualizado.');
            }}
          >
            <div className="min-w-0 flex-1">
              <Campo rotulo="Quanto você já avançou? (0 a 100)" type="number" inputMode="numeric" min={0} max={100} value={manual} onChange={(e) => setManual(e.target.value)} />
            </div>
            <Botao type="submit" variante="secundario" icone={Save}>
              Atualizar andamento
            </Botao>
          </form>
        )}
      </section>
      <section aria-labelledby="titulo-acoes-meta" className="flex flex-col gap-3 border-t border-borda pt-6">
        <h2 id="titulo-acoes-meta" className="font-titulo text-titulo-secao font-semibold">
          Opções
        </h2>
        <div className="flex flex-wrap gap-3">
          <Botao variante="secundario" icone={Pencil} onClick={() => setEditando(true)}>
            Editar meta
          </Botao>
          {m.status === 'ativa' && (
            <>
              <Botao variante="secundario" icone={Pause} onClick={() => void salvar({ status: 'pausada' }, 'Meta pausada. Ela fica guardada para quando você quiser retomar.')}>
                Pausar
              </Botao>
              <Botao variante="secundario" icone={CircleCheck} onClick={() => void salvar({ status: 'concluida', concluidaEm: agora() }, 'Meta concluída.')}>
                Marcar como concluída
              </Botao>
            </>
          )}
          {(m.status === 'pausada' || m.status === 'concluida' || m.status === 'arquivada') && (
            <Botao variante="secundario" icone={Play} onClick={() => void salvar({ status: 'ativa', concluidaEm: null }, 'Meta retomada.')}>
              {m.status === 'concluida' ? 'Reabrir meta' : m.status === 'arquivada' ? 'Tirar do arquivo' : 'Retomar'}
            </Botao>
          )}
          {m.status !== 'arquivada' && (
            <Botao variante="secundario" icone={Archive} onClick={() => void salvar({ status: 'arquivada' }, 'Meta arquivada.').then((ok) => ok && void navegar('/app/planner/metas'))}>
              Arquivar
            </Botao>
          )}
          <Botao variante="critico" icone={Trash2} onClick={() => setConfirmar(true)}>
            Excluir meta
          </Botao>
        </div>
      </section>
      <DialogoConfirmacao aberto={confirmar} aoFechar={() => setConfirmar(false)} aoConfirmar={() => void p.excluirMeta(m.id).then((ok) => ok && void navegar('/app/planner/metas'))} titulo="Deseja excluir esta meta?" mensagem="Ela e as etapas serão apagadas deste aparelho. Se preferir guardar, use Arquivar." textoConfirmar="Excluir meta" textoCancelar="Manter meta" critico />
    </div>
  );
}

/* ---------------- A44 Hábitos ---------------- */

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function frequenciaTexto(h: Habito) {
  if (h.frequencia === 'diaria') return 'Todos os dias';
  if (h.frequencia === 'semanal') return `${h.vezesPorSemana} ${h.vezesPorSemana === 1 ? 'vez' : 'vezes'} por semana`;
  const nomes = h.diasSemana.map((d) => DIAS[d]);
  return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : (nomes[0] ?? 'Dias escolhidos');
}

function BotaoRegistrarHabito({ h, data, p }: { h: Habito; data: DataCivil; p: Planner }) {
  const feito = registradoEm(h, data);
  return (
    <Botao variante={feito ? 'primario' : 'secundario'} larguraTotal aria-pressed={feito} icone={feito ? CheckCheck : Repeat} onClick={() => void p.salvarHabito(alternarRegistro(h, data))}>
      <span className="min-w-0 flex-1 text-left">
        <TextoPrivado curto>{h.titulo}</TextoPrivado>
        <span className="block text-apoio font-normal">{feito ? 'Registrado. Toque para desfazer.' : 'Toque para registrar.'}</span>
      </span>
    </Botao>
  );
}

export function Habitos() {
  const p = usePlanner();
  const hoje = dataCivil();
  const modelos = useConsulta(() => listarModelos(), []);
  const sugestoes = modelos.dados?.find((m) => m.tipo === 'habitos')?.itens ?? [];
  const [editando, setEditando] = useState<Habito | null>(null);
  const [excluir, setExcluir] = useState<Habito | null>(null);
  const criar = (titulo = '') => {
    const em = agora();
    setEditando({ id: novoId(), titulo, descricao: null, frequencia: 'diaria', diasSemana: [], vezesPorSemana: 3, horario: null, inicio: hoje, status: 'ativo', registros: [], pausas: [], criadoEm: em, atualizadoEm: em });
  };
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={Repeat} titulo="Meus hábitos" descricao="Acompanhe o que você quer cultivar, sem pressa e sem cobrança." antes={voltarPlanner} />
      <Botao icone={Plus} className="self-start" onClick={() => criar()}>
        Criar hábito
      </Botao>
      <ComPlanner p={p}>
        {(d) =>
          d.habitos.length === 0 ? (
            <EstadoVazio icone={Repeat} titulo="Nenhum hábito ainda" descricao="Veja as sugestões abaixo ou crie o seu." />
          ) : (
            <ul className="flex flex-col gap-4">
              {d.habitos.map((h) => (
                <li key={h.id}>
                  <CartaoHabito h={h} p={p} hoje={hoje} aoEditar={() => setEditando(h)} aoExcluir={() => setExcluir(h)} />
                </li>
              ))}
            </ul>
          )
        }
      </ComPlanner>
      {sugestoes.length > 0 && (
        <section aria-labelledby="titulo-sugestoes">
          <CabecalhoSecao id="titulo-sugestoes" titulo="Sugestões" descricao="Ideias opcionais. Escolha só o que fizer sentido para você." />
          <ul className="flex flex-wrap gap-2">
            {sugestoes.map((s) => (
              <li key={s}>
                <Botao variante="secundario" tamanho="compacto" icone={Plus} onClick={() => criar(s)}>
                  {s}
                </Botao>
              </li>
            ))}
          </ul>
        </section>
      )}
      {editando && <DialogoHabito h={editando} p={p} aoFechar={() => setEditando(null)} />}
      <DialogoConfirmacao aberto={Boolean(excluir)} aoFechar={() => setExcluir(null)} aoConfirmar={() => excluir && void p.excluirHabito(excluir.id).then(() => setExcluir(null))} titulo="Deseja excluir este hábito?" mensagem="O hábito e o histórico dele serão apagados deste aparelho. Se preferir, use Pausar." textoConfirmar="Excluir hábito" textoCancelar="Manter hábito" critico />
    </div>
  );
}

function CartaoHabito({ h, p, hoje, aoEditar, aoExcluir }: { h: Habito; p: Planner; hoje: DataCivil; aoEditar: () => void; aoExcluir: () => void }) {
  const ultimos = Array.from({ length: 7 }, (_, i) => somarDias(hoje, i - 6)).filter((d) => d >= h.inicio);
  const resumo = resumoHabitoNoMes(h, mesDe(hoje));
  return (
    <article className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4" aria-labelledby={`habito-${h.id}`}>
      <div className="flex flex-col gap-1">
        <h2 id={`habito-${h.id}`} className="hyphens-auto break-words text-titulo-item font-semibold">
          <TextoPrivado curto>{h.titulo}</TextoPrivado>
        </h2>
        <p className="text-apoio text-texto-secundario">
          {frequenciaTexto(h)}
          {h.horario ? ` · às ${h.horario}` : ''}
          {h.status === 'pausado' ? ' · Pausado' : ''}
        </p>
      </div>
      {h.status === 'ativo' && habitoPrevisto(h, hoje) && <BotaoRegistrarHabito h={h} data={hoje} p={p} />}
      {h.frequencia === 'semanal' && <p>{vezesNaSemana(h, hoje)} de {h.vezesPorSemana} nesta semana.</p>}
      <p>{resumo.frase}</p>
      {ultimos.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-apoio font-semibold">Últimos dias (toque para corrigir)</legend>
          <div className="grid grid-cols-4 gap-2 celular:grid-cols-7 texto-ampliado:grid-cols-2 texto-ampliado:celular:grid-cols-4">
            {ultimos.map((d) => {
              const feito = registradoEm(h, d);
              return (
                <button key={d} type="button" aria-pressed={feito} aria-label={`${diaSemanaLongo(d)}, ${formatarDiaMes(d)}: ${feito ? 'registrado' : 'sem registro'}`} onClick={() => void p.salvarHabito(alternarRegistro(h, d))} className={`flex min-h-12 flex-col items-center justify-center rounded-medio border-[1.5px] text-legenda font-semibold foco-visivel ${feito ? 'border-destaque bg-card-selecionado text-destaque' : 'border-borda'}`}>
                  <span>{diaSemanaLongo(d).slice(0, 3)}</span>
                  <span>{Number(d.slice(8))}</span>
                  {feito && <Check aria-hidden size={14} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <div className="flex flex-wrap gap-2">
        <Botao variante="secundario" tamanho="compacto" icone={Pencil} onClick={aoEditar}>
          Editar
        </Botao>
        {h.status === 'ativo' ? (
          <Botao variante="secundario" tamanho="compacto" icone={Pause} onClick={() => void p.salvarHabito(pausarHabito(h, hoje), 'Hábito pausado. Retome quando quiser.')}>
            Pausar
          </Botao>
        ) : (
          <Botao variante="secundario" tamanho="compacto" icone={Play} onClick={() => void p.salvarHabito(retomarHabito(h, hoje), 'Hábito retomado.')}>
            Retomar
          </Botao>
        )}
        <Botao variante="terciario" tamanho="compacto" icone={Trash2} onClick={aoExcluir}>
          Excluir
        </Botao>
      </div>
    </article>
  );
}

function DialogoHabito({ h: inicial, p, aoFechar }: { h: Habito; p: Planner; aoFechar: () => void }) {
  const [h, setH] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const id = useId();
  const novo = !p.dados?.habitos.some((x) => x.id === inicial.id);
  const salvar = async () => {
    if (!h.titulo.trim()) return setErro('Escreva o nome do hábito.');
    if (h.frequencia === 'dias' && h.diasSemana.length === 0) return setErro('Escolha pelo menos um dia da semana.');
    if (await p.salvarHabito({ ...h, titulo: h.titulo.trim(), atualizadoEm: agora() }, novo ? 'Hábito criado.' : 'Suas alterações foram salvas.')) aoFechar();
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={novo ? 'Criar hábito' : 'Editar hábito'}
      acoes={
        <>
          <Botao variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao icone={Save} onClick={() => void salvar()}>
            Salvar hábito
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo rotulo="Nome do hábito" obrigatorio value={h.titulo} maxLength={100} erro={erro && !h.titulo.trim() ? erro : undefined} onChange={(e) => (setH({ ...h, titulo: e.target.value }), setErro(null))} />
        <AreaTexto rotulo="Descrição (opcional)" rows={2} value={h.descricao ?? ''} onChange={(e) => setH({ ...h, descricao: e.target.value || null })} />
        <GrupoOpcoes
          legenda="Com que frequência"
          nome={`${id}-freq`}
          valor={h.frequencia}
          aoMudar={(v) => setH({ ...h, frequencia: v as FrequenciaHabito })}
          opcoes={[
            { valor: 'diaria', texto: 'Todos os dias' },
            { valor: 'dias', texto: 'Em dias escolhidos' },
            { valor: 'semanal', texto: 'Algumas vezes por semana, em qualquer dia' },
          ]}
        />
        {h.frequencia === 'dias' && (
          <fieldset>
            <legend className="mb-2 font-semibold">Dias da semana</legend>
            <div className="grid grid-cols-2 gap-x-3 celular:grid-cols-4 texto-ampliado:celular:grid-cols-2">
              {DIAS.map((nome, i) => (
                <CaixaSelecao key={nome} rotulo={nome} checked={h.diasSemana.includes(i)} onChange={(e) => (setH({ ...h, diasSemana: e.target.checked ? [...h.diasSemana, i].sort() : h.diasSemana.filter((x) => x !== i) }), setErro(null))} />
              ))}
            </div>
            {erro && h.frequencia === 'dias' && h.diasSemana.length === 0 && <p className="text-erro font-semibold">{erro}</p>}
          </fieldset>
        )}
        {h.frequencia === 'semanal' && <Seletor rotulo="Quantas vezes por semana" value={String(h.vezesPorSemana)} opcoes={[1, 2, 3, 4, 5, 6].map((n) => ({ valor: String(n), texto: `${n} ${n === 1 ? 'vez' : 'vezes'}` }))} onChange={(e) => setH({ ...h, vezesPorSemana: Number(e.target.value) })} />}
        <Campo rotulo="Horário (opcional)" type="time" value={h.horario ?? ''} onChange={(e) => setH({ ...h, horario: e.target.value || null })} />
      </div>
    </Dialogo>
  );
}

/* ---------------- A45 Gratidão (registro do diário) ---------------- */

export function Gratidao() {
  const registros = useRegistrosDiario();
  const { mostrar } = useAvisos();
  const [texto, setTexto] = useState('');
  const [editando, setEditando] = useState<RegistroDiario | null>(null);
  const [excluir, setExcluir] = useState<RegistroDiario | null>(null);
  const lista = (registros.dados ?? []).filter((r) => r.tipo === 'gratidao');
  const salvar = async (r: RegistroDiario, msg: string) => {
    try {
      await salvarRegistro(registros.assinanteId, r);
      registros.recarregar();
      mostrar({ tom: 'sucesso', mensagem: msg });
      return true;
    } catch {
      mostrar({ tom: 'erro', mensagem: 'Não foi possível salvar. Tente novamente.' });
      return false;
    }
  };
  const nova = async (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) return;
    const em = agora();
    if (await salvar({ id: novoId(), tipo: 'gratidao', titulo: null, texto: texto.trim(), data: dataCivil(), pergunta: null, vinculo: null, criadoEm: em, atualizadoEm: em }, 'Gratidão registrada neste aparelho.')) setTexto('');
  };
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={Heart} titulo="Minha gratidão" descricao="Momentos, pessoas e experiências que fazem bem. Só você vê." antes={voltarPlanner} />
      <form onSubmit={(e) => void nova(e)} className="flex flex-col gap-3">
        <AreaTexto rotulo="Pelo que você é grato hoje?" value={texto} rows={3} onChange={(e) => setTexto(e.target.value)} />
        <Botao type="submit" icone={Heart} className="self-start" disabled={!texto.trim()}>
          Registrar gratidão
        </Botao>
      </form>
      {registros.situacao === 'carregando' && !registros.dados ? (
        <EsqueletoLista rotulo="Carregando seus registros" />
      ) : lista.length === 0 ? (
        <EstadoVazio icone={Heart} titulo="Nenhum registro de gratidão ainda" descricao="Pode ser algo pequeno: uma conversa, um café, um bom dia." />
      ) : (
        <section aria-labelledby="titulo-gratidoes">
          <CabecalhoSecao id="titulo-gratidoes" titulo="Registros anteriores" />
          <ul className="flex flex-col gap-3">
            {lista.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 rounded-grande border border-borda bg-card p-4">
                <p className="text-legenda font-semibold text-destaque first-letter:uppercase">{extenso(r.data)}</p>
                {editando?.id === r.id ? (
                  <form
                    className="flex flex-col gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void salvar({ ...editando, texto: editando.texto.trim(), atualizadoEm: agora() }, 'Suas alterações foram salvas.').then((ok) => ok && setEditando(null));
                    }}
                  >
                    <AreaTexto rotulo="Editar gratidão" value={editando.texto} rows={3} onChange={(e) => setEditando({ ...editando, texto: e.target.value })} />
                    <div className="flex flex-wrap gap-2">
                      <Botao type="submit" tamanho="compacto" icone={Save} disabled={!editando.texto.trim()}>
                        Salvar
                      </Botao>
                      <Botao variante="terciario" tamanho="compacto" onClick={() => setEditando(null)}>
                        Cancelar
                      </Botao>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="whitespace-pre-line">
                      <TextoPrivado>{r.texto}</TextoPrivado>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Botao variante="secundario" tamanho="compacto" icone={Pencil} onClick={() => setEditando(r)}>
                        Editar
                      </Botao>
                      <Botao variante="terciario" tamanho="compacto" icone={Trash2} onClick={() => setExcluir(r)}>
                        Excluir
                      </Botao>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <DialogoConfirmacao
        aberto={Boolean(excluir)}
        aoFechar={() => setExcluir(null)}
        aoConfirmar={() =>
          excluir &&
          void excluirRegistro(registros.assinanteId, excluir.id)
            .then(() => (registros.recarregar(), mostrar({ tom: 'sucesso', mensagem: 'Registro excluído deste aparelho.' })))
            .catch(() => mostrar({ tom: 'erro', mensagem: 'Não foi possível excluir. Tente novamente.' }))
            .finally(() => setExcluir(null))
        }
        titulo="Deseja excluir este registro?"
        mensagem="Ele será apagado deste aparelho."
        textoConfirmar="Excluir registro"
        textoCancelar="Manter registro"
        critico
      />
    </div>
  );
}

/* ---------------- A46 Lembretes ---------------- */

const TIPOS_LEMBRETE: Array<{ valor: TipoLembrete; texto: string }> = [
  { valor: 'pessoal', texto: 'Pessoal' },
  { valor: 'tarefa', texto: 'Tarefa' },
  { valor: 'compromisso', texto: 'Compromisso' },
  { valor: 'habito', texto: 'Hábito' },
  { valor: 'meta', texto: 'Meta' },
  { valor: 'oracao', texto: 'Oração' },
];
const quandoLembrete = (l: Lembrete) => (l.recorrencia === 'diaria' ? `Todos os dias às ${l.horario}` : l.recorrencia === 'semanal' ? `Toda ${diaSemanaLongo(l.data)} às ${l.horario}` : `${formatarDiaMes(l.data)} às ${l.horario}`);

export function Lembretes() {
  const p = usePlanner();
  const [editando, setEditando] = useState<Lembrete | null>(null);
  const [excluir, setExcluir] = useState<Lembrete | null>(null);
  const criar = () => {
    const em = agora();
    setEditando({ id: novoId(), titulo: '', tipo: 'pessoal', data: dataCivil(), horario: '09:00', recorrencia: 'nenhuma', ativo: true, criadoEm: em, atualizadoEm: em });
  };
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={BellRing} titulo="Meus lembretes" descricao="Para não esquecer o que é importante para você." antes={voltarPlanner} />
      <Alerta tom="informacao" titulo="Como os lembretes aparecem">
        Por enquanto, o lembrete aparece aqui no aplicativo, quando ele estiver aberto no horário. Avisos no celular com o aplicativo fechado chegam numa próxima etapa.
      </Alerta>
      <Botao icone={Plus} className="self-start" onClick={criar}>
        Criar lembrete
      </Botao>
      <ComPlanner p={p}>
        {(d) =>
          d.lembretes.length === 0 ? (
            <EstadoVazio icone={BellRing} titulo="Nenhum lembrete ainda" descricao="Crie um lembrete para uma oração, um remédio ou um compromisso." />
          ) : (
            <ul className="flex flex-col gap-3">
              {[...d.lembretes]
                .sort((a, b) => a.horario.localeCompare(b.horario))
                .map((l) => (
                  <li key={l.id} className="flex flex-col gap-2 rounded-grande border border-borda bg-card p-4">
                    <Interruptor rotulo={l.titulo} descricao={`${quandoLembrete(l)} · ${TIPOS_LEMBRETE.find((t) => t.valor === l.tipo)?.texto ?? ''}`} ligado={l.ativo} aoMudar={(ativo) => void p.salvarLembrete({ ...l, ativo, atualizadoEm: agora() }, ativo ? 'Lembrete ativado.' : 'Lembrete desativado.')} />
                    <div className="flex flex-wrap gap-2">
                      <Botao variante="secundario" tamanho="compacto" icone={Pencil} onClick={() => setEditando(l)}>
                        Editar
                      </Botao>
                      <Botao variante="terciario" tamanho="compacto" icone={Trash2} onClick={() => setExcluir(l)}>
                        Excluir
                      </Botao>
                    </div>
                  </li>
                ))}
            </ul>
          )
        }
      </ComPlanner>
      {editando && <DialogoLembrete l={editando} p={p} aoFechar={() => setEditando(null)} />}
      <DialogoConfirmacao aberto={Boolean(excluir)} aoFechar={() => setExcluir(null)} aoConfirmar={() => excluir && void p.excluirLembrete(excluir.id).then(() => setExcluir(null))} titulo="Deseja excluir este lembrete?" mensagem="Ele será apagado deste aparelho." textoConfirmar="Excluir lembrete" textoCancelar="Manter lembrete" critico />
    </div>
  );
}

function DialogoLembrete({ l: inicial, p, aoFechar }: { l: Lembrete; p: Planner; aoFechar: () => void }) {
  const [l, setL] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const novo = !p.dados?.lembretes.some((x) => x.id === inicial.id);
  const salvar = async () => {
    if (!l.titulo.trim()) return setErro('Escreva do que você quer se lembrar.');
    if (await p.salvarLembrete({ ...l, titulo: l.titulo.trim(), atualizadoEm: agora() }, novo ? 'Lembrete criado.' : 'Suas alterações foram salvas.')) aoFechar();
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={novo ? 'Criar lembrete' : 'Editar lembrete'}
      acoes={
        <>
          <Botao variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao icone={Save} onClick={() => void salvar()}>
            Salvar lembrete
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo rotulo="Lembrar de" obrigatorio value={l.titulo} maxLength={100} erro={erro ?? undefined} onChange={(e) => (setL({ ...l, titulo: e.target.value }), setErro(null))} />
        <Seletor rotulo="Tipo" value={l.tipo} opcoes={TIPOS_LEMBRETE} onChange={(e) => setL({ ...l, tipo: e.target.value as TipoLembrete })} />
        <div className="grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
          <Campo rotulo={l.recorrencia === 'nenhuma' ? 'Dia' : 'A partir de'} type="date" value={l.data} onChange={(e) => setL({ ...l, data: e.target.value || l.data })} />
          <Campo rotulo="Horário" type="time" value={l.horario} onChange={(e) => setL({ ...l, horario: e.target.value || l.horario })} />
        </div>
        <Seletor rotulo="Repetir" value={l.recorrencia} opcoes={[{ valor: 'nenhuma', texto: 'Não repetir' }, { valor: 'diaria', texto: 'Todos os dias' }, { valor: 'semanal', texto: 'Toda semana, no mesmo dia' }]} onChange={(e) => setL({ ...l, recorrencia: e.target.value as Lembrete['recorrencia'] })} />
      </div>
    </Dialogo>
  );
}

/* ---------------- A47 Histórico ---------------- */

const TIPO_ATIVIDADE = { tarefa: 'Tarefa realizada', habito: 'Hábito registrado', meta: 'Meta concluída', etapa_meta: 'Etapa de meta concluída' } as const;

export function HistoricoPlanner() {
  const p = usePlanner();
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={History} titulo="Histórico de atividades" descricao="O que você já realizou, dia a dia." antes={voltarPlanner} />
      <ComPlanner p={p}>
        {(d) => {
          const lista = historicoAtividades(d);
          if (lista.length === 0) return <EstadoVazio icone={History} titulo="Nada por aqui ainda" descricao="Quando você marcar tarefas, hábitos ou etapas de metas, eles aparecem aqui." />;
          const porDia = new Map<string, typeof lista>();
          for (const a of lista) porDia.set(a.data, [...(porDia.get(a.data) ?? []), a]);
          return (
            <div className="flex flex-col gap-6">
              {[...porDia.entries()].map(([data, itens]) => (
                <section key={data} aria-labelledby={`hist-${data}`}>
                  <h2 id={`hist-${data}`} className="mb-2 font-titulo text-titulo-destaque font-semibold first-letter:uppercase">
                    {extenso(data)}
                  </h2>
                  <ul className="flex flex-col gap-1">
                    {itens.map((a, i) => (
                      <li key={`${a.tipo}-${a.titulo}-${i}`} className="flex items-start gap-2">
                        <CheckCheck aria-hidden size={18} className="mt-1 shrink-0 text-destaque" />
                        <span>
                          {TIPO_ATIVIDADE[a.tipo]}: <TextoPrivado curto>{a.titulo}</TextoPrivado>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          );
        }}
      </ComPlanner>
    </div>
  );
}

/* ---------------- Modelos ---------------- */

export function Modelos() {
  const p = usePlanner();
  const navegar = useNavigate();
  const modelos = useConsulta(() => listarModelos(), []);
  const hoje = dataCivil();
  const usar = async (m: ModeloPlanner) => {
    const origem = { jornadaId: null, etapaId: null, conteudoId: null, titulo: `Modelo: ${m.titulo}`, rota: `/app/planner/modelos#${m.id}` };
    if (m.tipo === 'reflexao') return void navegar(`/app/diario/escrever?modelo=${m.id}`);
    if (m.tipo === 'habitos') return void navegar('/app/planner/habitos');
    if (m.tipo === 'metas') {
      const em = agora();
      const meta: Meta = { id: novoId(), titulo: m.titulo, descricao: m.descricao, categoria: m.categoriaMeta ?? 'Outras', inicio: hoje, prazo: null, acompanhamento: 'etapas', etapas: m.itens.map((titulo) => ({ id: novoId(), titulo, concluidaEm: null })), progressoManual: 0, status: 'ativa', origem, criadaEm: em, atualizadaEm: em, concluidaEm: null };
      if (await p.salvarMeta(meta, 'Meta criada a partir do modelo. Ajuste como quiser.')) void navegar(`/app/planner/metas/${meta.id}`);
      return;
    }
    const tarefas = m.itens.map((titulo, i) => novaTarefa(titulo, hoje, { ordem: 100 + i, origem }));
    if (await p.salvarTarefas(tarefas, `${tarefas.length} tarefas adicionadas ao seu dia.`)) void navegar('/app/planner');
  };
  const acao: Record<ModeloPlanner['tipo'], string> = { semana: 'Adicionar ao meu dia', mes: 'Adicionar ao meu dia', checklist: 'Adicionar ao meu dia', metas: 'Criar meta com este modelo', habitos: 'Ver sugestões de hábitos', reflexao: 'Usar no meu diário' };
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina icone={LayoutTemplate} titulo="Modelos de planejamento" descricao="Sugestões para usar se quiser. Ao usar, você ganha uma cópia sua, que pode mudar à vontade." antes={voltarPlanner} />
      {modelos.situacao === 'carregando' && !modelos.dados ? (
        <EsqueletoLista rotulo="Carregando modelos" />
      ) : modelos.situacao === 'erro' ? (
        <EstadoErro titulo="Não conseguimos abrir os modelos agora" aoTentarNovamente={modelos.recarregar} />
      ) : (
        <ul className="flex flex-col gap-4">
          {(modelos.dados ?? []).map((m) => (
            <li key={m.id} id={m.id} className="scroll-mt-24">
              <article aria-labelledby={`modelo-${m.id}`} className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4">
                <h2 id={`modelo-${m.id}`} className="text-titulo-item font-semibold">
                  {m.titulo}
                </h2>
                <p className="text-texto-secundario">{m.descricao}</p>
                <ul className="flex list-disc flex-col gap-1 pl-6">
                  {m.itens.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3">
                  <Botao variante="secundario" tamanho="compacto" icone={Plus} onClick={() => void usar(m)}>
                    {acao[m.tipo]}
                  </Botao>
                  <BotaoFavorito conteudoId={m.id} titulo={m.titulo} tipo="modelo" />
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
      <p className="text-apoio text-texto-secundario">Exemplos preparados pela equipe do aplicativo para demonstração.</p>
    </div>
  );
}
