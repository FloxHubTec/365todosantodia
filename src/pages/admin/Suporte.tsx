/**
 * B47 e B48 · Central de suporte técnico (PROMPT 09, seções 27 a 32). Pedidos de "Ajuda com o
 * aplicativo": a equipe 365 atende, a FloxHub investiga o que for técnico. Histórico nunca é
 * apagado. Nada é enviado por e-mail ou WhatsApp. "Preciso de uma Pausa" não passa por aqui.
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, Forward, MessageSquare, StickyNote, UserCheck } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { MODULOS } from '@/config/modulos';
import { FiltrosPainel, SeloSituacao, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { GraficoBarras } from '@/features/administracao/GraficoBarras';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { atualizarChamado, listarChamadosAdmin, obterChamadoAdmin, type AcaoChamado, type LinhaChamado } from '@/services/suporte';
import type { CategoriaRegistroTecnico, Chamado, CriteriosCRM, InteracaoChamado, ModuloChave, PrioridadeChamado, StatusChamado } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { avaliarAcesso } from '@/utils/acesso';
import { criteriosDaBusca } from '@/utils/crm';
import { formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { formatarTamanho, normalizar } from '@/utils/texto';
import { descreverPeriodo, periodoNaBusca } from '@/utils/periodos';
import { calcularMetricasSuporte, CATEGORIA_CHAMADO, filtroChamadosDaBusca, formatarDuracaoHoras, NIVEL_SUPORTE, podeEncaminhar, PRIORIDADE_CHAMADO, STATUS_CHAMADO, TIPO_OCORRENCIA, TRANSICOES, transicaoPermitida } from '@/utils/suporte';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const TAMANHO_PAGINA = 20;
const opcoes = (o: Record<string, string | { texto: string }>) => Object.entries(o).map(([valor, t]) => ({ valor, texto: typeof t === 'string' ? t : t.texto }));

function Navegacao() {
  return (
    <nav aria-label="Áreas do suporte" className="mb-4 flex flex-wrap gap-2">
      <BotaoLink to="/admin/suporte" tamanho="adminPequeno" variante="secundario">Painel de atendimento</BotaoLink>
      <BotaoLink to="/admin/suporte/solicitacoes?grupoStatus=em_andamento" tamanho="adminPequeno" variante="secundario">Solicitações em andamento</BotaoLink>
      <BotaoLink to="/admin/suporte/historico" tamanho="adminPequeno" variante="secundario">Histórico de atendimentos</BotaoLink>
    </nav>
  );
}

/* Painel de atendimento (seção 30) */

