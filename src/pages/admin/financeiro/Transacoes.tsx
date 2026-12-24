/**
 * Transações, cobranças PIX e cartão, recorrência, contas a receber e tarifas (PROMPT 12,
 * seções 7, 9 a 12 e 16). Consultas sobre os mesmos registros das vendas; previsão nunca é receita.
 */
import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { DESCRICAO_TARIFA, ROTULO_LIQUIDACAO, ROTULO_TARIFA, ROTULO_TIPO_TRANSACAO } from '@/config/financeiro';
import { FiltrosPainel, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { AvisoDemonstracao, DialogoJustificativa, idCurto, LinkVenda, NavegacaoFinanceira, NomeAssinante, Selo, textoMetodo, VoltarCentral } from '@/features/financeiro/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { cancelarCobranca, COLUNAS_EXPORTACAO_TRANSACOES, exportarTransacoes, listarTransacoes, obterCobrancas, obterContasAReceber, obterRecorrencia, obterTarifas, ROTULO_RECORRENCIA, rotuloCobranca, type FiltroTransacoes, type ResumoCobrancas } from '@/services/financeiro';
import type { MetodoPagamento, TipoTarifa, TipoTransacao } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { cobrancaEmAberto } from '@/utils/financeiro';
import { formatarData, formatarDataHora, formatarMoeda, formatarNumero } from '@/utils/formatacao';
import { descreverPeriodo, formatarDataCivil } from '@/utils/periodos';

const TAMANHO_PAGINA = 25;
const TIPOS = (Object.keys(ROTULO_TIPO_TRANSACAO) as TipoTransacao[]).map((valor) => ({ valor, texto: ROTULO_TIPO_TRANSACAO[valor] }));
const SITUACOES = [
  { valor: 'pendente', texto: 'Pendente (criada, aguardando ou em processamento)' },
  { valor: 'confirmado', texto: 'Confirmada' },
  { valor: 'recusado', texto: 'Recusada' },
  { valor: 'expirado', texto: 'Expirada' },
  { valor: 'cancelado', texto: 'Cancelada' },
  { valor: 'estornado', texto: 'Estornada' },
  { valor: 'contestacao', texto: 'Em contestação' },
  { valor: 'reembolsado', texto: 'Reembolsada' },
  { valor: 'registrada', texto: 'Tarifa registrada' },
  { valor: 'estimada', texto: 'Tarifa estimada' },
  { valor: 'liquidada', texto: 'Liquidada' },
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

/* Transações (seção 7) */

export function TransacoesAdmin() {
  const [parametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const painel = useFiltroPainel('ano');
  const definir = useDefinir();
  const [exportando, setExportando] = useState(false);
  const chave = parametros.toString();
  const filtro: FiltroTransacoes = useMemo(() => {
    const b = new URLSearchParams(chave);
    return {
      de: painel.periodo.de,
      ate: painel.periodo.ate,
      tipo: TIPOS.find((t) => t.valor === b.get('tipo'))?.valor ?? null,
      situacao: SITUACOES.find((s) => s.valor === b.get('situacao'))?.valor ?? null,
      metodo: b.get('metodo') === 'pix' || b.get('metodo') === 'cartao' ? (b.get('metodo') as MetodoPagamento) : null,
      busca: b.get('busca') ?? '',
    };
  }, [chave, painel]);
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const consulta = useConsulta(() => listarTransacoes(operador, filtro), [operador, filtro]);
  const linhas = consulta.dados ?? [];
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  const descricao = [descreverPeriodo(painel.periodo), filtro.tipo && ROTULO_TIPO_TRANSACAO[filtro.tipo], filtro.situacao && SITUACOES.find((s) => s.valor === filtro.situacao)?.texto, filtro.metodo && (filtro.metodo === 'pix' ? 'PIX' : 'Cartão'), filtro.busca && `busca "${filtro.busca}"`].filter(Boolean).join('; ');
  const entradas = linhas.filter((t) => t.sentido === 'entrada').reduce((s, t) => s + t.valorCentavos, 0);
  const saidas = linhas.filter((t) => t.sentido === 'saida').reduce((s, t) => s + t.valorCentavos, 0);

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Transações"
        descricao="Contratações, cobranças, pagamentos, parcelas, liquidações, tarifas, reembolsos, estornos, contestações e ajustes, cada um com registro próprio."
        antes={<VoltarCentral />}
        acoes={
          permitido('transacoes', 'exportar') && linhas.length > 0 ? (
            <Botao tamanho="admin" icone={Download} onClick={() => setExportando(true)}>
              Exportar CSV
            </Botao>
          ) : undefined
        }
      />
      <NavegacaoFinanceira />
      <FiltrosPainel comSituacao={false} avisoPosicao={false} padrao="ano" observacao="O período usa a data de cada transação." />
      <section aria-label="Filtros das transações" className="mb-4 grid gap-3 tablet:grid-cols-2 notebook:grid-cols-4">
        <Seletor tamanho="admin" rotulo="Tipo" opcoes={TIPOS} opcaoVazia="Todos" value={filtro.tipo ?? ''} onChange={(e) => definir({ tipo: e.target.value || null })} />
        <Seletor tamanho="admin" rotulo="Situação" opcoes={SITUACOES} opcaoVazia="Todas" value={filtro.situacao ?? ''} onChange={(e) => definir({ situacao: e.target.value || null })} />
        <Seletor
          tamanho="admin"
          rotulo="Forma de pagamento"
          opcoes={[
            { valor: 'pix', texto: 'PIX' },
            { valor: 'cartao', texto: 'Cartão' },
          ]}
          opcaoVazia="Todas"
          value={filtro.metodo ?? ''}
          onChange={(e) => definir({ metodo: e.target.value || null })}
        />
        <CampoBusca tamanho="admin" rotulo="Buscar por nome, número ou código" valorInicial={filtro.busca ?? ''} aoBuscar={(t) => definir({ busca: t.trim() || null })} />
      </section>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as transações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <p className="mb-3 text-admin-corpo" role="status">
            {consulta.dados ? `${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'transação' : 'transações'}. Entradas: ${formatarMoeda(entradas)}. Saídas: ${formatarMoeda(saidas)}. Registros informativos não entram nas somas.` : 'Carregando'}
          </p>
          <Tabela
            legenda="Transações"
            colunas={[
              { chave: 'data', titulo: 'Data', render: (t) => formatarDataHora(t.data) },
              { chave: 'tipo', titulo: 'Tipo', cabecalhoLinha: true, render: (t) => ROTULO_TIPO_TRANSACAO[t.tipo] },
              { chave: 'assinante', titulo: 'Assinante', render: (t) => <NomeAssinante id={t.assinanteId} nome={t.nome} numero={t.numero} /> },
              { chave: 'descricao', titulo: 'Descrição', render: (t) => t.descricao },
              { chave: 'forma', titulo: 'Forma', render: (t) => (t.metodo === 'pix' ? 'PIX' : 'Cartão') },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (t) => <span className="numeros-tabulares">{`${t.sentido === 'saida' ? '− ' : ''}${formatarMoeda(t.valorCentavos)}`}</span> },
              { chave: 'situacao', titulo: 'Situação', render: (t) => t.situacao },
              { chave: 'venda', titulo: 'Venda', render: (t) => <LinkVenda id={t.vendaId}>{idCurto(t.vendaId)}</LinkVenda> },
            ]}
            itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
            chaveItem={(t) => t.id}
            carregando={consulta.situacao === 'carregando'}
            vazio={<EstadoVazio titulo="Nenhuma transação com esses filtros" />}
          />
          {linhas.length > 0 && (
            <div className="mt-4">
              <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(n) => definir({ pagina: String(n) })} />
            </div>
          )}
        </>
      )}
      {exportando && (
        <DialogoExportacao aberto aoFechar={() => setExportando(false)} titulo="Exportar transações" descricao={`Filtros: ${descricao}.`} quantidade={linhas.length} colunas={COLUNAS_EXPORTACAO_TRANSACOES} aoExportar={(c) => exportarTransacoes(operador, filtro, c, descricao)} />
      )}
    </>
  );
}

