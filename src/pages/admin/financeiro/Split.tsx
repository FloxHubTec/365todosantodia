/**
 * B40 · Distribuição financeira (painel do 365 e demonstrativo por venda), B40V · Distribuição da
 * venda, B40S · Simulador de split e B40C · Conciliação do split (PROMPT 13, seções 4, 7 a 12, 14
 * e 22). Os números vêm dos mesmos lançamentos das carteiras; nada é dividido de verdade.
 */
import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { Tabela } from '@/components/ui/Tabela';
import { NOME_BENEFICIARIO, ROTULO_MODALIDADE, ROTULO_RESPONSAVEL } from '@/config/split';
import { FiltrosPainel, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { centavosDoTexto, idCurto, LinkVenda, linkTexto, NavegacaoFinanceira, NomeAssinante, Selo, textoDeCentavos, textoMetodo, VoltarCentral } from '@/features/financeiro/comum';
import { FechamentoStella, textoTaxa } from '@/features/financeiro/FechamentoStella';
import { AvisoSplit, CartaoIndicadorSplit, NavegacaoSplit, SeloDistribuicao, SeloLancamento } from '@/features/financeiro/split';
import { useConsulta } from '@/hooks/useConsulta';
import { listarDistribuicoes, obterConciliacaoSplit, obterDistribuicaoVenda, obterPainelSplit, regraParaSimular, simular, type FiltroDistribuicao } from '@/services/split';
import type { MetodoPagamento, ModalidadeTarifas, ResponsabilidadeTarifas, ResponsavelTarifa } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { dataCivil, formatarDataHora, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { descreverPeriodo, formatarDataCivil } from '@/utils/periodos';
import { entraNoFechamento, fechamentoDaVenda, ROTULO_SITUACAO_DISTRIBUICAO, ROTULO_TIPO_LANCAMENTO, type ResultadoSimulacao, type SituacaoConciliacaoSplit, type SituacaoDistribuicao } from '@/utils/split';

const TAMANHO_PAGINA = 20;
const SITUACOES = (Object.keys(ROTULO_SITUACAO_DISTRIBUICAO) as SituacaoDistribuicao[]).map((valor) => ({ valor, texto: ROTULO_SITUACAO_DISTRIBUICAO[valor] }));
const FORMAS = [
  { valor: 'pix', texto: 'PIX' },
  { valor: 'cartao', texto: 'Cartão' },
];

function useDefinir() {
  const [parametros, setParametros] = useSearchParams();
  return (mudancas: Record<string, string | null>) => {
    const novos = new URLSearchParams(parametros);
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novos.set(k, v);
      else novos.delete(k);
    }
    if (!('pagina' in mudancas)) novos.delete('pagina');
    setParametros(novos, { replace: true });
  };
}

/* ---------- B40 · Distribuição financeira ---------- */

export function DistribuicaoFinanceira() {
  const operador = useOperador();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const filtroPainel = useFiltroPainel('ano');
  const { de, ate } = filtroPainel.periodo;
  const filtro: FiltroDistribuicao = {
    de,
    ate,
    situacao: (parametros.get('situacao') as SituacaoDistribuicao | null) || null,
    metodo: (parametros.get('metodo') as MetodoPagamento | null) || null,
    confirmadas: parametros.get('confirmadas') === '1',
    comAjuste: parametros.get('comAjuste') === '1',
    busca: parametros.get('busca') ?? '',
  };
  const chave = JSON.stringify(filtro);
  const painel = useConsulta(() => obterPainelSplit(operador, 'casa365', { de, ate }), [operador, de, ate]);
  const consulta = useConsulta(() => listarDistribuicoes(operador, filtro), [operador, chave]);
  const linhas = consulta.dados ?? [];
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  const p = painel.dados;

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Distribuição financeira" descricao="Como o valor de cada venda se divide entre FloxHub e 365 Todo Santo Dia, pela regra guardada na venda." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <NavegacaoSplit />
      <AvisoSplit />
      <FiltrosPainel comSituacao={false} avisoPosicao={false} padrao="ano" observacao="Vendas pela data da confirmação do pagamento. Saldos e recebimentos são a posição de hoje." />
      {painel.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o painel" descricao={mensagemDeErro(painel.erro)} aoTentarNovamente={painel.recarregar} />
      ) : (
        <section aria-labelledby="sec-painel-365" className="mb-8 flex flex-col gap-4">
          <CabecalhoSecao
            variante="admin"
            id="sec-painel-365"
            titulo="Painel do 365 Todo Santo Dia"
            descricao={p ? `${descreverPeriodo(filtroPainel.periodo)}. Regra vigente ${p.regraVigente.versao}: ${formatarMoeda(p.regraVigente.valorMesFloxhubCentavos)} por mês contratado para a FloxHub.` : 'Carregando'}
          />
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
            {!p && <CartaoMetrica titulo="Vendas da plataforma" valor={null} periodo="" carregando />}
          </div>
        </section>
      )}
      <FechamentoStella operador={operador} de={de} ate={ate} />
      <section aria-labelledby="sec-dist-lista" className="flex flex-col gap-3">
        <CabecalhoSecao variante="admin" id="sec-dist-lista" titulo="Distribuição por venda" descricao="O que cada venda deixa para a Stella Domus depois da FloxHub, da taxa do Asaas e do imposto." />
        <div className="grid gap-3 tablet:grid-cols-2 notebook:grid-cols-4" role="group" aria-label="Filtros da distribuição">
          <Seletor tamanho="admin" rotulo="Situação" opcoes={SITUACOES} opcaoVazia="Todas" value={filtro.situacao ?? ''} onChange={(e) => definir({ situacao: e.target.value || null })} />
          <Seletor tamanho="admin" rotulo="Forma de pagamento" opcoes={FORMAS} opcaoVazia="Todas" value={filtro.metodo ?? ''} onChange={(e) => definir({ metodo: e.target.value || null })} />
          <CampoBusca tamanho="admin" rotulo="Buscar por nome, número ou plano" valorInicial={filtro.busca ?? ''} aoBuscar={(t) => definir({ busca: t.trim() || null })} className="tablet:col-span-2" />
          <CaixaSelecao tamanho="admin" rotulo="Só com pagamento confirmado" checked={!!filtro.confirmadas} onChange={(e) => definir({ confirmadas: e.target.checked ? '1' : null })} />
          <CaixaSelecao tamanho="admin" rotulo="Só com reembolso, estorno ou ajuste" checked={!!filtro.comAjuste} onChange={(e) => definir({ comAjuste: e.target.checked ? '1' : null })} />
        </div>
        {consulta.situacao === 'erro' ? (
          <EstadoErro tamanho="admin" titulo="Não foi possível carregar a distribuição" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
        ) : (
          <>
            <p className="text-admin-corpo" role="status">
              {consulta.dados
                ? `${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'venda' : 'vendas'}. FloxHub: ${formatarMoeda(linhas.reduce((t, d) => t + d.floxhubBrutoCentavos, 0))}. 365: ${formatarMoeda(linhas.reduce((t, d) => t + d.casa365BrutoCentavos, 0))}.`
                : 'Carregando'}
            </p>
            <Tabela
              legenda="Distribuição por venda"
              colunas={[
                { chave: 'data', titulo: 'Referência', render: (d) => formatarDataCivil(d.referencia) },
                { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (d) => <NomeAssinante id={d.assinanteId} nome={d.nome} numero={d.numero} /> },
                { chave: 'plano', titulo: 'Plano', render: (d) => `${d.planoNome}, ${textoMetodo(d.metodo, d.parcelas)}` },
                { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (d) => formatarMoeda(d.valorBrutoCentavos) },
                { chave: 'floxhub', titulo: 'FloxHub', alinhamento: 'direita', render: (d) => formatarMoeda(d.floxhubBrutoCentavos) },
                { chave: 'tarifas', titulo: 'Taxa do Asaas', alinhamento: 'direita', render: (d) => textoTaxa(fechamentoDaVenda(d)) },
                { chave: 'imposto', titulo: 'Imposto', alinhamento: 'direita', render: (d) => formatarMoeda(d.impostoCentavos) },
                { chave: 'casa365', titulo: 'Sobra para a Stella Domus', alinhamento: 'direita', render: (d) => (entraNoFechamento(d) ? formatarMoeda(fechamentoDaVenda(d).sobraCentavos) : 'Não se aplica') },
                { chave: 'situacao', titulo: 'Situação', render: (d) => <SeloDistribuicao situacao={d.situacao} /> },
                { chave: 'ver', titulo: 'Demonstrativo', render: (d) => <LinkDistribuicao id={d.vendaId}>{`Ver ${idCurto(d.vendaId)}`}</LinkDistribuicao> },
              ]}
              itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
              chaveItem={(d) => d.vendaId}
              carregando={consulta.situacao === 'carregando'}
              vazio={<EstadoVazio titulo="Nenhuma venda com esses filtros" descricao="Mude o período ou os filtros." />}
            />
            {linhas.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(n) => definir({ pagina: String(n) })} />}
          </>
        )}
      </section>
    </>
  );
}