export function CentralSuporte() {
  const operador = useOperador();
  const filtro = useFiltroPainel();
  const consulta = useConsulta(() => listarChamadosAdmin(operador, {}), [operador]);
  const todos = consulta.dados?.todos;
  const metricas = useMemo(() => (todos ? calcularMetricasSuporte(todos, filtro.periodo) : null), [todos, filtro.periodo]);
  const hoje = `Posição em ${formatarDataHora(new Date())}`;
  const periodo = descreverPeriodo(filtro.periodo);
  const lista = (extra: Record<string, string>) => `/admin/suporte/solicitacoes?${new URLSearchParams(extra).toString()}`;
  const comPeriodo = (extra: Record<string, string>) => lista({ ...extra, ...Object.fromEntries(periodoNaBusca(filtro.periodo)) });
  const STATUS_PAINEL: StatusChamado[] = ['aberto', 'em_atendimento', 'aguardando_informacoes', 'encaminhado_floxhub', 'em_analise_tecnica', 'reaberto'];

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Central de suporte" descricao="Pedidos de ajuda com o aplicativo. Cada número abre os pedidos que o formam." />
      <Navegacao />
      <FiltrosPainel comSituacao={false} avisoPosicao={false} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o suporte" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !metricas ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="sup-agora">
            <CabecalhoSecao variante="admin" id="sup-agora" titulo="Situação dos pedidos agora" />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
              {STATUS_PAINEL.map((s) => (
                <CartaoMetrica key={s} titulo={STATUS_CHAMADO[s].texto} valor={metricas.porStatus[s]} unidade="pedidos" periodo={hoje} para={metricas.porStatus[s] ? lista({ status: s }) : undefined} />
              ))}
            </div>
          </section>
          <section aria-labelledby="sup-periodo">
            <CabecalhoSecao variante="admin" id="sup-periodo" titulo="No período" descricao="Calculado a partir das datas de abertura e resolução registradas em cada pedido." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
              <CartaoMetrica titulo="Pedidos abertos" valor={metricas.abertosNoPeriodo} unidade="pedidos" periodo={periodo} para={metricas.abertosNoPeriodo ? comPeriodo({ abertos: 'sim' }) : undefined} />
              <CartaoMetrica titulo="Pedidos resolvidos" valor={metricas.resolvidosNoPeriodo} unidade="pedidos" periodo={periodo} para={metricas.resolvidosNoPeriodo ? comPeriodo({ resolvidos: 'sim' }) : undefined} />
              <CartaoMetrica titulo="Tempo médio de resolução" valor={metricas.tempoMedioResolucaoHoras} formatar={formatarDuracaoHoras} periodo={metricas.baseTempoMedio ? `${periodo}. Base: ${metricas.baseTempoMedio} ${metricas.baseTempoMedio === 1 ? 'pedido' : 'pedidos'}` : `${periodo}. Sem pedidos resolvidos para calcular`} para={metricas.baseTempoMedio ? comPeriodo({ resolvidos: 'sim' }) : undefined} />
            </div>
          </section>
          <GraficoBarras
            titulo="Pedidos por categoria"
            periodo={periodo}
            unidade="pedidos"
            legenda="Pedidos abertos no período, pelo assunto escolhido."
            pontos={metricas.porCategoria.map((c) => ({ rotulo: CATEGORIA_CHAMADO[c.categoria], valor: c.quantidade, para: comPeriodo({ categoria: c.categoria, abertos: 'sim' }) }))}
            categorico
          />
          <p className="text-admin-legenda text-texto-secundario">Prazos de atendimento ainda não foram definidos; quando forem, aparecerão aqui como meta configurável.</p>
        </div>
      )}
    </>
  );
}

/* Lista de pedidos (seções 28 e 30) */

