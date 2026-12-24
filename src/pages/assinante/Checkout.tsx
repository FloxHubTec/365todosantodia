import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CircleHelp, Copy, CreditCard, Footprints, MessageCircle, Receipt, RefreshCw } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink, classesBotao, tamanhoIcone } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Card } from '@/components/ui/Card';
import { Esqueleto, EsqueletoLista } from '@/components/ui/Carregando';
import { Campo, Seletor } from '@/components/ui/Campo';
import { GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { GRUPO_ASSINANTES_WHATSAPP } from '@/config/comunidade';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { SITUACAO_PAGAMENTO } from '@/features/assinaturas/situacao';
import { ListaBeneficios, QrIlustrativo, SemContratacaoNaEquipe, resumoCondicoes, textoCobranca, textoFormaPagamento } from '@/features/comercial/Comercial';
import { ListaDados } from '@/features/perfil/Blocos';
import { useConsulta } from '@/hooks/useConsulta';
import {
  OPERACAO_TEXTO,
  codigoPixDemonstrativo,
  dividirEmParcelas,
  iniciarCobrancaCartao,
  iniciarPagamento,
  listarCartoesDemonstracao,
  estaVoltando,
  listarEventosAssinatura,
  listarPlanos,
  novaVigencia,
  obterCobrancaPix,
  obterPagamento,
  operacaoPara,
  pagarComCartao,
  parcelasPermitidas,
  preverCupom,
  simularPagamentoSandbox,
  simularRetornoPix,
  textoDuracao,
  verificarPagamento,
  type PreviaCupom,
  type ResultadoCartao,
} from '@/services/comercial';
import type { Assinatura, MetodoPagamento, OperacaoAssinatura, Pagamento } from '@/types';
import { formatarData, formatarHora, formatarMoeda, formatarTelefone } from '@/utils/formatacao';

const METODOS: Record<MetodoPagamento, { texto: string; descricao: string }> = {
  pix: { texto: 'PIX', descricao: 'À vista, pelo aplicativo do seu banco.' },
  cartao: { texto: 'Cartão de crédito', descricao: 'À vista ou parcelado, quando o plano permite.' },
};

const ajuda = (
  <BotaoLink to="/app/ajuda/contratar" variante="terciario" icone={CircleHelp}>
    Ajuda com o pagamento
  </BotaoLink>
);

/** Quando o novo período começa e termina, conforme a política configurada (PD-123). */
function textoVigencia(operacao: OperacaoAssinatura, assinatura: Assinatura | null, meses: number): string {
  const { inicio, vencimento } = novaVigencia(operacao, assinatura, meses);
  const futuro = new Date(inicio).getTime() > Date.now() + 60_000;
  if (operacao === 'alteracao')
    return `Seu plano atual continua até ${formatarData(inicio)}. O novo plano começa nessa data e vale até ${formatarData(vencimento)}. Não há cobrança proporcional nem desconto do período atual.`;
  if (futuro) return `Soma ao período que você já tem: o novo período vai de ${formatarData(inicio)} até ${formatarData(vencimento)}.`;
  return `Começa quando o pagamento for confirmado e vale por ${textoDuracao(meses)}.`;
}

/**
 * A67 Pagamento: plano, conferência dos dados, forma de pagamento e resumo antes de confirmar
 * (PROMPT 08, seções 19 e 20). Nenhuma cobrança é criada ao abrir ou atualizar a página: só
 * ao confirmar, com chave única para toques repetidos não duplicarem.
 */
export function Checkout() {
  const { planoId = '' } = useParams();
  const { sessao, assinatura, recarregar } = useSessao();
  const { estado } = useConexao();
  const navegar = useNavigate();
  const consulta = useConsulta(async () => (await listarPlanos()).find((p) => p.id === planoId) ?? null, [planoId]);
  const ofertaPix = useConsulta(async () => (planoId ? await preverCupom(planoId, '', 'pix').catch(() => null) : null), [planoId]);
  const [metodo, setMetodo] = useState<MetodoPagamento | null>(null);
  const [parcelas, setParcelas] = useState<number | null>(null);
  const [chave] = useState(() => crypto.randomUUID());
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [codigoCupom, setCodigoCupom] = useState('');
  const [cupom, setCupom] = useState<{ codigo: string; previa: PreviaCupom } | null>(null);
  const [conferindoCupom, setConferindoCupom] = useState(false);

  if (sessao && !sessao.assinante)
    return (
      <>
        <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/planos" />} titulo="Pagamento" />
        <SemContratacaoNaEquipe />
      </>
    );
  const voltar = <BotaoVoltar destinoPadrao="/app/planos" />;
  if (consulta.situacao === 'erro')
    return (
      <>
        <CabecalhoPagina antes={voltar} titulo="Pagamento" />
        <EstadoErro titulo="Não foi possível carregar o plano" aoTentarNovamente={consulta.recarregar} />
      </>
    );
  if (consulta.situacao === 'carregando' && !consulta.dados)
    return (
      <>
        <CabecalhoPagina antes={voltar} titulo="Pagamento" />
        <EsqueletoLista linhas={3} rotulo="Carregando o plano" />
      </>
    );
  const plano = consulta.dados;
  if (!plano || !plano.ativo || !sessao?.assinante)
    return (
      <>
        <CabecalhoPagina antes={voltar} titulo="Pagamento" />
        <EstadoVazio
          titulo="Este plano não está disponível"
          descricao="Ele pode ter saído da lista de planos. Escolha um dos planos disponíveis."
          acao={<BotaoLink to="/app/planos">Ver planos disponíveis</BotaoLink>}
        />
      </>
    );

  const assinanteId = sessao.assinante.id;
  // A demonstração simula o banco e não precisa de documento; no modo real, sim.
  const temDocumento = sessao.demonstrativa || Boolean(sessao.assinante.cpfCnpj);
  const operacao = operacaoPara(assinatura, plano.id);
  const metodoEscolhido = metodo ?? plano.metodos[0] ?? 'pix';
  const opcoesParcelas = parcelasPermitidas(plano, metodoEscolhido);
  // Começa no máximo de parcelas, como o plano é anunciado na página de vendas.
  const parcelasEscolhidas = parcelas !== null && opcoesParcelas.includes(parcelas) ? parcelas : Math.max(1, ...opcoesParcelas);
  const offline = estado === 'offline';
  // A prévia é só para a tela: o servidor revalida o cupom e decide o valor ao criar o pagamento.
  const oferta = metodoEscolhido === 'pix' && ofertaPix.dados?.valido && ofertaPix.dados.codigo ? { codigo: ofertaPix.dados.codigo, previa: ofertaPix.dados } : null;
  const digitado = cupom?.previa.valido ? cupom : null;
  // Vale o maior desconto: o cupom digitado nunca deixa a compra mais cara que a oferta do PIX.
  const cupomAplicado = oferta && oferta.previa.descontoCentavos >= (digitado?.previa.descontoCentavos ?? 0) ? oferta : digitado;
  const valorFinal = cupomAplicado?.previa.finalCentavos ?? plano.precoCentavos;

  const aplicarCupom = async () => {
    const codigo = codigoCupom.trim().toUpperCase();
    if (!codigo || conferindoCupom || offline) return;
    setConferindoCupom(true);
    try {
      setCupom({ codigo, previa: await preverCupom(plano.id, codigo, metodoEscolhido) });
    } catch {
      setCupom({ codigo, previa: { valido: false, motivo: 'Não foi possível conferir o cupom agora. Tente de novo.', descontoCentavos: 0, finalCentavos: plano.precoCentavos } });
    }
    setConferindoCupom(false);
  };

  const confirmar = async () => {
    if (enviando || offline) return;
    if (!temDocumento) {
      setErro('Informe seu CPF ou CNPJ em Meus dados antes de pagar.');
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      const p = await iniciarPagamento({ assinanteId, planoId: plano.id, operacao, metodo: metodoEscolhido, parcelas: parcelasEscolhidas, chaveIdempotencia: `${chave}:${metodoEscolhido}:${parcelasEscolhidas}:${cupomAplicado?.codigo ?? 'sem-cupom'}`, cupomCodigo: cupomAplicado?.codigo });
      if (operacao === 'contratacao') await recarregar();
      void navegar(`/app/checkout/${p.id}/${p.metodo === 'pix' ? 'pix' : 'cartao'}`);
    } catch {
      ofertaPix.recarregar();
      setErro('Não foi possível iniciar o pagamento. Confira sua conexão e tente de novo. Nenhuma cobrança foi feita.');
      setEnviando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina antes={voltar} sobretitulo={OPERACAO_TEXTO[operacao].titulo} titulo={plano.nome} descricao={plano.descricao} />
      <div className="flex flex-col gap-8">
        <AvisoSemInternet mensagem="Para contratar, renovar ou trocar de plano, é preciso estar conectado. Seus dados continuam guardados." />

        <section aria-labelledby="sec-plano" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-plano" titulo="O que está incluído" />
          <ListaBeneficios beneficios={plano.beneficios} />
          <p className="text-apoio text-texto-secundario">{textoCobranca(plano)}</p>
        </section>

        <section aria-labelledby="sec-dados" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-dados" titulo="Seus dados" descricao="Confira se estão certos. Eles aparecem no comprovante." />
          <ListaDados
            itens={[
              { rotulo: 'Nome', valor: sessao.usuario.nome },
              { rotulo: 'E-mail', valor: sessao.usuario.email },
              sessao.usuario.telefone ? { rotulo: 'Celular', valor: formatarTelefone(sessao.usuario.telefone) } : null,
              { rotulo: 'Número de assinante', valor: sessao.assinante.numeroPublico },
            ]}
          />
          <BotaoLink to="/app/perfil/editar" variante="terciario">
            Corrigir meus dados
          </BotaoLink>
        </section>

        <section aria-labelledby="sec-forma" className="flex flex-col gap-4">
          <CabecalhoSecao id="sec-forma" titulo="Forma de pagamento" />
          <GrupoOpcoes
            legenda="Como você quer pagar?"
            nome="metodo"
            variante="cartao"
            valor={metodoEscolhido}
            aoMudar={(v) => {
              setMetodo(v as MetodoPagamento);
              setCupom(null);
            }}
            opcoes={plano.metodos.map((m) => ({ valor: m, ...METODOS[m] }))}
          />
          {metodoEscolhido === 'cartao' && opcoesParcelas.length > 1 && (
            <Seletor
              rotulo="Em quantas vezes?"
              ajuda="Parcelar não é mensalidade: é o mesmo valor total dividido no cartão."
              value={String(parcelasEscolhidas)}
              onChange={(e) => setParcelas(Number(e.target.value))}
              opcoes={opcoesParcelas.map((n) => ({ valor: String(n), texto: rotuloParcela(valorFinal, n) }))}
            />
          )}
        </section>

        <section aria-labelledby="sec-cupom" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-cupom" titulo="Cupom de desconto" descricao="Se você recebeu um código, aplique aqui antes de confirmar." />
          <div className="flex items-end gap-3">
            <Campo
              rotulo="Código do cupom"
              value={codigoCupom}
              onChange={(e) => setCodigoCupom(e.target.value.toUpperCase())}
              autoComplete="off"
              className="flex-1"
            />
            <Botao variante="secundario" onClick={() => void aplicarCupom()} carregando={conferindoCupom} textoCarregando="Conferindo..." disabled={!codigoCupom.trim() || offline}>
              Aplicar
            </Botao>
          </div>
          {cupom &&
            (cupom.previa.valido ? (
              <p className="text-apoio font-semibold text-sucesso" role="status">
                Cupom {cupom.codigo} aplicado: {formatarMoeda(cupom.previa.descontoCentavos)} de desconto.
              </p>
            ) : (
              <p className="text-apoio text-erro">{cupom.previa.motivo}</p>
            ))}
        </section>

        <section aria-labelledby="sec-resumo" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-resumo" titulo="Resumo" />
          <ListaDados
            rotulo="Resumo da contratação"
            itens={[
              { rotulo: 'Plano', valor: plano.nome },
              { rotulo: 'Duração', valor: textoDuracao(plano.meses) },
              ...(cupomAplicado ? [{ rotulo: cupomAplicado === oferta ? 'Desconto no PIX' : 'Cupom', valor: `${cupomAplicado === oferta ? '' : `${cupomAplicado.codigo}, `}${formatarMoeda(cupomAplicado.previa.descontoCentavos)} a menos` }] : []),
              { rotulo: 'Valor total', valor: formatarMoeda(valorFinal) },
              { rotulo: 'Forma de pagamento', valor: textoFormaPagamento(metodoEscolhido, parcelasEscolhidas, valorFinal) },
              { rotulo: 'Renovação', valor: plano.cobranca === 'recorrente' ? 'Automática só se você ligar depois' : 'Não renova sozinha' },
            ]}
          />
          <p>{textoVigencia(operacao, assinatura, plano.meses)}</p>
          <p className="text-apoio text-texto-secundario">{plano.renovacao}</p>
        </section>

        {!temDocumento && (
          <Alerta tom="atencao" titulo="Falta seu CPF ou CNPJ">
            Ele é necessário para emitir a cobrança.
            <div className="mt-3">
              <BotaoLink to="/app/perfil/editar" variante="secundario" tamanho="compacto">
                Completar meus dados
              </BotaoLink>
            </div>
          </Alerta>
        )}
        {erro && (
          <Alerta tom="erro" titulo="O pagamento não começou" urgente>
            {erro}
          </Alerta>
        )}
        <div className="flex flex-col gap-3">
          <Botao icone={metodoEscolhido === 'pix' ? ArrowRight : CreditCard} larguraTotal onClick={() => void confirmar()} carregando={enviando} textoCarregando="Preparando o pagamento..." disabled={offline || !temDocumento}>
            {metodoEscolhido === 'pix' ? 'Confirmar e pagar com PIX' : 'Confirmar e pagar com cartão'}
          </Botao>
          {ajuda}
        </div>
        {plano.ilustrativo && <AvisoDemonstracao>Valores ilustrativos. O pagamento a seguir é uma simulação: nenhuma cobrança real é feita e nenhum dado de cartão é pedido.</AvisoDemonstracao>}
      </div>
    </>
  );
}

function rotuloParcela(valorCentavos: number, n: number): string {
  if (n === 1) return `À vista, ${formatarMoeda(valorCentavos)}`;
  const valores = dividirEmParcelas(valorCentavos, n);
  const primeira = valores[0] ?? 0;
  const ultima = valores[n - 1] ?? 0;
  return primeira === ultima ? `${n} vezes de ${formatarMoeda(primeira)}` : `${n} vezes (${n - 1} de ${formatarMoeda(primeira)} e 1 de ${formatarMoeda(ultima)})`;
}

/** Pagamento do próprio titular, com a versão mais recente depois de cada ação. */
function usePagamento() {
  const { pedidoId = '' } = useParams();
  const { sessao } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const consulta = useConsulta(async () => (assinanteId ? obterPagamento(assinanteId, pedidoId) : null), [assinanteId, pedidoId]);
  const [atualizado, setAtualizado] = useState<Pagamento | null>(null);
  const pagamento = atualizado?.id === pedidoId ? atualizado : consulta.dados;
  return { pedidoId, assinanteId, consulta, pagamento, setAtualizado, equipe: Boolean(sessao && !sessao.assinante) };
}

/** Estados comuns às telas de um pagamento: equipe, erro, carregando e não encontrado. */
function EstadoPagamento({ titulo, equipe, consulta }: { titulo: string; equipe: boolean; consulta: { situacao: string; recarregar: () => void } }) {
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
        <EstadoVazio
          titulo="Pagamento não encontrado"
          descricao="Ele pode ter sido feito em outra conta. Veja seus pagamentos."
          acao={<BotaoLink to="/app/perfil/pagamentos">Ver meus pagamentos</BotaoLink>}
        />
      )}
    </>
  );
}

