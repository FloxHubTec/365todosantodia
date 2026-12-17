/**
 * B41 · Carteira, B42 · Extrato, B43 · Recebimentos futuros (com antecipação calculada), B44 ·
 * Saques, B44D · Saque, B45 · Solicitar saque e C20 · Todos os saques (PROMPT 13, seções 15 a 20).
 * Saldos vêm só dos lançamentos; cada empresa vê a própria carteira e o ADM Master consulta as duas.
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, Download, Wallet } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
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
import { useAvisos } from '@/components/feedback/Avisos';
import { LIMITES_SAQUE, NOME_BENEFICIARIO, ROTULO_SITUACAO_SAQUE, TOM_SITUACAO_SAQUE } from '@/config/split';
import { useOperador } from '@/features/administracao/comum';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { centavosDoTexto, idCurto, linkTexto, NavegacaoFinanceira, Selo, textoDeCentavos, textoMetodo, VoltarCentral } from '@/features/financeiro/comum';
import { AvisoSplit, NavegacaoSplit, SeloLancamento, TrocaCarteira, useCarteiraDaBusca } from '@/features/financeiro/split';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { COLUNAS_EXPORTACAO_EXTRATO, exportarExtrato, listarExtrato, listarSaques, obterCarteira, obterRecebimentosFuturos, obterSaque, prepararSaque, solicitarSaque, type FiltroExtrato } from '@/services/split';
import type { BeneficiarioChave, Saque } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarDataHora, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';
import { ROTULO_STATUS_LANCAMENTO, ROTULO_TIPO_LANCAMENTO, type Lancamento, type StatusLancamento, type TipoLancamento } from '@/utils/split';

const TAMANHO_PAGINA = 25;
const TIPOS = (Object.keys(ROTULO_TIPO_LANCAMENTO) as TipoLancamento[]).map((valor) => ({ valor, texto: ROTULO_TIPO_LANCAMENTO[valor] }));
const STATUS = (Object.keys(ROTULO_STATUS_LANCAMENTO) as StatusLancamento[]).map((valor) => ({ valor, texto: ROTULO_STATUS_LANCAMENTO[valor] }));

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

function SemCarteira() {
  return <EstadoVazio titulo="Nenhuma carteira para consultar" descricao="Seu acesso não inclui uma carteira. Fale com o ADM Master se precisar." />;
}

function Cabecalho({ titulo, descricao, b, visiveis, acoes }: { titulo: string; descricao: string; b: BeneficiarioChave; visiveis: BeneficiarioChave[]; acoes?: React.ReactNode }) {
  return (
    <>
      <CabecalhoPagina variante="admin" titulo={`${titulo} · ${NOME_BENEFICIARIO[b]}`} descricao={descricao} antes={<VoltarCentral />} acoes={acoes} />
      <NavegacaoFinanceira />
      <NavegacaoSplit />
      <TrocaCarteira atual={b} visiveis={visiveis} />
      <AvisoSplit />
    </>
  );
}

const linkCarteira = (para: string, b: BeneficiarioChave, extra = '') => `${para}?beneficiario=${b}${extra}`;

/* ---------- B41 · Carteira ---------- */