/* Cobranças PIX e cartão (seções 9 e 10) */

export function CobrancasMetodo({ metodo }: { metodo: MetodoPagamento }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const painel = useFiltroPainel('ano');
  const { de, ate } = painel.periodo;
  const consulta = useConsulta(() => obterCobrancas(operador, metodo, { de, ate }), [operador, metodo, de, ate]);
  const [cancelando, setCancelando] = useState<ResumoCobrancas['cobrancas'][number] | null>(null);
  const [pagina, setPagina] = useState(1);
  const d = consulta.dados;
  const periodo = descreverPeriodo(painel.periodo);
  const lista = d?.cobrancas ?? [];
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / TAMANHO_PAGINA)));

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={metodo === 'pix' ? 'Cobranças PIX' : 'Cobranças no cartão'}
        descricao={metodo === 'pix' ? 'Códigos criados, pendentes, confirmados, expirados e cancelados. Nenhum QR Code ou chave real existe nesta demonstração.' : 'À vista e parcelado, aprovações, recusas, parcelas, liquidações, estornos e contestações. Nenhum dado de cartão é guardado.'}
        antes={<VoltarCentral />}
      />
      <NavegacaoFinanceira />
      <AvisoDemonstracao>{metodo === 'cartao' ? 'Parcelar não é renovação automática: cada venda parcelada é uma só contratação.' : 'Ninguém confirma um PIX à mão: a confirmação vem do provedor.'}</AvisoDemonstracao>
      <FiltrosPainel comSituacao={false} avisoPosicao={false} padrao="ano" observacao="Cobranças pela data de criação." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as cobranças" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 tablet:grid-cols-3 notebook:grid-cols-6">
            {(d?.numeros ?? []).map((n) => (
              <CartaoMetrica key={n.chave} titulo={n.titulo} valor={n.valor} formatar={n.formato === 'moeda' ? formatarMoeda : formatarNumero} periodo={periodo} para={permitido('transacoes') ? n.para : undefined} carregando={!d} />
            ))}
          </div>
          <Tabela
            legenda={metodo === 'pix' ? 'Cobranças PIX' : 'Cobranças no cartão'}
            colunas={[
              { chave: 'codigo', titulo: 'Código', cabecalhoLinha: true, render: (c) => c.codigo },
              { chave: 'assinante', titulo: 'Assinante', render: (c) => <NomeAssinante id={c.assinanteId} nome={c.nome} numero={c.numero} /> },
              { chave: 'criada', titulo: 'Criada em', render: (c) => formatarDataHora(c.criadoEm) },
              ...(metodo === 'cartao' ? [{ chave: 'parcelas', titulo: 'Parcelamento', render: (c: (typeof lista)[number]) => c.parcelamento }] : []),
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita' as const, render: (c) => formatarMoeda(c.valorCentavos) },
              { chave: 'situacao', titulo: 'Situação', render: (c) => rotuloCobranca(c.situacao) },
              { chave: 'reembolso', titulo: 'Reembolso', render: (c) => (c.reembolso ? (c.reembolso.situacao === 'aprovado' ? 'Aprovado' : c.reembolso.situacao === 'recusado' ? 'Recusado' : 'Em análise') : '') },
              { chave: 'venda', titulo: 'Venda', render: (c) => <LinkVenda id={c.vendaId}>{idCurto(c.vendaId)}</LinkVenda> },
              {
                chave: 'acoes',
                titulo: 'Ações',
                render: (c) =>
                  cobrancaEmAberto(c) && permitido('transacoes', 'gerenciar') ? (
                    <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setCancelando(c)}>
                      Cancelar
                    </Botao>
                  ) : (
                    ''
                  ),
              },
            ]}
            itens={lista.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
            chaveItem={(c) => c.id}
            carregando={!d}
            vazio={<EstadoVazio titulo="Nenhuma cobrança no período" />}
          />
          {lista.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={lista.length} aoMudar={setPagina} />}
        </div>
      )}
      {cancelando && (
        <DialogoJustificativa
          titulo="Cancelar cobrança"
          descricao={`Cobrança ${cancelando.codigo} de ${cancelando.nome}, ${rotuloCobranca(cancelando.situacao).toLowerCase()}.`}
          textoConfirmar="Cancelar cobrança"
          critico
          aoFechar={() => setCancelando(null)}
          aoConfirmar={async (j) => {
            await cancelarCobranca(operador, cancelando.id, j);
            mostrar({ tom: 'sucesso', mensagem: 'Cobrança cancelada. A alteração ficou no histórico.' });
            consulta.recarregar();
          }}
          aviso={<Alerta tom="informacao" titulo="Simulação">Nada é enviado à pessoa nem ao provedor.</Alerta>}
        />
      )}
    </>
  );
}