/* ---------- B40V · Distribuição da venda ---------- */

export function DistribuicaoVenda() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const consulta = useConsulta(() => obterDistribuicaoVenda(operador, id), [operador, id]);
  const f = consulta.dados;
  const voltar = <VoltarDistribuicao />;
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível carregar a distribuição" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (consulta.situacao === 'carregando' && !f) return <Carregando />;
  if (!f)
    return (
      <>
        <CabecalhoPagina variante="admin" titulo="Venda sem distribuição" descricao="A venda não existe ou não teve pagamento confirmado nem cobrança em aberto." antes={voltar} />
      </>
    );
  const d = f.distribuicao;
  const tipoCobranca = f.cobranca === 'recorrente' ? 'Assinatura mensal recorrente: cada cobrança mensal é uma venda própria, distribuída quando é confirmada.' : d.parcelas > 1 ? `Plano de ${d.meses} meses parcelado em ${d.parcelas} vezes: a remuneração total da FloxHub é dividida pelas parcelas.` : `Plano de ${d.meses} ${d.meses === 1 ? 'mês' : 'meses'} pago de uma vez.`;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo={`Distribuição da venda ${idCurto(d.vendaId)}`} descricao={`${d.nome} · ${d.planoNome} · ${textoMetodo(d.metodo, d.parcelas)}`} antes={voltar} />
      <AvisoSplit />
      <div className="flex flex-col gap-8">
        <section aria-labelledby="sec-dv-resumo" className="flex flex-col gap-4">
          <CabecalhoSecao variante="admin" id="sec-dv-resumo" titulo="Resumo" descricao={tipoCobranca} />
          <div className="flex flex-wrap items-center gap-3">
            <SeloDistribuicao situacao={d.situacao} />
            <span className="text-admin-corpo text-texto-secundario">Referência: {formatarDataCivil(d.referencia)}</span>
            <LinkVenda id={d.vendaId}>Abrir a ficha da venda</LinkVenda>
          </div>
          {d.motivo && <Alerta tom={d.situacao === 'incompativel' ? 'erro' : 'informacao'} titulo={d.motivo} />}
          {d.viabilidade.alertas.map((a) => (
            <Alerta key={a.texto} tom={a.tipo === 'desconto' ? 'informacao' : 'erro'} titulo={a.texto} />
          ))}
          <dl className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
            {[
              ['Assinante', `${d.nome}${d.numero ? ` (${d.numero})` : ''}`],
              ['Plano e duração', `${d.planoNome}, ${d.meses} ${d.meses === 1 ? 'mês' : 'meses'}`],
              ['Valor bruto da venda', formatarMoeda(d.valorBrutoCentavos)],
              ['Valor confirmado', formatarMoeda(d.valorPagoCentavos)],
              ['Regra financeira', d.regraEncontrada ? `${d.regra.versao}: ${formatarMoeda(d.regra.valorMesFloxhubCentavos)} por mês` : `${d.versaoGuardada} não encontrada. Calculado pela regra ${d.regra.versao} (${formatarMoeda(d.regra.valorMesFloxhubCentavos)} por mês)`],
              ['Repasse bruto FloxHub', formatarMoeda(d.floxhubBrutoCentavos)],
              ['Repasse bruto 365', formatarMoeda(d.casa365BrutoCentavos)],
              ['Tarifas', `${formatarMoeda(d.tarifas.total)} (FloxHub ${formatarMoeda(d.tarifas.floxhub)}, 365 ${formatarMoeda(d.tarifas.casa365)}, sem responsável ${formatarMoeda(d.tarifas.semResponsavel)})`],
              ['Imposto da 365', formatarMoeda(d.impostoCentavos)],
              ['Líquido FloxHub', formatarMoeda(d.liquidoFloxhubCentavos)],
              ['Líquido 365', formatarMoeda(d.liquido365Centavos)],
              ['Responsabilidade pelas tarifas', ROTULO_MODALIDADE[d.regra.tarifas.modalidade]],
            ].map(([t, v]) => (
              <div key={t} className="rounded-medio border border-borda bg-superficie p-4">
                <dt className="text-admin-legenda text-texto-secundario">{t}</dt>
                <dd className="text-admin-corpo font-semibold numeros-tabulares">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="sec-dv-parcelas" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-dv-parcelas" titulo="Distribuição por parcela" descricao="Cada parcela leva a mesma proporção; o arredondamento fica na última e a soma fecha no total. Disponível só depois da liquidação." />
          <Tabela
            legenda="Distribuição por parcela"
            colunas={[
              { chave: 'parcela', titulo: 'Parcela', cabecalhoLinha: true, render: (p) => `${p.numero} de ${p.de}` },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (p) => formatarMoeda(p.valorCentavos) },
              { chave: 'floxhub', titulo: 'FloxHub', alinhamento: 'direita', render: (p) => formatarMoeda(p.floxhubCentavos) },
              { chave: 'casa365', titulo: '365', alinhamento: 'direita', render: (p) => formatarMoeda(p.casa365Centavos) },
              { chave: 'tarifa', titulo: 'Tarifa', alinhamento: 'direita', render: (p) => formatarMoeda(p.tarifa.total) },
              { chave: 'liquidacao', titulo: 'Liquidação', render: (p) => (p.liquidadoEm ? `Liquidada em ${formatarDataCivil(p.liquidadoEm)}` : `Prevista para ${formatarDataCivil(p.liquidacaoPrevista)}`) },
              { chave: 'situacao', titulo: 'Situação', render: (p) => <Selo tom={p.situacao === 'liquidada' ? 'sucesso' : p.situacao === 'prevista' ? 'informacao' : 'atencao'}>{{ prevista: 'A liquidar', liquidada: 'Liquidada', retida: 'Retida', cancelada: 'Cancelada' }[p.situacao]}</Selo> },
            ]}
            itens={d.parcelasSplit}
            chaveItem={(p) => `${p.pagamentoId}-${p.numero}`}
            vazio={<EstadoVazio titulo="Nenhuma parcela ainda" descricao="A distribuição começa quando o pagamento é confirmado." />}
          />
        </section>
        <section aria-labelledby="sec-dv-ajustes" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-dv-ajustes" titulo="Reembolsos, estornos e ajustes" descricao="Registros próprios ligados à venda. A divisão entre as empresas ainda depende de decisão (PD-155); a venda original não é alterada." />
          <Tabela
            legenda="Ajustes da venda"
            colunas={[
              { chave: 'em', titulo: 'Quando', render: (a) => formatarDataHora(a.em) },
              { chave: 'tipo', titulo: 'O que houve', cabecalhoLinha: true, render: (a) => a.descricao },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (a) => formatarMoeda(a.valorCentavos) },
              { chave: 'afetados', titulo: 'Empresas afetadas', render: (a) => a.afetados.map((b) => NOME_BENEFICIARIO[b]).join(' e ') },
              { chave: 'tarifa', titulo: 'Tarifa não recuperada', alinhamento: 'direita', render: (a) => formatarMoeda(a.tarifaNaoRecuperadaCentavos) },
              { chave: 'saldo', titulo: 'Efeito no saldo', render: (a) => (a.bloqueiaVenda ? 'Valores da venda reservados nas duas carteiras' : 'Informativo, divisão a definir') },
            ]}
            itens={d.ajustes}
            chaveItem={(a) => a.id}
            vazio={<EstadoVazio titulo="Nenhum ajuste nesta venda" />}
          />
        </section>
        <section aria-labelledby="sec-dv-conc" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-dv-conc" titulo="Conciliação do split" descricao="Origem de cada valor e o que o provedor de pagamento registrou. Diferenças ficam visíveis." />
          {f.conciliacao.divergencias.map((t) => (
            <Alerta key={t} tom="erro" titulo={t} />
          ))}
          <TabelaItensConciliacao itens={f.conciliacao.itens} />
        </section>
        <section aria-labelledby="sec-dv-lanc" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-dv-lanc" titulo="Lançamentos nas carteiras" descricao="Só as carteiras que você pode consultar." />
          <Tabela
            legenda="Lançamentos da venda"
            colunas={[
              { chave: 'data', titulo: 'Data', render: (l) => formatarDataCivil(l.data) },
              { chave: 'empresa', titulo: 'Carteira', render: (l) => NOME_BENEFICIARIO[l.beneficiario] },
              { chave: 'tipo', titulo: 'Tipo', cabecalhoLinha: true, render: (l) => ROTULO_TIPO_LANCAMENTO[l.tipo] },
              { chave: 'entrada', titulo: 'Entrada', alinhamento: 'direita', render: (l) => formatarMoeda(l.entradaCentavos) },
              { chave: 'saida', titulo: 'Saída', alinhamento: 'direita', render: (l) => formatarMoeda(l.saidaCentavos) },
              { chave: 'status', titulo: 'Situação', render: (l) => <SeloLancamento status={l.status} /> },
            ]}
            itens={f.lancamentos}
            chaveItem={(l) => l.id}
            vazio={<EstadoVazio titulo="Nenhum lançamento visível" descricao="As carteiras aparecem para quem tem acesso a elas." />}
          />
        </section>
      </div>
    </>
  );
}