export function CarteiraAdmin() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { beneficiario: b, visiveis } = useCarteiraDaBusca();
  const consulta = useConsulta(() => (b ? obterCarteira(operador, b) : Promise.resolve(null)), [operador, b]);
  if (!b) return <SemCarteira />;
  const d = consulta.dados;
  const c = d?.carteira;
  return (
    <>
      <Cabecalho
        titulo="Carteira"
        descricao="Saldos calculados dos lançamentos. Ninguém altera saldo à mão e não há guarda própria de recursos."
        b={b}
        visiveis={visiveis}
        acoes={
          d?.proprio && permitido('saques', 'criar') ? (
            <BotaoLink to="/admin/financeiro/saques/novo" tamanho="admin" icone={Wallet}>
              Solicitar saque
            </BotaoLink>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a carteira" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !c || !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          {!d.proprio && <Alerta tom="informacao" titulo="Consulta somente leitura">Esta carteira é de outra empresa. Você pode consultar, mas não pode movimentar.</Alerta>}
          <section aria-labelledby="sec-cart-saldos">
            <CabecalhoSecao variante="admin" id="sec-cart-saldos" titulo="Posição de hoje" descricao={`Carteira ${d.beneficiario.carteiraId}. Conta de destino: ${d.beneficiario.contaDestino.descricao}.`} />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
              <CartaoMetrica titulo="Saldo disponível" valor={c.disponivelCentavos} formatar={formatarMoeda} periodo="Liquidado menos tarifas, reservas e saques" para={linkCarteira('/admin/financeiro/extrato', b, '&status=disponivel')} />
              <CartaoMetrica titulo="A receber" valor={c.aReceberCentavos} formatar={formatarMoeda} periodo="Parcelas confirmadas ainda não liquidadas" para={linkCarteira('/admin/financeiro/recebimentos-futuros', b)} />
              <CartaoMetrica titulo="Pendente" valor={c.pendenteCentavos} formatar={formatarMoeda} periodo="Vendas aguardando pagamento" para={linkCarteira('/admin/financeiro/extrato', b, '&tipo=venda_pendente')} />
              <CartaoMetrica titulo="Reservado" valor={c.bloqueadoCentavos} formatar={formatarMoeda} periodo="Reembolso, estorno, contestação ou tarifa sem responsável" para={linkCarteira('/admin/financeiro/extrato', b, '&status=bloqueado')} />
              <CartaoMetrica titulo="Reservado por prazo" valor={c.reservadoPrazoCentavos} formatar={formatarMoeda} periodo="Liberado depois do prazo de reembolso" para={linkCarteira('/admin/financeiro/extrato', b, '&status=reservado')} />
              <CartaoMetrica titulo="Imposto da 365" valor={c.impostosCentavos} formatar={formatarMoeda} periodo="Descontado da parte do 365" para={linkCarteira('/admin/financeiro/extrato', b, '&tipo=imposto')} />
              <CartaoMetrica titulo="Em processamento" valor={c.emProcessamentoCentavos} formatar={formatarMoeda} periodo="Saques simulados em andamento" para={linkCarteira('/admin/financeiro/saques', b, '&situacao=em_processamento')} />
              <CartaoMetrica titulo="Transferido" valor={c.transferidoCentavos} formatar={formatarMoeda} periodo="Saques simulados concluídos" para={linkCarteira('/admin/financeiro/saques', b, '&situacao=concluido')} />
              <CartaoMetrica titulo="Tarifas atribuídas" valor={c.tarifasCentavos} formatar={formatarMoeda} periodo={`Mais ${formatarMoeda(c.tarifasReservadasCentavos)} sem responsável definido`} para={linkCarteira('/admin/financeiro/extrato', b, '&tipo=tarifa')} />
              <CartaoMetrica titulo="Ajustes" valor={c.ajustesCentavos} formatar={formatarMoeda} periodo="Informativos: divisão a definir" para={linkCarteira('/admin/financeiro/extrato', b, '&tipo=ajuste')} />
            </div>
          </section>
          <section aria-labelledby="sec-cart-ultimos" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-cart-ultimos" titulo="Últimos lançamentos" />
            <TabelaLancamentos itens={d.ultimos} legenda="Últimos lançamentos" />
            <div>
              <BotaoLink to={linkCarteira('/admin/financeiro/extrato', b)} tamanho="adminPequeno" variante="secundario">
                Ver o extrato completo
              </BotaoLink>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function TabelaLancamentos({ itens, legenda, carregando }: { itens: Lancamento[]; legenda: string; carregando?: boolean }) {
  return (
    <Tabela
      legenda={legenda}
      colunas={[
        { chave: 'data', titulo: 'Data', render: (l) => formatarDataCivil(l.data) },
        { chave: 'tipo', titulo: 'Tipo', render: (l) => ROTULO_TIPO_LANCAMENTO[l.tipo] },
        { chave: 'descricao', titulo: 'Descrição', cabecalhoLinha: true, render: (l) => l.descricao },
        {
          chave: 'origem',
          titulo: 'Venda ou saque',
          render: (l) =>
            l.vendaId ? (
              <Link to={`/admin/financeiro/distribuicao/${l.vendaId}`} className={linkTexto}>{`Venda ${idCurto(l.vendaId)}`}</Link>
            ) : l.saqueId ? (
              <Link to={`/admin/financeiro/saques/${l.saqueId}`} className={linkTexto}>
                {l.identificador}
              </Link>
            ) : (
              l.identificador
            ),
        },
        { chave: 'entrada', titulo: 'Entrada', alinhamento: 'direita', render: (l) => (l.entradaCentavos ? formatarMoeda(l.entradaCentavos) : '') },
        { chave: 'saida', titulo: 'Saída', alinhamento: 'direita', render: (l) => (l.saidaCentavos ? formatarMoeda(l.saidaCentavos) : '') },
        { chave: 'ajuste', titulo: 'Ajuste', alinhamento: 'direita', render: (l) => (l.ajusteCentavos ? formatarMoeda(l.ajusteCentavos) : '') },
        { chave: 'status', titulo: 'Situação', render: (l) => <SeloLancamento status={l.status} /> },
        { chave: 'saldo', titulo: 'Saldo disponível', alinhamento: 'direita', render: (l) => (l.saldoCentavos === null ? '' : formatarMoeda(l.saldoCentavos)) },
      ]}
      itens={itens}
      chaveItem={(l) => l.id}
      carregando={carregando}
      vazio={<EstadoVazio titulo="Nenhum lançamento" descricao="Mude os filtros para ver outros lançamentos." />}
    />
  );
}

/* ---------- B42 · Extrato ---------- */

export function ExtratoAdmin() {
  const operador = useOperador();
  const permitido = usePermissao();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const { beneficiario: b, visiveis } = useCarteiraDaBusca();
  const [exportando, setExportando] = useState(false);
  const valida = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const filtro: FiltroExtrato = {
    de: valida(parametros.get('de')),
    ate: valida(parametros.get('ate')),
    tipo: (parametros.get('tipo') as TipoLancamento | null) || null,
    status: (parametros.get('status') as StatusLancamento | null) || null,
    busca: parametros.get('busca') ?? '',
  };
  const chave = JSON.stringify(filtro);
  const consulta = useConsulta(() => (b ? listarExtrato(operador, b, filtro) : Promise.resolve([])), [operador, b, chave]);
  const linhas = consulta.dados ?? [];
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  const descricao = useMemo(
    () => [filtro.de ? `de ${formatarDataCivil(filtro.de)}` : null, filtro.ate ? `até ${formatarDataCivil(filtro.ate)}` : null, filtro.tipo ? ROTULO_TIPO_LANCAMENTO[filtro.tipo] : null, filtro.status ? ROTULO_STATUS_LANCAMENTO[filtro.status] : null, filtro.busca ? `busca "${filtro.busca}"` : null].filter(Boolean).join(', ') || 'todos os lançamentos',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [chave],
  );
  if (!b) return <SemCarteira />;
  return (
    <>
      <Cabecalho
        titulo="Extrato"
        descricao="Entradas, tarifas, reservas, ajustes e saques, do mais recente ao mais antigo. O saldo aparece quando o lançamento mexe no disponível."
        b={b}
        visiveis={visiveis}
        acoes={
          permitido('carteira', 'exportar') && linhas.length > 0 ? (
            <Botao tamanho="admin" icone={Download} onClick={() => setExportando(true)}>
              Exportar CSV
            </Botao>
          ) : undefined
        }
      />
      <form
        className="mb-4 grid gap-3 tablet:grid-cols-2 notebook:grid-cols-4"
        aria-label="Filtros do extrato"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          definir({ de: String(f.get('de') || '') || null, ate: String(f.get('ate') || '') || null });
        }}
      >
        <Campo tamanho="admin" rotulo="De" type="date" name="de" defaultValue={filtro.de ?? ''} />
        <Campo tamanho="admin" rotulo="Até" type="date" name="ate" defaultValue={filtro.ate ?? ''} />
        <Seletor tamanho="admin" rotulo="Tipo" opcoes={TIPOS} opcaoVazia="Todos" value={filtro.tipo ?? ''} onChange={(e) => definir({ tipo: e.target.value || null })} />
        <Seletor tamanho="admin" rotulo="Situação" opcoes={STATUS} opcaoVazia="Todas" value={filtro.status ?? ''} onChange={(e) => definir({ status: e.target.value || null })} />
        <CampoBusca tamanho="admin" rotulo="Buscar por descrição, identificador ou venda" valorInicial={filtro.busca ?? ''} aoBuscar={(t) => definir({ busca: t.trim() || null })} className="tablet:col-span-2" />
        <div className="flex items-end">
          <Botao type="submit" tamanho="admin" variante="secundario">
            Aplicar datas
          </Botao>
        </div>
      </form>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar o extrato" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <p className="mb-3 text-admin-corpo" role="status">
            {consulta.dados ? `${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'lançamento' : 'lançamentos'}. Entradas: ${formatarMoeda(linhas.reduce((t, l) => t + l.entradaCentavos, 0))}. Saídas: ${formatarMoeda(linhas.reduce((t, l) => t + l.saidaCentavos, 0))}.` : 'Carregando'}
          </p>
          <TabelaLancamentos itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)} legenda="Extrato" carregando={consulta.situacao === 'carregando'} />
          {linhas.length > 0 && (
            <div className="mt-4">
              <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(n) => definir({ pagina: String(n) })} />
            </div>
          )}
        </>
      )}
      {exportando && (
        <DialogoExportacao aberto aoFechar={() => setExportando(false)} titulo={`Exportar extrato · ${NOME_BENEFICIARIO[b]}`} descricao={`Filtros: ${descricao}.`} quantidade={linhas.length} colunas={COLUNAS_EXPORTACAO_EXTRATO} aoExportar={(c) => exportarExtrato(operador, b, filtro, c, descricao)} />
      )}
    </>
  );
}

