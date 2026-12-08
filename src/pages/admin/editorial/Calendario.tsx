/**
 * B28 · Calendário editorial (PROMPT 10, seção 16). Programações, Evangelhos, perguntas e áudios
 * do dia, por dia, semana, mês ou lista, no fuso America/Recife. Mostra conflitos, datas sem
 * programação e períodos sazonais. Cada evento abre o próprio cadastro.
 */
import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { LINK, useBaseEditorial } from '@/features/editorial/comum';
import { mensagemDeErro } from '@/types/erros';
import { diaSemanaCurto, diaSemanaLongo, diasDaSemana, gradeDoMes, mesDe, nomeDoMes, primeiroDia, somarDias, somarMeses } from '@/utils/datas';
import { AREAS_APP, ORDEM_AREAS, ROTULO_EVENTO, ROTULO_STATUS, TOM_STATUS, datasSemProgramacao, ehDataCivil, eventosDoCalendario, sazonalidades, type EventoCalendario, type TipoEvento } from '@/utils/editorial';
import { dataCivil } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';

type Vista = 'dia' | 'semana' | 'mes' | 'lista';
const VISTAS: Array<{ valor: Vista; texto: string }> = [
  { valor: 'dia', texto: 'Dia' },
  { valor: 'semana', texto: 'Semana' },
  { valor: 'mes', texto: 'Mês' },
  { valor: 'lista', texto: 'Lista' },
];
const DIAS_LISTA = 30;
const POR_CELULA = 3;

function intervalo(vista: Vista, data: string): { de: string; ate: string; titulo: string } {
  if (vista === 'dia') return { de: data, ate: data, titulo: `${diaSemanaLongo(data)}, ${formatarDataCivil(data)}` };
  if (vista === 'semana') {
    const dias = diasDaSemana(data);
    return { de: dias[0] ?? data, ate: dias[6] ?? data, titulo: `Semana de ${formatarDataCivil(dias[0] ?? data)} a ${formatarDataCivil(dias[6] ?? data)}` };
  }
  if (vista === 'mes') {
    const m = mesDe(data);
    return { de: primeiroDia(m), ate: somarDias(primeiroDia(somarMeses(m, 1)), -1), titulo: nomeDoMes(m) };
  }
  return { de: data, ate: somarDias(data, DIAS_LISTA - 1), titulo: `De ${formatarDataCivil(data)} a ${formatarDataCivil(somarDias(data, DIAS_LISTA - 1))}` };
}

function avancar(vista: Vista, data: string, n: -1 | 1): string {
  if (vista === 'dia') return somarDias(data, n);
  if (vista === 'semana') return somarDias(data, 7 * n);
  if (vista === 'mes') return primeiroDia(somarMeses(mesDe(data), n));
  return somarDias(data, DIAS_LISTA * n);
}

function Evento({ e }: { e: EventoCalendario }) {
  return (
    <span className="flex flex-col gap-1">
      <Link to={e.destino} className={`${LINK} wrap-anywhere`}>
        {e.hora ? `${e.hora} · ` : ''}
        {e.titulo}
      </Link>
      <span className="flex flex-wrap items-center gap-2 text-admin-legenda text-texto-secundario">
        {ROTULO_EVENTO[e.tipo]}, {AREAS_APP[e.area].nome}
        {e.status && (
          <SeloStatus tom={TOM_STATUS[e.status]} tamanho="admin">
            {ROTULO_STATUS[e.status]}
          </SeloStatus>
        )}
      </span>
      {e.conflito && (
        <span className="text-admin-legenda font-semibold text-erro">
          Conflito: {e.conflito}
        </span>
      )}
    </span>
  );
}