/* Recorrência (seção 11) */

export function RecorrenciaAdmin() {
  const operador = useOperador();
  const consulta = useConsulta(() => obterRecorrencia(operador), [operador]);
  const d = consulta.dados;
  const [pagina, setPagina] = useState(1);
  const linhas = d?.linhas ?? [];
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Recorrência" descricao="Assinaturas com renovação automática possível: próxima e última cobrança, situação da recorrência e da assinatura." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <Alerta tom="atencao" titulo="Cobrança futura não é receita garantida" className="mb-5">
        A pessoa pode desligar a renovação, o cartão pode ser recusado e a assinatura pode ser cancelada. O valor previsto aparece separado de tudo o que já foi confirmado.
      </Alerta>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a recorrência" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 tablet:grid-cols-3">
            <CartaoMetrica titulo="Recorrências ativas" valor={linhas.filter((l) => l.situacao === 'ativa').length} periodo="Posição de hoje" />
            <CartaoMetrica titulo="Próximas cobranças previstas" valor={d.previstoCentavos} formatar={formatarMoeda} periodo="Uma cobrança por recorrência ativa" />
            <CartaoMetrica titulo="Desligadas ou com falha" valor={linhas.filter((l) => l.situacao === 'desligada' || l.situacao === 'falhou').length} periodo="Posição de hoje" />
          </div>
          <Tabela
            legenda="Recorrências"
            colunas={[
              { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (l) => <NomeAssinante id={l.assinanteId} nome={l.nome} numero={l.numero} /> },
              { chave: 'plano', titulo: 'Plano', render: (l) => l.plano },
              { chave: 'periodicidade', titulo: 'Periodicidade', render: (l) => l.periodicidade },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (l) => formatarMoeda(l.valorCentavos) },
              { chave: 'proxima', titulo: 'Próxima cobrança', render: (l) => (l.proximaCobranca ? formatarData(l.proximaCobranca) : 'Nenhuma prevista') },
              { chave: 'ultima', titulo: 'Última cobrança', render: (l) => (l.ultimaCobranca ? `${formatarData(l.ultimaCobranca.criadoEm)}, ${rotuloCobranca(l.ultimaCobranca.situacao).toLowerCase()}` : 'Nenhuma') },
              { chave: 'situacao', titulo: 'Recorrência', render: (l) => <Selo tom={l.situacao === 'ativa' ? 'sucesso' : l.situacao === 'falhou' ? 'erro' : 'neutro'}>{ROTULO_RECORRENCIA[l.situacao]}</Selo> },
              { chave: 'historico', titulo: 'Histórico', render: (l) => (l.historico.length ? l.historico.slice(0, 2).map((h) => `${h.texto} em ${formatarData(h.em)}`).join('; ') : 'Sem alterações') },
            ]}
            itens={linhas.slice((pagina - 1) * TAMANHO_PAGINA, pagina * TAMANHO_PAGINA)}
            chaveItem={(l) => l.assinanteId}
            vazio={<EstadoVazio titulo="Nenhuma assinatura com renovação automática" />}
          />
          {linhas.length > 0 && <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={setPagina} />}
        </div>
      )}
    </>
  );
}