function VoltarDistribuicao() {
  return (
    <BotaoLink to="/admin/financeiro/distribuicao" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Distribuição financeira
    </BotaoLink>
  );
}

/** Demonstrativo da venda: quem chega aqui já tem acesso à distribuição. */
export function LinkDistribuicao({ id, children }: { id: string; children: string }) {
  return (
    <Link to={`/admin/financeiro/distribuicao/${id}`} className={linkTexto}>
      {children}
    </Link>
  );
}

export function TabelaItensConciliacao({ itens }: { itens: Array<{ item: string; interno: number | null; externo: number | null; diferenca: number | null; origem: string }> }) {
  const valor = (nome: string, v: number | null) => (v === null ? 'Sem registro' : nome === 'Liquidações' ? formatarNumero(v) : formatarMoeda(v));
  return (
    <Tabela
      legenda="Itens da conciliação do split"
      colunas={[
        { chave: 'item', titulo: 'Item', cabecalhoLinha: true, render: (i) => i.item },
        { chave: 'interno', titulo: 'Previsto ou registrado aqui', alinhamento: 'direita', render: (i) => valor(i.item, i.interno) },
        { chave: 'externo', titulo: 'Provedor ou conferência', alinhamento: 'direita', render: (i) => (i.externo === null ? 'Não se aplica' : valor(i.item, i.externo)) },
        { chave: 'diferenca', titulo: 'Diferença', alinhamento: 'direita', render: (i) => (i.diferenca === null || i.item === 'Liquidações' ? '' : i.diferenca === 0 ? 'Nenhuma' : formatarMoeda(i.diferenca)) },
        { chave: 'origem', titulo: 'Origem do valor', render: (i) => i.origem },
      ]}
      itens={itens}
      chaveItem={(i) => i.item}
      vazio={null}
    />
  );
}

