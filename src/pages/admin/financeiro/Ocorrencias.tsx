/**
 * Reembolsos, estornos e contestações e conciliação (PROMPT 12, seções 13 a 15; C19 e C21).
 * Nenhuma decisão do provedor é inventada e nenhum valor é alterado automaticamente.
 */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { ROTULO_OCORRENCIA, ROTULO_SITUACAO_OCORRENCIA } from '@/config/financeiro';
import { ROTULOS_SITUACAO, useOperador } from '@/features/administracao/comum';
import { AvisoDemonstracao, DialogoJustificativa, idCurto, LinkVenda, NavegacaoFinanceira, NomeAssinante, Selo, VoltarCentral } from '@/features/financeiro/comum';
import { DialogoAjuste, DialogoDecisaoReembolso, DialogoPedidoReembolso } from '@/features/financeiro/dialogos';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { listarOcorrenciasFinanceiras, listarReembolsos, marcarConciliacaoEmAnalise, obterConciliacao, pagamentosParaReembolso, ROTULO_CONCILIACAO, type LinhaReembolso, type SituacaoConciliacao } from '@/services/financeiro';
import { mensagemDeErro } from '@/types/erros';
import { formatarData, formatarDataHora, formatarMoeda, formatarNumero } from '@/utils/formatacao';

const TAMANHO_PAGINA = 20;
const SITUACOES_REEMBOLSO = [
  { valor: 'em_analise', texto: 'Em análise' },
  { valor: 'aprovado', texto: 'Aprovado' },
  { valor: 'recusado', texto: 'Recusado' },
] as const;

/* Reembolsos (seção 14) */

export function ReembolsosAdmin() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const situacao = SITUACOES_REEMBOLSO.find((s) => s.valor === parametros.get('situacao'))?.valor ?? null;
  const consulta = useConsulta(() => listarReembolsos(operador, situacao), [operador, situacao]);
  const [decidindo, setDecidindo] = useState<LinhaReembolso | null>(null);
  const [novo, setNovo] = useState(false);
  const linhas = consulta.dados ?? [];

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Reembolsos"
        descricao="Pedidos feitos pela pessoa no aplicativo ou registrados pela equipe. A decisão fica no histórico com justificativa."
        antes={<VoltarCentral />}
        acoes={
          permitido('reembolsos', 'criar') ? (
            <Botao tamanho="admin" icone={Plus} onClick={() => setNovo(true)}>
              Registrar pedido
            </Botao>
          ) : undefined
        }
      />
      <NavegacaoFinanceira />
      <p className="mb-4 text-apoio text-texto-secundario">A aprovação executa o estorno no provedor de pagamento. Falhas do provedor aparecem no próprio pedido.</p>
      <div className="mb-4 max-w-sm">
        <Seletor tamanho="admin" rotulo="Situação do pedido" opcoes={[...SITUACOES_REEMBOLSO]} opcaoVazia="Todas" value={situacao ?? ''} onChange={(e) => setParametros(e.target.value ? { situacao: e.target.value } : {}, { replace: true })} />
      </div>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os reembolsos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Pedidos de reembolso"
          colunas={[
            { chave: 'pedido', titulo: 'Pedido em', cabecalhoLinha: true, render: (l) => formatarDataHora(l.pagamento.reembolso?.solicitadaEm ?? l.pagamento.criadoEm) },
            { chave: 'assinante', titulo: 'Assinante', render: (l) => <NomeAssinante id={l.pagamento.assinanteId} nome={l.nome} numero={l.numero} /> },
            { chave: 'transacao', titulo: 'Transação original', render: (l) => <LinkVenda id={l.vendaId}>{`${l.pagamento.codigo}, ${formatarMoeda(l.pagamento.valorCentavos)}`}</LinkVenda> },
            { chave: 'motivo', titulo: 'Motivo', render: (l) => l.pagamento.reembolso?.motivo || 'Não informado' },
            { chave: 'valores', titulo: 'Pedido e elegível', alinhamento: 'direita', render: (l) => `${l.pagamento.reembolso?.valorSolicitadoCentavos ? formatarMoeda(l.pagamento.reembolso.valorSolicitadoCentavos) : 'Não informado'} / ${formatarMoeda(l.elegivelCentavos)}` },
            { chave: 'situacao', titulo: 'Situação', render: (l) => <Selo tom={l.pagamento.reembolso?.situacao === 'aprovado' ? 'sucesso' : l.pagamento.reembolso?.situacao === 'recusado' ? 'neutro' : 'informacao'}>{SITUACOES_REEMBOLSO.find((s) => s.valor === l.pagamento.reembolso?.situacao)?.texto ?? 'Em análise'}</Selo> },
            { chave: 'decisao', titulo: 'Decisão', render: (l) => (l.pagamento.reembolso?.decididoEm ? `${l.pagamento.reembolso.valorAprovadoCentavos ? formatarMoeda(l.pagamento.reembolso.valorAprovadoCentavos) : 'Recusado'}, por ${l.pagamento.reembolso.decididoPor} em ${formatarData(l.pagamento.reembolso.decididoEm)}` : 'Aguardando') },
            {
              chave: 'acoes',
              titulo: 'Ações',
              render: (l) =>
                l.pagamento.reembolso?.situacao === 'em_analise' && permitido('reembolsos', 'aprovar') ? (
                  <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setDecidindo(l)}>
                    Decidir
                  </Botao>
                ) : (
                  ''
                ),
            },
          ]}
          itens={linhas}
          chaveItem={(l) => l.pagamento.id}
          carregando={consulta.situacao === 'carregando'}
          vazio={<EstadoVazio titulo="Nenhum pedido de reembolso" descricao={situacao ? 'Mude a situação para ver outros pedidos.' : undefined} />}
        />
      )}
      {decidindo && (
        <DialogoDecisaoReembolso
          pagamento={decidindo.pagamento}
          elegivelCentavos={decidindo.elegivelCentavos}
          aoFechar={() => setDecidindo(null)}
          aoConcluir={() => {
            mostrar({ tom: 'sucesso', mensagem: 'Decisão registrada no histórico.' });
            consulta.recarregar();
          }}
        />
      )}
      {novo && (
        <NovoPedidoReembolso
          aoFechar={() => setNovo(false)}
          aoConcluir={() => {
            mostrar({ tom: 'sucesso', mensagem: 'Pedido de reembolso registrado em análise.' });
            consulta.recarregar();
          }}
        />
      )}
    </>
  );
}

