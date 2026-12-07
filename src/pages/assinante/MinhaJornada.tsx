/**
 * A62 Minha Jornada 365, Meu progresso e Meu histórico (PROMPT 08, seções 8 a 11).
 * Informação descritiva, calculada dos registros da própria pessoa: sem notas, sem ranking,
 * sem pontuação de evolução e sem cobrança por dias sem uso.
 */
import { ChevronRight, Footprints, History, TrendingUp } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { rotaDaEtapa, rotaDaJornada } from '@/features/conteudos/jornadas';
import { PRATICA, TIPO_MIDIA, VOCABULARIO } from '@/features/conteudos/rotulos';
import { ContinuarDeOndeParei } from '@/features/explorar/Continuidade';
import { IndicadorApp, ListaDados } from '@/features/perfil/Blocos';
import { useRegistrosAtividade } from '@/features/perfil/useRegistrosAtividade';
import { useConsulta } from '@/hooks/useConsulta';
import { resumoJornada } from '@/services/jornadas';
import { ehIndicador, fracaoDoConteudo, INDICADORES, inicioDoPeriodo, noPeriodo, PERIODOS, resumirJornada, tempoDeParticipacao, type Periodo, type RegistroAtividade } from '@/services/jornada365';
import { planner } from '@/services/planner';
import type { Conteudo, Jornada, TipoJornada, TipoMidia } from '@/types';
import { dataCivil, formatarData, formatarDataHora, formatarMesAno, formatarPercentual } from '@/utils/formatacao';

const voltarPerfil = <BotaoVoltar destinoPadrao="/app/perfil" />;
const ehPeriodo = (v: string | null): v is Periodo => PERIODOS.some((p) => p.valor === v);
const textoPeriodo = (p: Periodo) => PERIODOS.find((x) => x.valor === p)?.texto ?? '';

function usePeriodo(padrao: Periodo = 'tudo') {
  const [parametros, setParametros] = useSearchParams();
  const valor = parametros.get('periodo');
  const periodo: Periodo = ehPeriodo(valor) ? valor : padrao;
  const mudar = (novo: Periodo) => {
    const p = new URLSearchParams(parametros);
    p.set('periodo', novo);
    setParametros(p, { replace: true });
  };
  return { periodo, mudar, parametros, setParametros };
}

function SeletorPeriodo({ periodo, aoMudar }: { periodo: Periodo; aoMudar: (p: Periodo) => void }) {
  return <Seletor rotulo="Período" opcoes={PERIODOS} value={periodo} onChange={(e) => ehPeriodo(e.target.value) && aoMudar(e.target.value)} />;
}

/** A62 Minha Jornada 365. */
export function MinhaJornada() {
  const { sessao, titularId } = useSessao();
  const { periodo, mudar } = usePeriodo();
  const { registros, carregando, erro, recarregar } = useRegistrosAtividade();
  const habitos = useConsulta(async () => (titularId ? planner.habitos.listar(titularId) : []), [titularId]);
  if (!sessao) return null;
  const ingresso = sessao.assinante?.dataIngresso ?? sessao.usuario.criadoEm;
  const resumo = resumirJornada(registros, periodo);
  const habitosAtivos = (habitos.dados ?? []).filter((h) => h.status === 'ativo').length;
  const sufixo = `periodo=${periodo}`;

  return (
    <>
      <CabecalhoPagina antes={voltarPerfil} icone={Footprints} titulo="Minha Jornada 365" descricao="O que você ouviu, leu e praticou, contado a partir dos seus registros." />
      <ListaDados
        rotulo="Sua participação"
        itens={[
          { rotulo: 'Membro desde', valor: formatarMesAno(ingresso) },
          { rotulo: 'Tempo no 365', valor: tempoDeParticipacao(ingresso) },
        ]}
      />
      <p className="mt-2 text-apoio text-texto-secundario">Tempo no 365 conta desde o seu cadastro. Os dias com atividade contam só os dias em que algo foi registrado.</p>

      <section aria-labelledby="titulo-atividades" className="mt-8 flex flex-col gap-4">
        <CabecalhoSecao id="titulo-atividades" titulo="Suas atividades" descricao="Cada número abre a lista do que foi contado." />
        <div className="max-w-sm">
          <SeletorPeriodo periodo={periodo} aoMudar={mudar} />
        </div>
        {erro ? (
          <EstadoErro titulo="Não conseguimos montar sua jornada agora" aoTentarNovamente={recarregar} />
        ) : carregando ? (
          <EsqueletoLista linhas={4} rotulo="Carregando sua jornada" />
        ) : (
          <div className="grid grid-cols-1 gap-3 celular:grid-cols-2 tablet:grid-cols-3 texto-ampliado:celular:grid-cols-1">
            <IndicadorApp rotulo="Dias com atividade" valor={resumo.diasComAtividade} para={`/app/perfil/historico?${sufixo}`} />
            {INDICADORES.map((i) => (
              <IndicadorApp key={i.id} rotulo={i.rotulo} valor={resumo.contagens[i.id]} para={`/app/perfil/historico?indicador=${i.id}&${sufixo}`} />
            ))}
            <IndicadorApp rotulo="Hábitos acompanhados no planner" valor={habitosAtivos} para="/app/planner/habitos" />
          </div>
        )}
        <p className="text-apoio text-texto-secundario">
          {textoPeriodo(periodo)}. Um conteúdo aberto várias vezes conta uma vez. Seu diário não entra nesta conta: ele é só seu e fica em Meu Diário.
        </p>
      </section>

      <div className="mt-8 flex flex-col gap-3">
        <BotaoLink to="/app/perfil/progresso" variante="secundario" icone={TrendingUp} larguraTotal>
          Ver meu progresso
        </BotaoLink>
        <BotaoLink to="/app/perfil/historico" variante="secundario" icone={History} larguraTotal>
          Ver meu histórico
        </BotaoLink>
      </div>
    </>
  );
}

