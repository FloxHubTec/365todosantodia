/**
 * B29 Central de distribuição, B30 Simulador e B31 Histórico (PROMPT 11, seções 6 a 10).
 * Indicadores, cobertura e listas saem da mesma consulta (services/distribuicao). Nenhum dado
 * de diário, humor ou uso pessoal aparece aqui: só o que foi entregue e a quem.
 */
import { useState, type FormEvent } from 'react';
import { CalendarClock, Download, FlaskConical, History, Play } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo, Seletor } from '@/components/ui/Campo';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus, type TomStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { LINK } from '@/features/editorial/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import {
  COLUNAS_EXPORTACAO_DISTRIBUICAO,
  exportarDistribuicoes,
  listarDistribuicoes,
  MAXIMO_DIAS_PERIODO,
  obterCentralDistribuicao,
  opcoesDistribuicao,
  processarDistribuicaoDoDia,
  simularDistribuicao,
  type FaixaAcervo,
  type FiltroDistribuicao,
  type PedidoSimulacao,
  type ResultadoSimulacao,
  type SituacaoLinha,
} from '@/services/distribuicao';
import type { DataCivil, MotivoExclusao, RegraDistribuicao } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { somarDias } from '@/utils/datas';
import { ROTULO_MODO, ROTULO_MOTIVO, ROTULO_ORDEM, ROTULO_REGRA, ROTULO_SITUACAO_DISTRIBUICAO } from '@/utils/distribuicao';
import { dataCivil, formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const TOM_SITUACAO: Record<SituacaoLinha, TomStatus> = { realizada: 'sucesso', pendente: 'informacao', interrompida: 'atencao', sem_conteudo: 'erro' };
const ROTULO_FAIXA: Record<FaixaAcervo, string> = { sem: 'Sem inéditos', esgotando: 'Perto de esgotar', com: 'Com acervo' };
const TOM_FAIXA: Record<FaixaAcervo, TomStatus> = { sem: 'erro', esgotando: 'atencao', com: 'sucesso' };
const ehSituacao = (v: string | null): v is SituacaoLinha => !!v && v in ROTULO_SITUACAO_DISTRIBUICAO;
const ehRegra = (v: string | null): v is RegraDistribuicao => !!v && v in ROTULO_REGRA;
const ehFaixa = (v: string | null): v is FaixaAcervo => !!v && v in ROTULO_FAIXA;

/** Período na URL (de, ate). Sem período: os últimos 7 dias até hoje. */
function usePeriodo() {
  const [p, setP] = useSearchParams();
  const hoje = dataCivil();
  const de = DATA.test(p.get('de') ?? '') ? (p.get('de') as DataCivil) : somarDias(hoje, -6);
  const ate = DATA.test(p.get('ate') ?? '') ? (p.get('ate') as DataCivil) : hoje;
  const mudar = (novo: Record<string, string | null>) => {
    const q = new URLSearchParams(p);
    for (const [k, v] of Object.entries(novo)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    setP(q, { replace: true });
  };
  return { de, ate, parametros: p, mudar };
}

function CamposPeriodo({ de, ate, aoAplicar }: { de: DataCivil; ate: DataCivil; aoAplicar: (de: DataCivil, ate: DataCivil) => void }) {
  const [inicio, setInicio] = useState(de);
  const [fim, setFim] = useState(ate);
  const [erro, setErro] = useState<string | null>(null);
  const aplicar = (e: FormEvent) => {
    e.preventDefault();
    if (!DATA.test(inicio) || !DATA.test(fim) || inicio > fim) return setErro('A data inicial precisa vir antes da final.');
    if (somarDias(inicio, MAXIMO_DIAS_PERIODO - 1) < fim) return setErro(`Escolha até ${MAXIMO_DIAS_PERIODO} dias por vez.`);
    setErro(null);
    aoAplicar(inicio, fim);
  };
  return (
    <form onSubmit={aplicar} className="flex flex-wrap items-end gap-3" aria-label="Período">
      <Campo tamanho="admin" rotulo="De" type="date" value={inicio} max={fim || undefined} onChange={(e) => setInicio(e.target.value)} required />
      <Campo tamanho="admin" rotulo="Até" type="date" value={fim} min={inicio || undefined} onChange={(e) => setFim(e.target.value)} required erro={erro ?? undefined} />
      <Botao type="submit" tamanho="admin" variante="secundario">
        Aplicar período
      </Botao>
    </form>
  );
}

/* ---------- B29 Central de distribuição ---------- */

export function CentralDistribuicaoPagina() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const { de, ate, parametros, mudar } = usePeriodo();
  const consulta = useConsulta(() => obterCentralDistribuicao(operador, { de, ate }), [operador, de, ate]);
  const [processando, setProcessando] = useState(false);
  const faixa = parametros.get('acervo');
  const dados = consulta.dados;
  const periodo = `${formatarDataCivil(de)} a ${formatarDataCivil(ate)}`;

  const processar = async () => {
    setProcessando(true);
    try {
      const r = await processarDistribuicaoDoDia(operador);
      mostrar({ tom: 'sucesso', mensagem: `Dia processado: ${r.criadas} novas, ${r.semConteudo} sem conteúdo elegível, ${r.duplicidadesImpedidas} já existentes.` });
      consulta.recarregar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    } finally {
      setProcessando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Central de distribuição"
        descricao="O áudio do dia de cada pessoa: o que foi entregue, o que falta e quanto acervo inédito ainda existe."
        acoes={
          <div className="flex flex-wrap gap-3">
            <BotaoLink to="/admin/editorial/previa" tamanho="admin" variante="secundario" icone={FlaskConical}>
              Simular distribuição
            </BotaoLink>
            <BotaoLink to={`/admin/editorial/historico?${new URLSearchParams({ de, ate })}`} tamanho="admin" variante="secundario" icone={History}>
              Histórico de distribuição
            </BotaoLink>
          </div>
        }
      />
      <section aria-label="Filtros" className="mb-6 flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-4">
        <CamposPeriodo key={`${de}-${ate}`} de={de} ate={ate} aoAplicar={(a, b) => mudar({ de: a, ate: b })} />
        <p className="text-admin-legenda text-texto-secundario">Entregas seguem o período. Acervo, cobertura e reservas são a posição de hoje.</p>
      </section>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível abrir a central" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="titulo-indicadores">
            <CabecalhoSecao id="titulo-indicadores" titulo="Indicadores" />
            <ul className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3 desktop:grid-cols-4">
              {dados.indicadores.map((i) => (
                <li key={i.chave} className="flex">
                  <CartaoMetrica titulo={i.titulo} valor={i.valor} periodo={['disponiveis', 'reutilizaveis', 'ineditos'].includes(i.chave) ? `Hoje. ${i.descricao}` : `${periodo}. ${i.descricao}`} para={i.para} />
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="titulo-processamento" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-processamento" titulo="Processamento do dia" descricao="Na Fase 2, o servidor faz isso todo dia de madrugada. Aqui, a equipe pode rodar o dia de hoje para ver o resultado. Rodar de novo não cria um segundo áudio para ninguém." />
            {permitido('distribuicao', 'gerenciar') ? (
              <Botao tamanho="admin" icone={Play} carregando={processando} textoCarregando="Processando" onClick={() => void processar()} className="self-start">
                Processar o dia agora (demonstração)
              </Botao>
            ) : (
              <p className="text-admin-corpo text-texto-secundario">Sua função acompanha a distribuição, sem processar o dia.</p>
            )}
          </section>

          <Cobertura dados={dados} />

          <section aria-labelledby="titulo-acervo" id="acervo" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-acervo" titulo="Acervo inédito de cada pessoa" descricao={`Hoje, por pessoa com acesso. Perto de esgotar: menos de ${dados.configuracao.alertaDias} inéditos.`} />
            <Seletor
              tamanho="admin"
              rotulo="Mostrar"
              className="max-w-xs"
              opcoes={(Object.keys(ROTULO_FAIXA) as FaixaAcervo[]).map((f) => ({ valor: f, texto: ROTULO_FAIXA[f] }))}
              opcaoVazia="Todas as pessoas"
              value={ehFaixa(faixa) ? faixa : ''}
              onChange={(e) => mudar({ acervo: e.target.value || null })}
            />
            <Tabela
              legenda="Acervo inédito por pessoa"
              colunas={[
                { chave: 'pessoa', titulo: 'Assinante', cabecalhoLinha: true, render: (p) => <span className="flex flex-col"><span className="font-semibold">{p.nome}</span><span className="text-admin-legenda text-texto-secundario">{p.numero}</span></span> },
                { chave: 'plano', titulo: 'Plano', render: (p) => p.plano },
                { chave: 'ineditos', titulo: 'Inéditos', alinhamento: 'direita', render: (p) => formatarNumero(p.ineditos) },
                { chave: 'faixa', titulo: 'Situação', render: (p) => <SeloStatus tom={TOM_FAIXA[p.faixa]} tamanho="admin">{ROTULO_FAIXA[p.faixa]}</SeloStatus> },
                { chave: 'ultima', titulo: 'Último áudio', render: (p) => (p.ultimaDistribuicao ? formatarDataCivil(p.ultimaDistribuicao) : 'Nenhum') },
                { chave: 'acoes', titulo: 'Ações', render: (p) => <Link className={LINK} to={`/admin/editorial/previa?assinanteId=${p.assinanteId}`}>Simular amanhã</Link> },
              ]}
              itens={dados.cobertura.pessoas.filter((p) => !ehFaixa(faixa) || p.faixa === faixa)}
              chaveItem={(p) => p.assinanteId}
              vazio={<EstadoVazio titulo="Ninguém nesta situação" descricao="Mude o filtro para ver outras pessoas." />}
            />
          </section>

          <section aria-labelledby="titulo-revisao" id="revisao" className="flex flex-col gap-4">
            <CabecalhoSecao id="titulo-revisao" titulo="Para revisar" descricao="Trocar arquivo, capa ou texto nunca faz um conteúdo virar inédito. Se o material é outro, abra o conteúdo e use Cadastrar como conteúdo novo." />
            <div className="grid gap-4 notebook:grid-cols-2">
              <div className="rounded-grande border border-borda bg-card p-4">
                <h3 className="text-admin-subtitulo font-semibold">Mesmo arquivo em mais de um conteúdo</h3>
                <p className="text-admin-legenda text-texto-secundario">No acervo do áudio do dia. Na demonstração, vários áudios usam os mesmos arquivos de exemplo.</p>
                {dados.duplicacoes.length === 0 ? (
                  <p className="mt-2 text-admin-corpo text-texto-secundario">Nenhum arquivo repetido.</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-2 text-admin-corpo">
                    {dados.duplicacoes.map((d) => (
                      <li key={d.midiaId}>
                        {d.conteudos.map((c, i) => (
                          <span key={c.id}>
                            {i > 0 && ' e '}
                            <Link className={LINK} to={`/admin/conteudos/${c.id}`}>
                              {c.titulo}
                            </Link>
                          </span>
                        ))}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-grande border border-borda bg-card p-4">
                <h3 className="text-admin-subtitulo font-semibold">Arquivo trocado depois de entregue</h3>
                {dados.substituicoes.length === 0 ? (
                  <p className="mt-2 text-admin-corpo text-texto-secundario">Nenhuma troca depois de entregas.</p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-2 text-admin-corpo">
                    {dados.substituicoes.map((s) => (
                      <li key={s.id}>
                        <Link className={LINK} to={`/admin/conteudos/${s.id}`}>
                          {s.titulo}
                        </Link>
                        : {formatarNumero(s.entregasComVersaoAnterior)} {s.entregasComVersaoAnterior === 1 ? 'entrega' : 'entregas'} com o arquivo anterior. Quem recebeu não recebe de novo.
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby="titulo-execucoes" id="execucoes" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-execucoes" titulo="Processamentos recentes" />
            <Tabela
              legenda="Processamentos recentes"
              colunas={[
                { chave: 'data', titulo: 'Dia', cabecalhoLinha: true, render: (e) => formatarDataCivil(e.data) },
                { chave: 'quando', titulo: 'Rodado em', render: (e) => `${formatarDataHora(e.iniciadaEm)} por ${e.por}` },
                { chave: 'elegiveis', titulo: 'Com acesso', alinhamento: 'direita', render: (e) => formatarNumero(e.elegiveis) },
                { chave: 'criadas', titulo: 'Novas', alinhamento: 'direita', render: (e) => formatarNumero(e.criadas) },
                { chave: 'sem', titulo: 'Sem conteúdo', alinhamento: 'direita', render: (e) => formatarNumero(e.semConteudo) },
                { chave: 'dup', titulo: 'Duplicidades impedidas', alinhamento: 'direita', render: (e) => formatarNumero(e.duplicidadesImpedidas) },
                { chave: 'versao', titulo: 'Configuração', render: (e) => `Versão ${e.configuracaoVersao}` },
              ]}
              itens={dados.execucoes}
              chaveItem={(e) => e.id}
              vazio={<EstadoVazio titulo="Nenhum processamento rodado" descricao="Até aqui, cada áudio foi escolhido quando a pessoa abriu a tela Hoje." />}
            />
          </section>
        </div>
      )}
    </>
  );
}

function Cobertura({ dados }: { dados: NonNullable<Awaited<ReturnType<typeof obterCentralDistribuicao>>> }) {
  const c = dados.cobertura;
  const cfg = dados.configuracao;
  return (
    <section aria-labelledby="titulo-cobertura" id="cobertura" className="flex flex-col gap-4">
      <CabecalhoSecao id="titulo-cobertura" titulo="Cobertura editorial e necessidade de produção" descricao={`Posição de hoje. Configuração ${cfg.versao}: ${ROTULO_MODO[cfg.modo]}; reutilização ${ROTULO_ORDEM[cfg.ordem].toLowerCase()}.`} />
      <dl className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
        <div className="rounded-grande border border-borda bg-card p-4">
          <dt className="text-admin-legenda text-texto-secundario">Programação confirmada</dt>
          <dd className="text-admin-metrica font-semibold numeros-tabulares">{formatarNumero(c.diasConfirmados.length)}</dd>
          <dd className="text-admin-legenda text-texto-secundario">de {cfg.horizonteDias} dias com conteúdo definido pela equipe</dd>
        </div>
        <div className="rounded-grande border border-borda bg-card p-4">
          <dt className="text-admin-legenda text-texto-secundario">Dias sem programação</dt>
          <dd className="text-admin-metrica font-semibold numeros-tabulares">{formatarNumero(c.diasSemProgramacao.length)}</dd>
          <dd className="text-admin-legenda text-texto-secundario">Projeção: o motor escolhe do acervo inédito de cada pessoa</dd>
        </div>
        <div className="rounded-grande border border-borda bg-card p-4">
          <dt className="text-admin-legenda text-texto-secundario">Menor reserva de inéditos</dt>
          <dd className="text-admin-metrica font-semibold numeros-tabulares">{c.menorReserva === null ? 'Sem dados' : formatarNumero(c.menorReserva)}</dd>
          <dd className="text-admin-legenda text-texto-secundario">Mediana: {c.medianaIneditos === null ? 'sem dados' : formatarNumero(c.medianaIneditos)}</dd>
        </div>
        <div className="rounded-grande border border-borda bg-card p-4">
          <dt className="text-admin-legenda text-texto-secundario">Necessidade estimada</dt>
          <dd className="text-admin-metrica font-semibold numeros-tabulares">{formatarNumero(c.necessidadeEstimada)}</dd>
          <dd className="text-admin-legenda text-texto-secundario">áudios novos, liberados a todos os planos</dd>
        </div>
      </dl>
      <p className="text-admin-corpo text-texto-secundario max-w-prose">
        Como calculamos: cada pessoa tem o próprio histórico, então o mesmo acervo dura tempos diferentes para cada uma. A necessidade é o horizonte de {cfg.horizonteDias} dias menos a menor reserva de inéditos hoje. Não considera saídas, renovações nem conteúdos de data específica que ainda serão cadastrados.
      </p>
      {c.diasSemProgramacao.length > 0 && (
        <p className="text-admin-corpo">
          Próximos dias sem programação: {c.diasSemProgramacao.slice(0, 7).map(formatarDataCivil).join(', ')}
          {c.diasSemProgramacao.length > 7 ? ` e mais ${c.diasSemProgramacao.length - 7}` : ''}.{' '}
          <Link className={LINK} to="/admin/editorial/calendario">
            Abrir o calendário editorial
          </Link>
        </p>
      )}
      <Tabela
        legenda="Áudios elegíveis por categoria"
        colunas={[
          { chave: 'nome', titulo: 'Categoria', cabecalhoLinha: true, render: (k) => k.nome },
          { chave: 'disp', titulo: 'Elegíveis hoje', alinhamento: 'direita', render: (k) => formatarNumero(k.disponiveis) },
          { chave: 'reut', titulo: 'Reutilizáveis', alinhamento: 'direita', render: (k) => formatarNumero(k.reutilizaveis) },
          { chave: 'baixa', titulo: 'Disponibilidade', render: (k) => (k.baixa ? <SeloStatus tom="atencao" tamanho="admin">Baixa</SeloStatus> : <SeloStatus tom="sucesso" tamanho="admin">Adequada</SeloStatus>) },
        ]}
        itens={c.categorias}
        chaveItem={(k) => k.categoriaId}
        vazio={<EstadoVazio titulo="Nenhum áudio no acervo do áudio do dia" />}
      />
      <div>
        <h3 className="text-admin-subtitulo font-semibold">Ainda não entregues a ninguém</h3>
        {c.naoUtilizados.length === 0 ? (
          <p className="text-admin-corpo text-texto-secundario">Todos os áudios disponíveis já foram entregues a alguém.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-admin-corpo">
            {c.naoUtilizados.map((x) => (
              <li key={x.id}>
                <Link className={LINK} to={`/admin/conteudos/${x.id}`}>
                  {x.titulo}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ---------- B30 Simulador ---------- */

export function PreviaDistribuicao() {
  const operador = useOperador();
  const [parametros] = useSearchParams();
  const opcoes = useConsulta(() => opcoesDistribuicao(operador), [operador]);
  const [pedido, setPedido] = useState<PedidoSimulacao>(() => ({ data: somarDias(dataCivil(), 1), assinanteId: parametros.get('assinanteId') || null, planoId: null, categoriaId: null, conteudoId: null, segmentoId: null }));
  const [resultado, setResultado] = useState<ResultadoSimulacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [simulando, setSimulando] = useState(false);
  const mudar = (p: Partial<PedidoSimulacao>) => setPedido((a) => ({ ...a, ...p }));
  const o = opcoes.dados;

  const simular = async (e: FormEvent) => {
    e.preventDefault();
    setSimulando(true);
    setErro(null);
    try {
      setResultado(await simularDistribuicao(operador, pedido));
    } catch (x) {
      setErro(mensagemDeErro(x));
      setResultado(null);
    } finally {
      setSimulando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Simular distribuição" descricao="Veja o que o motor escolheria numa data, para uma pessoa, um plano ou um segmento. A simulação não entrega áudio, não registra nada e não envia aviso." antes={<BotaoLink to="/admin/editorial/central" tamanho="adminPequeno" variante="terciario">Voltar à central</BotaoLink>} />
      {opcoes.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível abrir o simulador" descricao={mensagemDeErro(opcoes.erro)} aoTentarNovamente={opcoes.recarregar} />
      ) : !o ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <form onSubmit={(e) => void simular(e)} className="flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-4" aria-label="O que simular">
            <div className="grid gap-3 tablet:grid-cols-2 notebook:grid-cols-3">
              <Campo tamanho="admin" rotulo="Data de referência" type="date" value={pedido.data} onChange={(e) => mudar({ data: e.target.value })} required />
              <Seletor tamanho="admin" rotulo="Segmento" opcoes={o.segmentos.map((s) => ({ valor: s.id, texto: s.nome }))} opcaoVazia="Nenhum: uma pessoa" value={pedido.segmentoId ?? ''} onChange={(e) => mudar({ segmentoId: e.target.value || null })} ajuda="Com segmento, simula cada pessoa dele." />
              <Seletor tamanho="admin" rotulo="Assinante" disabled={!!pedido.segmentoId} opcoes={o.pessoas.map((p) => ({ valor: p.id, texto: `${p.nome} (${p.numero})` }))} opcaoVazia="Pessoa nova, sem histórico" value={pedido.assinanteId ?? ''} onChange={(e) => mudar({ assinanteId: e.target.value || null })} />
              <Seletor tamanho="admin" rotulo="Plano" opcoes={o.planos.map((p) => ({ valor: p.id, texto: p.nome }))} opcaoVazia={pedido.assinanteId ? 'O plano da pessoa' : 'Todos os planos'} value={pedido.planoId ?? ''} onChange={(e) => mudar({ planoId: e.target.value || null })} />
              <Seletor tamanho="admin" rotulo="Categoria" opcoes={o.categorias.map((k) => ({ valor: k.id, texto: k.nome }))} opcaoVazia="Todas" value={pedido.categoriaId ?? ''} onChange={(e) => mudar({ categoriaId: e.target.value || null, conteudoId: null })} />
              <Seletor tamanho="admin" rotulo="Conteúdo" disabled={!!pedido.segmentoId} opcoes={o.conteudos.filter((c) => !pedido.categoriaId || c.categoriaId === pedido.categoriaId).map((c) => ({ valor: c.id, texto: c.titulo }))} opcaoVazia="Todos" value={pedido.conteudoId ?? ''} onChange={(e) => mudar({ conteudoId: e.target.value || null })} ajuda="Mostra por que este conteúdo entraria ou não." />
            </div>
            <Botao type="submit" tamanho="admin" icone={FlaskConical} carregando={simulando} textoCarregando="Simulando" className="self-start">
              Simular
            </Botao>
          </form>
          {erro && (
            <Alerta tom="erro" titulo="Não foi possível simular" urgente>
              {erro}
            </Alerta>
          )}
          {resultado && <ResultadoDaSimulacao r={resultado} />}
        </div>
      )}
    </>
  );
}

function ResultadoDaSimulacao({ r }: { r: ResultadoSimulacao }) {
  return (
    <section aria-labelledby="titulo-resultado" className="flex flex-col gap-4" aria-live="polite">
      <CabecalhoSecao id="titulo-resultado" titulo={`Resultado para ${formatarDataCivil(r.pedido.data)}`} descricao={`Configuração ${r.configuracao.versao}: ${ROTULO_MODO[r.configuracao.modo]}.`} />
      {r.insuficiencias.length > 0 && (
        <Alerta tom="atencao" titulo="Atenção">
          <ul className="list-disc pl-5">
            {r.insuficiencias.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </Alerta>
      )}
      {r.pessoa && (
        <dl className="grid gap-3 rounded-grande border border-borda bg-card p-4 text-admin-corpo tablet:grid-cols-2">
          <div>
            <dt className="text-admin-legenda text-texto-secundario">Pessoa</dt>
            <dd className="font-semibold">{r.pessoa.numero ? `${r.pessoa.nome} (${r.pessoa.numero})` : r.pessoa.nome}</dd>
          </div>
          <div>
            <dt className="text-admin-legenda text-texto-secundario">Plano considerado</dt>
            <dd>{r.pessoa.plano}</dd>
          </div>
          <div>
            <dt className="text-admin-legenda text-texto-secundario">Seria entregue</dt>
            <dd className="font-semibold">{r.pessoa.conteudo ?? 'Nada: sem conteúdo inédito elegível'}</dd>
          </div>
          <div>
            <dt className="text-admin-legenda text-texto-secundario">Por qual regra</dt>
            <dd>{ROTULO_REGRA[r.pessoa.regra]}</dd>
          </div>
          <div>
            <dt className="text-admin-legenda text-texto-secundario">Cobertura estimada</dt>
            <dd>{r.pessoa.restantes === 1 ? 'Resta 1 inédito depois desta entrega' : `Restam ${formatarNumero(r.pessoa.restantes)} inéditos depois desta entrega`}</dd>
          </div>
          {r.pessoa.registroExistente && (
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Já registrado nesta data</dt>
              <dd>{r.pessoa.registroExistente.conteudo ?? ROTULO_REGRA[r.pessoa.registroExistente.regra]}. O registro real não muda.</dd>
            </div>
          )}
        </dl>
      )}
      {r.segmento && (
        <Tabela
          legenda={`Simulação do segmento ${r.segmento.nome}`}
          colunas={[
            { chave: 'pessoa', titulo: 'Assinante', cabecalhoLinha: true, render: (p) => <span className="flex flex-col"><span className="font-semibold">{p.nome}</span><span className="text-admin-legenda text-texto-secundario">{p.numero}</span></span> },
            { chave: 'plano', titulo: 'Plano', render: (p) => p.plano },
            { chave: 'conteudo', titulo: 'Seria entregue', render: (p) => (!p.comAcesso ? 'Sem acesso na data' : (p.conteudo ?? 'Sem conteúdo inédito elegível')) },
            { chave: 'regra', titulo: 'Regra', render: (p) => (p.comAcesso ? ROTULO_REGRA[p.regra] : '') },
            { chave: 'restantes', titulo: 'Inéditos depois', alinhamento: 'direita', render: (p) => (p.comAcesso ? formatarNumero(p.restantes) : '') },
          ]}
          itens={r.segmento.pessoas}
          chaveItem={(p) => p.assinanteId ?? p.nome}
          vazio={<EstadoVazio titulo="Ninguém neste segmento hoje" />}
        />
      )}
      {r.avaliados.length > 0 && (
        <Tabela
          legenda="Conteúdos avaliados"
          colunas={[
            { chave: 'titulo', titulo: 'Conteúdo', cabecalhoLinha: true, render: (a) => <span className="flex flex-col"><span className="font-semibold">{a.titulo}</span><span className="text-admin-legenda text-texto-secundario">{a.categoria}</span></span> },
            { chave: 'situacao', titulo: 'Situação', render: (a) => (a.selecionado ? <SeloStatus tom="sucesso" tamanho="admin">Seria selecionado</SeloStatus> : a.motivos.length ? <SeloStatus tom="neutro" tamanho="admin">Excluído</SeloStatus> : <SeloStatus tom="informacao" tamanho="admin">Elegível</SeloStatus>) },
            { chave: 'motivos', titulo: 'Motivo', render: (a) => (a.motivos.length ? a.motivos.map((m) => ROTULO_MOTIVO[m as MotivoExclusao] ?? m).join('; ') : a.passo ? ROTULO_REGRA[a.passo] : '') },
          ]}
          itens={r.avaliados}
          chaveItem={(a) => a.conteudoId}
          vazio={null}
        />
      )}
    </section>
  );
}

/* ---------- B31 Histórico ---------- */

const POR_PAGINA = 20;

export function HistoricoDistribuicao() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { de, ate, parametros, mudar } = usePeriodo();
  const situacao = parametros.get('situacao');
  const regra = parametros.get('regra');
  const filtro: FiltroDistribuicao = {
    de,
    ate,
    conteudoId: parametros.get('conteudoId') || null,
    categoriaId: parametros.get('categoriaId') || null,
    planoId: parametros.get('planoId') || null,
    busca: parametros.get('busca') ?? '',
    situacao: ehSituacao(situacao) ? situacao : null,
    entregues: parametros.get('entregues') === '1',
    regra: ehRegra(regra) ? regra : null,
  };
  const chave = JSON.stringify(filtro);
  const consulta = useConsulta(async () => {
    const [linhas, opcoes] = await Promise.all([listarDistribuicoes(operador, filtro), opcoesDistribuicao(operador)]);
    return { linhas, opcoes };
  }, [operador, chave]);
  const [pagina, setPagina] = useState(1);
  const [busca, setBusca] = useState(filtro.busca ?? '');
  const [exportando, setExportando] = useState(false);
  const dados = consulta.dados;
  const lista = dados?.linhas ?? [];
  const definir = (k: string, v: string) => {
    setPagina(1);
    mudar({ [k]: v || null });
  };
  const descricao = [
    `${formatarDataCivil(de)} a ${formatarDataCivil(ate)}`,
    filtro.situacao && ROTULO_SITUACAO_DISTRIBUICAO[filtro.situacao],
    filtro.entregues && 'só entregues às pessoas',
    filtro.regra && ROTULO_REGRA[filtro.regra],
    filtro.planoId && dados?.opcoes.planos.find((p) => p.id === filtro.planoId)?.nome,
    filtro.categoriaId && dados?.opcoes.categorias.find((k) => k.id === filtro.categoriaId)?.nome,
    filtro.conteudoId && dados?.opcoes.conteudos.find((c) => c.id === filtro.conteudoId)?.titulo,
    filtro.busca && `busca "${filtro.busca}"`,
  ]
    .filter(Boolean)
    .join('; ');

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Histórico de distribuição"
        descricao="Cada linha é o áudio do dia de uma pessoa numa data. Pendente: a pessoa tinha acesso e ainda não abriu o app nem o dia foi processado."
        antes={<BotaoLink to={`/admin/editorial/central?${new URLSearchParams({ de, ate })}`} tamanho="adminPequeno" variante="terciario">Voltar à central</BotaoLink>}
        acoes={
          permitido('distribuicao', 'exportar') ? (
            <Botao tamanho="admin" variante="secundario" icone={Download} onClick={() => setExportando(true)} disabled={lista.length === 0}>
              Exportar lista
            </Botao>
          ) : undefined
        }
      />
      <section aria-label="Filtros" className="mb-6 flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-4">
        <CamposPeriodo key={`${de}-${ate}`} de={de} ate={ate} aoAplicar={(a, b) => { setPagina(1); mudar({ de: a, ate: b }); }} />
        {dados && (
          <div className="grid gap-3 tablet:grid-cols-2 notebook:grid-cols-3">
            <Seletor
              tamanho="admin"
              rotulo="Situação"
              opcoes={[...(Object.keys(ROTULO_SITUACAO_DISTRIBUICAO) as SituacaoLinha[]).map((s) => ({ valor: s, texto: ROTULO_SITUACAO_DISTRIBUICAO[s] })), { valor: 'entregues', texto: 'Entregues (realizadas e interrompidas)' }]}
              opcaoVazia="Todas"
              value={filtro.entregues ? 'entregues' : (filtro.situacao ?? '')}
              onChange={(e) => {
                setPagina(1);
                mudar(e.target.value === 'entregues' ? { situacao: null, entregues: '1' } : { situacao: e.target.value || null, entregues: null });
              }}
            />
            <Seletor tamanho="admin" rotulo="Tipo de distribuição" opcoes={(Object.keys(ROTULO_REGRA) as RegraDistribuicao[]).map((r) => ({ valor: r, texto: ROTULO_REGRA[r] }))} opcaoVazia="Todos" value={filtro.regra ?? ''} onChange={(e) => definir('regra', e.target.value)} />
            <Seletor tamanho="admin" rotulo="Plano" opcoes={dados.opcoes.planos.map((p) => ({ valor: p.id, texto: p.nome }))} opcaoVazia="Todos os planos" value={filtro.planoId ?? ''} onChange={(e) => definir('planoId', e.target.value)} />
            <Seletor tamanho="admin" rotulo="Categoria" opcoes={dados.opcoes.categorias.map((k) => ({ valor: k.id, texto: k.nome }))} opcaoVazia="Todas" value={filtro.categoriaId ?? ''} onChange={(e) => definir('categoriaId', e.target.value)} />
            <Seletor tamanho="admin" rotulo="Conteúdo" opcoes={dados.opcoes.conteudos.map((c) => ({ valor: c.id, texto: c.titulo }))} opcaoVazia="Todos" value={filtro.conteudoId ?? ''} onChange={(e) => definir('conteudoId', e.target.value)} />
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                definir('busca', busca.trim());
              }}
            >
              <Campo tamanho="admin" rotulo="Assinante" placeholder="Nome ou número" value={busca} onChange={(e) => setBusca(e.target.value)} />
              <Botao type="submit" tamanho="admin" variante="secundario">
                Buscar
              </Botao>
            </form>
          </div>
        )}
        <p className="text-admin-legenda text-texto-secundario" role="status">
          {dados ? `${formatarNumero(lista.length)} ${lista.length === 1 ? 'registro' : 'registros'}. ${descricao}.` : ''}
        </p>
      </section>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o histórico" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <>
          <Tabela
            legenda="Histórico de distribuição"
            colunas={[
              { chave: 'data', titulo: 'Data', cabecalhoLinha: true, render: (l) => formatarDataCivil(l.data) },
              { chave: 'pessoa', titulo: 'Assinante', render: (l) => <span className="flex flex-col"><span className="font-semibold">{l.nome}</span><span className="text-admin-legenda text-texto-secundario">{l.numero}</span></span> },
              { chave: 'plano', titulo: 'Plano', render: (l) => l.plano },
              { chave: 'conteudo', titulo: 'Conteúdo', render: (l) => (l.conteudoId && l.conteudo ? <Link className={LINK} to={`/admin/conteudos/${l.conteudoId}`}>{l.conteudo}</Link> : 'Nenhum') },
              { chave: 'regra', titulo: 'Tipo', render: (l) => (l.regra ? ROTULO_REGRA[l.regra] : 'Aguardando') },
              { chave: 'situacao', titulo: 'Situação', render: (l) => <SeloStatus tom={TOM_SITUACAO[l.situacao]} tamanho="admin">{ROTULO_SITUACAO_DISTRIBUICAO[l.situacao]}</SeloStatus> },
            ]}
            itens={lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA)}
            chaveItem={(l) => l.id}
            vazio={<EstadoVazio titulo="Nenhuma distribuição com estes filtros" descricao="Mude o período ou limpe algum filtro." icone={CalendarClock} />}
          />
          <Paginacao pagina={pagina} tamanho={POR_PAGINA} total={lista.length} aoMudar={setPagina} />
        </>
      )}
      {exportando && (
        <DialogoExportacao
          aberto
          aoFechar={() => setExportando(false)}
          titulo="Exportar histórico de distribuição"
          descricao={`Filtros: ${descricao}. Só o que foi entregue e a quem; nenhum registro pessoal entra no arquivo.`}
          quantidade={lista.length}
          colunas={COLUNAS_EXPORTACAO_DISTRIBUICAO.map((c) => ({ chave: c.chave, titulo: c.titulo }))}
          aoExportar={(colunas) => exportarDistribuicoes(operador, filtro, colunas, descricao)}
        />
      )}
    </>
  );
}