/* ---------- B43 · Recebimentos futuros ---------- */

export function RecebimentosFuturosAdmin() {
  const operador = useOperador();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const { beneficiario: b, visiveis } = useCarteiraDaBusca();
  const consulta = useConsulta(() => (b ? obterRecebimentosFuturos(operador, b) : Promise.resolve(null)), [operador, b]);
  const d = consulta.dados;
  const linhas = d?.linhas ?? [];
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  if (!b) return <SemCarteira />;
  return (
    <>
      <Cabecalho titulo="Recebimentos futuros" descricao="Parcelas confirmadas que ainda vão liquidar. Datas e tarifas são estimativas da demonstração, não prazos oficiais do provedor." b={b} visiveis={visiveis} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os recebimentos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
            <CartaoMetrica titulo="Valor previsto" valor={d.previstoCentavos} formatar={formatarMoeda} periodo="Parte desta empresa nas parcelas a liquidar" />
            <CartaoMetrica titulo="Líquido estimado" valor={d.liquidoCentavos} formatar={formatarMoeda} periodo="Menos tarifas atribuídas e reservadas" />
            <CartaoMetrica titulo="Disponível agora" valor={0} formatar={formatarMoeda} periodo="Nada fica disponível antes da liquidação" />
          </div>
          <p className="text-admin-corpo text-texto-secundario">Cobranças recorrentes futuras não entram aqui: cada uma passa a contar só quando é confirmada.</p>
          <Tabela
            legenda="Recebimentos futuros"
            colunas={[
              { chave: 'data', titulo: 'Data estimada', cabecalhoLinha: true, render: (r) => formatarDataCivil(r.dataEstimada) },
              { chave: 'assinante', titulo: 'Assinante', render: (r) => `${r.nome}${r.numero ? ` (${r.numero})` : ''}` },
              { chave: 'plano', titulo: 'Plano e forma', render: (r) => `${r.planoNome}, ${textoMetodo(r.metodo, 2)}` },
              { chave: 'parcela', titulo: 'Parcela a liquidar', render: (r) => r.parcela },
              { chave: 'previsto', titulo: 'Previsto', alinhamento: 'direita', render: (r) => formatarMoeda(r.previstoCentavos) },
              { chave: 'confirmado', titulo: 'Confirmado', render: (r) => (r.confirmado ? 'Pagamento confirmado' : 'Aguardando') },
              { chave: 'tarifa', titulo: 'Tarifa estimada', alinhamento: 'direita', render: (r) => formatarMoeda(r.tarifaEstimadaCentavos) },
              { chave: 'reserva', titulo: 'Reserva de tarifa', alinhamento: 'direita', render: (r) => formatarMoeda(r.reservaCentavos) },
              { chave: 'liquido', titulo: 'Líquido estimado', alinhamento: 'direita', render: (r) => formatarMoeda(r.liquidoPrevistoCentavos) },
              { chave: 'venda', titulo: 'Venda', render: (r) => <Link to={`/admin/financeiro/distribuicao/${r.vendaId}`} className={linkTexto}>{idCurto(r.vendaId)}</Link> },
            ]}
            itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
            chaveItem={(r) => `${r.pagamentoId}-${r.parcela}`}
            vazio={<EstadoVazio titulo="Nenhum recebimento futuro" descricao="Todas as parcelas confirmadas já foram liquidadas." />}
          />
          {linhas.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(n) => definir({ pagina: String(n) })} />}
          <section aria-labelledby="sec-antecipacao" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-antecipacao" titulo="Antecipação (visão demonstrativa)" descricao="Só cálculo. Não existe pedido de antecipação nesta fase, a disponibilidade no provedor não foi confirmada e o custo não é atribuído a nenhuma empresa sem aprovação." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
              <CartaoMetrica titulo="Valores elegíveis" valor={d.antecipacao.elegivelCentavos} formatar={formatarMoeda} periodo={`${formatarNumero(d.antecipacao.quantidade)} parcelas de cartão a liquidar`} />
              <CartaoMetrica titulo="Tarifa estimada" valor={d.antecipacao.tarifaEstimadaCentavos} formatar={formatarMoeda} periodo={d.antecipacao.tarifaDefinida ? 'Parâmetro informado' : 'Estimativa com parâmetro provisório (PD-165)'} />
              <CartaoMetrica titulo="Líquido estimado" valor={d.antecipacao.liquidoEstimadoCentavos} formatar={formatarMoeda} periodo="Elegível menos a tarifa estimada" />
            </div>
            <p className="text-admin-corpo">
              <strong>Situação:</strong> indisponível na demonstração. <strong>Histórico:</strong> nenhuma antecipação registrada.
            </p>
          </section>
        </div>
      )}
    </>
  );
}