function destinoDoRegistro(r: RegistroAtividade, jornadas: Jornada[]): string | null {
  if (r.pratica) return PRATICA[r.pratica].rota;
  const j = r.jornadaId ? jornadas.find((x) => x.id === r.jornadaId) : undefined;
  if (j && r.etapaId) {
    const e = j.etapas.find((x) => x.id === r.etapaId);
    return e ? rotaDaEtapa(j, e) : rotaDaJornada(j);
  }
  if (j) return rotaDaJornada(j);
  if (r.conteudoId) return r.tipoMidia === 'audio' ? `/app/ouvir/${r.conteudoId}` : r.tipoMidia === 'texto' || r.tipoMidia === 'pdf' ? `/app/conteudo/${r.conteudoId}/ler` : `/app/conteudo/${r.conteudoId}`;
  return null;
}

function descreverRegistro(r: RegistroAtividade): { tipo: string; acao: string } {
  const tipoJornada = r.tipoJornada ? VOCABULARIO[r.tipoJornada] : null;
  switch (r.categoria) {
    case 'conteudo_acessado':
      return { tipo: r.tipoMidia ? TIPO_MIDIA[r.tipoMidia] : 'Conteúdo', acao: 'Último acesso' };
    case 'conteudo_concluido':
      return { tipo: r.tipoMidia ? TIPO_MIDIA[r.tipoMidia] : 'Conteúdo', acao: r.tipoMidia === 'audio' ? 'Ouvido até o fim' : r.tipoMidia === 'video' ? 'Assistido até o fim' : 'Concluído' };
    case 'pratica':
      return { tipo: 'Prática espiritual', acao: r.pratica ? `${PRATICA[r.pratica].titulo} registrada` : 'Prática registrada' };
    case 'etapa_concluida':
      return { tipo: tipoJornada?.tipo ?? 'Coleção', acao: tipoJornada?.concluida ?? 'Etapa concluída' };
    case 'jornada_iniciada':
      return { tipo: tipoJornada?.tipo ?? 'Coleção', acao: 'Início' };
    case 'jornada_concluida':
      return { tipo: tipoJornada?.tipo ?? 'Coleção', acao: 'Conclusão' };
  }
}