/* Contas a receber (seção 12) */

export function AReceberAdmin() {
  const [parametros] = useSearchParams();
  const operador = useOperador();
  const definir = useDefinir();
  const valida = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const de = valida(parametros.get('de'));
  const ate = valida(parametros.get('ate'));
  const consulta = useConsulta(() => obterContasAReceber(operador, { de, ate }), [operador, de, ate]);
  const d = consulta.dados;
  const [pagina, setPagina] = useState(1);
  const linhas = d?.parcelas ?? [];
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  const r = d?.resumo;

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Contas a receber" descricao="Do contratado ao liquidado, com as parcelas organizadas pela data prevista de liquidação." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <AvisoDemonstracao>{d ? `PIX liquida ${d.parametros.liquidacaoPixDias} dia depois da confirmação; cada parcela do cartão, ${d.parametros.liquidacaoCartaoDias} dias depois da anterior.` : ''}</AvisoDemonstracao>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as contas a receber" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !r ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <section aria-labelledby="sec-receber-resumo">
            <CabecalhoSecao variante="admin" id="sec-receber-resumo" titulo="Posição de hoje" descricao="Contratado, cobrado e confirmado são valores brutos; a receber e liquidado já descontam tarifas." />
            <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
              <CartaoMetrica titulo="Contratado" valor={r.contratadoCentavos} formatar={formatarMoeda} periodo="Vendas com pagamento confirmado" />
              <CartaoMetrica titulo="Cobrado" valor={r.cobradoCentavos} formatar={formatarMoeda} periodo="Cobranças em aberto ou confirmadas" />
              <CartaoMetrica titulo="Confirmado" valor={r.confirmadoCentavos} formatar={formatarMoeda} periodo="Pagamentos confirmados" />
              <CartaoMetrica titulo="Confirmado e não liquidado" valor={r.naoLiquidadoCentavos} formatar={formatarMoeda} periodo="Líquido estimado das parcelas a liquidar" />
              <CartaoMetrica titulo="Liquidado (disponível)" valor={r.liquidadoCentavos} formatar={formatarMoeda} periodo="Liberado pelo provedor de pagamento" />
              <CartaoMetrica titulo="Previsto por recorrência" valor={r.previstoRecorrenciaCentavos} formatar={formatarMoeda} periodo="Próximas renovações automáticas. Não é receita" para="/admin/financeiro/recorrencia" />
              <CartaoMetrica titulo="Em disputa" valor={r.contestacaoCentavos} formatar={formatarMoeda} periodo="Retido por contestação" para="/admin/financeiro/ocorrencias" />
            </div>
          </section>
          <section aria-labelledby="sec-receber-parcelas" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-receber-parcelas" titulo="Parcelas a liquidar" descricao="Pela data estimada de liquidação." />
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                definir({ de: String(f.get('de') || '') || null, ate: String(f.get('ate') || '') || null });
                setPagina(1);
              }}
            >
              <Campo tamanho="admin" rotulo="Previstas de" type="date" name="de" defaultValue={de ?? ''} />
              <Campo tamanho="admin" rotulo="Até" type="date" name="ate" defaultValue={ate ?? ''} />
              <Botao type="submit" tamanho="admin" variante="secundario">
                Aplicar datas
              </Botao>
              {(de || ate) && (
                <Botao type="button" tamanho="admin" variante="terciario" onClick={() => definir({ de: null, ate: null })}>
                  Ver todas
                </Botao>
              )}
            </form>
            <p className="text-admin-corpo" role="status">
              {`${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'parcela' : 'parcelas'}${de || ate ? ` previstas${de ? ` de ${formatarDataCivil(de)}` : ''}${ate ? ` até ${formatarDataCivil(ate)}` : ''}` : ''}. Líquido estimado: ${formatarMoeda(linhas.filter((l) => l.situacao === 'prevista').reduce((s, l) => s + l.liquidoEstimadoCentavos, 0))}.`}
            </p>
            <Tabela
              legenda="Parcelas a liquidar"
              colunas={[
                { chave: 'data', titulo: 'Liquidação prevista', cabecalhoLinha: true, render: (l) => formatarDataCivil(l.liquidacaoPrevista) },
                { chave: 'assinante', titulo: 'Assinante', render: (l) => <NomeAssinante id={l.assinanteId} nome={l.nome} numero={l.numeroAssinante} /> },
                { chave: 'parcela', titulo: 'Parcela', render: (l) => `${l.numero} de ${l.de}` },
                { chave: 'forma', titulo: 'Forma', render: (l) => textoMetodo(l.metodo, l.de) },
                { chave: 'bruto', titulo: 'Bruto', alinhamento: 'direita', render: (l) => formatarMoeda(l.valorCentavos) },
                { chave: 'tarifa', titulo: 'Tarifa estimada', alinhamento: 'direita', render: (l) => formatarMoeda(l.tarifaEstimadaCentavos) },
                { chave: 'liquido', titulo: 'Líquido estimado', alinhamento: 'direita', render: (l) => formatarMoeda(l.liquidoEstimadoCentavos) },
                { chave: 'situacao', titulo: 'Situação', render: (l) => ROTULO_LIQUIDACAO[l.situacao] },
                { chave: 'venda', titulo: 'Venda', render: (l) => <LinkVenda id={l.vendaId}>{idCurto(l.vendaId)}</LinkVenda> },
              ]}
              itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
              chaveItem={(l) => `${l.pagamentoId}:${l.numero}`}
              vazio={<EstadoVazio titulo="Nenhuma parcela a liquidar nessas datas" />}
            />
            {linhas.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={setPagina} />}
          </section>
        </div>
      )}
    </>
  );
}

