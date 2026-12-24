/**
 * B37 · Central financeira (PROMPT 12, seções 2 a 4) e C18 · Financeiro consolidado (ADM Master).
 * Cada número vem dos mesmos filtros da lista que ele abre; previsão nunca aparece como receita.
 */
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Tabela } from '@/components/ui/Tabela';
import { NOME_BENEFICIARIO } from '@/config/split';
import { FiltrosPainel, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { GraficoBarras } from '@/features/administracao/GraficoBarras';
import { AvisoDemonstracao, linkTexto, NavegacaoFinanceira } from '@/features/financeiro/comum';
import { CartaoIndicadorSplit } from '@/features/financeiro/split';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { obterCentralFinanceira, obterConsolidado, type IndicadorFinanceiro } from '@/services/financeiro';
import { obterPainelSplit } from '@/services/split';
import type { ModuloChave } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarDataHora, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { descreverPeriodo } from '@/utils/periodos';

/** Módulo exigido pela tela de destino de cada indicador. */
function moduloDoDestino(para: string): ModuloChave {
  if (para.startsWith('/admin/financeiro/vendas')) return 'vendas';
  if (para.startsWith('/admin/financeiro/a-receber')) return 'recebimentos';
  if (para.startsWith('/admin/assinaturas')) return 'assinaturas';
  return 'transacoes';
}

export function CentralFinanceira() {
  const operador = useOperador();
  const permitido = usePermissao();
  const filtro = useFiltroPainel('ano');
  const { de, ate } = filtro.periodo;
  const consulta = useConsulta(() => obterCentralFinanceira(operador, { de, ate }), [operador, de, ate]);
  const dados = consulta.dados;
  const carregando = consulta.situacao === 'carregando' && !dados;
  const periodo = descreverPeriodo(filtro.periodo);
  const destino = (para: string) => (permitido(moduloDoDestino(para)) ? para : undefined);

  const cartao = (i: IndicadorFinanceiro) => (
    <CartaoMetrica key={i.chave} titulo={i.titulo} valor={i.valor} formatar={i.formato === 'moeda' ? formatarMoeda : formatarNumero} periodo={`${i.criterio}${i.complemento ? `. ${i.complemento.charAt(0).toUpperCase()}${i.complemento.slice(1)}` : ''}`} para={destino(i.para)} carregando={carregando} />
  );
  const grupo = (chaves: string[]) => (dados?.indicadores ?? []).filter((i) => chaves.includes(i.chave)).map(cartao);

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Central financeira" descricao="Vendas, pagamentos, recebimentos e devoluções. Cada número abre os registros que o formam." />
      <NavegacaoFinanceira />
      <AvisoDemonstracao />
      <FiltrosPainel comSituacao={false} avisoPosicao={false} padrao="ano" observacao="Cada indicador informa o critério de data que usa." />

      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a central financeira" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <div className="flex flex-col gap-10">
          {dados && dados.alertas.length > 0 && (
            <section aria-labelledby="sec-alertas" className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" id="sec-alertas" titulo="Pontos de atenção" />
              {dados.alertas.map((a) => (
                <Alerta key={a.texto} tom="atencao" titulo={a.texto}>
                  <Link to={a.para} className={linkTexto}>
                    Ver registros
                  </Link>
                </Alerta>
              ))}
            </section>
          )}

          <section aria-labelledby="sec-vendas">
            <CabecalhoSecao variante="admin" id="sec-vendas" titulo="Vendas e receita" descricao={`${periodo}. Receita bruta é o que foi confirmado; líquida desconta tarifas, reembolsos e estornos.`} />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3 desktop:grid-cols-4">{grupo(['vendas', 'contratado', 'bruta', 'liquida', 'renovacoes', 'reativacoes', 'cancelamentos'])}</div>
          </section>

          <section aria-labelledby="sec-pagamentos">
            <CabecalhoSecao variante="admin" id="sec-pagamentos" titulo="Pagamentos" descricao="Cobranças pela situação de cada uma. Pendente não é receita." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">{grupo(['confirmados', 'pendentes', 'recusados', 'expirados'])}</div>
          </section>

          <section aria-labelledby="sec-recebimentos">
            <CabecalhoSecao variante="admin" id="sec-recebimentos" titulo="Recebimentos" descricao="Liquidado é o que o provedor de pagamento liberou. A receber e projeção são previsões pelos prazos demonstrativos." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">{grupo(['liquidados', 'a_receber', 'projecao', 'tarifas'])}</div>
          </section>

          <section aria-labelledby="sec-devolucoes">
            <CabecalhoSecao variante="admin" id="sec-devolucoes" titulo="Reembolsos, estornos e contestações" descricao="Cada um tem registro próprio e preserva a transação original." />
            <div className="grid gap-4 tablet:grid-cols-3">{grupo(['reembolsos', 'estornos', 'contestacoes'])}</div>
          </section>

          <section aria-labelledby="sec-graficos" className="flex flex-col gap-4">
            <CabecalhoSecao variante="admin" id="sec-graficos" titulo="Gráficos" descricao="Cada valor abre os registros que o formam. Também disponíveis em tabela." />
            <div className="grid gap-4 notebook:grid-cols-2">
              {(dados?.graficos ?? []).map((g) => (
                <GraficoBarras
                  key={g.chave}
                  titulo={g.titulo}
                  periodo={g.chave === 'futuros' ? 'Próximos 12 meses a partir de hoje' : periodo}
                  unidade={g.unidade}
                  legenda={g.legenda}
                  pontos={g.pontos.map((p) => ({ ...p, para: p.para && permitido(moduloDoDestino(p.para)) ? p.para : undefined }))}
                  categorico={g.categorico}
                  formatar={g.formato === 'moeda' ? formatarMoeda : undefined}
                />
              ))}
              {carregando && <Carregando />}
            </div>
          </section>

          <details className="rounded-grande border border-borda bg-superficie p-5">
            <summary className="cursor-pointer text-admin-subtitulo font-semibold foco-visivel rounded-pequeno">Como cada número é calculado</summary>
            <dl className="mt-4 grid gap-3 text-admin-corpo notebook:grid-cols-2">
              {(dados?.indicadores ?? []).map((i) => (
                <div key={i.chave}>
                  <dt className="font-semibold">{i.titulo}</dt>
                  <dd className="text-texto-secundario">
                    {i.definicao} Critério: {i.criterio.charAt(0).toLowerCase()}
                    {i.criterio.slice(1)}.
                  </dd>
                </div>
              ))}
            </dl>
          </details>

          {permitido('relatorios') && (
            <p className="text-admin-corpo">
              <Link to="/admin/relatorios#financeiros" className={`inline-flex min-h-10 items-center gap-1 ${linkTexto}`}>
                Relatórios financeiros <ArrowRight aria-hidden size={16} />
              </Link>
            </p>
          )}
        </div>
      )}
    </>
  );
}