/** Escolha do pagamento antes do pedido: só os confirmados, sem pedido e com valor elegível. */
function NovoPedidoReembolso({ aoFechar, aoConcluir }: { aoFechar: () => void; aoConcluir: () => void }) {
  const operador = useOperador();
  const opcoes = useConsulta(() => pagamentosParaReembolso(operador), [operador]);
  const [escolhido, setEscolhido] = useState('');
  const [confirmado, setConfirmado] = useState(false);
  const opcao = opcoes.dados?.find((o) => o.id === escolhido);

  if (confirmado && opcao) return <DialogoPedidoReembolso pagamento={opcao.pagamento} elegivelCentavos={opcao.elegivelCentavos} aoFechar={aoFechar} aoConcluir={aoConcluir} />;
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo="Registrar pedido de reembolso"
      descricao="Escolha o pagamento confirmado a que o pedido se refere."
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" disabled={!opcao} onClick={() => setConfirmado(true)}>
            Continuar
          </Botao>
        </>
      }
    >
      {opcoes.situacao === 'erro' ? (
        <Alerta tom="erro" titulo="Não foi possível carregar os pagamentos">
          {mensagemDeErro(opcoes.erro)}
        </Alerta>
      ) : !opcoes.dados ? (
        <Carregando />
      ) : opcoes.dados.length === 0 ? (
        <p className="text-admin-corpo">Nenhum pagamento confirmado sem pedido de reembolso.</p>
      ) : (
        <Seletor tamanho="admin" rotulo="Pagamento" opcoes={opcoes.dados.map((o) => ({ valor: o.id, texto: o.rotulo }))} opcaoVazia="Escolha um pagamento" value={escolhido} onChange={(e) => setEscolhido(e.target.value)} />
      )}
    </Dialogo>
  );
}

/* Estornos e contestações (seção 15) */

