/**
 * B35 Notificações (avisos avulsos no aplicativo) e B36 Comunicações: canais, indicadores,
 * preferências e consentimentos (PROMPT 11, seções 17 e 21). Nenhuma mensagem sai do aparelho.
 * Comunicação comercial só alcança quem aceitou; avisos da conta não dependem disso.
 */
import { useState, type FormEvent } from 'react';
import { CalendarX, Pencil, Send } from 'lucide-react';
import { Link } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { GrupoOpcoes, Interruptor } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { ROTULO_CANAL, ROTULO_STATUS_AUTOMACAO, ROTULO_STATUS_CANAL, TOM_STATUS_AUTOMACAO } from '@/config/gatilhos';
import { useOperador } from '@/features/administracao/comum';
import { LINK } from '@/features/editorial/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { criarEnvioAvulso, DESTINOS_AVULSO, listarEnviosAvulsos, obterPainelComunicacoes, opcoesEnvioAvulso, programarEnvioAvulso, salvarCanal, type PedidoEnvioAvulso } from '@/services/relacionamento';
import type { CanalComunicacao, ConfiguracaoCanal } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { LIMITES_MODELO } from '@/utils/relacionamento';

type Faltas = Array<{ campo: string; texto: string }>;
const faltasDe = (e: unknown): Faltas => (e && typeof e === 'object' && 'faltas' in e ? (e as { faltas: Faltas }).faltas : []);