/* ---------- B40S · Simulador de split ---------- */

const RESPONSAVEIS: Array<{ valor: ResponsavelTarifa; texto: string }> = (['floxhub', 'casa365', 'rateio', 'a_definir'] as ResponsavelTarifa[]).map((valor) => ({ valor, texto: ROTULO_RESPONSAVEL[valor] }));
const MODALIDADES = (Object.keys(ROTULO_MODALIDADE) as ModalidadeTarifas[]).filter((m) => m !== 'por_tipo').map((valor) => ({ valor, texto: ROTULO_MODALIDADE[valor] }));

export function SimuladorSplit() {
  const operador = useOperador();
  const regra = useConsulta(() => regraParaSimular(operador), [operador]);
  const [resultado, setResultado] = useState<ResultadoSimulacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [metodo, setMetodo] = useState<MetodoPagamento>('cartao');
  const [modalidade, setModalidade] = useState<ModalidadeTarifas>('a_definir');
  const [tarifaPropria, setTarifaPropria] = useState(false);

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErro(null);
    const f = new FormData(e.currentTarget);
    const texto = (k: string) => String(f.get(k) ?? '');
    const valor = centavosDoTexto(texto('valor'));
    const desconto = texto('desconto').trim() ? centavosDoTexto(texto('desconto')) : 0;
    const valorMes = centavosDoTexto(texto('valorMes'));
    const meses = Number(texto('meses'));
    const parcelas = metodo === 'pix' ? 1 : Number(texto('parcelas'));
    const rateio = Number(texto('rateio').replace(',', '.'));
    if (valor === null || valor <= 0 || desconto === null || valorMes === null || valorMes <= 0 || !Number.isInteger(meses) || meses < 1 || meses > 36) {
      setResultado(null);
      setErro('Informe valor, duração entre 1 e 36 meses e valor por mês da FloxHub maiores que zero. Use números como 120,00.');
      return;
    }
    const fixo = tarifaPropria ? centavosDoTexto(texto('tarifaFixa') || '0') : 0;
    const pct = tarifaPropria ? Number((texto('tarifaPercentual') || '0').replace(',', '.')) : 0;
    if (tarifaPropria && (fixo === null || !Number.isFinite(pct) || pct < 0 || pct > 100)) {
      setResultado(null);
      setErro('Informe a tarifa em reais e o percentual entre 0 e 100.');
      return;
    }
    const responsabilidade: ResponsabilidadeTarifas = {
      modalidade,
      responsavel: (texto('responsavel') as 'floxhub' | 'casa365') || 'casa365',
      rateioFloxhubBp: Number.isFinite(rateio) ? Math.round(Math.min(100, Math.max(0, rateio)) * 100) : 5000,
      porForma: { pix: (texto('pix') as ResponsavelTarifa) || 'a_definir', cartao: (texto('cartao') as ResponsavelTarifa) || 'a_definir' },
      porTipo: {},
    };
    try {
      setResultado(
        simular(operador, {
          valorCentavos: valor,
          meses,
          metodo,
          parcelas,
          descontoCentavos: desconto,
          tarifa: tarifaPropria ? { fixoCentavos: fixo ?? 0, percentualBp: Math.round(pct * 100) } : null,
          responsabilidade,
          valorMesFloxhubCentavos: valorMes,
          hoje: dataCivil(),
        }),
      );
    } catch (x) {
      setErro(mensagemDeErro(x));
    }
  };

  if (regra.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o simulador" descricao={mensagemDeErro(regra.erro)} aoTentarNovamente={regra.recarregar} />;
  if (!regra.dados) return <Carregando />;
  const r = regra.dados;
  const v = resultado?.viabilidade;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Simulador de split" descricao="Teste valores, duração, forma de pagamento, desconto e tarifas. A simulação não cria venda, cobrança nem lançamento." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <NavegacaoSplit />
      <form onSubmit={enviar} className="mb-8 flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label="Dados da simulação">
        <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
          <Campo tamanho="admin" rotulo="Valor da contratação (R$)" name="valor" inputMode="decimal" defaultValue="1.440,00" obrigatorio />
          <Campo tamanho="admin" rotulo="Duração em meses" name="meses" type="number" min={1} max={36} defaultValue="12" obrigatorio />
          <Seletor tamanho="admin" rotulo="Forma de pagamento" opcoes={FORMAS} value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPagamento)} />
          <Seletor tamanho="admin" rotulo="Parcelas" name="parcelas" opcoes={Array.from({ length: 12 }, (_, i) => ({ valor: String(i + 1), texto: i === 0 ? 'À vista' : `${i + 1} vezes` }))} defaultValue="12" disabled={metodo === 'pix'} />
          <Campo tamanho="admin" rotulo="Desconto (R$)" name="desconto" inputMode="decimal" defaultValue="0,00" />
          <Campo tamanho="admin" rotulo="Valor por mês da FloxHub (R$)" name="valorMes" inputMode="decimal" defaultValue={textoDeCentavos(r.valorMesFloxhubCentavos)} ajuda={`Regra vigente ${r.versao}. Mude para testar uma versão futura.`} obrigatorio />
        </div>
        <CaixaSelecao tamanho="admin" rotulo="Informar uma tarifa para a simulação (sem marcar, usa os parâmetros de demonstração)" checked={tarifaPropria} onChange={(e) => setTarifaPropria(e.target.checked)} />
        {tarifaPropria && (
          <div className="grid gap-4 tablet:grid-cols-2">
            <Campo tamanho="admin" rotulo="Tarifa fixa por parcela (R$)" name="tarifaFixa" inputMode="decimal" defaultValue="0,00" />
            <Campo tamanho="admin" rotulo="Tarifa percentual por parcela (%)" name="tarifaPercentual" inputMode="decimal" defaultValue="3" />
          </div>
        )}
        <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
          <Seletor tamanho="admin" rotulo="Quem arca com as tarifas" opcoes={MODALIDADES} value={modalidade} onChange={(e) => setModalidade(e.target.value as ModalidadeTarifas)} />
          {modalidade === 'unica' && <Seletor tamanho="admin" rotulo="Empresa" name="responsavel" opcoes={RESPONSAVEIS.filter((x) => x.valor === 'floxhub' || x.valor === 'casa365')} defaultValue="casa365" />}
          {modalidade === 'rateio' && <Campo tamanho="admin" rotulo="Parte da FloxHub no rateio (%)" name="rateio" inputMode="decimal" defaultValue="50" />}
          {modalidade === 'por_forma' && (
            <>
              <Seletor tamanho="admin" rotulo="Tarifa do PIX" name="pix" opcoes={RESPONSAVEIS} defaultValue="casa365" />
              <Seletor tamanho="admin" rotulo="Tarifa do cartão" name="cartao" opcoes={RESPONSAVEIS} defaultValue="rateio" />
              <Campo tamanho="admin" rotulo="Parte da FloxHub no rateio (%)" name="rateio" inputMode="decimal" defaultValue="50" />
            </>
          )}
        </div>
        {erro && <Alerta tom="erro" titulo={erro} />}
        <div>
          <Botao type="submit" tamanho="admin">
            Simular
          </Botao>
        </div>
      </form>
      {resultado && v && (
        <section aria-labelledby="sec-sim-resultado" className="flex flex-col gap-4" aria-live="polite">
          <CabecalhoSecao variante="admin" id="sec-sim-resultado" titulo="Resultado da simulação" descricao="Estimativa com dados informados. Não é garantia de recebimento nem prazo do provedor." />
          {v.alertas.map((a) => (
            <Alerta key={a.texto} tom={a.tipo === 'desconto' ? 'informacao' : 'erro'} titulo={a.tipo === 'desconto' ? 'Desconto' : 'Incompatível: precisa de tratamento comercial'}>
              {a.texto}
            </Alerta>
          ))}
          {v.compativel && <Alerta tom="sucesso" titulo="A divisão é compatível com a remuneração fixa da FloxHub" />}
          <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
            <CartaoMetrica titulo="Valor bruto" valor={v.brutoCentavos} formatar={formatarMoeda} periodo={v.descontoCentavos ? `Valor final ${formatarMoeda(v.finalCentavos)} depois do desconto` : 'Sem desconto'} />
            <CartaoMetrica titulo="Remuneração contratual FloxHub" valor={v.floxhubCentavos} formatar={formatarMoeda} periodo="Valor por mês vezes a duração" />
            <CartaoMetrica titulo="Valor bruto 365" valor={v.casa365Centavos} formatar={formatarMoeda} periodo="Valor final menos a remuneração da FloxHub" />
            <CartaoMetrica titulo="Tarifas" valor={resultado.tarifas.total} formatar={formatarMoeda} periodo={`FloxHub ${formatarMoeda(resultado.tarifas.floxhub)}, 365 ${formatarMoeda(resultado.tarifas.casa365)}, sem responsável ${formatarMoeda(resultado.tarifas.semResponsavel)}`} />
            <CartaoMetrica titulo="Líquido FloxHub" valor={resultado.liquidoFloxhubCentavos} formatar={formatarMoeda} periodo="Repasse menos tarifas atribuídas" />
            <CartaoMetrica titulo="Líquido 365" valor={resultado.liquido365Centavos} formatar={formatarMoeda} periodo="Repasse menos tarifas atribuídas" />
          </div>
          <Tabela
            legenda="Distribuição e recebimento por parcela"
            colunas={[
              { chave: 'parcela', titulo: 'Parcela', cabecalhoLinha: true, render: (p) => String(p.numero) },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (p) => formatarMoeda(p.valorCentavos) },
              { chave: 'floxhub', titulo: 'FloxHub', alinhamento: 'direita', render: (p) => formatarMoeda(p.floxhubCentavos) },
              { chave: 'casa365', titulo: '365', alinhamento: 'direita', render: (p) => formatarMoeda(p.casa365Centavos) },
              { chave: 'tarifa', titulo: 'Tarifa', alinhamento: 'direita', render: (p) => formatarMoeda(p.tarifa.total) },
              { chave: 'lf', titulo: 'Líquido FloxHub', alinhamento: 'direita', render: (p) => formatarMoeda(p.liquidoFloxhubCentavos) },
              { chave: 'l365', titulo: 'Líquido 365', alinhamento: 'direita', render: (p) => formatarMoeda(p.liquido365Centavos) },
              { chave: 'data', titulo: 'Recebimento estimado', render: (p) => formatarDataCivil(p.recebimentoEstimado) },
            ]}
            itens={resultado.parcelas}
            chaveItem={(p) => String(p.numero)}
            vazio={null}
          />
        </section>
      )}
    </>
  );
}