function ListaChamados({ historico }: { historico?: boolean }) {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const chave = parametros.toString();
  const filtro = useMemo(() => ({ ...filtroChamadosDaBusca(new URLSearchParams(chave)), ...(historico ? { grupoStatus: 'finalizados' as const } : {}) }), [chave, historico]);
  // Critérios de pessoas vindos do dashboard (plano, situação, segmento): a lista bate com o indicador.
  const pessoas = useMemo<CriteriosCRM>(() => {
    const c = criteriosDaBusca(new URLSearchParams(chave));
    return { planoId: c.planoId, situacao: c.situacao, segmentoId: c.segmentoId };
  }, [chave]);
  const consulta = useConsulta(() => listarChamadosAdmin(operador, filtro, Object.fromEntries(Object.entries(pessoas).filter(([, v]) => v)) as CriteriosCRM), [operador, filtro, pessoas]);
  const busca = parametros.get('busca') ?? '';
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const linhas = (consulta.dados?.linhas ?? []).filter((l) => !busca || [l.nome, l.numeroAssinante, l.chamado.numero, l.chamado.assunto].some((t) => normalizar(t).includes(normalizar(busca))));
  const definir = (k: string, v: string) => {
    const novos = new URLSearchParams(parametros);
    if (v) novos.set(k, v);
    else novos.delete(k);
    if (k !== 'pagina') novos.delete('pagina');
    setParametros(novos, { replace: true });
  };
  const periodoTexto = filtro.periodo ? `${filtro.resolvidos ? 'Resolvidos' : 'Abertos'}: ${descreverPeriodo(filtro.periodo)}` : null;
  // Opções de filtro só com o que existe nos pedidos carregados, sem inventar módulos nem pessoas.
  const todos = consulta.dados?.todos ?? [];
  const modulosComPedido = [...new Set(todos.map((c) => c.moduloAfetado).filter((m): m is ModuloChave => !!m))];
  const abertosPor = [...new Map(todos.flatMap((c) => (c.abertoPor ? [[c.abertoPor.id, c.abertoPor] as const] : []))).values()];

  return (
    <>
      <div className="mb-4 grid gap-3 tablet:grid-cols-2 notebook:grid-cols-3">
        <CampoBusca tamanho="admin" rotulo="Buscar pedido ou pessoa" placeholder="Número do pedido, nome ou número do assinante" valorInicial={busca} aoBuscar={(t) => definir('busca', t.trim())} />
        {!historico && <Seletor tamanho="admin" rotulo="Situação" opcoes={[{ valor: 'grupo:em_andamento', texto: 'Todos em andamento' }, { valor: 'grupo:com_floxhub', texto: 'Com a FloxHub' }, ...opcoes(STATUS_CHAMADO)]} opcaoVazia="Todas" value={filtro.status ?? (filtro.grupoStatus ? `grupo:${filtro.grupoStatus}` : '')} onChange={(e) => { const v = e.target.value; const novos = new URLSearchParams(parametros); novos.delete('status'); novos.delete('grupoStatus'); novos.delete('pagina'); if (v.startsWith('grupo:')) novos.set('grupoStatus', v.slice(6)); else if (v) novos.set('status', v); setParametros(novos, { replace: true }); }} />}
        <Seletor tamanho="admin" rotulo="Categoria" opcoes={opcoes(CATEGORIA_CHAMADO)} opcaoVazia="Todas" value={filtro.categoria ?? ''} onChange={(e) => definir('categoria', e.target.value)} />
        <Seletor tamanho="admin" rotulo="Prioridade" opcoes={opcoes(PRIORIDADE_CHAMADO)} opcaoVazia="Todas" value={filtro.prioridade ?? ''} onChange={(e) => definir('prioridade', e.target.value)} />
        <Seletor tamanho="admin" rotulo="Responsável" opcoes={[{ valor: 'sem', texto: 'Sem responsável' }, ...(consulta.dados?.responsaveis ?? []).map((r) => ({ valor: r.id, texto: r.nome }))]} opcaoVazia="Todos" value={filtro.responsavelId ?? ''} onChange={(e) => definir('responsavelId', e.target.value)} />
        <Seletor tamanho="admin" rotulo="Módulo afetado" opcoes={modulosComPedido.map((m) => ({ valor: m, texto: MODULOS[m].nome }))} opcaoVazia="Todos" value={filtro.moduloAfetado ?? ''} onChange={(e) => definir('moduloAfetado', e.target.value)} />
        <Seletor tamanho="admin" rotulo="Aberto por" opcoes={[{ valor: 'sem', texto: 'Pelo aplicativo' }, ...abertosPor.map((a) => ({ valor: a.id, texto: a.nome }))]} opcaoVazia="Todos" value={filtro.abertoPorId ?? ''} onChange={(e) => definir('abertoPorId', e.target.value)} />
      </div>
      {(periodoTexto || filtro.assinanteId || Object.values(pessoas).some(Boolean)) && (
        <p className="mb-3 text-admin-corpo">
          {[periodoTexto, filtro.assinanteId && 'Pedidos de uma pessoa', Object.values(pessoas).some(Boolean) && 'Pessoas do filtro do dashboard'].filter(Boolean).join('. ')}.{' '}
          <button type="button" className={link} onClick={() => setParametros(historico ? new URLSearchParams() : new URLSearchParams({ grupoStatus: 'em_andamento' }), { replace: true })}>
            Limpar filtros
          </button>
        </p>
      )}
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os pedidos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <p className="mb-3 text-admin-corpo" role="status">
            {consulta.dados ? `${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'pedido' : 'pedidos'}` : 'Carregando'}
          </p>
          <Tabela
            legenda={historico ? 'Histórico de atendimentos' : 'Pedidos de ajuda'}
            colunas={[
              { chave: 'numero', titulo: 'Pedido', cabecalhoLinha: true, render: (l: LinhaChamado) => <Link to={`/admin/suporte/${l.chamado.id}`} className={link}>{l.chamado.numero}</Link> },
              { chave: 'assunto', titulo: 'Assunto', render: (l) => l.chamado.assunto },
              { chave: 'pessoa', titulo: 'Pessoa', render: (l) => l.nome },
              { chave: 'categoria', titulo: 'Categoria', render: (l) => CATEGORIA_CHAMADO[l.chamado.categoria] },
              { chave: 'modulo', titulo: 'Módulo afetado', render: (l) => (l.chamado.moduloAfetado ? MODULOS[l.chamado.moduloAfetado].nome : 'Não classificado') },
              { chave: 'prioridade', titulo: 'Prioridade', render: (l) => PRIORIDADE_CHAMADO[l.chamado.prioridade] },
              { chave: 'situacao', titulo: 'Situação', render: (l) => <SeloStatus tom={STATUS_CHAMADO[l.chamado.status].tom} tamanho="admin">{STATUS_CHAMADO[l.chamado.status].texto}</SeloStatus> },
              { chave: 'nivel', titulo: 'Com quem', render: (l) => NIVEL_SUPORTE[l.chamado.nivel] },
              { chave: 'responsavel', titulo: 'Responsável', render: (l) => l.chamado.responsavel?.nome ?? 'Sem responsável' },
              { chave: 'atualizado', titulo: 'Atualizado', render: (l) => formatarDataHora(l.chamado.atualizadoEm) },
            ]}
            itens={linhas.slice((pagina - 1) * TAMANHO_PAGINA, pagina * TAMANHO_PAGINA)}
            chaveItem={(l) => l.chamado.id}
            carregando={consulta.situacao === 'carregando'}
            vazio={<EstadoVazio titulo="Nenhum pedido com esses filtros" />}
          />
          {linhas.length > 0 && (
            <div className="mt-4">
              <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(p) => definir('pagina', p > 1 ? String(p) : '')} />
            </div>
          )}
        </>
      )}
    </>
  );
}