/** A62 Meu histórico: lista cronológica com filtros simples. Sem logs técnicos. */
export function MeuHistorico() {
  const { periodo, mudar, parametros, setParametros } = usePeriodo();
  const filtro = parametros.get('indicador');
  const indicador = ehIndicador(filtro) ? INDICADORES.find((i) => i.id === filtro) : undefined;
  const { registros, jornadas, carregando, erro, recarregar } = useRegistrosAtividade();
  const inicio = inicioDoPeriodo(periodo);
  const lista = registros.filter((r) => noPeriodo(r, inicio)).filter((r) => !indicador || indicador.filtro(r));
  const mudarTipo = (valor: string) => {
    const p = new URLSearchParams(parametros);
    if (valor) p.set('indicador', valor);
    else p.delete('indicador');
    setParametros(p, { replace: true });
  };

  return (
    <>
      <CabecalhoPagina antes={voltarPerfil} icone={History} titulo="Meu histórico" descricao="O que você ouviu, leu, praticou e concluiu, do mais recente para o mais antigo." />
      <div className="mb-6 grid grid-cols-1 gap-3 celular:grid-cols-2 texto-ampliado:celular:grid-cols-1">
        <SeletorPeriodo periodo={periodo} aoMudar={mudar} />
        <Seletor rotulo="Mostrar" opcaoVazia="Todas as atividades" opcoes={INDICADORES.map((i) => ({ valor: i.id, texto: i.rotulo }))} value={indicador?.id ?? ''} onChange={(e) => mudarTipo(e.target.value)} />
      </div>
      {erro ? (
        <EstadoErro titulo="Não conseguimos abrir seu histórico agora" aoTentarNovamente={recarregar} />
      ) : carregando ? (
        <EsqueletoLista linhas={4} rotulo="Carregando seu histórico" />
      ) : lista.length === 0 ? (
        <EstadoVazio icone={History} titulo="Nada registrado neste período" descricao="Quando você ouvir, ler ou concluir algo, aparece aqui." />
      ) : (
        <>
          <p className="mb-3 text-apoio text-texto-secundario" aria-live="polite">
            {lista.length === 1 ? '1 registro' : `${lista.length} registros`}
          </p>
          <ul className="flex flex-col gap-3" aria-label="Registros do histórico">
            {lista.map((r) => {
              const { tipo, acao } = descreverRegistro(r);
              const para = destinoDoRegistro(r, jornadas);
              const corpo = (
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 wrap-break-word">
                  <span className="text-legenda font-semibold text-destaque">{tipo}</span>
                  <span className="text-titulo-item font-semibold">{r.titulo || tipo}</span>
                  {r.contexto && <span className="text-apoio text-texto-secundario">Em: {r.contexto}</span>}
                  <span className="text-apoio text-texto-secundario">
                    {acao} em {formatarDataHora(r.em)}
                  </span>
                </span>
              );
              return (
                <li key={r.chave}>
                  {para ? (
                    <Link to={para} className="flex items-center gap-3 rounded-grande border border-borda bg-card p-4 foco-visivel hover:bg-card-selecionado">
                      {corpo}
                      <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
                    </Link>
                  ) : (
                    <div className="flex rounded-grande border border-borda bg-card p-4">{corpo}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

const GRUPOS: Array<{ titulo: string; tipos: TipoJornada[]; explorar: string }> = [
  { titulo: 'Séries e cursos', tipos: ['serie', 'curso'], explorar: '/app/escola' },
  { titulo: 'Treinamentos', tipos: ['treinamento'], explorar: '/app/mente' },
  { titulo: 'Travessias', tipos: ['travessia'], explorar: '/app/travessias' },
  { titulo: 'Retiros', tipos: ['retiro'], explorar: '/app/espiritualidade/retiros' },
];

const FILTROS_MIDIA: Array<{ valor: TipoMidia; texto: string }> = [
  { valor: 'audio', texto: 'Áudios' },
  { valor: 'video', texto: 'Vídeos' },
  { valor: 'texto', texto: 'Leituras' },
  { valor: 'pdf', texto: 'E-books e PDFs' },
  { valor: 'exercicio', texto: 'Ferramentas práticas' },
];

/** A62 Meu progresso: não iniciado, em andamento e concluído, com percentual só quando há base. */
export function MeuProgresso() {
  const { planoAcesso } = useSessao();
  const { progresso, participacoes } = useBibliotecaPessoal();
  const { jornadas, conteudos, carregando, erro, recarregar } = useRegistrosAtividade();
  const [parametros, setParametros] = useSearchParams();
  const tipo = parametros.get('tipo') ?? '';
  const contexto = { hoje: dataCivil(), planoId: planoAcesso };
  const itens = conteudos
    .flatMap((c) => {
      const p = progresso.get(c.id);
      return p && (!tipo || c.tipoMidia === tipo) ? [{ c, p }] : [];
    })
    .sort((a, b) => b.p.atualizadoEm.localeCompare(a.p.atualizadoEm));
  const emAndamento = itens.filter((i) => !i.p.concluidoEm);
  const concluidos = itens.filter((i) => i.p.concluidoEm);

  return (
    <>
      <CabecalhoPagina antes={voltarPerfil} icone={TrendingUp} titulo="Meu progresso" descricao="O que você começou, o que está em andamento e o que já concluiu." />
      <div id="continuar" className="mb-8">
        <ContinuarDeOndeParei titulo="Continuar de onde parei" id="titulo-continuar-perfil" />
      </div>
      {erro ? (
        <EstadoErro titulo="Não conseguimos abrir seu progresso agora" aoTentarNovamente={recarregar} />
      ) : carregando ? (
        <EsqueletoLista linhas={4} rotulo="Carregando seu progresso" />
      ) : (
        <div className="flex flex-col gap-10">
          {GRUPOS.map((g) => {
            const doGrupo = jornadas.filter((j) => g.tipos.includes(j.tipo));
            const iniciadas = doGrupo.filter((j) => participacoes.has(j.id));
            const naoIniciadas = doGrupo.length - iniciadas.length;
            const id = `progresso-${g.tipos[0] ?? ''}`;
            return (
              <section key={g.titulo} aria-labelledby={id} className="flex flex-col gap-3">
                <CabecalhoSecao id={id} titulo={g.titulo} />
                {iniciadas.length === 0 && <p className="text-texto-secundario">Você ainda não começou nenhuma.</p>}
                <ul className="flex flex-col gap-3">
                  {iniciadas.map((j) => {
                    const r = resumoJornada(j, participacoes.get(j.id), contexto);
                    const v = VOCABULARIO[j.tipo];
                    return (
                      <li key={j.id} className="flex flex-col gap-3 rounded-grande border border-borda bg-card p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="min-w-0 flex-1 basis-48 text-titulo-item font-semibold wrap-break-word">{j.titulo}</p>
                          <SeloStatus tom={r.concluida ? 'sucesso' : 'informacao'}>{r.concluida ? 'Concluída' : 'Em andamento'}</SeloStatus>
                        </div>
                        <IndicadorProgresso atual={r.feitas} total={r.total} rotulo={`${v.etapas.charAt(0).toUpperCase()}${v.etapas.slice(1)} concluídas`} textoValor={`${r.feitas} de ${r.total} (${formatarPercentual(r.total ? r.feitas / r.total : 0)})`} />
                        <BotaoLink to={r.proxima && !r.concluida ? rotaDaEtapa(j, r.proxima.etapa) : rotaDaJornada(j)} variante="secundario" tamanho="compacto">
                          {r.concluida ? 'Rever' : v.continuar}
                        </BotaoLink>
                      </li>
                    );
                  })}
                </ul>
                {naoIniciadas > 0 && (
                  <Link to={g.explorar} className="inline-flex items-center gap-1 self-start rounded-medio font-semibold text-link foco-visivel toque-minimo">
                    {naoIniciadas === 1 ? '1 ainda não começada' : `${naoIniciadas} ainda não começadas`}: conhecer <ChevronRight aria-hidden size={18} />
                  </Link>
                )}
              </section>
            );
          })}

          <section aria-labelledby="progresso-conteudos" className="flex flex-col gap-4">
            <CabecalhoSecao id="progresso-conteudos" titulo="Conteúdos" />
            <div className="max-w-sm">
              <Seletor
                rotulo="Tipo de conteúdo"
                opcaoVazia="Todos os tipos"
                opcoes={FILTROS_MIDIA}
                value={tipo}
                onChange={(e) => {
                  const p = new URLSearchParams(parametros);
                  if (e.target.value) p.set('tipo', e.target.value);
                  else p.delete('tipo');
                  setParametros(p, { replace: true });
                }}
              />
            </div>
            <ListaProgresso titulo="Em andamento" itens={emAndamento} vazio="Nada em andamento." />
            <ListaProgresso titulo="Concluídos" itens={concluidos} vazio="Nada concluído ainda." />
          </section>
        </div>
      )}
    </>
  );
}

function ListaProgresso({ titulo, itens, vazio }: { titulo: string; itens: Array<{ c: Conteudo; p: NonNullable<ReturnType<ReturnType<typeof useBibliotecaPessoal>['progresso']['get']>> }>; vazio: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-titulo-item font-semibold">
        {titulo} <span className="font-normal text-texto-secundario">({itens.length})</span>
      </h3>
      {itens.length === 0 ? (
        <p className="text-texto-secundario">{vazio}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {itens.map(({ c, p }) => {
            const fracao = fracaoDoConteudo(p, c);
            const leitura = c.tipoMidia === 'texto' || c.tipoMidia === 'pdf';
            const para = c.tipoMidia === 'audio' ? `/app/ouvir/${c.id}` : leitura ? `/app/conteudo/${c.id}/ler` : `/app/conteudo/${c.id}`;
            return (
              <li key={c.id}>
                <Link to={para} className="flex items-center gap-3 rounded-grande border border-borda bg-card p-4 foco-visivel hover:bg-card-selecionado">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5 wrap-break-word">
                    <span className="text-legenda font-semibold text-destaque">{TIPO_MIDIA[c.tipoMidia]}</span>
                    <span className="font-semibold">{c.titulo}</span>
                    <span className="text-apoio text-texto-secundario">
                      {p.concluidoEm ? `Concluído em ${formatarData(p.concluidoEm)}` : fracao !== null ? `${formatarPercentual(fracao)} feito` : 'Em andamento'}
                    </span>
                  </span>
                  <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