/* C18 · Financeiro consolidado (ADM Master) */

export function FinanceiroConsolidado() {
  const operador = useOperador();
  const filtro = useFiltroPainel('ano');
  const { de, ate } = filtro.periodo;
  const consulta = useConsulta(() => obterConsolidado(operador, { de, ate }), [operador, de, ate]);
  const painel = useConsulta(() => obterPainelSplit(operador, 'floxhub', { de, ate }), [operador, de, ate]);
  const d = consulta.dados;
  const p = painel.dados;
  const periodo = descreverPeriodo(filtro.periodo);
  const m = (v: number | undefined) => (v === undefined ? null : v);

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Financeiro consolidado" descricao="Visão das duas beneficiárias pela regra financeira de cada venda, com tarifas e recebimentos. Divisão prevista: o repasse real chega com o split." />
      <AvisoDemonstracao />
      <FiltrosPainel comSituacao={false} avisoPosicao={false} padrao="ano" observacao="Vendas pela data do pagamento." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o consolidado" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="sec-painel-floxhub" className="flex flex-col gap-4">
            <CabecalhoSecao variante="admin" id="sec-painel-floxhub" titulo="Painel financeiro FloxHub" descricao="Cada número abre os registros que o formam. Saldos e recebimentos são a posição de hoje." />
            {painel.situacao === 'erro' && <EstadoErro tamanho="admin" titulo="Não foi possível carregar o painel FloxHub" descricao={mensagemDeErro(painel.erro)} aoTentarNovamente={painel.recarregar} />}
            {p && p.alertas.length > 0 && (
              <ul className="flex flex-col gap-2">
                {p.alertas.map((a) => (
                  <li key={a.texto}>
                    <Alerta tom="atencao" titulo={a.texto} />
                  </li>
                ))}
              </ul>
            )}
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
              {(p?.indicadores ?? []).map((i) => (
                <CartaoIndicadorSplit key={i.chave} i={i} />
              ))}
            </div>
            {p && p.carteiras.length > 0 && (
              <Tabela
                legenda="Carteiras das duas empresas"
                colunas={[
                  { chave: 'empresa', titulo: 'Carteira', cabecalhoLinha: true, render: (c) => <Link to={`/admin/financeiro/carteira?beneficiario=${c.beneficiario}`} className={linkTexto}>{NOME_BENEFICIARIO[c.beneficiario]}</Link> },
                  { chave: 'disponivel', titulo: 'Disponível', alinhamento: 'direita', render: (c) => formatarMoeda(c.disponivelCentavos) },
                  { chave: 'receber', titulo: 'A receber', alinhamento: 'direita', render: (c) => formatarMoeda(c.aReceberCentavos) },
                  { chave: 'reservado', titulo: 'Reservado', alinhamento: 'direita', render: (c) => formatarMoeda(c.bloqueadoCentavos) },
                  { chave: 'processamento', titulo: 'Em processamento', alinhamento: 'direita', render: (c) => formatarMoeda(c.emProcessamentoCentavos) },
                  { chave: 'transferido', titulo: 'Transferido', alinhamento: 'direita', render: (c) => formatarMoeda(c.transferidoCentavos) },
                  { chave: 'tarifas', titulo: 'Tarifas atribuídas', alinhamento: 'direita', render: (c) => formatarMoeda(c.tarifasCentavos) },
                ]}
                itens={p.carteiras}
                chaveItem={(c) => c.beneficiario}
                vazio={null}
              />
            )}
          </section>
          <section aria-labelledby="sec-divisao">
            <CabecalhoSecao variante="admin" id="sec-divisao" titulo="Divisão prevista das vendas" descricao={`${periodo}. Regra vigente ${p?.regraVigente.versao ?? ''}: ${p ? formatarMoeda(p.regraVigente.valorMesFloxhubCentavos) : ''} por mês contratado para a FloxHub; o restante para o 365 Todo Santo Dia. Cada venda usa a versão guardada nela.`} />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
              <CartaoMetrica titulo="Vendas confirmadas" valor={m(d.vendas)} periodo={periodo} para={`/admin/financeiro/vendas?periodo=personalizado&de=${de}&ate=${ate}&criterio=pagamento`} />
              <CartaoMetrica titulo="Valor pago" valor={m(d.brutoCentavos)} formatar={formatarMoeda} periodo={periodo} />
              <CartaoMetrica titulo="Parte da FloxHub (prevista)" valor={m(d.floxhubCentavos)} formatar={formatarMoeda} periodo={periodo} />
              <CartaoMetrica titulo="Parte do 365 (prevista)" valor={m(d.casa365Centavos)} formatar={formatarMoeda} periodo={periodo} />
            </div>
            {d.invalidas > 0 && (
              <Alerta tom="erro" titulo={`${formatarNumero(d.invalidas)} ${d.invalidas === 1 ? 'venda tem' : 'vendas têm'} valor abaixo do repasse previsto`} className="mt-4">
                A divisão não fecha pela regra aprovada. Confira os planos e as condições guardadas nessas vendas.
              </Alerta>
            )}
          </section>
          <section aria-labelledby="sec-tarifas-c18">
            <CabecalhoSecao variante="admin" id="sec-tarifas-c18" titulo="Tarifas e recebimentos" descricao="Quem arca com as tarifas ainda depende de decisão (PENDENCIAS). Posição de hoje para a receber." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
              <CartaoMetrica titulo="Tarifas estimadas" valor={m(d.tarifaEstimadaCentavos)} formatar={formatarMoeda} periodo={periodo} para="/admin/financeiro/tarifas" />
              <CartaoMetrica titulo="Tarifas registradas" valor={m(d.tarifaRegistradaCentavos)} formatar={formatarMoeda} periodo={periodo} para="/admin/financeiro/tarifas" />
              <CartaoMetrica titulo="A receber" valor={m(d.aReceberCentavos)} formatar={formatarMoeda} periodo="Posição de hoje" para="/admin/financeiro/a-receber" />
              <CartaoMetrica titulo="Retido por contestação" valor={m(d.contestacaoCentavos)} formatar={formatarMoeda} periodo="Posição de hoje" para="/master/financeiro/ocorrencias" />
            </div>
          </section>
          <section aria-labelledby="sec-hist-c18" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-hist-c18" titulo="Últimas alterações financeiras" descricao="Somente inserção: nada é editado sem deixar registro." />
            <Tabela
              legenda="Últimas alterações financeiras"
              colunas={[
                { chave: 'em', titulo: 'Quando', render: (h) => formatarDataHora(h.em) },
                { chave: 'acao', titulo: 'O que mudou', cabecalhoLinha: true, render: (h) => h.detalhe },
                { chave: 'por', titulo: 'Responsável', render: (h) => h.por },
              ]}
              itens={d.historico}
              chaveItem={(h) => h.id}
              vazio={<EstadoVazio titulo="Nenhuma alteração registrada" />}
            />
          </section>
        </div>
      )}
    </>
  );
}