export function Solicitacoes() {
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Solicitações" descricao="Pedidos de ajuda com o aplicativo, do mais recente ao mais antigo." />
      <Navegacao />
      <ListaChamados />
    </>
  );
}

export function HistoricoAtendimentos() {
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Histórico de atendimentos" descricao="Pedidos resolvidos e encerrados. Podem ser reabertos pela pessoa ou pela equipe." />
      <Navegacao />
      <ListaChamados historico />
    </>
  );
}

/* Atendimento de um pedido (B48) */

const TITULO_INTERACAO: Record<InteracaoChamado['tipo'], string> = {
  abertura: 'Abriu o pedido',
  mensagem: 'Mensagem',
  nota_interna: 'Nota interna',
  status: 'Mudou a situação',
  atribuicao: 'Responsável',
  encaminhamento: 'Encaminhou à FloxHub',
  registro_tecnico: 'Registro técnico da FloxHub',
};

export function PedidoAjudaAdmin() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterChamadoAdmin(operador, id), [operador, id]);
  const [texto, setTexto] = useState('');
  const [modo, setModo] = useState<'mensagem' | 'nota_interna' | 'encaminhamento'>('mensagem');
  const [novoStatus, setNovoStatus] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const dados = consulta.dados;

  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o pedido" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!dados) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Pedido não encontrado" acao={<BotaoLink to="/admin/suporte/solicitacoes" tamanho="admin">Ver pedidos</BotaoLink>} />;

  const c: Chamado = dados.chamado;
  const ehFloxhub = operador?.perfil === 'master';
  const podeAtender = permitido('suporte', 'editar');
  const destinos = (TRANSICOES[c.status] ?? []).filter((s) => transicaoPermitida(c.status, s, ehFloxhub));
  const minimo = modo === 'encaminhamento' ? 10 : 2;

  const executar = async (acao: AcaoChamado, sucesso: string) => {
    setEnviando(true);
    setErro(null);
    try {
      await atualizarChamado(operador, c.id, acao);
      mostrar({ tom: 'sucesso', mensagem: sucesso });
      setTexto('');
      setNovoStatus('');
      consulta.recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  const ctxTec = c.contextoTecnico;
  const acesso = dados.registro ? avaliarAcesso(dados.registro.assinatura) : null;

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={`${c.numero}: ${c.assunto}`}
        descricao={`${CATEGORIA_CHAMADO[c.categoria]} · aberto em ${formatarDataHora(c.abertoEm)} pelo ${c.canal === 'aplicativo' ? 'aplicativo' : 'atendimento da equipe'}`}
        antes={
          <BotaoLink to="/admin/suporte/solicitacoes?grupoStatus=em_andamento" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Solicitações
          </BotaoLink>
        }
        acoes={<SeloStatus tom={STATUS_CHAMADO[c.status].tom} tamanho="admin">{STATUS_CHAMADO[c.status].texto}</SeloStatus>}
      />
      <div className="grid gap-8 notebook:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="conversa" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" nivel={2} id="conversa" titulo="Histórico do pedido" descricao="Nada é apagado. Notas internas e encaminhamentos não aparecem para a pessoa." />
            <ol className="flex flex-col gap-3">
              {c.historico.map((i) => (
                <li key={i.id} className={i.publica ? 'rounded-medio border border-borda bg-superficie p-4' : 'rounded-medio border border-dashed border-borda bg-fundo-secundario p-4'}>
                  <p className="text-admin-rotulo font-semibold">
                    {TITULO_INTERACAO[i.tipo]} · {i.autor.nome} ({i.autor.papel === 'assinante' ? 'assinante' : i.autor.papel === 'floxhub' ? 'FloxHub' : 'equipe 365'})
                    {!i.publica && <span className="font-normal text-texto-secundario"> · não visível à pessoa</span>}
                  </p>
                  {i.statusPara && i.tipo !== 'abertura' && <p className="text-admin-corpo">{i.statusDe ? `${STATUS_CHAMADO[i.statusDe].texto} para ${STATUS_CHAMADO[i.statusPara].texto}` : STATUS_CHAMADO[i.statusPara].texto}</p>}
                  {i.texto && <p className="whitespace-pre-line text-admin-corpo">{i.texto}</p>}
                  <p className="text-admin-legenda text-texto-apoio">{formatarDataHora(i.em)}</p>
                </li>
              ))}
            </ol>
          </section>

          {podeAtender ? (
            <section aria-labelledby="responder" className="flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-4">
              <h2 id="responder" className="text-admin-subtitulo font-semibold">
                Atender
              </h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de registro">
                <Botao tamanho="adminPequeno" variante={modo === 'mensagem' ? 'primario' : 'secundario'} icone={MessageSquare} aria-pressed={modo === 'mensagem'} onClick={() => setModo('mensagem')}>
                  Responder à pessoa
                </Botao>
                <Botao tamanho="adminPequeno" variante={modo === 'nota_interna' ? 'primario' : 'secundario'} icone={StickyNote} aria-pressed={modo === 'nota_interna'} onClick={() => setModo('nota_interna')}>
                  Nota interna
                </Botao>
                {permitido('suporte', 'encaminhar') && podeEncaminhar(c) && (
                  <Botao tamanho="adminPequeno" variante={modo === 'encaminhamento' ? 'primario' : 'secundario'} icone={Forward} aria-pressed={modo === 'encaminhamento'} onClick={() => setModo('encaminhamento')}>
                    Encaminhar à FloxHub
                  </Botao>
                )}
              </div>
              <AreaTexto
                tamanho="admin"
                rotulo={modo === 'mensagem' ? 'Mensagem para a pessoa' : modo === 'nota_interna' ? 'Nota para a equipe' : 'O que a FloxHub precisa saber'}
                ajuda={modo === 'mensagem' ? 'Aparece no aplicativo, em Meus pedidos de ajuda. Nada é enviado por e-mail ou WhatsApp.' : modo === 'encaminhamento' ? 'Descreva o que já foi verificado. Ao menos 10 caracteres.' : 'Só a equipe vê.'}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={3}
                maxLength={2000}
              />
              <Botao
                tamanho="admin"
                className="self-start"
                carregando={enviando}
                disabled={texto.trim().length < minimo}
                onClick={() => void executar(modo === 'encaminhamento' ? { tipo: 'encaminhamento', texto } : { tipo: modo, texto }, modo === 'encaminhamento' ? 'Pedido encaminhado à FloxHub.' : modo === 'mensagem' ? 'Resposta registrada.' : 'Nota registrada.')}
              >
                {modo === 'encaminhamento' ? 'Encaminhar' : 'Registrar'}
              </Botao>
              {erro && (
                <Alerta tom="erro" titulo="Não foi possível concluir" urgente>
                  {erro}
                </Alerta>
              )}
            </section>
          ) : (
            <p className="text-admin-corpo text-texto-secundario">Seu perfil consulta os pedidos, mas não atende.</p>
          )}
          {ehFloxhub && (
            <RegistroTecnico
              aoRegistrar={(categoria, textoTecnico) => executar({ tipo: 'registro_tecnico', categoria, texto: textoTecnico }, 'Registro técnico salvo. A pessoa não vê.')}
              numero={dados.registro?.assinante.numeroPublico ?? null}
              assinanteId={dados.registro?.assinante.id ?? null}
              chamadoId={c.id}
              enviando={enviando}
            />
          )}
        </div>

        <aside className="flex flex-col gap-6" aria-label="Detalhes do pedido">
          <section aria-labelledby="pessoa" className="flex flex-col gap-2 rounded-grande border border-borda bg-superficie p-4">
            <h2 id="pessoa" className="text-admin-subtitulo font-semibold">
              Pessoa
            </h2>
            {dados.registro ? (
              <>
                {permitido('crm') ? <Link to={`/admin/assinantes/${dados.registro.assinante.id}?secao=suporte`} className={link}>{dados.registro.assinante.nome}</Link> : <span className="font-semibold">{dados.registro.assinante.nome}</span>}
                <span className="text-admin-corpo">{dados.registro.assinante.numeroPublico} · {dados.registro.plano?.nome ?? 'Sem plano'}</span>
                <SeloSituacao assinatura={dados.registro.assinatura} />
                <Link to={`/admin/suporte/solicitacoes?assinanteId=${dados.registro.assinante.id}`} className={link}>
                  Outros pedidos da pessoa
                </Link>
              </>
            ) : (
              <p className="text-admin-corpo">Conta não encontrada.</p>
            )}
          </section>

          {podeAtender && (
            <section aria-labelledby="gestao-pedido" className="flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-4">
              <h2 id="gestao-pedido" className="text-admin-subtitulo font-semibold">
                Andamento
              </h2>
              <p className="text-admin-corpo">Com: {NIVEL_SUPORTE[c.nivel]}</p>
              <p className="text-admin-corpo">Responsável: {c.responsavel?.nome ?? 'ninguém'}</p>
              <p className="text-admin-corpo">Aberto por: {c.abertoPor?.nome ?? 'a própria pessoa, no aplicativo'}</p>
              <Seletor
                tamanho="admin"
                rotulo="Módulo afetado"
                opcoes={(Object.keys(MODULOS) as ModuloChave[]).map((m) => ({ valor: m, texto: MODULOS[m].nome }))}
                opcaoVazia="Não classificado"
                value={c.moduloAfetado ?? ''}
                onChange={(e) => void executar({ tipo: 'modulo', modulo: (e.target.value || null) as ModuloChave | null }, 'Módulo afetado atualizado.')}
              />
              {operador && c.responsavel?.id !== operador.autor.id ? (
                <Botao tamanho="adminPequeno" variante="secundario" icone={UserCheck} onClick={() => void executar({ tipo: 'atribuicao', responsavel: operador.autor }, 'Pedido assumido.')}>
                  Assumir o pedido
                </Botao>
              ) : (
                <Botao tamanho="adminPequeno" variante="terciario" onClick={() => void executar({ tipo: 'atribuicao', responsavel: null }, 'Responsável retirado.')}>
                  Deixar sem responsável
                </Botao>
              )}
              <Seletor tamanho="admin" rotulo="Prioridade" opcoes={opcoes(PRIORIDADE_CHAMADO)} value={c.prioridade} onChange={(e) => void executar({ tipo: 'prioridade', prioridade: e.target.value as PrioridadeChamado }, 'Prioridade alterada.')} />
              {destinos.length > 0 && (
                <div className="flex flex-col gap-2">
                  <Seletor tamanho="admin" rotulo="Mudar situação para" opcoes={destinos.map((s) => ({ valor: s, texto: STATUS_CHAMADO[s].texto }))} opcaoVazia="Escolha" value={novoStatus} onChange={(e) => setNovoStatus(e.target.value)} />
                  <Botao tamanho="adminPequeno" disabled={!novoStatus} onClick={() => void executar({ tipo: 'status', para: novoStatus as StatusChamado, texto: texto.trim() || undefined }, 'Situação atualizada.')}>
                    Aplicar
                  </Botao>
                  <p className="text-admin-legenda text-texto-secundario">Se houver texto em Atender, ele acompanha a mudança e aparece para a pessoa.</p>
                </div>
              )}
              {c.status === 'encaminhado_floxhub' && !ehFloxhub && <p className="text-admin-legenda text-texto-secundario">A análise técnica é feita pela FloxHub.</p>}
            </section>
          )}

          <section aria-labelledby="tecnico" className="flex flex-col gap-2 rounded-grande border border-borda bg-superficie p-4">
            <h2 id="tecnico" className="text-admin-subtitulo font-semibold">
              Informações técnicas
            </h2>
            {ctxTec ? (
              <>
                <p className="text-admin-legenda text-texto-secundario">Informadas pelo aparelho em {formatarDataHora(ctxTec.reportadoEm)}, com autorização da pessoa. Não são o estado atual.</p>
                <dl className="grid grid-cols-2 gap-1 text-admin-corpo">
                  <dt className="text-texto-secundario">Versão</dt>
                  <dd>{ctxTec.versaoAplicativo}</dd>
                  <dt className="text-texto-secundario">Navegador</dt>
                  <dd>{ctxTec.navegador}</dd>
                  <dt className="text-texto-secundario">Aparelho</dt>
                  <dd>{ctxTec.dispositivo}</dd>
                  <dt className="text-texto-secundario">Conexão</dt>
                  <dd>{ctxTec.online ? 'Conectado' : 'Sem conexão'}</dd>
                  <dt className="text-texto-secundario">Armazenamento</dt>
                  <dd>{ctxTec.armazenamento === 'disponivel' ? 'Disponível' : ctxTec.armazenamento === 'indisponivel' ? 'Indisponível' : 'Não informado'}</dd>
                  {ctxTec.aplicativo && (
                    <>
                      <dt className="text-texto-secundario">Instalado</dt>
                      <dd>{ctxTec.aplicativo.instalado ? 'Sim, aberto pelo ícone' : 'Não, aberto no navegador'}</dd>
                      <dt className="text-texto-secundario">Uso sem internet</dt>
                      <dd>{ctxTec.aplicativo.serviceWorker === 'ativo' ? `Preparado (versão ${ctxTec.aplicativo.versaoCache ?? 'não informada'})` : ctxTec.aplicativo.serviceWorker === 'inativo' ? 'Ainda não preparado' : 'Navegador sem suporte'}</dd>
                      <dt className="text-texto-secundario">Downloads</dt>
                      <dd>{`${formatarNumero(ctxTec.aplicativo.downloads)} (${formatarTamanho(ctxTec.aplicativo.bytesDownloads)})`}</dd>
                      <dt className="text-texto-secundario">Espaço usado</dt>
                      <dd>{ctxTec.aplicativo.espacoUsadoBytes === null ? 'Não informado' : formatarTamanho(ctxTec.aplicativo.espacoUsadoBytes)}</dd>
                      <dt className="text-texto-secundario">Aguardando o servidor</dt>
                      <dd>{formatarNumero(ctxTec.aplicativo.pendentesSincronizacao)} registros</dd>
                    </>
                  )}
                </dl>
              </>
            ) : (
              <p className="text-admin-corpo">A pessoa não enviou informações do aparelho.</p>
            )}
            {acesso && (
              <p className="text-admin-corpo">
                <span className="text-texto-secundario">Verificado no cadastro: </span>
                {acesso.acessoConteudo ? 'com acesso aos conteúdos' : 'sem acesso aos conteúdos'}
              </p>
            )}
            {ehFloxhub ? (
              <>
                <h3 className="mt-2 text-admin-rotulo font-semibold">Ocorrências registradas pelo aplicativo</h3>
                {dados.ocorrencias.length === 0 ? (
                  <p className="text-admin-corpo">Nenhuma.</p>
                ) : (
                  <ul className="flex flex-col gap-1 text-admin-corpo">
                    {dados.ocorrencias.map((o) => (
                      <li key={`${o.ocorridaEm}-${o.codigo}`}>
                        {TIPO_OCORRENCIA[o.tipo]} ({o.codigo}), {formatarDataHora(o.ocorridaEm)}, {o.online ? 'conectado' : 'sem conexão'}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="text-admin-corpo">
                {formatarNumero(dados.totalOcorrencias)} {dados.totalOcorrencias === 1 ? 'ocorrência técnica registrada' : 'ocorrências técnicas registradas'}. O detalhe fica com a FloxHub.
              </p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}

const CATEGORIAS_TECNICAS: Array<{ valor: CategoriaRegistroTecnico; texto: string }> = [
  { valor: 'classificacao', texto: 'Classificar a ocorrência' },
  { valor: 'analise', texto: 'Registrar análise' },
  { valor: 'evento', texto: 'Relacionar evento técnico' },
  { valor: 'correcao', texto: 'Registrar correção' },
];

/** Seção 15 do PROMPT 14: registros técnicos da FloxHub, nunca visíveis à pessoa. */
function RegistroTecnico({ aoRegistrar, numero, assinanteId, chamadoId, enviando }: { aoRegistrar: (c: CategoriaRegistroTecnico, t: string) => Promise<void>; numero: string | null; assinanteId: string | null; chamadoId: string; enviando: boolean }) {
  const [categoria, setCategoria] = useState<CategoriaRegistroTecnico>('analise');
  const [texto, setTexto] = useState('');
  return (
    <section aria-labelledby="registro-tecnico" className="flex flex-col gap-3 rounded-grande border border-dashed border-borda bg-fundo-secundario p-4">
      <h2 id="registro-tecnico" className="text-admin-subtitulo font-semibold">
        Registro técnico da FloxHub
      </h2>
      <p className="text-admin-corpo text-texto-secundario">Classificação, análise, eventos relacionados e correção. Fica no histórico, só para a equipe. Prazos de atendimento não são prometidos.</p>
      <Seletor tamanho="admin" rotulo="Tipo de registro" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaRegistroTecnico)} opcoes={CATEGORIAS_TECNICAS} />
      <AreaTexto
        tamanho="admin"
        rotulo="Registro"
        ajuda={categoria === 'evento' ? 'Cole o identificador do registro de auditoria ou da ocorrência técnica.' : 'Ao menos 5 caracteres. Não inclua senhas nem dados de cartão.'}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={3}
        maxLength={2000}
      />
      <Botao
        tamanho="admin"
        variante="secundario"
        className="self-start"
        carregando={enviando}
        disabled={texto.trim().length < 5}
        onClick={() => void aoRegistrar(categoria, texto).then(() => setTexto(''))}
      >
        Salvar registro técnico
      </Botao>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {assinanteId && (
          <Link to={`/master/suporte?assinante=${assinanteId}`} className={link}>
            Consultar diagnóstico e abrir sessão de suporte
          </Link>
        )}
        {numero && (
          <Link to={`/master/auditoria?numero=${encodeURIComponent(numero)}`} className={link}>
            Eventos desta pessoa na auditoria
          </Link>
        )}
        <Link to={`/master/auditoria?chamado=${encodeURIComponent(chamadoId)}`} className={link}>
          Eventos ligados a este chamado
        </Link>
      </div>
    </section>
  );
}