/**
 * A68 Pagar com PIX. Na Fase 1 a imagem e o código são fictícios e a confirmação só acontece
 * pela simulação identificada, nunca porque a pessoa disse que pagou (seção 21).
 */
export function PagamentoPix() {
  const { pedidoId, assinanteId, consulta, pagamento, setAtualizado, equipe } = usePagamento();
  const { sessao } = useSessao();
  const { estado } = useConexao();
  const [verificando, setVerificando] = useState(false);
  const [simulando, setSimulando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [copia, setCopia] = useState<'copiado' | 'falhou' | null>(null);
  // No modo real o código vem do provedor; na demonstração é montado na tela.
  const cobranca = useConsulta(
    () =>
      assinanteId && pedidoId && !sessao?.demonstrativa && pagamento?.metodo === 'pix'
        ? obterCobrancaPix(assinanteId, pedidoId)
        : Promise.resolve(null),
    [assinanteId, pedidoId, sessao?.demonstrativa, pagamento?.metodo],
  );

  if (equipe || !pagamento) return <EstadoPagamento titulo="Pagar com PIX" equipe={equipe} consulta={consulta} />;
  if (pagamento.metodo !== 'pix') return <Navigate to={`/app/checkout/${pedidoId}/cartao`} replace />;
  if (pagamento.situacao !== 'aguardando' && pagamento.situacao !== 'expirado') return <Navigate to={`/app/checkout/${pedidoId}/resultado`} replace />;

  const codigo = cobranca.dados?.codigo ?? (sessao?.demonstrativa ? codigoPixDemonstrativo(pagamento.codigo) : '');
  const offline = estado === 'offline';

  const verificar = async () => {
    setVerificando(true);
    setAviso(null);
    try {
      const p = await verificarPagamento(assinanteId, pedidoId);
      if (p) setAtualizado(p);
      if (p?.situacao === 'aguardando') setAviso('Ainda não recebemos a confirmação. Se você já pagou, aguarde alguns minutos e verifique de novo.');
      else if (p?.situacao === 'confirmado') setAviso('Pagamento confirmado. Seu acesso já está liberado.');
    } catch {
      setAviso('Não foi possível verificar agora. Confira sua conexão e tente de novo.');
    } finally {
      setVerificando(false);
    }
  };
  const simularSandbox = async () => {
    setSimulando(true);
    setAviso(null);
    try {
      await simularPagamentoSandbox(assinanteId, pedidoId);
      setAviso('Pagamento simulado no Sandbox. Em instantes o webhook confirma; toque em Verificar pagamento.');
    } catch {
      setAviso('Não foi possível simular agora. Tente de novo.');
    } finally {
      setSimulando(false);
    }
  };
  const simular = async (resultado: 'confirmado' | 'expirado') => {
    setVerificando(true);
    try {
      setAtualizado(await simularRetornoPix(assinanteId, pedidoId, resultado));
    } finally {
      setVerificando(false);
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopia('copiado');
    } catch {
      setCopia('falhou');
    }
  };

  if (pagamento.situacao === 'expirado')
    return (
      <>
        <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil/assinatura" />} titulo="Pagar com PIX" />
        <div className="flex flex-col gap-6">
          <Alerta tom="atencao" titulo="O prazo deste código terminou">
            Nenhum valor foi cobrado. Gere um novo código para continuar.
          </Alerta>
          <BotaoLink to={`/app/checkout/${pagamento.condicoes.planoId}`} icone={RefreshCw} larguraTotal>
            Gerar novo código PIX
          </BotaoLink>
          {ajuda}
        </div>
      </>
    );

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao={`/app/checkout/${pagamento.condicoes.planoId}`} />} titulo="Pagar com PIX" />
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-3">
          <SeloStatus tom={SITUACAO_PAGAMENTO[pagamento.situacao].tom}>{SITUACAO_PAGAMENTO[pagamento.situacao].texto}</SeloStatus>
          <p className="font-titulo text-titulo-destaque font-semibold numeros-tabulares">{formatarMoeda(pagamento.valorCentavos)}</p>
          <p>
            {pagamento.condicoes.planoNome}, {textoDuracao(pagamento.condicoes.meses)}
          </p>
          <p className="text-apoio text-texto-secundario">
            Identificação da cobrança: <span className="font-semibold text-texto numeros-tabulares">{pagamento.codigo}</span>
          </p>
          {pagamento.expiraEm && <p className="text-apoio">Este código vale até as {formatarHora(pagamento.expiraEm)} de {formatarData(pagamento.expiraEm)}.</p>}
        </Card>

        <section aria-labelledby="sec-como" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-como" titulo="Como pagar" />
          <ol className="flex list-decimal flex-col gap-2 pl-6 marker:font-semibold">
            <li>Abra o aplicativo do seu banco e escolha pagar com PIX.</li>
            <li>Leia a imagem do código ou cole o código copiado.</li>
            <li>Confira o valor e o nome 365 Todo Santo Dia antes de confirmar.</li>
            <li>Volte aqui e toque em Verificar pagamento.</li>
          </ol>
        </section>

        {cobranca.dados?.imagem ? (
          <img src={`data:image/png;base64,${cobranca.dados.imagem}`} alt="QR Code do PIX" className="mx-auto size-48 rounded-medio border border-borda bg-card p-2" />
        ) : sessao?.demonstrativa ? (
          <QrIlustrativo semente={pagamento.codigo} />
        ) : (
          <Esqueleto className="mx-auto size-48" />
        )}

        <section aria-labelledby="sec-codigo" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-codigo" titulo="Código PIX copia e cola" />
          {cobranca.situacao === 'erro' ? (
            <Alerta tom="erro" titulo="Não foi possível preparar o código PIX" urgente>
              Confira sua conexão e tente de novo. Nenhuma cobrança foi feita.
              <div className="mt-3">
                <Botao variante="secundario" tamanho="compacto" onClick={cobranca.recarregar}>
                  Tentar de novo
                </Botao>
              </div>
            </Alerta>
          ) : codigo ? (
            <p className="rounded-medio border border-borda bg-card p-4 font-mono text-apoio break-all select-all">{codigo}</p>
          ) : (
            <Esqueleto className="h-20 w-full" />
          )}
          <Botao variante="secundario" icone={Copy} larguraTotal onClick={() => void copiar()} disabled={!codigo}>
            Copiar código
          </Botao>
          <p role="status" className="text-apoio">
            {copia === 'copiado' ? 'Código copiado. Agora cole no aplicativo do seu banco.' : copia === 'falhou' ? 'Não foi possível copiar. Toque e segure o código para copiar.' : ''}
          </p>
        </section>

        <AvisoSemInternet mensagem="Para verificar o pagamento, é preciso estar conectado." />
        <div className="flex flex-col gap-3">
          <Botao icone={RefreshCw} larguraTotal onClick={() => void verificar()} carregando={verificando} textoCarregando="Verificando..." disabled={offline}>
            Verificar pagamento
          </Botao>
          {cobranca.dados?.sandbox && pagamento.situacao === 'aguardando' && (
            <Botao variante="secundario" larguraTotal onClick={() => void simularSandbox()} carregando={simulando} textoCarregando="Simulando..." disabled={offline}>
              Simular pagamento no Sandbox
            </Botao>
          )}
          <p role="status" className="text-apoio">
            {aviso}
          </p>
          <BotaoLink to={`/app/checkout/${pagamento.condicoes.planoId}`} variante="secundario" larguraTotal>
            Escolher outra forma de pagamento
          </BotaoLink>
          {ajuda}
        </div>

        {sessao?.demonstrativa && (
          <AvisoDemonstracao titulo="Simulação do banco">
            <p className="mb-3">Este código não serve para pagar. Para ver o que acontece depois, simule a resposta do banco.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Botao variante="secundario" onClick={() => void simular('confirmado')} disabled={verificando || offline}>
                Simular pagamento confirmado
              </Botao>
              <Botao variante="secundario" onClick={() => void simular('expirado')} disabled={verificando || offline}>
                Simular prazo encerrado
              </Botao>
            </div>
          </AvisoDemonstracao>
        )}
      </div>
    </>
  );
}