/* ---------- B40C · Conciliação do split ---------- */

const ROTULO_CONC: Record<SituacaoConciliacaoSplit, string> = { conciliado: 'Conciliado', pendente: 'Aguardando liquidação', divergencia: 'Com divergência' };
const TOM_CONC: Record<SituacaoConciliacaoSplit, 'sucesso' | 'informacao' | 'erro'> = { conciliado: 'sucesso', pendente: 'informacao', divergencia: 'erro' };

export function ConciliacaoSplitAdmin() {
  const operador = useOperador();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const situacao = (parametros.get('situacao') as SituacaoConciliacaoSplit | null) || null;
  const consulta = useConsulta(() => obterConciliacaoSplit(operador, situacao), [operador, situacao]);
  const d = consulta.dados;
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const linhas = d?.linhas ?? [];
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Conciliação do split" descricao="Valor da venda, confirmado, tarifas, distribuição prevista e registrada, líquidos, liquidações, extratos e saques, comparados venda a venda." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <NavegacaoSplit />
      <AvisoSplit />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a conciliação do split" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por situação">
            <Botao tamanho="adminPequeno" variante={situacao === null ? 'primario' : 'secundario'} aria-pressed={situacao === null} onClick={() => definir({ situacao: null })}>
              {`Todas (${formatarNumero(d.contagem.conciliado + d.contagem.pendente + d.contagem.divergencia)})`}
            </Botao>
            {(Object.keys(ROTULO_CONC) as SituacaoConciliacaoSplit[]).map((s) => (
              <Botao key={s} tamanho="adminPequeno" variante={situacao === s ? 'primario' : 'secundario'} aria-pressed={situacao === s} onClick={() => definir({ situacao: s })}>
                {`${ROTULO_CONC[s]} (${formatarNumero(d.contagem[s])})`}
              </Botao>
            ))}
          </div>
          <Tabela
            legenda="Conciliação do split por venda"
            colunas={[
              { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (l) => <NomeAssinante id={l.distribuicao.assinanteId} nome={l.distribuicao.nome} numero={l.distribuicao.numero} /> },
              { chave: 'valor', titulo: 'Valor da venda', alinhamento: 'direita', render: (l) => formatarMoeda(l.distribuicao.valorBrutoCentavos) },
              { chave: 'situacao', titulo: 'Situação', render: (l) => <Selo tom={TOM_CONC[l.situacao]}>{ROTULO_CONC[l.situacao]}</Selo> },
              { chave: 'motivo', titulo: 'O que não fecha', render: (l) => l.divergencias.join(' ') || 'Nada' },
              { chave: 'ver', titulo: 'Origem dos valores', render: (l) => <LinkDistribuicao id={l.vendaId}>{`Investigar ${idCurto(l.vendaId)}`}</LinkDistribuicao> },
            ]}
            itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
            chaveItem={(l) => l.vendaId}
            vazio={<EstadoVazio titulo="Nenhuma venda nesta situação" />}
          />
          {linhas.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(n) => definir({ pagina: String(n) })} />}
          {d.carteiras.length > 0 && (
            <section aria-labelledby="sec-conc-carteiras" className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" id="sec-conc-carteiras" titulo="Conferência das carteiras" descricao="O saldo vem só dos lançamentos; saques nunca passam do liquidado." />
              <Tabela
                legenda="Conferência das carteiras"
                colunas={[
                  { chave: 'empresa', titulo: 'Carteira', cabecalhoLinha: true, render: (c) => NOME_BENEFICIARIO[c.beneficiario] },
                  { chave: 'liquidado', titulo: 'Liquidado líquido', alinhamento: 'direita', render: (c) => formatarMoeda(c.liquidadoCentavos) },
                  { chave: 'reservado', titulo: 'Tarifas reservadas', alinhamento: 'direita', render: (c) => formatarMoeda(c.reservadoCentavos) },
                  { chave: 'sacado', titulo: 'Saques', alinhamento: 'direita', render: (c) => formatarMoeda(c.sacadoCentavos) },
                  { chave: 'disponivel', titulo: 'Disponível', alinhamento: 'direita', render: (c) => formatarMoeda(c.disponivelCentavos) },
                  { chave: 'confere', titulo: 'Situação', render: (c) => <Selo tom={c.confere ? 'sucesso' : 'erro'}>{c.confere ? 'Confere' : 'Não confere'}</Selo> },
                ]}
                itens={d.carteiras}
                chaveItem={(c) => c.beneficiario}
                vazio={null}
              />
            </section>
          )}
        </div>
      )}
    </>
  );
}
