/**
 * B38 · Todas as vendas e B39 · Venda (PROMPT 12, seções 5, 6, 13, 14 e 19). A venda é a mesma
 * contratação do checkout: valores guardados nunca são recalculados. Ações ficam no histórico.
 */
import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useParams, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { Tabela, type ColunaTabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { ROTULO_ESTADO_FINANCEIRO, ROTULO_LIQUIDACAO } from '@/config/financeiro';
import { FiltrosPainel, nomeDoPlano, ROTULOS_SITUACAO, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { AvisoDemonstracao, DialogoJustificativa, idCurto, LinkVenda, NavegacaoFinanceira, NomeAssinante, Selo, SeloEstado, textoMetodo, VoltarCentral } from '@/features/financeiro/comum';
import { DialogoAjuste, DialogoDecisaoReembolso, DialogoPedidoReembolso } from '@/features/financeiro/dialogos';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { carregarBaseAdministrativa } from '@/services/gestao';
import { cancelarCobranca, COLUNAS_EXPORTACAO_VENDAS, exportarVendas, listarVendas, marcarConciliacaoEmAnalise, obterVenda, ROTULO_CONCILIACAO, ROTULO_CRITERIO, ROTULO_OPERACAO, rotuloCobranca, type CriterioData, type FiltroVendas, type LinhaVenda } from '@/services/financeiro';
import type { EstadoFinanceiro, MetodoPagamento, OperacaoAssinatura, Ordenacao, Pagamento } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarData, formatarDataHora, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { descreverPeriodo, formatarDataCivil } from '@/utils/periodos';

const TAMANHO_PAGINA = 20;
const CRITERIOS = (Object.keys(ROTULO_CRITERIO) as CriterioData[]).map((valor) => ({ valor, texto: ROTULO_CRITERIO[valor] }));
const ESTADOS = (Object.keys(ROTULO_ESTADO_FINANCEIRO) as EstadoFinanceiro[]).map((valor) => ({ valor, texto: ROTULO_ESTADO_FINANCEIRO[valor] }));
const OPERACOES = (Object.keys(ROTULO_OPERACAO) as OperacaoAssinatura[]).map((valor) => ({ valor, texto: ROTULO_OPERACAO[valor] }));
const FORMAS = [
  { valor: 'pix', texto: 'PIX' },
  { valor: 'cartao', texto: 'Cartão (todos)' },
  { valor: 'cartao_vista', texto: 'Cartão à vista' },
  { valor: 'cartao_parcelado', texto: 'Cartão parcelado' },
];

type CampoOrdem = 'data' | 'valor' | 'assinante';

function ordenar(linhas: LinhaVenda[], o: Ordenacao<CampoOrdem>): LinhaVenda[] {
  const fator = o.direcao === 'asc' ? 1 : -1;
  return [...linhas].sort((a, b) => fator * (o.campo === 'valor' ? a.valorFinalCentavos - b.valorFinalCentavos : o.campo === 'assinante' ? a.nome.localeCompare(b.nome) : a.criadaEm.localeCompare(b.criadaEm)));
}

/** Filtro da lista a partir da URL, com os mesmos nomes usados pelos indicadores da central. */
function useFiltroVendas(): { filtro: FiltroVendas; forma: string; ordem: Ordenacao<CampoOrdem>; pagina: number } {
  const [p] = useSearchParams();
  const painel = useFiltroPainel('ano');
  const chave = p.toString();
  return useMemo(() => {
    const b = new URLSearchParams(chave);
    const criterio = (CRITERIOS.find((c) => c.valor === b.get('criterio'))?.valor ?? 'contratacao') as CriterioData;
    const metodo = b.get('metodo') === 'pix' || b.get('metodo') === 'cartao' ? (b.get('metodo') as MetodoPagamento) : null;
    const parcelado = b.get('parcelado') === '1' ? true : b.get('parcelado') === '0' ? false : null;
    const forma = metodo === 'cartao' && parcelado !== null ? (parcelado ? 'cartao_parcelado' : 'cartao_vista') : (metodo ?? '');
    const estado = ESTADOS.find((e) => e.valor === b.get('estado'))?.valor ?? null;
    const operacao = OPERACOES.find((e) => e.valor === b.get('operacao'))?.valor ?? null;
    const campo = (['data', 'valor', 'assinante'] as const).find((c) => c === b.get('ordem')) ?? 'data';
    return {
      filtro: { de: painel.periodo.de, ate: painel.periodo.ate, criterio, metodo, parcelado, estado, operacao, planoId: painel.planoId ?? null, confirmadas: b.get('confirmadas') === '1', busca: b.get('busca') ?? '' },
      forma,
      ordem: { campo, direcao: b.get('direcao') === 'asc' ? 'asc' : 'desc' },
      pagina: Math.max(1, Number(b.get('pagina')) || 1),
    };
  }, [chave, painel]);
}

export function VendasAdmin() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const painel = useFiltroPainel('ano');
  const { filtro, forma, ordem, pagina } = useFiltroVendas();
  const consulta = useConsulta(async () => ({ linhas: await listarVendas(operador, filtro), planos: (await carregarBaseAdministrativa()).planos }), [operador, filtro]);
  const [exportando, setExportando] = useState(false);
  const linhas = useMemo(() => ordenar(consulta.dados?.linhas ?? [], ordem), [consulta.dados, ordem]);
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  const definir = (mudancas: Record<string, string | null>) => {
    const novos = new URLSearchParams(parametros);
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novos.set(k, v);
      else novos.delete(k);
    }
    if (!('pagina' in mudancas)) novos.delete('pagina');
    setParametros(novos, { replace: true });
  };
  const descricaoFiltros = [
    descreverPeriodo(painel.periodo),
    `critério: ${ROTULO_CRITERIO[filtro.criterio].toLowerCase()}`,
    filtro.planoId && `plano ${nomeDoPlano(consulta.dados?.planos ?? [], filtro.planoId)}`,
    forma && FORMAS.find((f) => f.valor === forma)?.texto,
    filtro.estado && ROTULO_ESTADO_FINANCEIRO[filtro.estado],
    filtro.operacao && ROTULO_OPERACAO[filtro.operacao],
    filtro.confirmadas && 'só com pagamento confirmado',
    filtro.busca && `busca "${filtro.busca}"`,
  ]
    .filter(Boolean)
    .join('; ');

  const colunas: ColunaTabela<LinhaVenda, string>[] = [
    { chave: 'venda', titulo: 'Venda', cabecalhoLinha: true, render: (v) => <LinkVenda id={v.id}>{idCurto(v.id)}</LinkVenda> },
    { chave: 'assinante', titulo: 'Assinante', ordenavel: true, render: (v) => <NomeAssinante id={v.assinanteId} nome={v.nome} numero={v.numero} /> },
    { chave: 'plano', titulo: 'Plano e versão', render: (v) => `${v.condicoes.planoNome}, versão ${v.condicoes.planoVersao} (${v.condicoes.meses === 1 ? '1 mês' : `${v.condicoes.meses} meses`})` },
    { chave: 'operacao', titulo: 'Operação', render: (v) => ROTULO_OPERACAO[v.operacao] },
    { chave: 'data', titulo: 'Contratação', ordenavel: true, render: (v) => formatarData(v.criadaEm) },
    { chave: 'valor', titulo: 'Valor final', alinhamento: 'direita', ordenavel: true, render: (v) => <span className="numeros-tabulares">{formatarMoeda(v.valorFinalCentavos)}</span> },
    { chave: 'forma', titulo: 'Forma', render: (v) => textoMetodo(v.metodo, v.parcelas) },
    { chave: 'situacao', titulo: 'Situação', render: (v) => <SeloEstado estado={v.estado} /> },
    { chave: 'vigencia', titulo: 'Vigência', render: (v) => (v.vigenciaAte ? `Até ${formatarData(v.vigenciaAte)}` : v.pagamento ? 'Substituída ou encerrada' : 'Sem vigência') },
    { chave: 'origem', titulo: 'Origem', render: (v) => (v.origem === 'aplicativo' ? 'Checkout do aplicativo' : 'Dados de demonstração') },
  ];

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Todas as vendas"
        descricao="Cada contratação, renovação, troca de plano e reativação, com as condições guardadas no momento da venda."
        antes={<VoltarCentral />}
        acoes={
          permitido('vendas', 'exportar') && linhas.length > 0 ? (
            <Botao tamanho="admin" icone={Download} onClick={() => setExportando(true)}>
              Exportar CSV
            </Botao>
          ) : undefined
        }
      />
      <NavegacaoFinanceira />
      <FiltrosPainel planos={consulta.dados?.planos} comSituacao={false} avisoPosicao={false} padrao="ano" observacao={`O período usa: ${ROTULO_CRITERIO[filtro.criterio].toLowerCase()}.`} />
      <section aria-label="Filtros das vendas" className="mb-4 grid gap-3 tablet:grid-cols-2 notebook:grid-cols-4">
        <Seletor tamanho="admin" rotulo="Critério de data" opcoes={CRITERIOS} value={filtro.criterio} onChange={(e) => definir({ criterio: e.target.value })} />
        <Seletor
          tamanho="admin"
          rotulo="Forma de pagamento"
          opcoes={FORMAS}
          opcaoVazia="Todas"
          value={forma}
          onChange={(e) => {
            const v = e.target.value;
            definir({ metodo: v.startsWith('cartao') ? 'cartao' : v || null, parcelado: v === 'cartao_parcelado' ? '1' : v === 'cartao_vista' ? '0' : null });
          }}
        />
        <Seletor tamanho="admin" rotulo="Situação da venda" opcoes={ESTADOS} opcaoVazia="Todas" value={filtro.estado ?? ''} onChange={(e) => definir({ estado: e.target.value || null })} />
        <Seletor tamanho="admin" rotulo="Tipo de operação" opcoes={OPERACOES} opcaoVazia="Todas" value={filtro.operacao ?? ''} onChange={(e) => definir({ operacao: e.target.value || null })} />
        <CampoBusca tamanho="admin" rotulo="Buscar por nome, número ou código" valorInicial={filtro.busca ?? ''} aoBuscar={(t) => definir({ busca: t.trim() || null })} className="tablet:col-span-2" />
        <div className="flex items-end">
          <CaixaSelecao tamanho="admin" rotulo="Só vendas com pagamento confirmado" checked={!!filtro.confirmadas} onChange={(e) => definir({ confirmadas: e.target.checked ? '1' : null })} />
        </div>
      </section>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as vendas" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <p className="mb-3 text-admin-corpo" role="status">
            {consulta.dados ? `${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'venda' : 'vendas'}. Soma dos valores finais: ${formatarMoeda(linhas.reduce((t, v) => t + v.valorFinalCentavos, 0))}.` : 'Carregando'}
          </p>
          <Tabela
            legenda="Vendas"
            colunas={colunas}
            itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
            chaveItem={(v) => v.id}
            ordenacao={ordem}
            aoOrdenar={(o) => definir({ ordem: o.campo, direcao: o.direcao })}
            carregando={consulta.situacao === 'carregando'}
            vazio={<EstadoVazio titulo="Nenhuma venda com esses filtros" descricao="Mude o período, o critério de data ou os filtros." />}
          />
          {linhas.length > 0 && (
            <div className="mt-4">
              <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(n) => definir({ pagina: String(n) })} />
            </div>
          )}
        </>
      )}
      {exportando && (
        <DialogoExportacao
          aberto
          aoFechar={() => setExportando(false)}
          titulo="Exportar vendas"
          descricao={`Filtros: ${descricaoFiltros}.`}
          quantidade={linhas.length}
          colunas={COLUNAS_EXPORTACAO_VENDAS}
          aoExportar={(c) => exportarVendas(operador, filtro, c, descricaoFiltros)}
        />
      )}
    </>
  );
}