/* ---------- B44 · Saques e C20 · Todos os saques ---------- */

function TabelaSaques({ itens, comEmpresa, carregando }: { itens: Saque[]; comEmpresa?: boolean; carregando?: boolean }) {
  return (
    <Tabela
      legenda="Saques"
      colunas={[
        { chave: 'data', titulo: 'Pedido', render: (s) => formatarDataHora(s.solicitadoEm) },
        {
          chave: 'codigo',
          titulo: 'Código',
          cabecalhoLinha: true,
          render: (s) => (
            <Link to={`/admin/financeiro/saques/${s.id}`} className={linkTexto}>
              {s.codigo}
            </Link>
          ),
        },
        ...(comEmpresa ? [{ chave: 'empresa', titulo: 'Empresa', render: (s: Saque) => NOME_BENEFICIARIO[s.beneficiarioId] }] : []),
        { chave: 'valor', titulo: 'Valor', alinhamento: 'direita' as const, render: (s) => formatarMoeda(s.valorCentavos) },
        { chave: 'conta', titulo: 'Conta de destino', render: (s) => s.contaDestinoDescricao },
        { chave: 'situacao', titulo: 'Situação', render: (s) => <Selo tom={TOM_SITUACAO_SAQUE[s.situacao]}>{ROTULO_SITUACAO_SAQUE[s.situacao]}</Selo> },
        { chave: 'por', titulo: 'Solicitado por', render: (s) => s.solicitadoPor },
      ]}
      itens={itens}
      chaveItem={(s) => s.id}
      carregando={carregando}
      vazio={<EstadoVazio titulo="Nenhum saque nesta situação" />}
    />
  );
}