export function OcorrenciasAdmin() {
  const operador = useOperador();
  const consulta = useConsulta(() => listarOcorrenciasFinanceiras(operador), [operador]);
  const linhas = consulta.dados ?? [];
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Estornos e contestações" descricao="Informados pelo provedor de pagamento, separados dos reembolsos. A transação original continua registrada." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <AvisoDemonstracao>A decisão de uma contestação é do banco emissor; enquanto não houver, nada é presumido. O efeito no acesso da pessoa depende de regra ainda não aprovada.</AvisoDemonstracao>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os registros" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 tablet:grid-cols-3">
            <CartaoMetrica titulo="Estornos" valor={consulta.dados ? linhas.filter((l) => l.ocorrencia.tipo === 'estorno').length : null} periodo="Todos os registrados" carregando={!consulta.dados} />
            <CartaoMetrica titulo="Contestações abertas" valor={consulta.dados ? linhas.filter((l) => l.ocorrencia.tipo === 'chargeback' && l.ocorrencia.situacao !== 'encerrado').length : null} periodo="Posição de hoje" carregando={!consulta.dados} />
            <CartaoMetrica titulo="Valor em disputa" valor={consulta.dados ? linhas.filter((l) => l.ocorrencia.tipo === 'chargeback' && l.ocorrencia.situacao !== 'encerrado').reduce((s, l) => s + l.ocorrencia.valorCentavos, 0) : null} formatar={formatarMoeda} periodo="Retido até a decisão" carregando={!consulta.dados} />
          </div>
          <Tabela
            legenda="Estornos e contestações"
            colunas={[
              { chave: 'data', titulo: 'Data', render: (l) => formatarDataHora(l.ocorrencia.ocorridaEm) },
              { chave: 'tipo', titulo: 'Tipo', cabecalhoLinha: true, render: (l) => ROTULO_OCORRENCIA[l.ocorrencia.tipo] },
              { chave: 'assinante', titulo: 'Assinante', render: (l) => <NomeAssinante id={l.ocorrencia.assinanteId} nome={l.nome} numero={l.numero} /> },
              { chave: 'original', titulo: 'Transação original', render: (l) => (l.vendaId ? <LinkVenda id={l.vendaId}>{l.codigo}</LinkVenda> : l.codigo) },
              { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (l) => formatarMoeda(l.ocorrencia.valorCentavos) },
              { chave: 'motivo', titulo: 'Motivo informado', render: (l) => l.ocorrencia.motivoReportado },
              { chave: 'situacao', titulo: 'Situação', render: (l) => ROTULO_SITUACAO_OCORRENCIA[l.ocorrencia.situacao] },
              { chave: 'documentos', titulo: 'Documentos', render: (l) => (l.ocorrencia.documentos.length ? l.ocorrencia.documentos.join('; ') : 'Nenhum enviado') },
              { chave: 'resultado', titulo: 'Resultado', render: (l) => l.ocorrencia.resultado ?? 'Sem decisão do provedor' },
              { chave: 'acesso', titulo: 'Assinatura hoje', render: (l) => (l.situacaoAssinatura ? ROTULOS_SITUACAO[l.situacaoAssinatura] : 'Sem assinatura') },
            ]}
            itens={linhas}
            chaveItem={(l) => l.ocorrencia.id}
            carregando={consulta.situacao === 'carregando'}
            vazio={<EstadoVazio titulo="Nenhum estorno ou contestação registrado" />}
          />
        </div>
      )}
    </>
  );
}

/* Conciliação (seção 13) */

const ORDEM_SITUACOES: SituacaoConciliacao[] = ['ausente', 'divergencia', 'em_analise', 'pendente', 'conciliado'];
const TOM: Record<SituacaoConciliacao, 'sucesso' | 'informacao' | 'atencao' | 'erro'> = { conciliado: 'sucesso', pendente: 'informacao', em_analise: 'informacao', divergencia: 'atencao', ausente: 'erro' };