/* Tarifas (seção 16) */

const TIPOS_TARIFA = Object.keys(ROTULO_TARIFA) as TipoTarifa[];

export function TarifasAdmin() {
  const operador = useOperador();
  const painel = useFiltroPainel('ano');
  const { de, ate } = painel.periodo;
  const consulta = useConsulta(() => obterTarifas(operador, { de, ate }), [operador, de, ate]);
  const d = consulta.dados;
  const [pagina, setPagina] = useState(1);
  const linhas = d?.linhas ?? [];
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  const periodo = descreverPeriodo(painel.periodo);

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Tarifas" descricao="Estrutura de tarifas e comparação entre o estimado e o que o provedor de pagamento registrou." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <Alerta tom="atencao" titulo="Valores demonstrativos" className="mb-5">
        As tarifas abaixo são exemplos redondos, não são de nenhum provedor e não valem como proposta. Quem arca com cada tarifa (FloxHub, 365 ou divisão) ainda depende de decisão.
      </Alerta>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as tarifas" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="sec-estrutura" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-estrutura" titulo="Estrutura" descricao={`Parâmetros ${d.parametros.versao}, vigentes desde ${formatarData(d.parametros.vigenteDesde)}. Cada cobrança guarda a versão usada; trocar os parâmetros não recalcula o passado.`} />
            <Tabela
              legenda="Estrutura de tarifas"
              colunas={[
                { chave: 'tipo', titulo: 'Tarifa', cabecalhoLinha: true, render: (t) => ROTULO_TARIFA[t] },
                { chave: 'fixo', titulo: 'Valor fixo', alinhamento: 'direita', render: (t) => (d.parametros.tarifas[t].fixoCentavos ? formatarMoeda(d.parametros.tarifas[t].fixoCentavos) : 'Nenhum') },
                { chave: 'percentual', titulo: 'Percentual', alinhamento: 'direita', render: (t) => (d.parametros.tarifas[t].percentualBp ? `${(d.parametros.tarifas[t].percentualBp / 100).toLocaleString('pt-BR')}%` : 'Nenhum') },
                { chave: 'uso', titulo: 'Na demonstração', render: (t) => (d.parametros.tarifas[t].aplicada ? 'Aplicada' : 'Não aplicada') },
                { chave: 'descricao', titulo: 'Quando incide', render: (t) => DESCRICAO_TARIFA[t] },
                { chave: 'responsavel', titulo: 'Quem arca', render: () => 'Pendente de decisão' },
              ]}
              itens={TIPOS_TARIFA}
              chaveItem={(t) => t}
              vazio={null}
            />
          </section>
          <section aria-labelledby="sec-tarifas-parcelas" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-tarifas-parcelas" titulo="Estimadas e registradas" descricao={`${periodo}, pela data prevista de liquidação.`} />
            <div className="grid gap-4 tablet:grid-cols-3">
              <CartaoMetrica titulo="Estimadas" valor={d.estimadaCentavos} formatar={formatarMoeda} periodo={periodo} />
              <CartaoMetrica titulo="Registradas" valor={d.registradaCentavos} formatar={formatarMoeda} periodo={periodo} para={`/admin/financeiro/transacoes?periodo=personalizado&de=${de}&ate=${ate}&tipo=tarifa&situacao=registrada`} />
              <CartaoMetrica titulo="Parcelas com diferença" valor={d.divergentes} periodo="Registrada diferente da estimada" para="/admin/financeiro/conciliacao?situacao=divergencia" />
            </div>
            <Tabela
              legenda="Tarifas por parcela"
              colunas={[
                { chave: 'data', titulo: 'Liquidação prevista', cabecalhoLinha: true, render: (l) => formatarDataCivil(l.liquidacaoPrevista) },
                { chave: 'assinante', titulo: 'Assinante', render: (l) => <NomeAssinante id={l.assinanteId} nome={l.nome} numero={l.numeroAssinante} /> },
                { chave: 'parcela', titulo: 'Parcela', render: (l) => `${l.numero} de ${l.de}` },
                { chave: 'forma', titulo: 'Forma', render: (l) => textoMetodo(l.metodo, l.de) },
                { chave: 'estimada', titulo: 'Estimada', alinhamento: 'direita', render: (l) => formatarMoeda(l.tarifaEstimadaCentavos) },
                { chave: 'registrada', titulo: 'Registrada', alinhamento: 'direita', render: (l) => (l.registrada === null ? 'Ainda não' : formatarMoeda(l.registrada)) },
                { chave: 'venda', titulo: 'Venda', render: (l) => <LinkVenda id={l.vendaId}>{idCurto(l.vendaId)}</LinkVenda> },
              ]}
              itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
              chaveItem={(l) => `${l.pagamentoId}:${l.numero}`}
              vazio={<EstadoVazio titulo="Nenhuma parcela no período" />}
            />
            {linhas.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={setPagina} />}
          </section>
        </div>
      )}
    </>
  );
}
