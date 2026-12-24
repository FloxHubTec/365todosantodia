import { useState } from 'react';
import { ArrowLeftRight, CircleHelp, CircleX, LayoutList, RefreshCw, Repeat, WalletCards } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Card } from '@/components/ui/Card';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { GrupoOpcoes, Interruptor } from '@/components/ui/Escolhas';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { MOTIVOS_CANCELAMENTO } from '@/config/comercial';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoSemInternet } from '@/features/acesso/AvisoSemInternet';
import { CONDICOES, explicarCondicao } from '@/features/assinaturas/condicoes';
import { EVENTO_ASSINATURA, SITUACAO_ASSINATURA, SITUACAO_CONTA, SITUACAO_PAGAMENTO } from '@/features/assinaturas/situacao';
import { RENOVACAO_AUTOMATICA_DISPONIVEL } from '@/config/comercial';
import { ListaBeneficios, SemContratacaoNaEquipe, textoFormaPagamento, textoRenovacao } from '@/features/comercial/Comercial';
import { ListaDados } from '@/features/perfil/Blocos';
import { useConsulta } from '@/hooks/useConsulta';
import { avaliarAcesso, type CondicaoAcesso } from '@/services/acessoAssinatura';
import { cancelarAssinatura, definirRenovacaoAutomatica, listarEventosAssinatura, listarPagamentos, listarPlanos, textoDuracao } from '@/services/comercial';
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { formatarData, formatarMoeda } from '@/utils/formatacao';

const PODE_RENOVAR: CondicaoAcesso[] = ['ativa', 'proxima_do_vencimento', 'em_atraso'];
const PODE_REATIVAR: CondicaoAcesso[] = ['expirada', 'cancelada', 'cancelada_com_acesso'];

/** Histórico, pagamentos e planos da própria pessoa, lidos juntos para a tela. */
function useDadosAssinatura(assinanteId: string) {
  return useConsulta(async () => {
    if (!assinanteId) return { eventos: [], pagamentos: [], planos: [] };
    const [eventos, pagamentos, planos] = await Promise.all([listarEventosAssinatura(assinanteId), listarPagamentos(assinanteId), listarPlanos()]);
    return { eventos, pagamentos, planos };
  }, [assinanteId]);
}

/**
 * A65 Minha assinatura (PROMPT 08, seções 15 e 16). Conta, assinatura, pagamento, renovação e
 * acesso aparecem separados, e só as ações que cabem na situação atual.
 */