export function ConciliacaoAdmin({ base = '/admin/financeiro/conciliacao' }: { base?: string }) {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const situacao = ORDEM_SITUACOES.find((s) => s === parametros.get('situacao')) ?? null;
  const consulta = useConsulta(() => obterConciliacao(operador, situacao), [operador, situacao]);
  const [acao, setAcao] = useState<{ tipo: 'analise' | 'ajuste'; vendaId: string } | null>(null);
  const [pagina, setPagina] = useState(1);
  const d = consulta.dados;
  const linhas = d?.linhas ?? [];
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(linhas.length / TAMANHO_PAGINA)));
  const concluir = (m: string) => {
    mostrar({ tom: 'sucesso', mensagem: m });
    consulta.recarregar();
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Conciliação" descricao="Compara o registro interno de cada venda com o que o provedor de pagamento informou. Diferenças ficam visíveis com o motivo; nada é corrigido sozinho." antes={<VoltarCentral />} />
      <NavegacaoFinanceira />
      <AvisoDemonstracao>A comparação usa o registro interno de cada venda e o que o provedor informou. Diferenças aparecem com o motivo e nada é corrigido sozinho.</AvisoDemonstracao>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a conciliação" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 tablet:grid-cols-3 notebook:grid-cols-5">
            {ORDEM_SITUACOES.map((s) => (
              <CartaoMetrica key={s} titulo={ROTULO_CONCILIACAO[s]} valor={d.contagem[s]} unidade={d.contagem[s] === 1 ? 'venda' : 'vendas'} periodo="Vendas com pagamento confirmado" para={`${base}?situacao=${s}`} />
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="max-w-sm">
              <Seletor tamanho="admin" rotulo="Situação" opcoes={ORDEM_SITUACOES.map((s) => ({ valor: s, texto: ROTULO_CONCILIACAO[s] }))} opcaoVazia="Todas" value={situacao ?? ''} onChange={(e) => setParametros(e.target.value ? { situacao: e.target.value } : {}, { replace: true })} />
            </div>
            <p className="text-admin-corpo" role="status">
              {formatarNumero(linhas.length)} {linhas.length === 1 ? 'venda' : 'vendas'}
            </p>
          </div>
          <Tabela
            legenda="Conciliação por venda"
            colunas={[
              { chave: 'venda', titulo: 'Venda', cabecalhoLinha: true, render: (l) => <LinkVenda id={l.vendaId}>{idCurto(l.vendaId)}</LinkVenda> },
              { chave: 'assinante', titulo: 'Assinante', render: (l) => <NomeAssinante id={l.venda.assinanteId} nome={l.venda.nome} numero={l.venda.numero} /> },
              { chave: 'interno', titulo: 'Líquido interno', alinhamento: 'direita', render: (l) => formatarMoeda(l.internoLiquidoCentavos) },
              { chave: 'externo', titulo: 'Líquido no provedor', alinhamento: 'direita', render: (l) => (l.externoLiquidoCentavos === null ? 'Sem registro' : formatarMoeda(l.externoLiquidoCentavos)) },
              { chave: 'diferenca', titulo: 'Diferença', alinhamento: 'direita', render: (l) => (l.diferencaCentavos === null ? 'Não calculada' : formatarMoeda(l.diferencaCentavos)) },
              { chave: 'situacao', titulo: 'Situação', render: (l) => <Selo tom={TOM[l.situacao]}>{ROTULO_CONCILIACAO[l.situacao]}</Selo> },
              { chave: 'motivos', titulo: 'Motivo', render: (l) => l.motivos.join(' ') },
              {
                chave: 'acoes',
                titulo: 'Ações',
                render: (l) => (
                  <span className="flex flex-wrap gap-2">
                    {(l.situacao === 'divergencia' || l.situacao === 'ausente') && permitido('conciliacao', 'gerenciar') && (
                      <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setAcao({ tipo: 'analise', vendaId: l.vendaId })}>
                        Marcar em análise
                      </Botao>
                    )}
                    {l.situacao !== 'conciliado' && l.situacao !== 'pendente' && permitido('ajustes_financeiros', 'criar') && (
                      <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setAcao({ tipo: 'ajuste', vendaId: l.vendaId })}>
                        Registrar ajuste
                      </Botao>
                    )}
                  </span>
                ),
              },
            ]}
            itens={linhas.slice((paginaAtual - 1) * TAMANHO_PAGINA, paginaAtual * TAMANHO_PAGINA)}
            chaveItem={(l) => l.vendaId}
            vazio={<EstadoVazio titulo="Nenhuma venda nesta situação" />}
          />
          {linhas.length > 0 && <Paginacao pagina={paginaAtual} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={setPagina} />}
          <CabecalhoSecao variante="admin" nivel={3} titulo="Como ler" descricao="Conciliado: valores e tarifas iguais. Pendente: ainda há parcelas a liquidar. Divergência: valor ou tarifa diferentes. Registro ausente: o provedor não tem a cobrança. Em análise: alguém da equipe está verificando." />
        </div>
      )}
      {acao?.tipo === 'analise' && (
        <DialogoJustificativa
          titulo="Marcar conciliação em análise"
          descricao="A diferença continua visível e nenhum valor é alterado."
          rotulo="Observação"
          textoConfirmar="Marcar em análise"
          aoFechar={() => setAcao(null)}
          aoConfirmar={async (o) => {
            await marcarConciliacaoEmAnalise(operador, acao.vendaId, o);
            concluir('Conciliação marcada em análise.');
          }}
        />
      )}
      {acao?.tipo === 'ajuste' && <DialogoAjuste vendaId={acao.vendaId} aoFechar={() => setAcao(null)} aoConcluir={() => concluir('Ajuste registrado. A conciliação foi atualizada.')} />}
    </>
  );
}