/* B39 · Venda */

type Acao = { tipo: 'cancelar'; cobranca: Pagamento } | { tipo: 'pedido' } | { tipo: 'decidir' } | { tipo: 'analise' } | { tipo: 'ajuste' };

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-admin-rotulo text-texto-secundario">{rotulo}</dt>
      <dd className="min-w-0 font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

export function FichaVenda() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterVenda(operador, id), [operador, id]);
  const [acao, setAcao] = useState<Acao | null>(null);
  const concluir = (mensagem: string) => {
    mostrar({ tom: 'sucesso', mensagem });
    consulta.recarregar();
  };

  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível carregar a venda" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!consulta.dados && consulta.situacao === 'carregando') return <Carregando />;
  const f = consulta.dados;
  if (!f) return <EstadoVazio nivelTitulo={1} titulo="Venda não encontrada" descricao="Ela pode ter sido digitada errado no endereço." acao={<BotaoLink to="/admin/financeiro/vendas" tamanho="admin">Ver todas as vendas</BotaoLink>} />;
  const v = f.venda;
  const c = v.condicoes;
  const reembolso = v.pagamento?.reembolso;
  const podePedir = !!v.pagamento && !reembolso && v.pagamento.situacao === 'confirmado' && f.elegivelReembolsoCentavos > 0 && permitido('reembolsos', 'criar');

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={`Venda ${idCurto(v.id)}`}
        descricao={`${ROTULO_OPERACAO[v.operacao]} de ${v.nome}, em ${formatarDataHora(v.criadaEm)}.`}
        antes={
          <BotaoLink to="/admin/financeiro/vendas" tamanho="adminPequeno" variante="terciario">
            Todas as vendas
          </BotaoLink>
        }
        acoes={
          <Botao tamanho="admin" variante="secundario" icone={Printer} onClick={() => window.print()}>
            Imprimir ou salvar em PDF
          </Botao>
        }
      />
      <AvisoDemonstracao />
      <div className="flex flex-col gap-8">
        <section aria-labelledby="sec-resumo" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-resumo" titulo="Resumo" acao={<SeloEstado estado={v.estado} />} />
          <dl className="grid gap-4 rounded-grande border border-borda bg-superficie p-5 tablet:grid-cols-2 notebook:grid-cols-4">
            <Dado rotulo="Valor contratado">{formatarMoeda(v.valorBrutoCentavos)}</Dado>
            <Dado rotulo="Desconto">{v.descontoCentavos ? formatarMoeda(v.descontoCentavos) : 'Nenhum'}</Dado>
            <Dado rotulo="Valor final">{formatarMoeda(v.valorFinalCentavos)}</Dado>
            <Dado rotulo="Valor pago">{v.valorPagoCentavos ? formatarMoeda(v.valorPagoCentavos) : 'Nenhum pagamento confirmado'}</Dado>
            <Dado rotulo="Tarifas estimadas">{formatarMoeda(v.tarifaEstimadaCentavos)}</Dado>
            <Dado rotulo="Tarifas registradas">{v.tarifaRegistradaCentavos === null ? 'Ainda não registradas' : formatarMoeda(v.tarifaRegistradaCentavos)}</Dado>
            <Dado rotulo="Reembolsado">{formatarMoeda(v.reembolsadoCentavos)}</Dado>
            <Dado rotulo="Estornado">{formatarMoeda(v.estornadoCentavos)}</Dado>
            <Dado rotulo="Em contestação">{formatarMoeda(v.contestadoCentavos)}</Dado>
            <Dado rotulo="Ajustes">{formatarMoeda(v.ajustesCentavos)}</Dado>
            <Dado rotulo={v.liquidoDefinitivo ? 'Líquido' : 'Líquido (estimado)'}>{formatarMoeda(v.liquidoCentavos)}</Dado>
            <Dado rotulo="Origem">{v.origem === 'aplicativo' ? 'Checkout do aplicativo' : 'Dados de demonstração'}</Dado>
          </dl>
        </section>

        <section aria-labelledby="sec-contrato" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-contrato" titulo="Contratação e assinante" descricao="Condições guardadas na venda. Mudanças posteriores no plano não alteram este registro." />
          <dl className="grid gap-4 rounded-grande border border-borda bg-superficie p-5 tablet:grid-cols-2 notebook:grid-cols-4">
            <Dado rotulo="Assinante">
              <NomeAssinante id={v.assinanteId} nome={v.nome} numero={v.numero} />
            </Dado>
            <Dado rotulo="Situação da assinatura">{f.situacaoAssinatura ? ROTULOS_SITUACAO[f.situacaoAssinatura as keyof typeof ROTULOS_SITUACAO] : 'Sem assinatura'}</Dado>
            <Dado rotulo="Plano e versão">{`${c.planoNome}, versão ${c.planoVersao}`}</Dado>
            <Dado rotulo="Duração">{c.meses === 1 ? '1 mês' : `${c.meses} meses`}</Dado>
            <Dado rotulo="Forma de pagamento">{textoMetodo(v.metodo, v.parcelas)}</Dado>
            <Dado rotulo="Cobrança">{c.cobranca === 'recorrente' ? 'Renovação automática possível' : 'Pagamento único do período'}</Dado>
            <Dado rotulo="Confirmação">{v.confirmadaEm ? formatarDataHora(v.confirmadaEm) : 'Sem confirmação'}</Dado>
            <Dado rotulo="Vigência">{v.vigenciaAte ? `Até ${formatarData(v.vigenciaAte)}` : 'Não é a venda vigente'}</Dado>
          </dl>
          {f.plano && f.plano.beneficios.length > 0 && (
            <p className="text-admin-corpo text-texto-secundario">Benefícios do plano hoje: {f.plano.beneficios.join('; ')}.</p>
          )}
        </section>

        <section aria-labelledby="sec-cobrancas" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-cobrancas" titulo="Cobranças" descricao="Tentativas da mesma venda, da mais antiga à mais recente. Cobrança confirmada não se cancela; segue pelo reembolso." />
          <Tabela
            legenda="Cobranças da venda"
            colunas={[
              { chave: 'codigo', titulo: 'Código', cabecalhoLinha: true, render: (p) => p.codigo },
              { chave: 'criado', titulo: 'Criada em', render: (p) => formatarDataHora(p.criadoEm) },
              { chave: 'forma', titulo: 'Forma', render: (p) => textoMetodo(p.metodo, p.parcelas) },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (p) => formatarMoeda(p.valorCentavos) },
              { chave: 'situacao', titulo: 'Situação', render: (p) => rotuloCobranca(p.situacao) },
              { chave: 'confirmado', titulo: 'Confirmada em', render: (p) => (p.confirmadoEm ? formatarDataHora(p.confirmadoEm) : '') },
              {
                chave: 'acoes',
                titulo: 'Ações',
                render: (p) =>
                  f.podeCancelarCobranca?.id === p.id && permitido('transacoes', 'gerenciar') ? (
                    <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setAcao({ tipo: 'cancelar', cobranca: p })}>
                      Cancelar cobrança
                    </Botao>
                  ) : (
                    ''
                  ),
              },
            ]}
            itens={v.cobrancas}
            chaveItem={(p) => p.id}
            vazio={<EstadoVazio titulo="Nenhuma cobrança" />}
          />
        </section>

        {v.parcelasFinanceiras.length > 0 && (
          <section aria-labelledby="sec-parcelas" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-parcelas" titulo="Parcelas, tarifas e liquidação" descricao="Parcelar é diferente de renovação automática. Datas e tarifas seguem os parâmetros da versão guardada na cobrança." />
            <Tabela
              legenda="Parcelas da venda"
              colunas={[
                { chave: 'parcela', titulo: 'Parcela', cabecalhoLinha: true, render: (p) => `${p.numero} de ${p.de}` },
                { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (p) => formatarMoeda(p.valorCentavos) },
                { chave: 'estimada', titulo: 'Tarifa estimada', alinhamento: 'direita', render: (p) => formatarMoeda(p.tarifaEstimadaCentavos) },
                { chave: 'registrada', titulo: 'Tarifa registrada', alinhamento: 'direita', render: (p) => (p.externo?.liquidadoEm ? formatarMoeda(p.externo.tarifaCentavos) : 'Ainda não') },
                { chave: 'prevista', titulo: 'Liquidação prevista', render: (p) => formatarDataCivil(p.liquidacaoPrevista) },
                { chave: 'situacao', titulo: 'Situação', render: (p) => (p.situacao === 'liquidada' && p.externo?.liquidadoEm ? `Liquidada em ${formatarDataCivil(p.externo.liquidadoEm)}` : ROTULO_LIQUIDACAO[p.situacao]) },
              ]}
              itens={v.parcelasFinanceiras}
              chaveItem={(p) => `${p.pagamentoId}:${p.numero}`}
              vazio={null}
            />
          </section>
        )}

        <section aria-labelledby="sec-distribuicao" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-distribuicao" titulo="Distribuição financeira prevista" descricao={`Regra ${v.distribuicao.regraVersao}, guardada com a venda. O repasse real entre as beneficiárias chega com o split; nada é transferido aqui.`} />
          {v.distribuicao.valida ? (
            <dl className="grid gap-4 rounded-grande border border-borda bg-superficie p-5 tablet:grid-cols-2">
              <Dado rotulo="FloxHub">{formatarMoeda(v.distribuicao.floxhubCentavos)}</Dado>
              <Dado rotulo="365 Todo Santo Dia">{formatarMoeda(v.distribuicao.casa365Centavos)}</Dado>
            </dl>
          ) : (
            <Alerta tom="erro" titulo="Valor abaixo do repasse previsto">
              O valor desta venda não cobre a regra financeira aprovada. A divisão não é calculada; a venda precisa de análise.
            </Alerta>
          )}
        </section>

        <section aria-labelledby="sec-reembolso" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-reembolso" titulo="Reembolso" />
          {reembolso ? (
            <dl className="grid gap-4 rounded-grande border border-borda bg-superficie p-5 tablet:grid-cols-2 notebook:grid-cols-4">
              <Dado rotulo="Pedido em">{formatarDataHora(reembolso.solicitadaEm)}</Dado>
              <Dado rotulo="Pedido por">{reembolso.origem === 'equipe' ? 'Equipe, a pedido da pessoa' : 'A própria pessoa, no aplicativo'}</Dado>
              <Dado rotulo="Motivo">{reembolso.motivo || 'Não informado'}</Dado>
              <Dado rotulo="Situação">{reembolso.situacao === 'aprovado' ? 'Aprovado' : reembolso.situacao === 'recusado' ? 'Recusado' : 'Em análise'}</Dado>
              <Dado rotulo="Valor original">{formatarMoeda(v.pagamento?.valorCentavos ?? 0)}</Dado>
              <Dado rotulo="Valor pedido">{reembolso.valorSolicitadoCentavos ? formatarMoeda(reembolso.valorSolicitadoCentavos) : 'Não informado'}</Dado>
              <Dado rotulo="Valor elegível">{formatarMoeda(f.elegivelReembolsoCentavos)}</Dado>
              <Dado rotulo="Valor aprovado">{reembolso.valorAprovadoCentavos ? formatarMoeda(reembolso.valorAprovadoCentavos) : 'Nenhum'}</Dado>
              {reembolso.decididoEm && (
                <Dado rotulo="Decisão">
                  {formatarDataHora(reembolso.decididoEm)}, por {reembolso.decididoPor}. {reembolso.justificativa}
                </Dado>
              )}
            </dl>
          ) : (
            <p className="text-admin-corpo text-texto-secundario">Nenhum pedido de reembolso para esta venda.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {reembolso?.situacao === 'em_analise' && permitido('reembolsos', 'aprovar') && (
              <Botao tamanho="admin" onClick={() => setAcao({ tipo: 'decidir' })}>
                Decidir pedido
              </Botao>
            )}
            {podePedir && (
              <Botao tamanho="admin" variante="secundario" onClick={() => setAcao({ tipo: 'pedido' })}>
                Registrar pedido de reembolso
              </Botao>
            )}
          </div>
        </section>

        {v.ocorrencias.length > 0 && (
          <section aria-labelledby="sec-ocorrencias" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-ocorrencias" titulo="Estornos e contestações" descricao="Informados pelo provedor. A transação original fica preservada; nenhuma decisão é presumida." />
            <ul className="flex flex-col gap-2 text-admin-corpo">
              {v.ocorrencias.map((o) => (
                <li key={o.id} className="rounded-grande border border-borda bg-superficie p-4">
                  <span className="font-semibold">{o.tipo === 'estorno' ? 'Estorno' : 'Contestação (chargeback)'}</span> de {formatarMoeda(o.valorCentavos)} em {formatarDataHora(o.ocorridaEm)}. Motivo informado: {o.motivoReportado}. {o.resultado ? `Resultado: ${o.resultado}.` : 'Sem decisão do provedor até agora.'}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="sec-conciliacao" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-conciliacao" titulo="Conciliação" acao={v.pagamento ? <Selo tom={f.conciliacao.situacao === 'conciliado' ? 'sucesso' : f.conciliacao.situacao === 'pendente' ? 'informacao' : 'atencao'}>{ROTULO_CONCILIACAO[f.conciliacao.situacao]}</Selo> : undefined} />
          {v.pagamento ? (
            <>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-admin-corpo">
                {f.conciliacao.motivos.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              {f.conciliacao.analise && (
                <p className="text-admin-corpo text-texto-secundario">
                  Em análise desde {formatarDataHora(f.conciliacao.analise.em)}, por {f.conciliacao.analise.por}: {f.conciliacao.analise.observacao}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {(f.conciliacao.situacao === 'divergencia' || f.conciliacao.situacao === 'ausente') && permitido('conciliacao', 'gerenciar') && (
                  <Botao tamanho="admin" variante="secundario" onClick={() => setAcao({ tipo: 'analise' })}>
                    Marcar em análise
                  </Botao>
                )}
                {permitido('ajustes_financeiros', 'criar') && (
                  <Botao tamanho="admin" variante="secundario" onClick={() => setAcao({ tipo: 'ajuste' })}>
                    Registrar ajuste
                  </Botao>
                )}
              </div>
            </>
          ) : (
            <p className="text-admin-corpo text-texto-secundario">Sem pagamento confirmado, não há o que conciliar.</p>
          )}
          {v.ajustes.length > 0 && (
            <Tabela
              legenda="Ajustes financeiros"
              colunas={[
                { chave: 'em', titulo: 'Registrado em', render: (a) => formatarDataHora(a.registradoEm) },
                { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', cabecalhoLinha: true, render: (a) => `${a.valorCentavos > 0 ? 'Crédito' : 'Débito'} de ${formatarMoeda(Math.abs(a.valorCentavos))}` },
                { chave: 'motivo', titulo: 'Motivo', render: (a) => a.motivo },
                { chave: 'por', titulo: 'Responsável', render: (a) => a.registradoPor },
              ]}
              itens={v.ajustes}
              chaveItem={(a) => a.id}
              vazio={null}
            />
          )}
        </section>

        <section aria-labelledby="sec-transacoes" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-transacoes" titulo="Transações da venda" descricao="Cada tipo é um registro próprio, com identificador interno. O identificador do provedor chega na integração." />
          <Tabela
            legenda="Transações da venda"
            colunas={[
              { chave: 'data', titulo: 'Data', render: (t) => formatarDataHora(t.data) },
              { chave: 'tipo', titulo: 'Tipo', cabecalhoLinha: true, render: (t) => t.descricao },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (t) => `${t.sentido === 'saida' ? '− ' : ''}${formatarMoeda(t.valorCentavos)}` },
              { chave: 'situacao', titulo: 'Situação', render: (t) => t.situacao },
              { chave: 'id', titulo: 'Identificador interno', render: (t) => <span className="text-admin-legenda wrap-anywhere">{t.id}</span> },
            ]}
            itens={f.transacoes}
            chaveItem={(t) => t.id}
            vazio={<EstadoVazio titulo="Nenhuma transação" />}
          />
        </section>

        <section aria-labelledby="sec-historico" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-historico" titulo="Histórico" descricao="Alterações financeiras e eventos da assinatura ligados a esta venda." />
          <Tabela
            legenda="Histórico da venda"
            colunas={[
              { chave: 'em', titulo: 'Quando', render: (h) => formatarDataHora(h.em) },
              { chave: 'texto', titulo: 'O que aconteceu', cabecalhoLinha: true, render: (h) => h.texto },
              { chave: 'por', titulo: 'Responsável', render: (h) => h.por },
            ]}
            itens={[...f.historico.map((h) => ({ id: h.id, em: h.em, texto: h.detalhe, por: h.por })), ...f.eventosAssinatura.map((e, i) => ({ id: `evento-${i}`, em: e.em, texto: e.texto, por: 'Sistema' }))].sort((a, b) => b.em.localeCompare(a.em))}
            chaveItem={(h) => h.id}
            vazio={<EstadoVazio titulo="Nenhum registro no histórico" />}
          />
        </section>
      </div>

      {acao?.tipo === 'cancelar' && (
        <DialogoJustificativa
          titulo="Cancelar cobrança"
          descricao={`Cobrança ${acao.cobranca.codigo}, ${rotuloCobranca(acao.cobranca.situacao).toLowerCase()}. A pessoa poderá gerar outra pelo aplicativo.`}
          textoConfirmar="Cancelar cobrança"
          critico
          aoFechar={() => setAcao(null)}
          aoConfirmar={async (j) => {
            await cancelarCobranca(operador, acao.cobranca.id, j);
            concluir('Cobrança cancelada. A alteração ficou no histórico.');
          }}
          aviso={<Alerta tom="informacao" titulo="Simulação">Nenhum código PIX real existe para ser invalidado. Nada é enviado à pessoa.</Alerta>}
        />
      )}
      {acao?.tipo === 'pedido' && v.pagamento && <DialogoPedidoReembolso pagamento={v.pagamento} elegivelCentavos={f.elegivelReembolsoCentavos} aoFechar={() => setAcao(null)} aoConcluir={() => concluir('Pedido de reembolso registrado em análise.')} />}
      {acao?.tipo === 'decidir' && v.pagamento && <DialogoDecisaoReembolso pagamento={v.pagamento} elegivelCentavos={f.elegivelReembolsoCentavos} aoFechar={() => setAcao(null)} aoConcluir={() => concluir('Decisão registrada no histórico.')} />}
      {acao?.tipo === 'analise' && (
        <DialogoJustificativa
          titulo="Marcar conciliação em análise"
          descricao="A diferença continua visível e nenhum valor é alterado. Use para indicar que alguém está verificando."
          rotulo="Observação"
          textoConfirmar="Marcar em análise"
          aoFechar={() => setAcao(null)}
          aoConfirmar={async (o) => {
            await marcarConciliacaoEmAnalise(operador, v.id, o);
            concluir('Conciliação marcada em análise.');
          }}
        />
      )}
      {acao?.tipo === 'ajuste' && <DialogoAjuste vendaId={v.id} aoFechar={() => setAcao(null)} aoConcluir={() => concluir('Ajuste registrado. O líquido e a conciliação foram atualizados.')} />}
    </>
  );
}