/**
 * A69 Pagar com cartão. Fase 1: só cartões fictícios, sem pedir número nem código de segurança.
 * Na Fase 2 os dados do cartão são digitados no ambiente seguro do provedor (seção 22).
 */
export function PagamentoCartao() {
  const { pedidoId, assinanteId, consulta, pagamento, setAtualizado, equipe } = usePagamento();
  const { sessao } = useSessao();
  const { estado } = useConexao();
  const navegar = useNavigate();
  const cartoes = useConsulta(listarCartoesDemonstracao, []);
  const [cartao, setCartao] = useState<ResultadoCartao>('aprovado');
  const [processando, setProcessando] = useState(false);
  const [falha, setFalha] = useState(false);
  const demonstrativa = sessao?.demonstrativa === true;

  if (equipe || !pagamento) return <EstadoPagamento titulo="Pagar com cartão" equipe={equipe} consulta={consulta} />;
  if (pagamento.metodo !== 'cartao') return <Navigate to={`/app/checkout/${pedidoId}/pix`} replace />;
  if (pagamento.situacao !== 'aguardando') return <Navigate to={`/app/checkout/${pedidoId}/resultado`} replace />;
  const offline = estado === 'offline';

  const pagar = async () => {
    if (processando || offline) return;
    setProcessando(true);
    setFalha(false);
    try {
      // No modo real o cartão é digitado na página segura do provedor.
      const url = await iniciarCobrancaCartao(assinanteId, pedidoId);
      if (url) {
        window.location.assign(url);
        return;
      }
      const { pagamento: p, resultado } = await pagarComCartao(assinanteId, pedidoId, cartao);
      setAtualizado(p);
      if (resultado === 'falha') setFalha(true);
      else void navegar(`/app/checkout/${pedidoId}/resultado`, { replace: true });
    } catch {
      setFalha(true);
    } finally {
      setProcessando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina antes={<BotaoVoltar destinoPadrao={`/app/checkout/${pagamento.condicoes.planoId}`} />} titulo="Pagar com cartão" />
      <div className="flex flex-col gap-6">
        <ListaDados rotulo="Resumo do pagamento" itens={[...resumoCondicoes(pagamento.condicoes), { rotulo: 'Identificação da cobrança', valor: pagamento.codigo }]} />
        <p className="text-apoio">
          {pagamento.condicoes.cobranca === 'recorrente'
            ? 'Este pagamento vale para o período contratado. Ele não renova sozinho.'
            : pagamento.parcelas > 1
              ? 'As parcelas aparecem na fatura do cartão. Não é mensalidade: é o valor total dividido.'
              : 'Pagamento único, à vista no cartão.'}
        </p>

        <section aria-labelledby="sec-cartao" className="flex flex-col gap-3">
          <CabecalhoSecao
            id="sec-cartao"
            titulo={demonstrativa ? 'Cartão de demonstração' : 'Pagamento seguro pelo provedor'}
            descricao={
              demonstrativa
                ? 'Nesta versão nenhum número de cartão é pedido. Escolha como o banco vai responder.'
                : 'Você será levado à página do provedor de pagamento para digitar os dados do cartão. O 365 não recebe nem guarda o número do cartão.'
            }
          />
          {!demonstrativa ? null : cartoes.dados ? (
            <GrupoOpcoes
              legenda="Qual resposta você quer ver?"
              nome="cartao"
              variante="cartao"
              valor={cartao}
              aoMudar={(v) => setCartao(v as ResultadoCartao)}
              opcoes={cartoes.dados.map((c) => ({ valor: c.id, texto: `Cartão de demonstração, final ${c.final}`, descricao: c.descricao }))}
            />
          ) : (
            <EsqueletoLista linhas={3} rotulo="Carregando cartões de demonstração" />
          )}
        </section>

        {falha && (
          <Alerta tom="erro" titulo="Não conseguimos falar com o banco" urgente>
            Nenhum valor foi cobrado. Tente de novo em alguns instantes.
          </Alerta>
        )}
        <AvisoSemInternet mensagem="Para pagar, é preciso estar conectado." />
        <div className="flex flex-col gap-3">
          <Botao icone={CreditCard} larguraTotal onClick={() => void pagar()} carregando={processando} textoCarregando="Processando o pagamento..." disabled={offline || (demonstrativa && !cartoes.dados)}>
            {demonstrativa ? `Pagar ${formatarMoeda(pagamento.valorCentavos)}` : 'Continuar para o pagamento seguro'}
          </Botao>
          <BotaoLink to={`/app/checkout/${pagamento.condicoes.planoId}`} variante="secundario" larguraTotal>
            Escolher outra forma de pagamento
          </BotaoLink>
          {ajuda}
        </div>
        {demonstrativa && (
          <AvisoDemonstracao>
            Na versão final, os dados do cartão serão digitados num ambiente seguro do provedor de pagamento. O 365 não guarda número nem código de segurança do cartão.
          </AvisoDemonstracao>
        )}
      </div>
    </>
  );
}

const CONFIRMACAO: Record<OperacaoAssinatura, string> = {
  contratacao: 'Sua assinatura está ativa',
  renovacao: 'Sua assinatura foi renovada',
  alteracao: 'Sua troca de plano está confirmada',
  reativacao: 'Sua assinatura foi reativada',
};

/** A70 Resultado do pagamento: confirmado, recusado, expirado ou ainda aguardando (seção 24). */
export function ResultadoPagamento() {
  const { pedidoId, assinanteId, consulta, pagamento, equipe } = usePagamento();
  const { sessao, assinatura, recarregar } = useSessao();
  const atualizou = useRef(false);
  const confirmado = pagamento?.situacao === 'confirmado';
  // Quem já usou os 3 dias grátis ou já foi assinante é recebido de volta.
  const voltou = useConsulta(async () => {
    if (!assinanteId || !confirmado) return false;
    const eventos = await listarEventosAssinatura(assinanteId).catch(() => []);
    const desta = eventos.find((e) => e.pagamentoId === pedidoId);
    return desta ? estaVoltando(desta, eventos) : false;
  }, [assinanteId, pedidoId, confirmado]).dados;

  // A confirmação muda a assinatura: a sessão é lida de novo uma vez para liberar o acesso.
  useEffect(() => {
    if (!confirmado || atualizou.current) return;
    atualizou.current = true;
    void recarregar();
  }, [confirmado, recarregar]);

  if (equipe || !pagamento) return <EstadoPagamento titulo="Resultado do pagamento" equipe={equipe} consulta={consulta} />;
  const planoId = pagamento.condicoes.planoId;
  const voltarAssinatura = (
    <BotaoLink to="/app/perfil/assinatura" variante="secundario" larguraTotal>
      Ver minha assinatura
    </BotaoLink>
  );
  const cabecalho = <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil/assinatura" />} titulo="Resultado do pagamento" />;

  if (pagamento.situacao === 'aguardando')
    return (
      <>
        {cabecalho}
        <div className="flex flex-col gap-4">
          <Alerta tom="informacao" titulo="Ainda aguardando a confirmação">
            O acesso é liberado só depois que o banco confirmar o pagamento.
          </Alerta>
          <BotaoLink to={`/app/checkout/${pedidoId}/${pagamento.metodo === 'pix' ? 'pix' : 'cartao'}`} larguraTotal>
            Voltar ao pagamento
          </BotaoLink>
          {voltarAssinatura}
        </div>
      </>
    );

  if (!confirmado)
    return (
      <>
        {cabecalho}
        <div className="flex flex-col gap-4">
          <Alerta tom={pagamento.situacao === 'recusado' ? 'erro' : 'atencao'} titulo={pagamento.situacao === 'recusado' ? 'O pagamento não foi aprovado' : SITUACAO_PAGAMENTO[pagamento.situacao].texto}>
            {pagamento.motivoRecusa ?? (pagamento.situacao === 'expirado' ? 'O prazo do código PIX terminou.' : '')} Nenhum valor foi cobrado por este pedido.
          </Alerta>
          <BotaoLink to={`/app/checkout/${planoId}`} icone={RefreshCw} larguraTotal>
            Tentar de novo
          </BotaoLink>
          {voltarAssinatura}
          {ajuda}
        </div>
      </>
    );

  const mudanca = assinatura?.mudancaProgramada?.pagamentoId === pagamento.id ? assinatura.mudancaProgramada : null;
  return (
    <>
      {cabecalho}
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-3">
          <SeloStatus tom="sucesso">Pagamento confirmado</SeloStatus>
          <h2 className="font-titulo text-titulo-secao font-semibold">{voltou ? 'Que bom que você voltou' : CONFIRMACAO[pagamento.operacao]}</h2>
          {voltou && <p>{CONFIRMACAO[pagamento.operacao]}. Agora o 365 está completo para você.</p>}
          {mudanca && <p>O plano {mudanca.condicoes.planoNome} começa em {formatarData(mudanca.aPartirDe)}. Até lá, seu plano atual continua valendo.</p>}
        </Card>
        <ListaDados
          rotulo="Sua assinatura"
          itens={[
            { rotulo: 'Plano contratado', valor: pagamento.condicoes.planoNome },
            assinatura && !mudanca ? { rotulo: 'Início', valor: formatarData(assinatura.inicio) } : null,
            assinatura && !mudanca ? { rotulo: 'Válida até', valor: formatarData(assinatura.vencimento) } : null,
            sessao?.assinante ? { rotulo: 'Número de assinante', valor: sessao.assinante.numeroPublico } : null,
            { rotulo: 'Valor pago', valor: formatarMoeda(pagamento.valorCentavos) },
          ]}
        />
        <section aria-labelledby="sec-beneficios" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-beneficios" titulo="O que você tem agora" />
          <ListaBeneficios beneficios={pagamento.condicoes.beneficios} />
        </section>
        {GRUPO_ASSINANTES_WHATSAPP && (
          <Card className="flex flex-col gap-3">
            <h2 className="font-titulo text-titulo-secao font-semibold">Entre no grupo do 365</h2>
            <p>No grupo você recebe os lembretes, tira dúvidas e faz o seu check-in diário com quem caminha junto.</p>
            <a href={GRUPO_ASSINANTES_WHATSAPP} target="_blank" rel="noopener noreferrer" className={classesBotao({ variante: 'secundario', larguraTotal: true })}>
              <MessageCircle aria-hidden size={tamanhoIcone('app')} strokeWidth={1.75} />
              <span>Entrar no grupo do WhatsApp</span>
            </a>
          </Card>
        )}
        <div className="flex flex-col gap-3">
          <BotaoLink to="/app/hoje" icone={Footprints} larguraTotal>
            Começar minha jornada
          </BotaoLink>
          <BotaoLink to={`/app/perfil/pagamentos/${pagamento.id}`} variante="secundario" icone={Receipt} larguraTotal>
            Ver comprovante
          </BotaoLink>
        </div>
        <AvisoDemonstracao>Confirmação simulada. Nenhuma cobrança real foi feita.</AvisoDemonstracao>
      </div>
    </>
  );
}