export function CalendarioEditorial() {
  const consulta = useBaseEditorial();
  const [parametros, setParametros] = useSearchParams();
  const base = consulta.dados;
  const hoje = dataCivil();
  const vista = (VISTAS.some((v) => v.valor === parametros.get('vista')) ? parametros.get('vista') : 'mes') as Vista;
  const pedida = parametros.get('data');
  const data = pedida && ehDataCivil(pedida) ? pedida : hoje;
  const area = parametros.get('area') ?? '';
  const tipo = parametros.get('tipo') ?? '';
  const status = parametros.get('status') ?? '';
  const soConflitos = parametros.get('conflitos') === '1';
  const lacunas = parametros.get('lacunas') === '1';
  const { de, ate, titulo } = intervalo(vista, data);

  const definir = (mudancas: Record<string, string>) => {
    const p = new URLSearchParams(parametros);
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    setParametros(p, { replace: true });
  };

  const eventos = useMemo(() => (base ? eventosDoCalendario(base, de, ate) : []).filter((e) => (!area || e.area === area) && (!tipo || e.tipo === tipo) && (!status || e.status === status) && (!soConflitos || !!e.conflito)), [base, de, ate, area, tipo, status, soConflitos]);
  const porDia = useMemo(() => {
    const m = new Map<string, EventoCalendario[]>();
    for (const e of eventos) m.set(e.data, [...(m.get(e.data) ?? []), e]);
    return m;
  }, [eventos]);
  const vazias = useMemo(() => new Set(base ? datasSemProgramacao(base, de < hoje ? hoje : de, Math.max(0, Math.round((Date.parse(ate) - Date.parse(de < hoje ? hoje : de)) / 86400000) + 1)) : []), [base, de, ate, hoje]);
  const periodos = base ? sazonalidades(base, de, ate) : [];
  const conflitos = eventos.filter((e) => e.conflito).length;

  const lacunaDe = (d: string) => {
    if (!base || !vazias.has(d)) return null;
    const faltas = [!base.evangelhos.some((e) => e.data === d) && 'Evangelho', !base.programacaoPerguntas.some((p) => p.data === d) && 'pergunta programada'].filter(Boolean);
    return `Sem ${faltas.join(' e sem ')}`;
  };
  const Lacuna = ({ d }: { d: string }) => {
    const texto = lacunaDe(d);
    if (!texto) return null;
    return (
      <span className="flex flex-wrap gap-2 text-admin-legenda text-texto-secundario">
        {texto}.{' '}
        {!base?.evangelhos.some((e) => e.data === d) && (
          <Link to={`/admin/evangelho?data=${d}`} className={LINK}>
            Cadastrar Evangelho
          </Link>
        )}
        {!base?.programacaoPerguntas.some((p) => p.data === d) && (
          <Link to={`/admin/diario/perguntas?programar=${d}`} className={LINK}>
            Programar pergunta
          </Link>
        )}
      </span>
    );
  };

  const dias = vista === 'dia' ? [data] : vista === 'semana' ? diasDaSemana(data) : Array.from({ length: DIAS_LISTA }, (_, i) => somarDias(data, i));
  const mostrarDia = (d: string) => vista !== 'lista' || porDia.has(d) || (lacunas && vazias.has(d));

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Calendário editorial" descricao="Publicações programadas, Evangelhos, perguntas e áudios do dia. Horários em Recife." />
      {consulta.situacao === 'erro' && !base ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o calendário" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Forma de exibição">
            {VISTAS.map((v) => (
              <Botao key={v.valor} tamanho="adminPequeno" variante={v.valor === vista ? 'primario' : 'secundario'} aria-pressed={v.valor === vista} onClick={() => definir({ vista: v.valor })}>
                {v.texto}
              </Botao>
            ))}
          </div>
          <div className="grid gap-3 tablet:grid-cols-3">
            <Seletor tamanho="admin" rotulo="Área do aplicativo" value={area} onChange={(e) => definir({ area: e.target.value })} opcaoVazia="Todas" opcoes={ORDEM_AREAS.map((a) => ({ valor: a, texto: AREAS_APP[a].nome }))} />
            <Seletor tamanho="admin" rotulo="Tipo" value={tipo} onChange={(e) => definir({ tipo: e.target.value })} opcaoVazia="Todos" opcoes={(Object.keys(ROTULO_EVENTO) as TipoEvento[]).map((t) => ({ valor: t, texto: ROTULO_EVENTO[t] }))} />
            <Seletor tamanho="admin" rotulo="Situação" value={status} onChange={(e) => definir({ status: e.target.value })} opcaoVazia="Todas" opcoes={Object.entries(ROTULO_STATUS).map(([valor, texto]) => ({ valor, texto }))} />
          </div>
          <div className="flex flex-wrap gap-6">
            <CaixaSelecao tamanho="admin" rotulo="Só conflitos" checked={soConflitos} onChange={(e) => definir({ conflitos: e.target.checked ? '1' : '' })} />
            <CaixaSelecao tamanho="admin" rotulo="Mostrar datas sem programação" checked={lacunas} onChange={(e) => definir({ lacunas: e.target.checked ? '1' : '' })} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-admin-subtitulo font-semibold first-letter:uppercase">{titulo}</h2>
            <div className="flex flex-wrap gap-2">
              <Botao tamanho="adminPequeno" variante="secundario" icone={ChevronLeft} onClick={() => definir({ data: avancar(vista, data, -1) })}>
                Anterior
              </Botao>
              <Botao tamanho="adminPequeno" variante="secundario" onClick={() => definir({ data: '' })} disabled={data === hoje}>
                Hoje
              </Botao>
              <Botao tamanho="adminPequeno" variante="secundario" icone={ChevronRight} onClick={() => definir({ data: avancar(vista, data, 1) })}>
                Próximo
              </Botao>
            </div>
          </div>
          <p className="text-admin-corpo" role="status">
            {eventos.length} {eventos.length === 1 ? 'evento' : 'eventos'}
            {conflitos > 0 && `, ${conflitos} com conflito`}
            {lacunas && `, ${[...vazias].filter((d) => d >= de && d <= ate).length} datas sem programação completa`}
          </p>
          {conflitos > 0 && (
            <Alerta tom="erro" titulo={`${conflitos} ${conflitos === 1 ? 'programação não se sustenta' : 'programações não se sustentam'}`}>
              Abra cada evento marcado para corrigir: item fora do ar na data, mais de um item no mesmo dia ou conteúdo que não existe mais.
            </Alerta>
          )}
          {periodos.length > 0 && (
            <section aria-labelledby="sazonais" className="flex flex-col gap-2">
              <CabecalhoSecao variante="admin" id="sazonais" titulo="Períodos neste intervalo" />
              <ul className="flex flex-wrap gap-2">
                {periodos.map((s) => (
                  <li key={`${s.nome}-${s.inicio}`} className="rounded-medio border border-borda px-3 py-2 text-admin-corpo">
                    {s.nome}: {formatarDataCivil(s.inicio)} a {formatarDataCivil(s.fim)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {vista === 'mes' ? (
            // Região rolável precisa de foco para ser rolada pelo teclado (WCAG 2.1.1), como na Tabela.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            <div role="region" aria-label={`Calendário de ${titulo}`} tabIndex={0} className="overflow-x-auto rounded-medio foco-visivel">
            <table className="w-full min-w-xl table-fixed border-collapse text-admin-corpo">
              <caption className="sr-only">Calendário de {titulo}</caption>
              <thead>
                <tr>
                  {diasDaSemana(primeiroDia(mesDe(data))).map((d) => (
                    <th key={d} scope="col" className="border border-borda bg-fundo-secundario p-2 text-left font-semibold">
                      {diaSemanaCurto(d)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {gradeDoMes(mesDe(data)).map((semana, i) => (
                  <tr key={i}>
                    {semana.map((d, k) =>
                      d ? (
                        <td key={d} className={`h-28 border p-2 align-top ${d === hoje ? 'border-destaque' : 'border-borda'}`}>
                          <button type="button" onClick={() => definir({ vista: 'dia', data: d })} className="foco-visivel rounded-pequeno font-semibold underline underline-offset-4 toque-minimo" aria-label={`Abrir ${formatarDataCivil(d)}, ${(porDia.get(d) ?? []).length} eventos`}>
                            {Number(d.slice(8))}
                          </button>
                          <ul className="mt-1 flex flex-col gap-1 text-admin-legenda">
                            {(porDia.get(d) ?? []).slice(0, POR_CELULA).map((e) => (
                              <li key={e.id} className={e.conflito ? 'font-semibold text-erro' : ''}>
                                <Link to={e.destino} className="foco-visivel line-clamp-2 rounded-pequeno underline underline-offset-2 wrap-anywhere">
                                  {e.conflito ? 'Conflito: ' : ''}
                                  {ROTULO_EVENTO[e.tipo]}: {e.titulo}
                                </Link>
                              </li>
                            ))}
                            {(porDia.get(d) ?? []).length > POR_CELULA && <li>e mais {(porDia.get(d) ?? []).length - POR_CELULA}</li>}
                            {lacunas && lacunaDe(d) && <li className="text-texto-secundario">{lacunaDe(d)}</li>}
                          </ul>
                        </td>
                      ) : (
                        <td key={`v${k}`} className="border border-borda bg-fundo-secundario" />
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          ) : (
            <ol className="flex flex-col gap-3">
              {dias.filter(mostrarDia).map((d) => (
                <li key={d} className={`flex flex-col gap-2 rounded-medio border p-3 ${d === hoje ? 'border-destaque' : 'border-borda'}`}>
                  <h3 className="font-semibold first-letter:uppercase">
                    {diaSemanaLongo(d)}, {formatarDataCivil(d)}
                  </h3>
                  {(porDia.get(d) ?? []).length > 0 ? (
                    <ul className="flex flex-col gap-3">
                      {(porDia.get(d) ?? []).map((e) => (
                        <li key={e.id}>
                          <Evento e={e} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-admin-corpo text-texto-secundario">Nenhum evento com esses filtros.</p>
                  )}
                  {lacunas && <Lacuna d={d} />}
                </li>
              ))}
              {dias.filter(mostrarDia).length === 0 && <li className="text-admin-corpo text-texto-secundario">Nenhum evento neste intervalo com esses filtros.</li>}
            </ol>
          )}
          <p className="text-admin-legenda text-texto-secundario">O calendário mostra a programação editorial. O que cada pessoa recebe depende do plano e do histórico dela, sem repetição.</p>
        </div>
      )}
    </>
  );
}
