import { useState } from 'react';
import { ChevronRight, CircleHelp, Download, Undo2 } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Card } from '@/components/ui/Card';
import { Esqueleto, EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { OPERACAO_PAGAMENTO, SITUACAO_PAGAMENTO } from '@/features/assinaturas/situacao';
import { SemContratacaoNaEquipe, textoFormaPagamento } from '@/features/comercial/Comercial';
import { gerarComprovante } from '@/features/comercial/comprovante';
import { ListaDados } from '@/features/perfil/Blocos';
import { useConsulta } from '@/hooks/useConsulta';
import { listarPagamentos, obterPagamento, solicitarReembolso, textoDuracao } from '@/services/comercial';
import { inicioDoPeriodo, noPeriodo, type Periodo } from '@/services/jornada365';
import type { Pagamento, SituacaoPagamento } from '@/types';
import { salvarNoAparelho } from '@/utils/arquivo';
import { formatarData, formatarDataHora, formatarMoeda } from '@/utils/formatacao';
import { normalizar } from '@/utils/texto';

const PERIODOS: Array<{ valor: Periodo; texto: string }> = [
  { valor: 'tudo', texto: 'Todos' },
  { valor: '30dias', texto: 'Últimos 30 dias' },
  { valor: 'ano', texto: 'Este ano' },
];
const ehPeriodo = (v: string | null): v is Periodo => PERIODOS.some((p) => p.valor === v);
const ehSituacao = (v: string | null): v is SituacaoPagamento => Boolean(v && v in SITUACAO_PAGAMENTO);

/**
 * A72 Meus pagamentos (PROMPT 08, seção 31). Mostra só o que é da pessoa: nada de divisão de
 * valores, repasses ou tarifas internas.
 */
export function MeusPagamentos() {
  const { sessao } = useSessao();
  const { estado } = useConexao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const [params, setParams] = useSearchParams();
  const consulta = useConsulta(async () => (assinanteId ? listarPagamentos(assinanteId) : []), [assinanteId]);
  const periodo = ehPeriodo(params.get('periodo')) ? (params.get('periodo') as Periodo) : 'tudo';
  const situacao = ehSituacao(params.get('situacao')) ? params.get('situacao') : '';
  const termo = params.get('busca') ?? '';
  const mudar = (chave: string, valor: string) =>
    setParams(
      (atual) => {
        const novo = new URLSearchParams(atual);
        if (valor) novo.set(chave, valor);
        else novo.delete(chave);
        return novo;
      },
      { replace: true },
    );

  const cabecalho = <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil" />} titulo={situacao === 'confirmado' ? 'Meus comprovantes' : 'Meus pagamentos'} />;
  if (sessao && !sessao.assinante)
    return (
      <>
        {cabecalho}
        <SemContratacaoNaEquipe />
      </>
    );

  const inicio = inicioDoPeriodo(periodo);
  const busca = normalizar(termo);
  const lista = (consulta.dados ?? []).filter(
    (p) => noPeriodo({ em: p.criadoEm }, inicio) && (!situacao || p.situacao === situacao) && (!busca || normalizar(`${p.codigo} ${p.condicoes.planoNome}`).includes(busca)),
  );

  return (
    <>
      {cabecalho}
      <div className="flex flex-col gap-6">
        {estado === 'offline' && (
          <Alerta tom="atencao" titulo="Você está sem internet">
            A lista mostra a última atualização guardada neste aparelho e pode não estar completa.
          </Alerta>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <CampoBusca rotulo="Buscar pagamento" placeholder="Plano ou identificação" valorInicial={termo} aoBuscar={(t) => mudar('busca', t.trim())} />
          <Seletor rotulo="Período" value={periodo} onChange={(e) => mudar('periodo', e.target.value === 'tudo' ? '' : e.target.value)} opcoes={PERIODOS} />
          <Seletor
            rotulo="Situação"
            value={situacao ?? ''}
            onChange={(e) => mudar('situacao', e.target.value)}
            opcoes={[{ valor: '', texto: 'Todas' }, ...Object.entries(SITUACAO_PAGAMENTO).map(([valor, s]) => ({ valor, texto: s.texto }))]}
          />
        </div>
        {consulta.situacao === 'erro' ? (
          <EstadoErro titulo="Não foi possível carregar seus pagamentos" aoTentarNovamente={consulta.recarregar} />
        ) : !consulta.dados ? (
          <EsqueletoLista linhas={3} rotulo="Carregando pagamentos" />
        ) : lista.length === 0 ? (
          <EstadoVazio
            titulo={consulta.dados.length === 0 ? 'Você ainda não tem pagamentos' : 'Nenhum pagamento com estes filtros'}
            descricao={consulta.dados.length === 0 ? 'Quando você contratar ou renovar um plano, o pagamento aparece aqui.' : 'Mude o período, a situação ou a busca.'}
          />
        ) : (
          <>
            <p role="status" className="text-apoio text-texto-secundario">
              {lista.length === 1 ? '1 pagamento' : `${lista.length} pagamentos`}
            </p>
            <ul aria-label="Pagamentos" className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
              {lista.map((p) => (
                <li key={p.id}>
                  <Link to={`/app/perfil/pagamentos/${p.id}`} className="flex min-h-16 items-center gap-4 rounded-grande px-5 py-4 foco-visivel hover:bg-card-selecionado">
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="text-titulo-item font-semibold">{p.condicoes.planoNome}</span>
                        <span className="font-semibold numeros-tabulares">{formatarMoeda(p.valorCentavos)}</span>
                      </span>
                      <span className="text-apoio text-texto-secundario">
                        {formatarData(p.criadoEm)}, {OPERACAO_PAGAMENTO[p.operacao].toLowerCase()}, {textoFormaPagamento(p.metodo, p.parcelas, p.valorCentavos)}
                      </span>
                      <span className="text-legenda text-texto-secundario numeros-tabulares">{p.codigo}</span>
                      <SeloStatus tom={SITUACAO_PAGAMENTO[p.situacao].tom}>{SITUACAO_PAGAMENTO[p.situacao].texto}</SeloStatus>
                    </span>
                    <ChevronRight aria-hidden size={22} className="shrink-0 text-destaque" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <BotaoLink to="/app/ajuda/comprovantes" variante="terciario" icone={CircleHelp}>
          Ajuda com pagamentos e comprovantes
        </BotaoLink>
      </div>
    </>
  );
}

function usePagamentoDoTitular() {
  const { id = '' } = useParams();
  const { sessao } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const consulta = useConsulta(async () => (assinanteId ? obterPagamento(assinanteId, id) : null), [assinanteId, id]);
  return { id, sessao, assinanteId, consulta };
}

function SemPagamento({ titulo, consulta, equipe }: { titulo: string; consulta: { situacao: string; recarregar: () => void }; equipe: boolean }) {
  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil/pagamentos" />} titulo={titulo} />
      {equipe ? (
        <SemContratacaoNaEquipe />
      ) : consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não foi possível carregar o pagamento" aoTentarNovamente={consulta.recarregar} />
      ) : consulta.situacao === 'carregando' ? (
        <Esqueleto className="h-72 w-full" />
      ) : (
        <EstadoVazio titulo="Pagamento não encontrado" acao={<BotaoLink to="/app/perfil/pagamentos">Ver meus pagamentos</BotaoLink>} />
      )}
    </>
  );
}

/** A73 Detalhe do pagamento e comprovante demonstrativo. */
export function ComprovantePagamento() {
  const { id, sessao, consulta } = usePagamentoDoTitular();
  const p = consulta.dados;
  if (!p || !sessao?.assinante) return <SemPagamento titulo="Pagamento" consulta={consulta} equipe={Boolean(sessao && !sessao.assinante)} />;
  const confirmado = p.situacao === 'confirmado';
  const baixar = () => salvarNoAparelho(`comprovante-demonstrativo-${p.codigo}.txt`, gerarComprovante(p, sessao), 'text/plain');

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil/pagamentos" />} titulo={confirmado ? 'Comprovante' : 'Pagamento'} />
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="font-titulo text-titulo-secao font-semibold">365 Todo Santo Dia</p>
            <p className="text-apoio text-texto-secundario">{confirmado ? 'Comprovante demonstrativo. Sem validade financeira. Não é nota fiscal.' : 'Detalhes do pagamento.'}</p>
          </div>
          <SeloStatus tom={SITUACAO_PAGAMENTO[p.situacao].tom}>{SITUACAO_PAGAMENTO[p.situacao].texto}</SeloStatus>
          <ListaDados
            rotulo="Dados do pagamento"
            embutida
            itens={[
              { rotulo: 'Assinante', valor: sessao.usuario.nome },
              { rotulo: 'Número de assinante', valor: sessao.assinante.numeroPublico },
              { rotulo: 'Identificação da transação', valor: p.codigo },
              { rotulo: 'Operação', valor: OPERACAO_PAGAMENTO[p.operacao] },
              { rotulo: 'Plano', valor: `${p.condicoes.planoNome}, ${textoDuracao(p.condicoes.meses)}` },
              { rotulo: 'Valor', valor: formatarMoeda(p.valorCentavos) },
              { rotulo: 'Forma de pagamento', valor: textoFormaPagamento(p.metodo, p.parcelas, p.valorCentavos) },
              p.cartaoFinal ? { rotulo: 'Cartão', valor: `Demonstração, final ${p.cartaoFinal}` } : null,
              { rotulo: 'Criado em', valor: formatarDataHora(p.criadoEm) },
              p.confirmadoEm ? { rotulo: 'Confirmado em', valor: formatarDataHora(p.confirmadoEm) } : null,
              p.motivoRecusa ? { rotulo: 'Motivo', valor: p.motivoRecusa } : null,
            ]}
          />
        </Card>

        {p.reembolso && <AvisoReembolso reembolso={p.reembolso} />}

        <div className="flex flex-col gap-3">
          {confirmado && (
            <Botao icone={Download} larguraTotal onClick={baixar}>
              Baixar comprovante
            </Botao>
          )}
          {p.situacao === 'aguardando' && (
            <BotaoLink to={`/app/checkout/${id}/${p.metodo === 'pix' ? 'pix' : 'cartao'}`} larguraTotal>
              Continuar pagamento
            </BotaoLink>
          )}
          {confirmado && !p.reembolso && (
            <BotaoLink to={`/app/perfil/pagamentos/${id}/reembolso`} variante="secundario" icone={Undo2} larguraTotal>
              Pedir reembolso
            </BotaoLink>
          )}
          <BotaoLink to="/app/ajuda/comprovantes" variante="terciario" icone={CircleHelp}>
            Ajuda com comprovantes
          </BotaoLink>
        </div>
        {confirmado && <AvisoDemonstracao>Na versão final, o comprovante oficial virá do provedor de pagamento.</AvisoDemonstracao>}
      </div>
    </>
  );
}

/**
 * Situação do pedido de reembolso para a pessoa (PROMPT 12, seção 14). A justificativa interna da
 * equipe não aparece aqui; a pessoa vê a decisão, a data e o valor aprovado.
 */
function textoReembolso(r: NonNullable<Pagamento['reembolso']>): { tom: 'informacao' | 'sucesso' | 'atencao'; selo: string; titulo: string; texto: string } {
  if (r.situacao === 'aprovado') {
    const valor = r.valorAprovadoCentavos ? `, no valor de ${formatarMoeda(r.valorAprovadoCentavos)}` : '';
    if (r.estorno?.situacao === 'falhou')
      return { tom: 'atencao', selo: 'Estorno não concluído', titulo: 'Reembolso aprovado, estorno não concluído', texto: `Aprovado em ${formatarData(r.decididoEm ?? r.solicitadaEm)}${valor}. O provedor de pagamento não concluiu o estorno; a equipe vai revisar o caso.` };
    if (r.estorno?.situacao === 'concluido')
      return { tom: 'sucesso', selo: 'Reembolso concluído', titulo: 'Reembolso concluído', texto: `Aprovado em ${formatarData(r.decididoEm ?? r.solicitadaEm)}${valor}. O valor foi devolvido pelo provedor de pagamento; pode levar alguns dias para aparecer na fatura ou no extrato.` };
    return { tom: 'informacao', selo: 'Estorno em andamento', titulo: 'Reembolso aprovado', texto: `Aprovado em ${formatarData(r.decididoEm ?? r.solicitadaEm)}${valor}. O estorno foi enviado ao provedor de pagamento e está em processamento.` };
  }
  if (r.situacao === 'recusado')
    return { tom: 'atencao', selo: 'Pedido não aprovado', titulo: 'Pedido de reembolso não aprovado', texto: `Analisado em ${formatarData(r.decididoEm ?? r.solicitadaEm)}. Sua assinatura continua como estava. Se quiser conversar sobre a decisão, abra um pedido em Ajuda com o aplicativo.` };
  return { tom: 'informacao', selo: 'Pedido em análise', titulo: 'Pedido de reembolso em análise', texto: `Registrado em ${formatarData(r.solicitadaEm)}. A aprovação não é automática: a equipe analisa cada pedido e sua assinatura continua como está até a resposta.` };
}

function AvisoReembolso({ reembolso }: { reembolso: NonNullable<Pagamento['reembolso']> }) {
  const t = textoReembolso(reembolso);
  return (
    <Alerta tom={t.tom} titulo={t.titulo}>
      {t.texto}
    </Alerta>
  );
}

/** Pedido de reembolso (PROMPT 08, seção 30). Não promete aprovação nem prazo; nada é devolvido na Fase 1. */
export function PedirReembolso() {
  const { id, sessao, assinanteId, consulta } = usePagamentoDoTitular();
  const { estado } = useConexao();
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState<Pagamento | null>(null);
  const [erro, setErro] = useState(false);
  const p = feito ?? consulta.dados;
  if (!p || !sessao?.assinante) return <SemPagamento titulo="Pedir reembolso" consulta={consulta} equipe={Boolean(sessao && !sessao.assinante)} />;
  const voltar = <BotaoVoltar destinoPadrao={`/app/perfil/pagamentos/${id}`} />;
  const offline = estado === 'offline';

  if (p.reembolso)
    return (
      <>
        <CabecalhoPagina antes={voltar} titulo="Pedir reembolso" />
        <Card className="flex flex-col gap-3">
          <SeloStatus tom={textoReembolso(p.reembolso).tom}>{textoReembolso(p.reembolso).selo}</SeloStatus>
          <p>{textoReembolso(p.reembolso).texto}</p>
          <BotaoLink to={`/app/perfil/pagamentos/${id}`} variante="secundario">
            Voltar ao pagamento
          </BotaoLink>
        </Card>
      </>
    );
  if (p.situacao !== 'confirmado')
    return (
      <>
        <CabecalhoPagina antes={voltar} titulo="Pedir reembolso" />
        <EstadoVazio titulo="Este pagamento não pode ter reembolso" descricao="Só pagamentos confirmados podem ter pedido de reembolso." />
      </>
    );

  const enviar = async () => {
    if (enviando || offline) return;
    setEnviando(true);
    setErro(false);
    try {
      setFeito(await solicitarReembolso(assinanteId, id, motivo));
    } catch {
      setErro(true);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina antes={voltar} titulo="Pedir reembolso" />
      <div className="flex flex-col gap-6">
        <ListaDados
          rotulo="Pagamento"
          itens={[
            { rotulo: 'Identificação da transação', valor: p.codigo },
            { rotulo: 'Plano', valor: p.condicoes.planoNome },
            { rotulo: 'Valor', valor: formatarMoeda(p.valorCentavos) },
            { rotulo: 'Data', valor: formatarData(p.confirmadoEm ?? p.criadoEm) },
          ]}
        />
        <section aria-labelledby="sec-como-funciona" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-como-funciona" titulo="Como funciona" />
          <ul className="flex list-disc flex-col gap-2 pl-6 marker:text-destaque">
            <li>O pedido passa por análise. A aprovação não é automática.</li>
            <li>Pedir reembolso não cancela a assinatura. Para cancelar, use Minha assinatura.</li>
            <li>Você acompanha a situação do pedido nesta tela e em Meus pagamentos.</li>
          </ul>
        </section>
        <AreaTexto rotulo="Quer contar o motivo? É opcional." value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={500} rows={4} />
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível registrar o pedido" urgente>
            Confira sua conexão e tente de novo.
          </Alerta>
        )}
        <AvisoSemInternet mensagem="Para pedir reembolso, é preciso estar conectado." />
        <Botao icone={Undo2} larguraTotal onClick={() => void enviar()} carregando={enviando} textoCarregando="Registrando..." disabled={offline}>
          Registrar pedido de reembolso
        </Botao>
        <p className="text-apoio text-texto-secundario">Se o pedido for aprovado, o estorno é feito pelo provedor de pagamento. O prazo de retorno depende da operadora do cartão ou do banco.</p>
      </div>
    </>
  );
}