/** Data e hora locais para o campo datetime-local, uma hora à frente. */
function daquiAUmaHora(): string {
  const d = new Date(Date.now() + 3_600_000);
  d.setMinutes(0, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/* ---------- B35 Notificações ---------- */

export function Notificacoes() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(async () => {
    const [envios, opcoes] = await Promise.all([listarEnviosAvulsos(operador), opcoesEnvioAvulso(operador)]);
    return { envios, opcoes };
  }, [operador]);
  const [pedido, setPedido] = useState<Omit<PedidoEnvioAvulso, 'programadaPara'> & { quando: string }>({ titulo: '', texto: '', destino: '/app/hoje', segmentoId: null, natureza: 'operacional', quando: daquiAUmaHora() });
  const [faltas, setFaltas] = useState<Faltas>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const mudar = (p: Partial<typeof pedido>) => setPedido((x) => ({ ...x, ...p }));
  const erroDe = (campo: string) => faltas.filter((f) => f.campo === campo).map((f) => f.texto).join(' ') || undefined;
  const agenda = permitido('notificacoes', 'agendar');

  const criar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    setFaltas([]);
    try {
      const quando = pedido.quando ? new Date(pedido.quando).toISOString() : '';
      const a = await criarEnvioAvulso(operador, { titulo: pedido.titulo, texto: pedido.texto, destino: pedido.destino, segmentoId: pedido.segmentoId, natureza: pedido.natureza, programadaPara: quando });
      mostrar({ tom: 'sucesso', mensagem: a.status === 'ativa' ? 'Aviso programado.' : 'Aviso guardado em rascunho. Quem pode programar avisos vai revisar.' });
      setPedido({ titulo: '', texto: '', destino: '/app/hoje', segmentoId: null, natureza: 'operacional', quando: daquiAUmaHora() });
      consulta.recarregar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      setFaltas(faltasDe(x));
    } finally {
      setSalvando(false);
    }
  };
  const programar = async (id: string, sim: boolean) => {
    try {
      await programarEnvioAvulso(operador, id, sim);
      mostrar({ tom: 'sucesso', mensagem: sim ? 'Aviso programado.' : 'Aviso cancelado.' });
      consulta.recarregar();
    } catch (x) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(x) });
    }
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Notificações" descricao="Avisos avulsos na central do aplicativo, para uma data e um público. Saem quando a fila é processada; nada vai por e-mail ou WhatsApp." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as notificações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          {permitido('notificacoes', 'criar') && (
            <section aria-labelledby="titulo-novo-aviso" className="flex flex-col gap-4">
              <CabecalhoSecao id="titulo-novo-aviso" titulo="Novo aviso" descricao={agenda ? 'Ao salvar, o aviso fica programado.' : 'Sua função cria o aviso em rascunho. Quem pode programar avisos revisa e libera.'} />
              <form onSubmit={(e) => void criar(e)} className="grid gap-4 rounded-grande border border-borda bg-superficie p-4 notebook:grid-cols-2" noValidate>
                <div className="flex flex-col gap-4">
                  <Campo tamanho="admin" rotulo="Título" value={pedido.titulo} onChange={(e) => mudar({ titulo: e.target.value })} maxLength={LIMITES_MODELO.tituloApp} erro={erroDe('titulo')} obrigatorio />
                  <AreaTexto tamanho="admin" rotulo="Mensagem" value={pedido.texto} onChange={(e) => mudar({ texto: e.target.value })} rows={4} maxLength={LIMITES_MODELO.textoApp} erro={erroDe('texto')} obrigatorio ajuda={`${pedido.texto.length} de ${LIMITES_MODELO.textoApp} caracteres. Pode usar {{primeiro_nome}}.`} />
                  <Seletor tamanho="admin" rotulo="Ao tocar, abre" opcoes={DESTINOS_AVULSO.map((d) => ({ valor: d.valor, texto: d.texto }))} value={pedido.destino} onChange={(e) => mudar({ destino: e.target.value })} erro={erroDe('destino')} />
                </div>
                <div className="flex flex-col gap-4">
                  <Campo tamanho="admin" rotulo="Quando" type="datetime-local" value={pedido.quando} onChange={(e) => mudar({ quando: e.target.value })} erro={erroDe('programadaPara')} obrigatorio />
                  <Seletor tamanho="admin" rotulo="Público" opcoes={consulta.dados.opcoes.segmentos.map((s) => ({ valor: s.id, texto: `Segmento ${s.nome}` }))} opcaoVazia="Todas as pessoas com acesso" value={pedido.segmentoId ?? ''} onChange={(e) => mudar({ segmentoId: e.target.value || null })} />
                  <GrupoOpcoes
                    tamanho="admin"
                    legenda="Tipo de aviso"
                    nome="natureza"
                    valor={pedido.natureza}
                    aoMudar={(v) => mudar({ natureza: v as PedidoEnvioAvulso['natureza'] })}
                    opcoes={[
                      { valor: 'operacional', texto: 'Comunicado da conta', descricao: 'Informação sobre o aplicativo ou a assinatura.' },
                      { valor: 'comercial', texto: 'Comercial', descricao: 'Novidade ou oferta. Só chega a quem aceitou.' },
                    ]}
                  />
                </div>
                {erro && (
                  <Alerta tom="erro" titulo="Não foi possível salvar o aviso" urgente>
                    {erro}
                  </Alerta>
                )}
                <Botao type="submit" tamanho="admin" icone={Send} carregando={salvando} textoCarregando="Salvando" className="self-start">
                  {agenda ? 'Programar aviso' : 'Salvar rascunho'}
                </Botao>
              </form>
            </section>
          )}
          <section aria-labelledby="titulo-avisos" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-avisos" titulo="Avisos criados" />
            <Tabela
              legenda="Avisos criados"
              colunas={[
                { chave: 'titulo', titulo: 'Aviso', cabecalhoLinha: true, render: (l) => <span className="flex flex-col"><span className="font-semibold">{l.automacao.nome}</span><span className="text-admin-legenda text-texto-secundario">{l.modelo?.texto ?? ''}</span></span> },
                { chave: 'quando', titulo: 'Quando', render: (l) => (l.automacao.programadaPara ? formatarDataHora(l.automacao.programadaPara) : '') },
                { chave: 'tipo', titulo: 'Tipo', render: (l) => (l.automacao.natureza === 'comercial' ? 'Comercial' : 'Comunicado da conta') },
                { chave: 'status', titulo: 'Situação', render: (l) => <SeloStatus tom={TOM_STATUS_AUTOMACAO[l.automacao.status]} tamanho="admin">{l.automacao.status === 'ativa' ? 'Programado' : l.automacao.status === 'desativada' ? 'Cancelado' : ROTULO_STATUS_AUTOMACAO[l.automacao.status]}</SeloStatus> },
                { chave: 'resultado', titulo: 'Resultado', render: (l) => (l.executadas || l.ignoradas || l.naFila ? <Link className={LINK} to={`/admin/automacoes/${l.automacao.id}/execucoes`}>{`${formatarNumero(l.executadas)} entregues, ${formatarNumero(l.ignoradas)} não enviados, ${formatarNumero(l.naFila)} na fila`}</Link> : 'Ainda não saiu') },
                {
                  chave: 'acoes',
                  titulo: 'Ações',
                  render: (l) =>
                    agenda && l.automacao.status === 'rascunho' ? (
                      <Botao tamanho="adminPequeno" variante="secundario" icone={Send} onClick={() => void programar(l.automacao.id, true)}>
                        Programar
                      </Botao>
                    ) : agenda && l.automacao.status === 'ativa' && l.executadas === 0 ? (
                      <Botao tamanho="adminPequeno" variante="terciario" icone={CalendarX} onClick={() => void programar(l.automacao.id, false)}>
                        Cancelar
                      </Botao>
                    ) : (
                      ''
                    ),
                },
              ]}
              itens={consulta.dados.envios}
              chaveItem={(l) => l.automacao.id}
              vazio={<EstadoVazio titulo="Nenhum aviso criado" />}
            />
            <p className="text-admin-legenda text-texto-secundario">
              Os avisos saem quando a fila é processada, em{' '}
              <Link className={LINK} to="/admin/automacoes/fila">
                Fila e histórico
              </Link>
              .
            </p>
          </section>
        </div>
      )}
    </>
  );
}

