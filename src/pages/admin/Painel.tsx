/**
 * B04 · Dashboard (PROMPT 09, seções 6 a 10). Cada número vem da mesma consulta da lista que
 * ele abre; posição (hoje) e eventos (período) ficam separados e identificados.
 */
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { EstadoErro } from '@/components/ui/Estados';
import { useSessao } from '@/contexts/SessaoContext';
import { buscaDoFiltro, FiltrosPainel, ROTULOS_SITUACAO, useFiltroPainel } from '@/features/administracao/comum';
import { GraficoBarras } from '@/features/administracao/GraficoBarras';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { obterPainel } from '@/services/gestao';
import { criteriosNaBusca } from '@/utils/crm';
import { formatarData, primeiroNome } from '@/utils/formatacao';
import { criteriosDoFiltro, DEFINICOES, serieSituacoes, type Indicador } from '@/utils/indicadores';
import { descreverPeriodo, periodoNaBusca } from '@/utils/periodos';
import { CATEGORIA_CHAMADO, formatarDuracaoHoras, STATUS_CHAMADO } from '@/utils/suporte';
import type { StatusChamado } from '@/types';

const ULTIMOS_12 = 'Últimos 12 meses';

export function Painel() {
  const { sessao } = useSessao();
  const permitido = usePermissao();
  const filtro = useFiltroPainel();
  const consulta = useConsulta(() => obterPainel(filtro), [filtro]);
  const dados = consulta.dados;
  const carregando = consulta.situacao === 'carregando' && !dados;
  const hoje = `Posição em ${formatarData(new Date())}`;
  const periodo = descreverPeriodo(filtro.periodo);
  const contexto = buscaDoFiltro(filtro);

  const destino = (i: Indicador) => {
    if (!i.para) return undefined;
    const modulo = i.para.startsWith('/admin/suporte') ? 'suporte' : i.para.startsWith('/admin/assinaturas') ? 'assinaturas' : 'assinantes';
    if (!permitido(modulo)) return undefined;
    // Leva o período junto para a volta ao painel manter o contexto.
    const [caminho, busca = ''] = i.para.split('?');
    const p = new URLSearchParams(busca);
    if (!p.has('periodo')) periodoNaBusca(filtro.periodo, p);
    return `${caminho}?${p.toString()}`;
  };

  const cartoes = (tipo: Indicador['tipo']) =>
    (dados?.indicadores ?? []).filter((i) => i.tipo === tipo).map((i) => <CartaoMetrica key={i.id} titulo={i.titulo} valor={i.valor} unidade={i.unidade} periodo={tipo === 'posicao' ? hoje : periodo} para={destino(i)} carregando={carregando} />);

  const grupo = criteriosNaBusca(criteriosDoFiltro(filtro));
  const linkSuporte = (extra: Record<string, string>) => (permitido('suporte') ? `/admin/suporte/solicitacoes?${new URLSearchParams({ ...Object.fromEntries(grupo), ...extra }).toString()}` : undefined);
  const suporte = dados?.suporte;

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Dashboard" descricao={`Olá, ${primeiroNome(sessao?.usuario.nome ?? '')}. Este é o acompanhamento da operação.`} />
      {sessao?.demonstrativa && (
        <Alerta tom="informacao" titulo="Ambiente de demonstração" className="mb-6">
          Os números usam dados fictícios e são calculados a partir dos mesmos registros das listas.
        </Alerta>
      )}
      <FiltrosPainel planos={dados?.planos} segmentos={dados?.segmentos} />

      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o dashboard" aoTentarNovamente={consulta.recarregar} />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="sec-posicao">
            <CabecalhoSecao variante="admin" id="sec-posicao" titulo="Situação da base hoje" descricao="Retrato das contas e assinaturas nesta data. Não muda com o período." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3 desktop:grid-cols-4">{cartoes('posicao')}</div>
          </section>

          <section aria-labelledby="sec-eventos">
            <CabecalhoSecao variante="admin" id="sec-eventos" titulo="Movimento no período" descricao={`O que aconteceu em ${periodo.charAt(0).toLowerCase()}${periodo.slice(1)}.`} />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">{cartoes('evento')}</div>
          </section>

          <section aria-labelledby="sec-graficos" className="flex flex-col gap-4">
            <CabecalhoSecao variante="admin" id="sec-graficos" titulo="Gráficos" descricao="Cada valor abre os registros que o formam." />
            <div className="grid gap-4 notebook:grid-cols-2">
              <GraficoBarras titulo="Evolução da base" periodo={`${ULTIMOS_12}, contas ao fim de cada mês`} unidade="pessoas" legenda="Contas cadastradas existentes ao fim de cada mês." pontos={dados?.series.evolucao ?? null} carregando={carregando} />
              <GraficoBarras titulo="Novos assinantes" periodo={ULTIMOS_12} unidade="pessoas" legenda="Pessoas que contrataram pela primeira vez em cada mês." pontos={dados?.series.novos ?? null} carregando={carregando} />
              <GraficoBarras titulo="Renovações" periodo={ULTIMOS_12} unidade="renovações" legenda="Renovações confirmadas em cada mês." pontos={dados?.series.renovacoes ?? null} carregando={carregando} />
              <GraficoBarras titulo="Cancelamentos" periodo={ULTIMOS_12} unidade="cancelamentos" legenda="Pedidos de cancelamento registrados em cada mês." pontos={dados?.series.cancelamentos ?? null} carregando={carregando} />
              <GraficoBarras titulo="Assinaturas ativas por plano" periodo={hoje} unidade="assinaturas" legenda="Assinaturas ativas em cada plano." pontos={dados?.series.porPlano ?? null} categorico carregando={carregando} />
              <GraficoBarras titulo="Situação das assinaturas" periodo={hoje} unidade="pessoas" legenda="Cada pessoa aparece em uma única situação." pontos={dados ? serieSituacoes(dados.base, filtro, ROTULOS_SITUACAO) : null} categorico carregando={carregando} />
              <GraficoBarras titulo="Vencimentos previstos" periodo={`Próximos 90 dias a partir de ${formatarData(new Date())}`} unidade="assinaturas" legenda="Assinaturas ativas por prazo até o vencimento." pontos={dados?.series.vencimentos ?? null} carregando={carregando} />
              {suporte && permitido('suporte') && (
                <GraficoBarras
                  titulo="Pedidos de ajuda por situação"
                  periodo={hoje}
                  unidade="pedidos"
                  legenda="Todos os pedidos de ajuda, pela situação atual."
                  pontos={(Object.keys(STATUS_CHAMADO) as StatusChamado[]).map((s) => ({ rotulo: STATUS_CHAMADO[s].texto, valor: suporte.porStatus[s], para: linkSuporte({ status: s }) }))}
                  categorico
                />
              )}
              {suporte && permitido('suporte') && (
                <GraficoBarras
                  titulo="Pedidos de ajuda por categoria"
                  periodo={periodo}
                  unidade="pedidos"
                  legenda="Pedidos abertos no período, por assunto."
                  pontos={suporte.porCategoria.map((c) => ({ rotulo: CATEGORIA_CHAMADO[c.categoria], valor: c.quantidade, para: linkSuporte({ categoria: c.categoria, abertos: 'sim', ...Object.fromEntries(periodoNaBusca(filtro.periodo)) }) }))}
                  categorico
                />
              )}
            </div>
          </section>

          {suporte && permitido('suporte') && (
            <section aria-labelledby="sec-atendimento">
              <CabecalhoSecao variante="admin" id="sec-atendimento" titulo="Atendimento" descricao="Calculado a partir dos registros de abertura e resolução de cada pedido." />
              <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
                <CartaoMetrica titulo="Tempo médio de resolução" valor={suporte.tempoMedioResolucaoHoras} formatar={formatarDuracaoHoras} periodo={suporte.baseTempoMedio ? `${periodo}. Base: ${suporte.baseTempoMedio} ${suporte.baseTempoMedio === 1 ? 'pedido resolvido' : 'pedidos resolvidos'}` : periodo} para={suporte.baseTempoMedio ? linkSuporte({ resolvidos: 'sim', ...Object.fromEntries(periodoNaBusca(filtro.periodo)) }) : undefined} />
                <CartaoMetrica titulo="Encaminhados à FloxHub" valor={suporte.porStatus.encaminhado_floxhub + suporte.porStatus.em_analise_tecnica} unidade="pedidos" periodo={hoje} para={linkSuporte({ grupoStatus: 'com_floxhub' })} />
              </div>
            </section>
          )}

          <section aria-labelledby="sec-mais" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-mais" titulo="Outros acompanhamentos" />
            <ul className="flex flex-col gap-2 text-admin-corpo">
              {permitido('engajamento') && (
                <li>
                  <Link to={`/admin/engajamento?${contexto}`} className="inline-flex min-h-10 items-center gap-1 font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
                    Engajamento autorizado <ArrowRight aria-hidden size={16} />
                  </Link>
                </li>
              )}
              {permitido('relatorios') && (
                <li>
                  <Link to="/admin/relatorios" className="inline-flex min-h-10 items-center gap-1 font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
                    Relatórios <ArrowRight aria-hidden size={16} />
                  </Link>
                </li>
              )}
            </ul>
            <p className="text-admin-legenda text-texto-secundario">Os indicadores de conteúdos, comunicações e finanças entram aqui quando esses módulos forem liberados.</p>
          </section>

          <details className="rounded-grande border border-borda bg-superficie p-5">
            <summary className="cursor-pointer text-admin-subtitulo font-semibold foco-visivel rounded-pequeno">Como cada número é calculado</summary>
            <dl className="mt-4 grid gap-3 text-admin-corpo notebook:grid-cols-2">
              {(dados?.indicadores ?? []).map((i) => (
                <div key={i.id}>
                  <dt className="font-semibold">{i.titulo}</dt>
                  <dd className="text-texto-secundario">{DEFINICOES[i.id]}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>
      )}
    </>
  );
}