const SITUACOES_SAQUE = (Object.keys(ROTULO_SITUACAO_SAQUE) as Saque['situacao'][]).map((valor) => ({ valor, texto: ROTULO_SITUACAO_SAQUE[valor] }));

export function SaquesAdmin({ todos = false }: { todos?: boolean }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const { beneficiario, visiveis } = useCarteiraDaBusca();
  const b = todos ? null : beneficiario;
  const situacao = (parametros.get('situacao') as Saque['situacao'] | null) || null;
  const consulta = useConsulta(() => (todos || b ? listarSaques(operador, { beneficiario: b, situacao }) : Promise.resolve([])), [operador, b, situacao, todos]);
  const linhas = consulta.dados ?? [];
  if (!todos && !b) return <SemCarteira />;
  const filtros = (
    <div className="mb-4 grid gap-3 tablet:grid-cols-2 notebook:grid-cols-4">
      <Seletor tamanho="admin" rotulo="Situação" opcoes={SITUACOES_SAQUE} opcaoVazia="Todas" value={situacao ?? ''} onChange={(e) => definir({ situacao: e.target.value || null })} />
    </div>
  );
  const conteudo =
    consulta.situacao === 'erro' ? (
      <EstadoErro tamanho="admin" titulo="Não foi possível carregar os saques" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
    ) : (
      <>
        <p className="mb-3 text-admin-corpo" role="status">
          {consulta.dados ? `${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'saque' : 'saques'}. Soma: ${formatarMoeda(linhas.reduce((t, s) => t + s.valorCentavos, 0))}.` : 'Carregando'}
        </p>
        <TabelaSaques itens={linhas} comEmpresa={todos} carregando={consulta.situacao === 'carregando'} />
      </>
    );
  if (todos)
    return (
      <>
        <CabecalhoPagina variante="admin" titulo="Todos os saques" descricao="Pedidos das duas empresas, só para consulta. Cada empresa movimenta apenas a própria carteira." />
        <AvisoSplit />
        {filtros}
        {conteudo}
      </>
    );
  return (
    <>
      <Cabecalho
        titulo="Saques"
        descricao="Pedidos de saque simulados e a situação de cada um. Nenhum valor é transferido."
        b={b as BeneficiarioChave}
        visiveis={visiveis}
        acoes={
          permitido('saques', 'criar') && b === visiveis[0] && (operador?.perfil === 'master' ? b === 'floxhub' : b === 'casa365') ? (
            <BotaoLink to="/admin/financeiro/saques/novo" tamanho="admin" icone={Wallet}>
              Solicitar saque
            </BotaoLink>
          ) : undefined
        }
      />
      {filtros}
      {conteudo}
    </>
  );
}