/* ---------- B36 Comunicações ---------- */

export function Comunicacoes() {
  const operador = useOperador();
  const permitido = usePermissao();
  const consulta = useConsulta(() => obterPainelComunicacoes(operador), [operador]);
  const [editando, setEditando] = useState<ConfiguracaoCanal | null>(null);
  const d = consulta.dados;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Comunicações" descricao="Canais, resultado das automações e o que cada pessoa escolheu receber. Nada é enviado por e-mail ou WhatsApp nesta versão." acoes={<BotaoLink to="/admin/automacoes" tamanho="admin" variante="secundario">Abrir automações</BotaoLink>} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as comunicações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-10">
          <section aria-labelledby="titulo-ind-com">
            <CabecalhoSecao id="titulo-ind-com" titulo="Indicadores" />
            <ul className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
              {d.indicadores.map((i) => (
                <li key={i.chave} className="flex">
                  <CartaoMetrica titulo={i.titulo} valor={i.valor} periodo="Toda a fila desta demonstração" para={i.para} />
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="titulo-canais" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-canais" titulo="Canais" descricao="E-mail e WhatsApp ficam em simulação até a Fase 2, sem provedor conectado." />
            <Tabela
              legenda="Canais"
              colunas={[
                { chave: 'canal', titulo: 'Canal', cabecalhoLinha: true, render: (c) => c.canal.nome },
                { chave: 'status', titulo: 'Situação', render: (c) => <SeloStatus tom={c.canal.status === 'ativo' ? 'sucesso' : c.canal.status === 'simulacao' ? 'informacao' : 'neutro'} tamanho="admin">{ROTULO_STATUS_CANAL[c.canal.status]}</SeloStatus> },
                { chave: 'horario', titulo: 'Horário', render: (c) => `${c.canal.horarioInicio} às ${c.canal.horarioFim}` },
                { chave: 'limite', titulo: 'Limite por pessoa', render: (c) => `${c.canal.limiteDiario} por dia` },
                { chave: 'tentativas', titulo: 'Tentativas', render: (c) => `${c.canal.maxTentativas}, a cada ${c.canal.intervaloMinutos} min` },
                { chave: 'exec', titulo: 'Executadas', alinhamento: 'direita', render: (c) => (c.executadas ? <Link className={LINK} to={`/admin/automacoes/fila?canal=${c.canal.id}&status=executado_simulacao`}>{formatarNumero(c.executadas)}</Link> : '0') },
                { chave: 'falhas', titulo: 'Falhas', alinhamento: 'direita', render: (c) => (c.falhas ? <Link className={LINK} to={`/admin/automacoes/fila?canal=${c.canal.id}&status=falhou`}>{formatarNumero(c.falhas)}</Link> : '0') },
                {
                  chave: 'acoes',
                  titulo: 'Ações',
                  render: (c) =>
                    permitido('marketing', 'editar') ? (
                      <Botao tamanho="adminPequeno" variante="secundario" icone={Pencil} onClick={() => setEditando(c.canal)}>
                        Editar
                      </Botao>
                    ) : (
                      'Somente leitura'
                    ),
                },
              ]}
              itens={d.canais}
              chaveItem={(c) => c.canal.id}
              vazio={null}
            />
          </section>
          <section aria-labelledby="titulo-prefs" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-prefs" titulo="Preferências das pessoas" descricao={`Quantas das ${formatarNumero(d.pessoas)} pessoas da base aceitam cada tipo de mensagem, por canal. Ofertas só contam quem aceitou comunicações.`} />
            <Tabela
              legenda="Preferências por categoria e canal"
              colunas={[
                { chave: 'categoria', titulo: 'Categoria', cabecalhoLinha: true, render: (p) => p.categoria.titulo },
                ...(['app', 'email', 'whatsapp'] as CanalComunicacao[]).map((k) => ({ chave: k, titulo: ROTULO_CANAL[k], alinhamento: 'direita' as const, render: (p: (typeof d.preferencias)[number]) => formatarNumero(p.porCanal[k]) })),
              ]}
              itens={d.preferencias}
              chaveItem={(p) => p.categoria.id}
              vazio={null}
            />
          </section>
          <section aria-labelledby="titulo-cons" className="flex flex-col gap-3">
            <CabecalhoSecao id="titulo-cons" titulo="Registro de consentimento" descricao="Cada mudança feita pela pessoa em Preferências de notificações, com a versão do texto que ela viu. Neste aparelho." />
            <Tabela
              legenda="Mudanças de preferência"
              colunas={[
                { chave: 'em', titulo: 'Quando', cabecalhoLinha: true, render: (r) => formatarDataHora(r.em) },
                { chave: 'numero', titulo: 'Assinante', render: (r) => r.numero || 'Conta fora da base' },
                { chave: 'categoria', titulo: 'Categoria', render: (r) => d.preferencias.find((p) => p.categoria.id === r.categoria)?.categoria.titulo ?? r.categoria },
                { chave: 'canal', titulo: 'Canal', render: (r) => ROTULO_CANAL[r.canal] },
                { chave: 'escolha', titulo: 'Escolha', render: (r) => (r.ligado ? 'Ligou' : 'Desligou') },
                { chave: 'versao', titulo: 'Versão do texto', render: (r) => r.versaoTexto },
              ]}
              itens={d.consentimentos}
              chaveItem={(r) => r.id}
              vazio={<EstadoVazio titulo="Nenhuma mudança registrada" descricao="Aparecem aqui quando alguém muda o que quer receber." />}
            />
          </section>
        </div>
      )}
      {editando && (
        <DialogoCanal
          canal={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={async (c) => {
            await salvarCanal(operador, c);
            consulta.recarregar();
          }}
        />
      )}
    </>
  );
}

function DialogoCanal({ canal, aoFechar, aoSalvar }: { canal: ConfiguracaoCanal; aoFechar: () => void; aoSalvar: (c: ConfiguracaoCanal) => Promise<void> }) {
  const { mostrar } = useAvisos();
  const [c, setC] = useState(canal);
  const [faltas, setFaltas] = useState<Faltas>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const mudar = (p: Partial<ConfiguracaoCanal>) => setC((x) => ({ ...x, ...p }));
  const erroDe = (campo: string) => faltas.filter((f) => f.campo === campo).map((f) => f.texto).join(' ') || undefined;
  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      await aoSalvar(c);
      mostrar({ tom: 'sucesso', mensagem: `Canal ${c.nome} salvo.` });
      aoFechar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      setFaltas(faltasDe(x));
    } finally {
      setSalvando(false);
    }
  };
  const situacoes = (canal.id === 'app' ? ['ativo', 'inativo'] : ['simulacao', 'inativo']) as ConfiguracaoCanal['status'][];
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      tamanho="admin"
      titulo={`Canal: ${canal.nome}`}
      descricao={canal.id === 'app' ? 'Avisos na central do aplicativo.' : 'Sem provedor na Fase 1: as mensagens terminam em simulação.'}
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" carregando={salvando} textoCarregando="Salvando" onClick={() => void salvar()}>
            Salvar canal
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Seletor tamanho="admin" rotulo="Situação" opcoes={situacoes.map((s) => ({ valor: s, texto: ROTULO_STATUS_CANAL[s] }))} value={c.status} onChange={(e) => mudar({ status: e.target.value as ConfiguracaoCanal['status'] })} erro={erroDe('status')} />
        <Campo tamanho="admin" rotulo="Como se identifica" value={c.remetente} onChange={(e) => mudar({ remetente: e.target.value })} maxLength={60} erro={erroDe('remetente')} obrigatorio />
        <div className="grid gap-3 tablet:grid-cols-2">
          <Campo tamanho="admin" rotulo="Horário: de" type="time" value={c.horarioInicio} onChange={(e) => mudar({ horarioInicio: e.target.value })} erro={erroDe('horario')} />
          <Campo tamanho="admin" rotulo="Horário: até" type="time" value={c.horarioFim} onChange={(e) => mudar({ horarioFim: e.target.value })} />
        </div>
        <Campo tamanho="admin" rotulo="Limite por pessoa e por dia" type="number" min={1} max={10} value={c.limiteDiario} onChange={(e) => mudar({ limiteDiario: Number(e.target.value) })} erro={erroDe('limiteDiario')} ajuda="Não conta avisos da conta, como vencimento e pagamento." />
        <div className="grid gap-3 tablet:grid-cols-2">
          <Campo tamanho="admin" rotulo="Tentativas" type="number" min={1} max={5} value={c.maxTentativas} onChange={(e) => mudar({ maxTentativas: Number(e.target.value) })} erro={erroDe('maxTentativas')} />
          <Campo tamanho="admin" rotulo="Intervalo entre tentativas (minutos)" type="number" min={5} max={1440} value={c.intervaloMinutos} onChange={(e) => mudar({ intervaloMinutos: Number(e.target.value) })} erro={erroDe('intervaloMinutos')} />
        </div>
        {canal.id !== 'app' && <Interruptor tamanho="admin" rotulo="Simular falha temporária" descricao="Só na demonstração: mostra as novas tentativas e a falha definitiva." ligado={c.simularFalha} aoMudar={(v) => mudar({ simularFalha: v })} />}
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