export function MinhaAssinatura() {
  const { sessao, assinatura, acesso: acessoSessao, acessoInstitucional } = useSessao();
  const { estado } = useConexao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const dados = useDadosAssinatura(assinanteId);
  const cabecalho = <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil" />} titulo="Minha assinatura" />;

  if (sessao && !sessao.assinante)
    return (
      <>
        {cabecalho}
        <SemContratacaoNaEquipe />
      </>
    );
  // Conta da equipe que também assina: o acesso não depende da assinatura, mas ela é exibida.
  const acesso = acessoSessao ?? (sessao?.assinante ? avaliarAcesso(assinatura) : null);
  if (!acesso || !sessao?.assinante) return null;
  const condicao = CONDICOES[acesso.condicao];
  const gratis = assinatura?.planoId === PLANO_GRATIS;
  const c = gratis ? null : (assinatura?.condicoes ?? null);
  const nomePlano = (id: string | null) => dados.dados?.planos.find((p) => p.id === id)?.nome ?? null;
  const plano = c?.planoNome ?? nomePlano(assinatura?.planoId ?? null);
  const pendente = dados.dados?.pagamentos.find((p) => p.situacao === 'aguardando') ?? null;
  const ultimo = dados.dados?.pagamentos[0] ?? null;
  const ativaOuAtraso = assinatura && !gratis && ['ativa', 'em_atraso'].includes(assinatura.situacao);

  return (
    <>
      {cabecalho}
      <div className="flex flex-col gap-8">
        {estado === 'offline' && (
          <Alerta tom="atencao" titulo="Você está sem internet">
            Estas informações são da última vez que o aplicativo se conectou e podem não estar atualizadas.
          </Alerta>
        )}
        <Card className="flex flex-col gap-3">
          <SeloStatus tom={condicao.tom}>{condicao.titulo}</SeloStatus>
          <p>{explicarCondicao(acesso)}</p>
        </Card>

        {pendente && (
          <Alerta
            tom="informacao"
            titulo="Você tem um pagamento em aberto"
            acao={
              <BotaoLink to={`/app/checkout/${pendente.id}/${pendente.metodo === 'pix' ? 'pix' : 'cartao'}`} tamanho="compacto">
                Continuar pagamento
              </BotaoLink>
            }
          >
            {pendente.condicoes.planoNome}, {formatarMoeda(pendente.valorCentavos)}. O acesso muda só depois da confirmação.
          </Alerta>
        )}
        {assinatura?.mudancaProgramada && (
          <Alerta tom="informacao" titulo="Troca de plano programada">
            A partir de {formatarData(assinatura.mudancaProgramada.aPartirDe)}, seu plano passa a ser {assinatura.mudancaProgramada.condicoes.planoNome}.
          </Alerta>
        )}

        <section aria-labelledby="sec-plano" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-plano" titulo="Seu plano" />
          <ListaDados
            itens={[
              { rotulo: 'Número de assinante', valor: sessao.assinante.numeroPublico },
              plano ? { rotulo: 'Plano', valor: plano } : null,
              c ? { rotulo: 'Contratado em', valor: formatarData(c.contratadaEm) } : null,
              assinatura && assinatura.situacao !== 'pendente' ? { rotulo: 'Início', valor: formatarData(assinatura.inicio) } : null,
              assinatura && assinatura.situacao !== 'pendente'
                ? { rotulo: acesso.diasParaVencer !== null && acesso.diasParaVencer <= 0 ? 'Venceu em' : 'Válida até', valor: formatarData(assinatura.vencimento) }
                : null,
              c ? { rotulo: 'Duração contratada', valor: textoDuracao(c.meses) } : null,
              c ? { rotulo: 'Valor contratado', valor: formatarMoeda(c.valorCentavos) } : null,
              c ? { rotulo: 'Forma de pagamento', valor: textoFormaPagamento(c.metodo, c.parcelas, c.valorCentavos) } : null,
              assinatura?.reativadaEm ? { rotulo: 'Reativada em', valor: formatarData(assinatura.reativadaEm) } : null,
            ]}
          />
          <p className="text-apoio text-texto-secundario">Seu número de assinante é sempre o mesmo, mesmo que você renove, troque de plano ou volte depois de um tempo.</p>
        </section>

        <section aria-labelledby="sec-situacao" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-situacao" titulo="Situação em detalhe" />
          <ListaDados
            itens={[
              { rotulo: 'Conta', valor: SITUACAO_CONTA[sessao.usuario.situacao] },
              { rotulo: 'Assinatura', valor: assinatura ? SITUACAO_ASSINATURA[assinatura.situacao].texto : 'Sem assinatura' },
              { rotulo: 'Último pagamento', valor: ultimo ? `${SITUACAO_PAGAMENTO[ultimo.situacao].texto}, ${formatarData(ultimo.criadoEm)}` : dados.dados ? 'Nenhum pagamento' : 'Carregando...' },
              c && assinatura ? { rotulo: 'Renovação', valor: textoRenovacao(c.cobranca, assinatura.recorrente) } : null,
              { rotulo: 'Acesso aos conteúdos', valor: acessoInstitucional ? 'Liberado pelo acesso da equipe' : acesso.acessoConteudo ? 'Liberado' : 'Bloqueado' },
            ]}
          />
        </section>

        {c && c.beneficios.length > 0 && (
          <section aria-labelledby="sec-beneficios" className="flex flex-col gap-3">
            <CabecalhoSecao id="sec-beneficios" titulo="Benefícios incluídos" />
            <ListaBeneficios beneficios={c.beneficios} />
          </section>
        )}

        {!acessoInstitucional && (
          <section aria-labelledby="sec-acoes" className="flex flex-col gap-3">
            <CabecalhoSecao id="sec-acoes" titulo="O que você pode fazer" />
            <div className="flex flex-col gap-3">
              {gratis && (
                <BotaoLink to="/app/planos" icone={LayoutList} larguraTotal>
                  Quero contratar
                </BotaoLink>
              )}
              {PODE_RENOVAR.includes(acesso.condicao) && (
                <BotaoLink to="/app/planos?acao=renovar" icone={RefreshCw} larguraTotal>
                  Renovar minha assinatura
                </BotaoLink>
              )}
              {PODE_REATIVAR.includes(acesso.condicao) && (
                <BotaoLink to="/app/planos" icone={RefreshCw} larguraTotal>
                  Reativar minha assinatura
                </BotaoLink>
              )}
              {acesso.condicao === 'sem_assinatura' && (
                <BotaoLink to="/app/planos" icone={LayoutList} larguraTotal>
                  Conhecer os planos
                </BotaoLink>
              )}
              {PODE_RENOVAR.includes(acesso.condicao) && (
                <BotaoLink to="/app/planos" variante="secundario" icone={ArrowLeftRight} larguraTotal>
                  Alterar meu plano
                </BotaoLink>
              )}
              {RENOVACAO_AUTOMATICA_DISPONIVEL && ativaOuAtraso && c?.cobranca === 'recorrente' && (
                <BotaoLink to="/app/perfil/assinatura/renovacao" variante="secundario" icone={Repeat} larguraTotal>
                  Gerenciar renovação
                </BotaoLink>
              )}
              {ativaOuAtraso && (
                <BotaoLink to="/app/perfil/assinatura/cancelar" variante="secundario" icone={CircleX} larguraTotal>
                  Solicitar cancelamento
                </BotaoLink>
              )}
            </div>
          </section>
        )}

        <section aria-labelledby="sec-historico" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-historico" titulo="Histórico da assinatura" />
          {!dados.dados ? (
            <EsqueletoLista linhas={2} rotulo="Carregando histórico" />
          ) : dados.dados.eventos.length === 0 ? (
            <p className="text-texto-secundario">Nenhuma alteração registrada ainda.</p>
          ) : (
            <ol aria-label="Histórico da assinatura" className="flex flex-col divide-y divide-divisor rounded-grande border border-borda bg-card">
              {dados.dados.eventos.map((e) => {
                const para = nomePlano(e.planoPara);
                return (
                  <li key={e.id} className="flex flex-col gap-0.5 px-5 py-3">
                    <span className="font-semibold">{EVENTO_ASSINATURA[e.tipo]}</span>
                    <span className="text-apoio text-texto-secundario">
                      {formatarData(e.em)}
                      {para && e.tipo !== 'cancelamento' ? `, plano ${para}` : ''}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="flex flex-col gap-3">
          <BotaoLink to="/app/perfil/pagamentos" variante="secundario" icone={WalletCards} larguraTotal>
            Meus pagamentos
          </BotaoLink>
          <BotaoLink to="/app/ajuda/assinatura" variante="terciario" icone={CircleHelp}>
            Ajuda com a assinatura
          </BotaoLink>
        </div>
      </div>
    </>
  );
}

/**
 * Gerenciar renovação automática (PROMPT 08, seção 28). Só planos de cobrança recorrente têm
 * renovação automática; ela nunca liga sozinha e parcelamento não é recorrência.
 */
export function GerenciarRenovacao() {
  const { sessao, assinatura, recarregar } = useSessao();
  const { estado } = useConexao();
  const [confirmarLigar, setConfirmarLigar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState(false);
  const cabecalho = <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil/assinatura" />} titulo="Gerenciar renovação" />;

  if (sessao && !sessao.assinante)
    return (
      <>
        {cabecalho}
        <SemContratacaoNaEquipe />
      </>
    );
  const c = assinatura?.condicoes;
  if (!sessao?.assinante || !assinatura || !c || c.cobranca !== 'recorrente' || !RENOVACAO_AUTOMATICA_DISPONIVEL || assinatura.situacao !== 'ativa')
    return (
      <>
        {cabecalho}
        <Card className="flex flex-col gap-3">
          <p>
            {!RENOVACAO_AUTOMATICA_DISPONIVEL && c?.cobranca === 'recorrente'
              ? 'Seu plano não renova sozinho. Perto do vencimento, você decide se quer renovar.'
              : c?.cobranca === 'unica'
                ? 'Seu plano é de pagamento único. Ele não renova sozinho: perto do vencimento, avisamos para você decidir se quer renovar.'
                : 'A renovação automática só pode ser gerenciada com uma assinatura ativa de cobrança recorrente.'}
          </p>
          <BotaoLink to="/app/perfil/assinatura" variante="secundario">
            Voltar para Minha assinatura
          </BotaoLink>
        </Card>
      </>
    );

  const assinanteId = sessao.assinante.id;
  const offline = estado === 'offline';
  const mudar = async (ligada: boolean) => {
    setSalvando(true);
    setErro(false);
    setMensagem(null);
    try {
      await definirRenovacaoAutomatica(assinanteId, ligada);
      await recarregar();
      setMensagem(ligada ? `Renovação automática ligada. A próxima cobrança está prevista para ${formatarData(assinatura.vencimento)}.` : `Renovação automática desligada. Seu acesso continua até ${formatarData(assinatura.vencimento)}.`);
    } catch {
      setErro(true);
    } finally {
      setSalvando(false);
      setConfirmarLigar(false);
    }
  };

  return (
    <>
      {cabecalho}
      <div className="flex flex-col gap-6">
        <AvisoSemInternet mensagem="Para mudar a renovação automática, é preciso estar conectado." />
        <Interruptor
          rotulo="Renovação automática"
          descricao={assinatura.recorrente ? 'Ligada: o plano renova sozinho no vencimento.' : 'Desligada: o plano termina no vencimento, a menos que você renove.'}
          ligado={assinatura.recorrente}
          aoMudar={(ligar) => (ligar ? setConfirmarLigar(true) : void mudar(false))}
          desabilitado={salvando || offline}
        />
        <p role="status" className="text-apoio">
          {mensagem}
        </p>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível mudar agora">
            Confira sua conexão e tente de novo.
          </Alerta>
        )}
        <ListaDados
          rotulo="Detalhes da renovação"
          itens={[
            { rotulo: 'Plano', valor: c.planoNome },
            { rotulo: assinatura.recorrente ? 'Próxima cobrança prevista' : 'Vencimento', valor: formatarData(assinatura.vencimento) },
            { rotulo: 'Valor previsto', valor: formatarMoeda(c.valorCentavos) },
            { rotulo: 'Forma de pagamento', valor: textoFormaPagamento(c.metodo, 1, c.valorCentavos) },
          ]}
        />
        <p className="text-apoio text-texto-secundario">Se o valor do plano mudar, você recebe um aviso antes da cobrança. Desligar a renovação não cancela a assinatura: o acesso continua até o vencimento.</p>
      </div>
      <DialogoConfirmacao
        aberto={confirmarLigar}
        aoFechar={() => setConfirmarLigar(false)}
        aoConfirmar={() => void mudar(true)}
        titulo="Ligar a renovação automática?"
        mensagem={`Em ${formatarData(assinatura.vencimento)}, o plano ${c.planoNome} será renovado por ${formatarMoeda(c.valorCentavos)}. Você pode desligar quando quiser, antes dessa data.`}
        textoConfirmar="Ligar renovação"
        textoCancelar="Deixar desligada"
        carregando={salvando}
      />
    </>
  );
}

/**
 * A71 Cancelar assinatura (PROMPT 08, seção 29). Sem obstáculos: motivo opcional e uma
 * confirmação. Diferencia cancelamento, renovação automática, reembolso e exclusão da conta.
 */
export function CancelarAssinatura() {
  const { sessao, assinatura, recarregar } = useSessao();
  const { estado } = useConexao();
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [erro, setErro] = useState(false);
  const cabecalho = <CabecalhoPagina antes={<BotaoVoltar destinoPadrao="/app/perfil/assinatura" />} titulo="Cancelar assinatura" />;

  if (sessao && !sessao.assinante)
    return (
      <>
        {cabecalho}
        <SemContratacaoNaEquipe />
      </>
    );
  if (!sessao?.assinante || !assinatura) return null;
  const vencimento = formatarData(assinatura.vencimento);

  if (concluido)
    return (
      <>
        {cabecalho}
        <Card className="flex flex-col gap-3">
          <SeloStatus tom="neutro">Cancelamento registrado</SeloStatus>
          <p>Seu acesso aos conteúdos continua até {vencimento}. Depois disso, seu número, seu diário e seus registros continuam guardados para quando quiser voltar.</p>
          <BotaoLink to="/app/perfil/assinatura" variante="secundario">
            Voltar para Minha assinatura
          </BotaoLink>
        </Card>
      </>
    );
  if (!['ativa', 'em_atraso'].includes(assinatura.situacao))
    return (
      <>
        {cabecalho}
        <Card className="flex flex-col gap-3">
          <p>Não há assinatura ativa para cancelar agora.</p>
          <BotaoLink to="/app/perfil/assinatura" variante="secundario">
            Voltar para Minha assinatura
          </BotaoLink>
        </Card>
      </>
    );

  const assinanteId = sessao.assinante.id;
  const offline = estado === 'offline';
  const recorrente = assinatura.condicoes?.cobranca === 'recorrente';
  const cancelar = async () => {
    if (enviando || offline) return;
    setEnviando(true);
    setErro(false);
    try {
      await cancelarAssinatura(assinanteId, motivo || null);
      await recarregar();
      setConcluido(true);
    } catch {
      setErro(true);
      setEnviando(false);
    }
  };

  return (
    <>
      {cabecalho}
      <div className="flex flex-col gap-6">
        <ListaDados
          rotulo="Sua assinatura"
          itens={[
            { rotulo: 'Plano', valor: assinatura.condicoes?.planoNome ?? '' },
            { rotulo: 'Situação', valor: SITUACAO_ASSINATURA[assinatura.situacao].texto },
            { rotulo: 'Acesso até', valor: vencimento },
          ]}
        />
        <section aria-labelledby="sec-consequencias" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-consequencias" titulo="O que acontece ao cancelar" />
          <ul className="flex list-disc flex-col gap-2 pl-6 marker:text-destaque">
            <li>Seu acesso aos conteúdos continua até {vencimento}.</li>
            <li>{recorrente && RENOVACAO_AUTOMATICA_DISPONIVEL ? 'A renovação automática é desligada e não haverá novas cobranças.' : 'Não haverá novas cobranças.'}</li>
            <li>Seu número de assinante, seu diário, seu planner, seus favoritos e seu histórico continuam guardados.</li>
            <li>Você pode voltar quando quiser, com o mesmo número.</li>
          </ul>
        </section>
        <section aria-labelledby="sec-diferencas" className="flex flex-col gap-3">
          <CabecalhoSecao id="sec-diferencas" titulo="Talvez você procure outra opção" />
          <ul className="flex list-disc flex-col gap-2 pl-6 marker:text-destaque">
            {recorrente && RENOVACAO_AUTOMATICA_DISPONIVEL && <li>Para só parar a renovação automática, use Gerenciar renovação.</li>}
            <li>Cancelar não devolve valores já pagos. Para pedir reembolso de um pagamento, abra Meus pagamentos.</li>
            <li>Cancelar não exclui sua conta. Para excluir a conta, use Segurança e privacidade.</li>
          </ul>
        </section>
        <GrupoOpcoes
          legenda="Quer contar o motivo? É opcional."
          nome="motivo"
          valor={motivo}
          aoMudar={setMotivo}
          opcoes={[{ valor: '', texto: 'Prefiro não dizer' }, ...MOTIVOS_CANCELAMENTO.map((m) => ({ valor: m, texto: m }))]}
        />
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível cancelar agora" urgente>
            Confira sua conexão e tente de novo. Sua assinatura continua como estava.
          </Alerta>
        )}
        <AvisoSemInternet mensagem="Para cancelar, é preciso estar conectado." />
        <div className="flex flex-col gap-3">
          <Botao variante="critico" icone={CircleX} larguraTotal onClick={() => void cancelar()} carregando={enviando} textoCarregando="Registrando..." disabled={offline}>
            Cancelar minha assinatura
          </Botao>
          <BotaoLink to="/app/perfil/assinatura" variante="secundario" larguraTotal>
            Manter minha assinatura
          </BotaoLink>
        </div>
      </div>
    </>
  );
}