/* ---------- B44D · Saque ---------- */

export function SaqueDetalhe() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const consulta = useConsulta(() => obterSaque(operador, id), [operador, id]);
  const s = consulta.dados;
  const voltar = (
    <BotaoLink to="/admin/financeiro/saques" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Saques
    </BotaoLink>
  );
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o saque" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (consulta.situacao === 'carregando' && !s) return <Carregando />;
  if (!s) return <CabecalhoPagina variante="admin" titulo="Saque não encontrado" descricao="Confira o endereço ou volte à lista de saques." antes={voltar} />;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo={`Saque ${s.codigo}`} descricao={`${NOME_BENEFICIARIO[s.beneficiarioId]} · ${formatarMoeda(s.valorCentavos)} · simulado`} antes={voltar} />
      <AvisoSplit />
      <dl className="mb-8 grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
        {[
          ['Situação', ROTULO_SITUACAO_SAQUE[s.situacao]],
          ['Valor', formatarMoeda(s.valorCentavos)],
          ['Conta de destino', s.contaDestinoDescricao],
          ['Solicitado em', formatarDataHora(s.solicitadoEm)],
          ['Solicitado por', s.solicitadoPor],
          ['Concluído em', s.concluidoEm ? formatarDataHora(s.concluidoEm) : 'Ainda não'],
        ].map(([t, v]) => (
          <div key={t} className="rounded-medio border border-borda bg-superficie p-4">
            <dt className="text-admin-legenda text-texto-secundario">{t}</dt>
            <dd className="text-admin-corpo font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <CabecalhoSecao variante="admin" id="sec-saque-hist" titulo="Histórico" />
      <Tabela
        legenda="Histórico do saque"
        colunas={[
          { chave: 'em', titulo: 'Quando', render: (h) => formatarDataHora(h.em) },
          { chave: 'situacao', titulo: 'Situação', cabecalhoLinha: true, render: (h) => ROTULO_SITUACAO_SAQUE[h.situacao] },
          { chave: 'texto', titulo: 'Detalhe', render: (h) => h.texto },
        ]}
        itens={s.historico}
        chaveItem={(h) => `${h.em}-${h.situacao}`}
        vazio={null}
      />
    </>
  );
}

/* ---------- B45 · Solicitar saque ---------- */

export function NovoSaque() {
  const operador = useOperador();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => prepararSaque(operador), [operador]);
  const [chave] = useState(() => crypto.randomUUID());
  const [valorTexto, setValorTexto] = useState('');
  const [revisando, setRevisando] = useState<number | null>(null);
  const [ciente, setCiente] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const d = consulta.dados;
  const voltar = (
    <BotaoLink to="/admin/financeiro/saques" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Saques
    </BotaoLink>
  );
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível preparar o saque" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!d) return <Carregando />;

  const revisar = () => {
    setErro(null);
    const v = centavosDoTexto(valorTexto);
    if (v === null || v <= 0) return setErro('Informe o valor em reais, por exemplo 150,00.');
    if (v < LIMITES_SAQUE.minimoCentavos) return setErro(`O valor mínimo de saque é ${formatarMoeda(LIMITES_SAQUE.minimoCentavos)}.`);
    if (v > d.disponivelCentavos) return setErro('O valor é maior que o saldo disponível.');
    if (v > LIMITES_SAQUE.maximoPorSaqueCentavos) return setErro(`O limite por saque é ${formatarMoeda(LIMITES_SAQUE.maximoPorSaqueCentavos)}.`);
    setCiente(false);
    setRevisando(v);
  };

  const confirmar = async () => {
    if (revisando === null) return;
    setEnviando(true);
    setErro(null);
    try {
      const s = await solicitarSaque(operador, { beneficiario: d.beneficiario.id, valorCentavos: revisando, chave });
      mostrar({ tom: 'sucesso', mensagem: `Saque ${s.codigo} registrado na demonstração. Nenhum valor foi transferido.` });
      navegar(`/admin/financeiro/saques/${s.id}`);
    } catch (x) {
      setErro(mensagemDeErro(x));
      setEnviando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Solicitar saque" descricao={`Carteira ${NOME_BENEFICIARIO[d.beneficiario.id]}. Pedido simulado: nenhum valor sai da conta.`} antes={voltar} />
      <AvisoSplit />
      <div className="flex max-w-2xl flex-col gap-6">
        <dl className="grid gap-4 tablet:grid-cols-2">
          <div className="rounded-medio border border-borda bg-superficie p-4">
            <dt className="text-admin-legenda text-texto-secundario">Saldo disponível</dt>
            <dd className="text-admin-subtitulo font-semibold numeros-tabulares">{formatarMoeda(d.disponivelCentavos)}</dd>
          </div>
          <div className="rounded-medio border border-borda bg-superficie p-4">
            <dt className="text-admin-legenda text-texto-secundario">Conta de destino autorizada</dt>
            <dd className="text-admin-corpo font-semibold">{d.beneficiario.contaDestino.descricao}</dd>
            <dd className="text-admin-legenda text-texto-secundario">{d.beneficiario.contaDestino.validada ? 'Validada na demonstração' : 'Ainda não validada'}</dd>
          </div>
        </dl>
        <p className="text-admin-corpo text-texto-secundario">
          {`Limites da demonstração: mínimo ${formatarMoeda(LIMITES_SAQUE.minimoCentavos)}, até ${formatarMoeda(LIMITES_SAQUE.maximoPorSaqueCentavos)} por saque e ${formatarMoeda(LIMITES_SAQUE.maximoDiarioCentavos)} por dia. Já pedido hoje: ${formatarMoeda(d.sacadoHojeCentavos)}.`}
        </p>
        {revisando === null ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              revisar();
            }}
          >
            <Campo tamanho="admin" rotulo="Valor do saque (R$)" inputMode="decimal" value={valorTexto} onChange={(e) => setValorTexto(e.target.value)} erro={erro ?? undefined} obrigatorio />
            <div className="flex flex-wrap gap-3">
              <Botao type="submit" tamanho="admin">
                Revisar
              </Botao>
              <Botao type="button" tamanho="admin" variante="secundario" onClick={() => setValorTexto(textoDeCentavos(d.disponivelCentavos))} disabled={d.disponivelCentavos <= 0}>
                Usar o saldo disponível
              </Botao>
            </div>
          </form>
        ) : (
          <section aria-labelledby="sec-revisao" className="flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5">
            <h2 id="sec-revisao" className="text-admin-subtitulo font-semibold">
              Revise antes de confirmar
            </h2>
            <ul className="flex flex-col gap-1 text-admin-corpo">
              <li>{`Carteira: ${NOME_BENEFICIARIO[d.beneficiario.id]}`}</li>
              <li>{`Valor: ${formatarMoeda(revisando)}`}</li>
              <li>{`Conta de destino: ${d.beneficiario.contaDestino.descricao}`}</li>
              <li>{`Saldo depois do pedido: ${formatarMoeda(d.disponivelCentavos - revisando)}`}</li>
            </ul>
            <CaixaSelecao tamanho="admin" rotulo="Entendo que é uma solicitação simulada e que nenhum valor será transferido" checked={ciente} onChange={(e) => setCiente(e.target.checked)} />
            {erro && <Alerta tom="erro" titulo={erro} />}
            <div className="flex flex-wrap gap-3">
              <Botao tamanho="admin" onClick={confirmar} disabled={!ciente || enviando}>
                {enviando ? 'Registrando' : 'Confirmar saque simulado'}
              </Botao>
              <Botao tamanho="admin" variante="secundario" onClick={() => setRevisando(null)} disabled={enviando}>
                Corrigir o valor
              </Botao>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
