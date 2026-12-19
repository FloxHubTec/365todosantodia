/**
 * B32 a B34, modelos de mensagem e fila (PROMPT 11, seções 12 a 20). Nada sai do aparelho:
 * o canal do aplicativo cria avisos na central do assinante; e-mail e WhatsApp terminam em
 * "executado em simulação". A fila guarda só referências, nunca o texto montado.
 */
import { useState, type FormEvent } from 'react';
import { Archive, Copy, Eye, ListChecks, Mail, Pause, Play, Plus, Power } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import {
  AJUDA_CATEGORIA_META,
  GATILHO,
  GATILHOS,
  IDIOMAS_META,
  LIMITES_META,
  ROTULO_CANAL,
  ROTULO_CATEGORIA_META,
  ROTULO_FORMATO_PARAMETROS,
  ROTULO_FREQUENCIA,
  ROTULO_GRUPO,
  ROTULO_NATUREZA,
  ROTULO_QUALIDADE_META,
  ROTULO_SITUACAO_META,
  ROTULO_STATUS_AUTOMACAO,
  ROTULO_STATUS_MODELO,
  ROTULO_TIPO_BOTAO_META,
  TOM_SITUACAO_META,
  TOM_STATUS_AUTOMACAO,
  TOM_STATUS_MODELO,
  VARIAVEIS,
} from '@/config/gatilhos';
import { useOperador } from '@/features/administracao/comum';
import { LINK } from '@/features/editorial/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { enviarModeloParaMeta, verificarModeloWhatsapp, type VerificacaoModeloWhatsapp } from '@/services/integracoes';
import {
  ACOES_AUTOMACAO,
  alterarStatusAutomacao,
  alterarStatusModelo,
  automacaoEmBranco,
  composicaoDoPublico,
  duplicarAutomacao,
  listarAutomacoes,
  listarFila,
  listarModelos,
  modeloEmBranco,
  obterAutomacao,
  obterModelo,
  opcoesAutomacao,
  processarFilaAgora,
  salvarAutomacao,
  salvarModelo,
  type AcaoAutomacao,
  type AcaoModelo,
  type ResumoFila,
} from '@/services/relacionamento';
import type { Automacao, CanalComunicacao, CategoriaModeloMeta, FormatoParametrosMeta, GrupoGatilho, ModeloMensagem, ModeloWhatsAppMeta, QualidadeModeloMeta, SituacaoModeloMeta, StatusExecucao, TipoBotaoMeta } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { botaoMetaEmBranco, EXEMPLO_VARIAVEIS, LIMITES_MODELO, metaDoModelo, renderizar, ROTULO_STATUS_EXECUCAO, TOM_STATUS_EXECUCAO, validarModelo, validarModeloMeta } from '@/utils/relacionamento';

type Faltas = Array<{ campo: string; texto: string }>;
const faltasDe = (e: unknown): Faltas => (e && typeof e === 'object' && 'faltas' in e ? (e as { faltas: Faltas }).faltas : []);
const CANAIS: CanalComunicacao[] = ['app', 'email', 'whatsapp'];

function Navegacao() {
  return (
    <nav aria-label="Automações" className="mb-6 flex flex-wrap gap-3">
      <BotaoLink to="/admin/automacoes" tamanho="adminPequeno" variante="secundario">
        Automações
      </BotaoLink>
      <BotaoLink to="/admin/automacoes/modelos" tamanho="adminPequeno" variante="secundario" icone={Mail}>
        Modelos de mensagem
      </BotaoLink>
      <BotaoLink to="/admin/automacoes/fila" tamanho="adminPequeno" variante="secundario" icone={ListChecks}>
        Fila e histórico
      </BotaoLink>
    </nav>
  );
}

/* ---------- B32 Lista ---------- */

export function Automacoes() {
  const operador = useOperador();
  const permitido = usePermissao();
  const consulta = useConsulta(() => listarAutomacoes(operador), [operador]);
  const [parametros] = useSearchParams();
  const [grupo, setGrupo] = useState<GrupoGatilho | ''>('');
  const [status, setStatus] = useState(() => (parametros.get('status') ?? '') in ROTULO_STATUS_AUTOMACAO ? (parametros.get('status') as string) : '');
  const lista = (consulta.dados ?? []).filter((l) => (!grupo || GATILHO[l.automacao.gatilho].grupo === grupo) && (!status || l.automacao.status === status));
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Automações"
        descricao="Mensagens que saem sozinhas a partir de um acontecimento: contratação, áudio do dia, vencimento, pagamento. Nesta versão, nada é enviado por e-mail ou WhatsApp."
        acoes={
          permitido('automacoes', 'criar') ? (
            <BotaoLink to="/admin/automacoes/nova" tamanho="admin" icone={Plus}>
              Nova automação
            </BotaoLink>
          ) : undefined
        }
      />
      <Navegacao />
      <section aria-label="Filtros" className="mb-6 grid gap-3 rounded-grande border border-borda bg-superficie p-4 tablet:grid-cols-2">
        <Seletor tamanho="admin" rotulo="Grupo" opcoes={(Object.keys(ROTULO_GRUPO) as GrupoGatilho[]).filter((g) => g !== 'avulso').map((g) => ({ valor: g, texto: ROTULO_GRUPO[g] }))} opcaoVazia="Todos" value={grupo} onChange={(e) => setGrupo(e.target.value as GrupoGatilho | '')} />
        <Seletor tamanho="admin" rotulo="Situação" opcoes={Object.entries(ROTULO_STATUS_AUTOMACAO).map(([valor, texto]) => ({ valor, texto }))} opcaoVazia="Todas" value={status} onChange={(e) => setStatus(e.target.value)} />
      </section>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as automações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Carregando />
      ) : (
        <Tabela
          legenda="Automações"
          colunas={[
            { chave: 'nome', titulo: 'Automação', cabecalhoLinha: true, render: (l) => <span className="flex flex-col"><Link className={LINK} to={`/admin/automacoes/${l.automacao.id}`}>{l.automacao.nome}</Link><span className="text-admin-legenda text-texto-secundario">{GATILHO[l.automacao.gatilho].nome}{l.automacao.prazoDias !== null ? `, ${prazoTexto(l.automacao.prazoDias)}` : ''}</span></span> },
            { chave: 'canal', titulo: 'Canal', render: (l) => ROTULO_CANAL[l.automacao.canal] },
            { chave: 'status', titulo: 'Situação', render: (l) => <SeloStatus tom={TOM_STATUS_AUTOMACAO[l.automacao.status]} tamanho="admin">{ROTULO_STATUS_AUTOMACAO[l.automacao.status]}</SeloStatus> },
            { chave: 'fila', titulo: 'Na fila', alinhamento: 'direita', render: (l) => (l.naFila ? <Link className={LINK} to={`/admin/automacoes/${l.automacao.id}/execucoes?status=programado`}>{formatarNumero(l.naFila)}</Link> : '0') },
            { chave: 'executadas', titulo: 'Executadas', alinhamento: 'direita', render: (l) => (l.executadas ? <Link className={LINK} to={`/admin/automacoes/${l.automacao.id}/execucoes?status=executado_simulacao`}>{formatarNumero(l.executadas)}</Link> : '0') },
            { chave: 'falhas', titulo: 'Falhas', alinhamento: 'direita', render: (l) => (l.falhas ? <Link className={LINK} to={`/admin/automacoes/${l.automacao.id}/execucoes?status=falhou`}>{formatarNumero(l.falhas)}</Link> : '0') },
            { chave: 'ultimo', titulo: 'Último resultado', render: (l) => (l.ultimo ? `${ROTULO_STATUS_EXECUCAO[l.ultimo.status]} em ${formatarDataHora(l.ultimo.atualizadaEm)}` : 'Ainda não rodou') },
          ]}
          itens={lista}
          chaveItem={(l) => l.automacao.id}
          vazio={<EstadoVazio titulo="Nenhuma automação com estes filtros" />}
        />
      )}
    </>
  );
}

const prazoTexto = (d: number) => (d === 0 ? 'no dia do vencimento' : d < 0 ? `${Math.abs(d)} ${d === -1 ? 'dia' : 'dias'} antes` : `${d} ${d === 1 ? 'dia' : 'dias'} depois`);

/* ---------- B33 Editor ---------- */

export function EditorAutomacao() {
  const { id } = useParams();
  const operador = useOperador();
  // Rascunho estável: gerar outro id a cada renderização remontaria o formulário.
  const [emBranco] = useState(automacaoEmBranco);
  const consulta = useConsulta(async () => {
    const [opcoes, existente] = await Promise.all([opcoesAutomacao(operador), id ? obterAutomacao(operador, id) : Promise.resolve(null)]);
    return { opcoes, existente };
  }, [operador, id]);
  const dados = consulta.dados;
  if (consulta.situacao === 'erro' && !dados) return <EstadoErro tamanho="admin" titulo="Não foi possível abrir a automação" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!dados) return <Carregando />;
  if (id && !dados.existente?.automacao) return <EstadoVazio nivelTitulo={1} titulo="Automação não encontrada" acao={<BotaoLink to="/admin/automacoes" tamanho="admin">Ver automações</BotaoLink>} />;
  const inicial = dados.existente?.automacao ?? emBranco;
  return <FormularioAutomacao key={`${inicial.id}-${inicial.versao}`} inicial={inicial} novo={!id} opcoes={dados.opcoes} versoes={dados.existente?.versoes ?? []} aoMudar={consulta.recarregar} />;
}

function FormularioAutomacao({ inicial, novo, opcoes, versoes, aoMudar }: { inicial: Automacao; novo: boolean; opcoes: Awaited<ReturnType<typeof opcoesAutomacao>>; versoes: Array<{ versao: number; em: string; por: string }>; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const [a, setA] = useState<Automacao>(inicial);
  const [faltas, setFaltas] = useState<Faltas>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmar, setConfirmar] = useState<AcaoAutomacao | null>(null);
  const [publico, setPublico] = useState<Awaited<ReturnType<typeof composicaoDoPublico>> | null>(null);
  const mudar = (p: Partial<Automacao>) => setA((x) => ({ ...x, ...p }));
  const g = GATILHO[a.gatilho];
  const arquivada = inicial.status === 'arquivada';
  const podeEditar = !arquivada && (novo ? permitido('automacoes', 'criar') : permitido('automacoes', 'editar') && (inicial.status !== 'ativa' || permitido('automacoes', 'gerenciar')));
  const modelos = opcoes.modelos.filter((m) => m.canal === a.canal && m.status !== 'arquivado' && m.categoria !== 'avulso');
  const modelo = opcoes.modelos.find((m) => m.id === a.modeloId);
  const erroDe = (campo: string) => faltas.find((f) => f.campo === campo)?.texto;

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    setFaltas([]);
    try {
      const salva = await salvarAutomacao(operador, a);
      mostrar({ tom: 'sucesso', mensagem: novo ? 'Automação criada como rascunho.' : 'Alterações salvas.' });
      if (novo) void navegar(`/admin/automacoes/${salva.id}`, { replace: true });
      else aoMudar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      setFaltas(faltasDe(x));
    } finally {
      setSalvando(false);
    }
  };
  const executar = async (acao: AcaoAutomacao) => {
    setConfirmar(null);
    try {
      await alterarStatusAutomacao(operador, inicial.id, acao);
      mostrar({ tom: 'sucesso', mensagem: `${ACOES_AUTOMACAO[acao].rotulo}: feito.` });
      aoMudar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      setFaltas(faltasDe(x));
    }
  };
  const duplicar = async () => {
    try {
      const copia = await duplicarAutomacao(operador, inicial.id);
      mostrar({ tom: 'sucesso', mensagem: 'Cópia criada como rascunho.' });
      void navegar(`/admin/automacoes/${copia.id}`);
    } catch (x) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(x) });
    }
  };
  const verPublico = async () => {
    try {
      setPublico(await composicaoDoPublico(operador, a));
    } catch (x) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(x) });
    }
  };

  const ICONE: Record<AcaoAutomacao, typeof Play> = { ativar: Play, pausar: Pause, desativar: Power, arquivar: Archive };
  const acoes = (Object.keys(ACOES_AUTOMACAO) as AcaoAutomacao[]).filter((k) => ACOES_AUTOMACAO[k].de.includes(inicial.status));

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={novo ? 'Nova automação' : inicial.nome}
        descricao={novo ? 'Começa como rascunho. Só sai depois de ativada, e só para o que acontecer dali em diante.' : `Versão ${inicial.versao}, alterada em ${formatarDataHora(inicial.atualizadaEm)} por ${inicial.atualizadaPor}.`}
        antes={<BotaoLink to="/admin/automacoes" tamanho="adminPequeno" variante="terciario">Voltar às automações</BotaoLink>}
        acoes={!novo ? <SeloStatus tom={TOM_STATUS_AUTOMACAO[inicial.status]} tamanho="admin">{ROTULO_STATUS_AUTOMACAO[inicial.status]}</SeloStatus> : undefined}
      />
      <div className="flex flex-col gap-8">
        {!novo && (
          <section aria-label="Ações da automação" className="flex flex-wrap gap-3">
            {permitido('automacoes', 'gerenciar') &&
              acoes.map((k) => (
                <Botao key={k} tamanho="adminPequeno" variante={k === 'ativar' ? 'primario' : 'secundario'} icone={ICONE[k]} onClick={() => (k === 'ativar' || k === 'pausar' ? void executar(k) : setConfirmar(k))}>
                  {ACOES_AUTOMACAO[k].rotulo}
                </Botao>
              ))}
            {permitido('automacoes', 'criar') && (
              <Botao tamanho="adminPequeno" variante="secundario" icone={Copy} onClick={() => void duplicar()}>
                Duplicar
              </Botao>
            )}
            <BotaoLink to={`/admin/automacoes/${inicial.id}/execucoes`} tamanho="adminPequeno" variante="secundario" icone={ListChecks}>
              Execuções
            </BotaoLink>
          </section>
        )}
        {inicial.status === 'ativa' && !permitido('automacoes', 'gerenciar') && <Alerta tom="informacao" titulo="Somente leitura">Automação ativa: só quem gerencia automações altera. Peça uma cópia em rascunho, se precisar.</Alerta>}
        {g.fonte === 'fase2' && <Alerta tom="informacao" titulo="Preparada para a Fase 2">Este gatilho depende do servidor da Fase 2. A automação pode ser preparada, mas não é ativada agora.</Alerta>}
        <form onSubmit={(e) => void salvar(e)} className="flex flex-col gap-6" noValidate>
          <fieldset disabled={!podeEditar} className="flex min-w-0 flex-col gap-4">
            <legend className="mb-2 text-admin-subtitulo font-semibold">O que é</legend>
            <Campo tamanho="admin" rotulo="Nome" value={a.nome} onChange={(e) => mudar({ nome: e.target.value })} maxLength={80} erro={erroDe('nome')} obrigatorio />
            <AreaTexto tamanho="admin" rotulo="Objetivo" value={a.objetivo} onChange={(e) => mudar({ objetivo: e.target.value })} rows={2} maxLength={200} erro={erroDe('objetivo')} obrigatorio />
            <AreaTexto tamanho="admin" rotulo="Descrição para a equipe" value={a.descricao} onChange={(e) => mudar({ descricao: e.target.value })} rows={2} maxLength={300} />
            <Campo tamanho="admin" rotulo="Responsável" value={a.responsavel} onChange={(e) => mudar({ responsavel: e.target.value })} maxLength={80} erro={erroDe('responsavel')} obrigatorio ajuda="Quem responde por esta automação na equipe." />
          </fieldset>
          <fieldset disabled={!podeEditar} className="flex min-w-0 flex-col gap-4">
            <legend className="mb-2 text-admin-subtitulo font-semibold">Quando sai</legend>
            <Seletor
              tamanho="admin"
              rotulo="Gatilho"
              opcoes={GATILHOS.filter((x) => x.id !== 'envio_avulso').map((x) => ({ valor: x.id, texto: `${ROTULO_GRUPO[x.grupo]}: ${x.nome}${x.fonte === 'fase2' ? ' (Fase 2)' : ''}` }))}
              value={a.gatilho}
              onChange={(e) => mudar({ gatilho: e.target.value as Automacao['gatilho'], prazoDias: GATILHO[e.target.value as Automacao['gatilho']].usaPrazo ? (a.prazoDias ?? -3) : null, frequencia: e.target.value === 'lembrete_autorizado' ? a.frequencia : 'uma_vez' })}
              ajuda={`${g.descricao} ${ROTULO_NATUREZA[g.natureza]}.`}
            />
            {g.usaPrazo && <Campo tamanho="admin" rotulo="Prazo em dias" type="number" min={-90} max={90} value={a.prazoDias ?? 0} onChange={(e) => mudar({ prazoDias: Number(e.target.value) })} erro={erroDe('prazoDias')} ajuda="Negativo: antes do vencimento. Zero: no dia. Positivo: depois." />}
            <Campo tamanho="admin" rotulo="Esperar antes de enviar (horas)" type="number" min={0} max={720} value={a.atrasoHoras} onChange={(e) => mudar({ atrasoHoras: Number(e.target.value) })} erro={erroDe('atrasoHoras')} />
            <div className="grid gap-3 tablet:grid-cols-2">
              <Campo tamanho="admin" rotulo="Horário permitido: de" type="time" value={a.horarioInicio} onChange={(e) => mudar({ horarioInicio: e.target.value })} erro={erroDe('horario')} />
              <Campo tamanho="admin" rotulo="Horário permitido: até" type="time" value={a.horarioFim} onChange={(e) => mudar({ horarioFim: e.target.value })} ajuda="Horário de Recife. Fora dele, espera a próxima janela." />
            </div>
            {a.gatilho === 'lembrete_autorizado' ? (
              <Seletor tamanho="admin" rotulo="Frequência" opcoes={Object.entries(ROTULO_FREQUENCIA).map(([valor, texto]) => ({ valor, texto }))} value={a.frequencia} onChange={(e) => mudar({ frequencia: e.target.value as Automacao['frequencia'] })} />
            ) : (
              <p className="text-admin-corpo text-texto-secundario">Frequência: uma vez por acontecimento. A mesma pessoa nunca recebe duas vezes pelo mesmo evento.</p>
            )}
          </fieldset>
          <fieldset disabled={!podeEditar} className="flex min-w-0 flex-col gap-4">
            <legend className="mb-2 text-admin-subtitulo font-semibold">Para quem e por onde</legend>
            <Seletor tamanho="admin" rotulo="Público" opcoes={opcoes.segmentos.map((s) => ({ valor: s.id, texto: `Só o segmento ${s.nome}` }))} opcaoVazia="Todas as pessoas do acontecimento" value={a.segmentoId ?? ''} onChange={(e) => mudar({ segmentoId: e.target.value || null })} />
            <GrupoOpcoes tamanho="admin" legenda="Canal" nome="canal" valor={a.canal} aoMudar={(v) => mudar({ canal: v as CanalComunicacao, modeloId: '' })} opcoes={CANAIS.map((c) => ({ valor: c, texto: ROTULO_CANAL[c], descricao: c === 'app' ? 'Aviso na central do aplicativo.' : `${opcoes.canais.find((k) => k.id === c)?.status === 'inativo' ? 'Desativado.' : 'Em simulação: nada é enviado.'}` }))} />
            <Seletor tamanho="admin" rotulo="Modelo de mensagem" opcoes={modelos.map((m) => ({ valor: m.id, texto: `${m.nome} (${ROTULO_STATUS_MODELO[m.status].toLowerCase()})` }))} opcaoVazia="Escolha" value={a.modeloId} onChange={(e) => mudar({ modeloId: e.target.value })} erro={erroDe('modeloId')} obrigatorio />
            {modelo && <PreviaModelo modelo={modelo} />}
          </fieldset>
          {(faltas.length > 0 || erro) && (
            <Alerta tom="erro" titulo={erro ?? 'Revise'} urgente>
              {faltas.length > 0 && (
                <ul className="list-disc pl-5">
                  {faltas.map((f) => (
                    <li key={`${f.campo}-${f.texto}`}>{f.texto}</li>
                  ))}
                </ul>
              )}
            </Alerta>
          )}
          <div className="flex flex-wrap gap-3">
            {podeEditar && (
              <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando">
                {novo ? 'Salvar rascunho' : 'Salvar alterações'}
              </Botao>
            )}
            <Botao type="button" tamanho="admin" variante="secundario" icone={Eye} onClick={() => void verPublico()}>
              Ver quem receberia
            </Botao>
          </div>
        </form>
        {publico && (
          <section aria-labelledby="titulo-publico" className="flex flex-col gap-3" aria-live="polite">
            <CabecalhoSecao id="titulo-publico" titulo="Composição do público" descricao={`${formatarNumero(publico.total)} pessoas no público hoje: ${formatarNumero(publico.permitem)} aceitam este canal e ${formatarNumero(publico.recusam)} recusam. O acontecimento decide quem de fato recebe.`} />
            <Tabela
              legenda="Pessoas do público"
              colunas={[
                { chave: 'pessoa', titulo: 'Assinante', cabecalhoLinha: true, render: (p) => `${p.nome} (${p.numero})` },
                { chave: 'canal', titulo: 'Este canal', render: (p) => (p.recusa ? <SeloStatus tom="neutro" tamanho="admin">{p.recusa}</SeloStatus> : <SeloStatus tom="sucesso" tamanho="admin">Aceita</SeloStatus>) },
              ]}
              itens={publico.pessoas.slice(0, 50)}
              chaveItem={(p) => p.numero}
              vazio={<EstadoVazio titulo="Ninguém neste público hoje" />}
            />
          </section>
        )}
        {!novo && (
          <section aria-labelledby="titulo-versoes" className="flex flex-col gap-2">
            <CabecalhoSecao id="titulo-versoes" titulo="Versões anteriores" />
            {versoes.length === 0 ? (
              <p className="text-admin-corpo text-texto-secundario">Esta é a primeira versão.</p>
            ) : (
              <ul className="flex flex-col gap-1 text-admin-corpo">
                {versoes.map((v) => (
                  <li key={v.versao}>
                    Versão {v.versao}, guardada em {formatarDataHora(v.em)} por {v.por}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
      <DialogoConfirmacao
        tamanho="admin"
        aberto={!!confirmar}
        aoFechar={() => setConfirmar(null)}
        aoConfirmar={() => confirmar && void executar(confirmar)}
        titulo={confirmar === 'arquivar' ? 'Arquivar esta automação?' : 'Desativar esta automação?'}
        mensagem={confirmar === 'arquivar' ? 'Ela sai da lista de uso e não pode mais ser editada. O histórico fica guardado.' : 'O que está programado na fila é cancelado e nada novo entra. Dá para ativar de novo depois.'}
        textoConfirmar={confirmar ? ACOES_AUTOMACAO[confirmar].rotulo : ''}
        textoCancelar="Manter"
        critico
      />
    </>
  );
}

function PreviaModelo({ modelo }: { modelo: Pick<ModeloMensagem, 'canal' | 'titulo' | 'texto' | 'meta'> }) {
  const titulo = renderizar(modelo.titulo, EXEMPLO_VARIAVEIS).texto;
  const texto = renderizar(modelo.texto, EXEMPLO_VARIAVEIS).texto;
  const meta = metaDoModelo(modelo);
  return (
    <figure className="flex flex-col gap-2 rounded-grande border border-borda bg-card p-4">
      <figcaption className="text-admin-legenda text-texto-secundario">Prévia com dados de exemplo, {ROTULO_CANAL[modelo.canal].toLowerCase()}</figcaption>
      {modelo.canal !== 'whatsapp' && <p className="break-words text-admin-corpo font-semibold">{modelo.canal === 'email' ? `Assunto: ${titulo}` : titulo}</p>}
      {modelo.canal === 'whatsapp' && meta.cabecalho.trim() && <p className="break-words text-admin-corpo font-semibold">{renderizar(meta.cabecalho, EXEMPLO_VARIAVEIS).texto}</p>}
      <p className="whitespace-pre-line break-words text-admin-corpo">{texto}</p>
      {modelo.canal === 'whatsapp' && meta.rodape.trim() && <p className="break-words text-admin-legenda text-texto-secundario">{renderizar(meta.rodape, EXEMPLO_VARIAVEIS).texto}</p>}
      {modelo.canal === 'whatsapp' && meta.botoes.length > 0 && (
        <ul className="flex flex-col gap-1 border-t border-borda pt-2">
          {meta.botoes.map((b, i) => (
            <li key={i} className="text-admin-corpo font-semibold text-link">
              {b.texto || ROTULO_TIPO_BOTAO_META[b.tipo]}
              {b.tipo !== 'resposta_rapida' && b.valor ? ` · ${b.valor}` : ''}
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}

/* ---------- B34 Execuções e fila ---------- */

const POR_PAGINA = 20;
const ehStatus = (v: string | null): v is StatusExecucao => !!v && v in ROTULO_STATUS_EXECUCAO;

export function ExecucoesAutomacao() {
  const { id } = useParams();
  return <ListaFila automacaoId={id ?? null} />;
}

export function FilaAutomacoes() {
  return <ListaFila automacaoId={null} />;
}

function ListaFila({ automacaoId }: { automacaoId: string | null }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [parametros, setParametros] = useSearchParams();
  const status = ehStatus(parametros.get('status')) ? (parametros.get('status') as StatusExecucao) : null;
  const canal = (parametros.get('canal') as CanalComunicacao | null) || null;
  const busca = parametros.get('busca') ?? '';
  const [termo, setTermo] = useState(busca);
  const [pagina, setPagina] = useState(1);
  const [processando, setProcessando] = useState(false);
  const [resumo, setResumo] = useState<ResumoFila | null>(null);
  const consulta = useConsulta(async () => {
    const [fila, automacao] = await Promise.all([listarFila(operador, { status, canal, automacaoId, busca }), automacaoId ? obterAutomacao(operador, automacaoId) : Promise.resolve(null)]);
    return { fila, automacao: automacao?.automacao ?? null };
  }, [operador, status, canal, automacaoId, busca]);
  const definir = (k: string, v: string) => {
    const q = new URLSearchParams(parametros);
    if (v) q.set(k, v);
    else q.delete(k);
    setParametros(q, { replace: true });
    setPagina(1);
  };
  const processar = async () => {
    setProcessando(true);
    try {
      const r = await processarFilaAgora(operador);
      setResumo(r);
      mostrar({ tom: 'sucesso', mensagem: `Fila processada: ${r.novos} novos itens, ${r.processados} processados.` });
      consulta.recarregar();
    } catch (x) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(x) });
    } finally {
      setProcessando(false);
    }
  };
  const lista = consulta.dados?.fila ?? [];
  const nome = consulta.dados?.automacao?.nome;

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={automacaoId ? `Execuções: ${nome ?? 'automação'}` : 'Fila e histórico'}
        descricao="Cada item é uma mensagem para uma pessoa. Guardamos só referências: quem, qual modelo e por quê. O texto montado não fica registrado."
        antes={automacaoId ? <BotaoLink to={`/admin/automacoes/${automacaoId}`} tamanho="adminPequeno" variante="terciario">Voltar à automação</BotaoLink> : undefined}
        acoes={
          permitido('automacoes', 'gerenciar') ? (
            <Botao tamanho="admin" icone={Play} carregando={processando} textoCarregando="Processando" onClick={() => void processar()}>
              Processar a fila agora (demonstração)
            </Botao>
          ) : undefined
        }
      />
      {!automacaoId && <Navegacao />}
      {resumo && (
        <Alerta tom="sucesso" titulo="Resultado do processamento">
          {formatarNumero(resumo.novos)} novos na fila, {formatarNumero(resumo.jaNaFila)} já estavam, {formatarNumero(resumo.duplicidadesImpedidas)} duplicidades impedidas. Processados: {formatarNumero(resumo.processados)}
          {Object.entries(resumo.porStatus).length > 0 && ` (${Object.entries(resumo.porStatus).map(([s, n]) => `${ROTULO_STATUS_EXECUCAO[s as StatusExecucao].toLowerCase()}: ${n}`).join(', ')})`}.
        </Alerta>
      )}
      <section aria-label="Filtros" className="my-6 grid gap-3 rounded-grande border border-borda bg-superficie p-4 tablet:grid-cols-3">
        <Seletor tamanho="admin" rotulo="Situação" opcoes={Object.entries(ROTULO_STATUS_EXECUCAO).map(([valor, texto]) => ({ valor, texto }))} opcaoVazia="Todas" value={status ?? ''} onChange={(e) => definir('status', e.target.value)} />
        <Seletor tamanho="admin" rotulo="Canal" opcoes={CANAIS.map((c) => ({ valor: c, texto: ROTULO_CANAL[c] }))} opcaoVazia="Todos" value={canal ?? ''} onChange={(e) => definir('canal', e.target.value)} />
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            definir('busca', termo.trim());
          }}
        >
          <Campo tamanho="admin" rotulo="Assinante" placeholder="Nome ou número" value={termo} onChange={(e) => setTermo(e.target.value)} />
          <Botao type="submit" tamanho="admin" variante="secundario">
            Buscar
          </Botao>
        </form>
      </section>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar a fila" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Carregando />
      ) : (
        <>
          <p className="mb-3 text-admin-legenda text-texto-secundario" role="status">
            {formatarNumero(lista.length)} {lista.length === 1 ? 'item' : 'itens'}
          </p>
          <Tabela
            legenda={automacaoId ? 'Execuções da automação' : 'Fila de comunicações'}
            colunas={[
              { chave: 'quando', titulo: 'Programado para', cabecalhoLinha: true, render: (i) => formatarDataHora(i.programadaPara) },
              { chave: 'pessoa', titulo: 'Assinante', render: (i) => <span className="flex flex-col"><span className="font-semibold">{i.pessoa}</span><span className="text-admin-legenda text-texto-secundario">{i.numero}</span></span> },
              ...(automacaoId ? [] : [{ chave: 'automacao', titulo: 'Automação', render: (i: (typeof lista)[number]) => <Link className={LINK} to={`/admin/automacoes/${i.automacaoId}`}>{i.automacaoNome}</Link> }]),
              { chave: 'canal', titulo: 'Canal', render: (i) => ROTULO_CANAL[i.canal] },
              { chave: 'status', titulo: 'Situação', render: (i) => <SeloStatus tom={TOM_STATUS_EXECUCAO[i.status]} tamanho="admin">{ROTULO_STATUS_EXECUCAO[i.status]}</SeloStatus> },
              { chave: 'detalhe', titulo: 'Detalhe', render: (i) => [i.motivo ?? i.resultado, i.tentativas > 1 ? `${i.tentativas} tentativas` : null].filter(Boolean).join('. ') || '' },
            ]}
            itens={lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA)}
            chaveItem={(i) => i.id}
            vazio={<EstadoVazio titulo="Nada na fila com estes filtros" descricao={permitido('automacoes', 'gerenciar') ? 'Processe a fila para ver o que as automações ativas detectam.' : undefined} />}
          />
          <Paginacao pagina={pagina} tamanho={POR_PAGINA} total={lista.length} aoMudar={setPagina} />
        </>
      )}
    </>
  );
}

/* ---------- Modelos de mensagem ---------- */

/** Detalhes lidos da Meta para um modelo: situação, qualidade e motivo da recusa. */
function DetalheVerificacaoMeta({ verificacao }: { verificacao: VerificacaoModeloWhatsapp }) {
  const { local, remoto, aviso } = verificacao;
  return (
    <section aria-live="polite" className="mt-6 flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-5">
      <CabecalhoSecao id="detalhe-meta" titulo={`Situação na Meta: ${local.nome}`} descricao="Dados lidos agora da conta comercial. O modelo local foi atualizado com eles." />
      {remoto ? (
        <>
          <dl className="grid gap-3 tablet:grid-cols-2">
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Situação</dt>
              <dd>
                <SeloStatus tom={TOM_SITUACAO_META[remoto.situacao]} tamanho="admin">{ROTULO_SITUACAO_META[remoto.situacao]}</SeloStatus>
              </dd>
            </div>
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Qualidade</dt>
              <dd className="text-admin-corpo">{ROTULO_QUALIDADE_META[remoto.qualidade]}</dd>
            </div>
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Categoria</dt>
              <dd className="text-admin-corpo">{ROTULO_CATEGORIA_META[remoto.categoria]}</dd>
            </div>
            <div>
              <dt className="text-admin-legenda text-texto-secundario">Última atualização</dt>
              <dd className="text-admin-corpo">{remoto.atualizadoEm ? formatarDataHora(remoto.atualizadoEm) : 'Não informada'}</dd>
            </div>
          </dl>
          {remoto.motivoRecusa && (
            <Alerta tom="erro" titulo="Motivo da recusa">
              {remoto.motivoRecusa}
            </Alerta>
          )}
          <p className="text-admin-corpo text-texto-secundario">
            {remoto.situacao === 'recusado'
              ? 'Corrija o texto e reenvie pelo editor: o modelo é reenviado com o mesmo nome.'
              : remoto.situacao === 'aprovado'
                ? 'Aprovado pela Meta. Ative o modelo e use-o nas automações.'
                : remoto.situacao === 'em_analise'
                  ? 'A Meta ainda está analisando. Verifique de novo em alguns minutos.'
                  : 'A situação na Meta pede atenção antes de usar este modelo.'}
          </p>
          <div>
            <BotaoLink to={`/admin/automacoes/modelos/${local.id}`} tamanho="admin" variante={remoto.situacao === 'recusado' ? 'primario' : 'secundario'}>
              {remoto.situacao === 'recusado' ? 'Corrigir o modelo' : 'Abrir o modelo'}
            </BotaoLink>
          </div>
        </>
      ) : (
        <p className="text-admin-corpo text-texto-secundario">{aviso ?? 'Este modelo não foi encontrado na Meta.'}</p>
      )}
    </section>
  );
}

export function ModelosMensagem() {
  const operador = useOperador();
  const permitido = usePermissao();
  const consulta = useConsulta(() => listarModelos(operador), [operador]);
  const [canal, setCanal] = useState('');
  const [verificando, setVerificando] = useState<string | null>(null);
  const [verificacao, setVerificacao] = useState<VerificacaoModeloWhatsapp | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const podeVerificar = permitido('integracoes', 'gerenciar');
  const lista = (consulta.dados ?? []).filter((l) => l.modelo.categoria !== 'avulso' && (!canal || l.modelo.canal === canal));

  const verificar = async (modeloId: string) => {
    setVerificando(modeloId);
    setErro(null);
    setVerificacao(null);
    try {
      const resultado = await verificarModeloWhatsapp(operador, modeloId);
      setVerificacao(resultado);
      consulta.recarregar();
    } catch (x) {
      setErro(mensagemDeErro(x));
    } finally {
      setVerificando(null);
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Modelos de mensagem"
        descricao="Textos reutilizáveis, com variáveis autorizadas como {{primeiro_nome}}. Toda mudança gera versão."
        acoes={
          permitido('automacoes', 'criar') ? (
            <BotaoLink to="/admin/automacoes/modelos/novo" tamanho="admin" icone={Plus}>
              Novo modelo
            </BotaoLink>
          ) : undefined
        }
      />
      <Navegacao />
      <Seletor tamanho="admin" rotulo="Canal" className="mb-6 max-w-xs" opcoes={CANAIS.map((c) => ({ valor: c, texto: ROTULO_CANAL[c] }))} opcaoVazia="Todos" value={canal} onChange={(e) => setCanal(e.target.value)} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os modelos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Carregando />
      ) : (
        <Tabela
          legenda="Modelos de mensagem"
          colunas={[
            { chave: 'nome', titulo: 'Modelo', cabecalhoLinha: true, render: (l) => <Link className={LINK} to={`/admin/automacoes/modelos/${l.modelo.id}`}>{l.modelo.nome}</Link> },
            { chave: 'canal', titulo: 'Canal', render: (l) => ROTULO_CANAL[l.modelo.canal] },
            { chave: 'categoria', titulo: 'Grupo', render: (l) => ROTULO_GRUPO[l.modelo.categoria] },
            { chave: 'status', titulo: 'Situação', render: (l) => <SeloStatus tom={TOM_STATUS_MODELO[l.modelo.status]} tamanho="admin">{ROTULO_STATUS_MODELO[l.modelo.status]}</SeloStatus> },
            {
              chave: 'meta',
              titulo: 'Meta',
              render: (l) => {
                if (l.modelo.canal !== 'whatsapp') return 'Não se aplica';
                const meta = metaDoModelo(l.modelo);
                return (
                  <span className="flex flex-wrap items-center gap-2">
                    <SeloStatus tom={TOM_SITUACAO_META[meta.situacao]} tamanho="admin">{ROTULO_SITUACAO_META[meta.situacao]}</SeloStatus>
                    <span className="text-admin-legenda text-texto-secundario">Qualidade: {ROTULO_QUALIDADE_META[meta.qualidade].toLowerCase()}</span>
                    {meta.idMeta && podeVerificar && (
                      <Botao tamanho="adminPequeno" variante="terciario" carregando={verificando === l.modelo.id} textoCarregando="Verificando" onClick={() => void verificar(l.modelo.id)}>
                        Verificar na Meta
                      </Botao>
                    )}
                  </span>
                );
              },
            },
            { chave: 'uso', titulo: 'Usado por', render: (l) => (l.usadoPor.length ? l.usadoPor.map((u) => u.nome).join(', ') : 'Nenhuma automação') },
            { chave: 'versao', titulo: 'Versão', alinhamento: 'direita', render: (l) => l.modelo.versao },
          ]}
          itens={lista}
          chaveItem={(l) => l.modelo.id}
          vazio={<EstadoVazio titulo="Nenhum modelo neste canal" />}
        />
      )}
      {erro && (
        <Alerta tom="erro" titulo="Não foi possível verificar a situação">
          {erro}
        </Alerta>
      )}
      {verificacao && <DetalheVerificacaoMeta verificacao={verificacao} />}
    </>
  );
}

export function EditorModelo() {
  const { id } = useParams();
  const operador = useOperador();
  const [emBranco] = useState(() => modeloEmBranco());
  const consulta = useConsulta(async () => (id ? obterModelo(operador, id) : null), [operador, id]);
  if (consulta.situacao === 'erro' && !consulta.dados) return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o modelo" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (id && !consulta.dados) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Modelo não encontrado" acao={<BotaoLink to="/admin/automacoes/modelos" tamanho="admin">Ver modelos</BotaoLink>} />;
  if (id && !consulta.dados?.modelo) return <EstadoVazio nivelTitulo={1} titulo="Modelo não encontrado" acao={<BotaoLink to="/admin/automacoes/modelos" tamanho="admin">Ver modelos</BotaoLink>} />;
  const inicial = consulta.dados?.modelo ?? emBranco;
  return <FormularioModelo key={`${inicial.id}-${inicial.versao}`} inicial={inicial} novo={!id} versoes={consulta.dados?.versoes ?? []} aoMudar={consulta.recarregar} />;
}

function FormularioModelo({ inicial, novo, versoes, aoMudar }: { inicial: ModeloMensagem; novo: boolean; versoes: Array<{ versao: number; em: string; por: string }>; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const [m, setM] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [enviandoMeta, setEnviandoMeta] = useState(false);
  const mudar = (p: Partial<ModeloMensagem>) => setM((x) => ({ ...x, ...p }));
  const meta = metaDoModelo(m);
  const mudarMeta = (p: Partial<ModeloWhatsAppMeta>) => setM((x) => ({ ...x, meta: { ...metaDoModelo(x), ...p } }));
  const semSalvar = !novo && JSON.stringify(m) !== JSON.stringify(inicial);
  const podeReenviar = Boolean(meta.idMeta) && meta.situacao === 'recusado';
  const podeEnviarMeta = !novo && m.canal === 'whatsapp' && permitido('integracoes', 'gerenciar') && (!meta.idMeta || podeReenviar) && inicial.status !== 'arquivado';
  const problemas = [...validarModelo(m), ...(m.canal === 'whatsapp' ? validarModeloMeta(m) : [])];
  const [tentou, setTentou] = useState(false);
  const erroDe = (campo: string) => (tentou ? problemas.filter((p) => p.campo === campo).map((p) => p.texto).join(' ') || undefined : undefined);
  const podeEditar = inicial.status !== 'arquivado' && (novo ? permitido('automacoes', 'criar') : permitido('automacoes', 'editar'));
  const limite = m.canal === 'app' ? LIMITES_MODELO.textoApp : m.canal === 'whatsapp' ? LIMITES_MODELO.textoWhatsapp : LIMITES_MODELO.textoEmail;

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setTentou(true);
    setErro(null);
    if (problemas.length) return;
    setSalvando(true);
    try {
      const salvo = await salvarModelo(operador, m);
      mostrar({ tom: 'sucesso', mensagem: novo ? 'Modelo criado como rascunho.' : 'Alterações salvas.' });
      if (novo) void navegar(`/admin/automacoes/modelos/${salvo.id}`, { replace: true });
      else aoMudar();
    } catch (x) {
      setErro(mensagemDeErro(x));
    } finally {
      setSalvando(false);
    }
  };
  const status = async (acao: AcaoModelo) => {
    try {
      await alterarStatusModelo(operador, inicial.id, acao);
      mostrar({ tom: 'sucesso', mensagem: 'Situação do modelo alterada.' });
      aoMudar();
    } catch (x) {
      setErro(mensagemDeErro(x));
    }
  };
  const enviarMeta = async () => {
    setErro(null);
    setEnviandoMeta(true);
    try {
      const resultado = await enviarModeloParaMeta(operador, inicial.id);
      mostrar({ tom: resultado.ok ? 'sucesso' : 'informacao', mensagem: resultado.mensagem });
      if (resultado.ok) aoMudar();
    } catch (x) {
      setErro(mensagemDeErro(x));
    } finally {
      setEnviandoMeta(false);
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={novo ? 'Novo modelo de mensagem' : inicial.nome}
        descricao={novo ? 'Começa como rascunho. Só pode ser usado por automação ativa depois de ativado.' : `Versão ${inicial.versao}, alterada em ${formatarDataHora(inicial.atualizadoEm)} por ${inicial.atualizadoPor}.`}
        antes={<BotaoLink to="/admin/automacoes/modelos" tamanho="adminPequeno" variante="terciario">Voltar aos modelos</BotaoLink>}
        acoes={!novo ? <SeloStatus tom={TOM_STATUS_MODELO[inicial.status]} tamanho="admin">{ROTULO_STATUS_MODELO[inicial.status]}</SeloStatus> : undefined}
      />
      <div className="grid gap-8 notebook:grid-cols-2">
        <form onSubmit={(e) => void salvar(e)} className="flex flex-col gap-4" noValidate>
          <fieldset disabled={!podeEditar} className="flex min-w-0 flex-col gap-4">
            <legend className="sr-only">Modelo</legend>
            <Campo tamanho="admin" rotulo="Nome" value={m.nome} onChange={(e) => mudar({ nome: e.target.value })} maxLength={80} erro={erroDe('nome')} obrigatorio />
            <Seletor tamanho="admin" rotulo="Grupo" opcoes={(Object.keys(ROTULO_GRUPO) as GrupoGatilho[]).filter((g) => g !== 'avulso').map((g) => ({ valor: g, texto: ROTULO_GRUPO[g] }))} value={m.categoria} onChange={(e) => mudar({ categoria: e.target.value as GrupoGatilho })} />
            <GrupoOpcoes tamanho="admin" legenda="Canal" nome="canal-modelo" valor={m.canal} aoMudar={(v) => mudar({ canal: v as CanalComunicacao })} opcoes={CANAIS.map((c) => ({ valor: c, texto: ROTULO_CANAL[c] }))} />
            {m.canal !== 'whatsapp' && <Campo tamanho="admin" rotulo={m.canal === 'email' ? 'Assunto' : 'Título do aviso'} value={m.titulo} onChange={(e) => mudar({ titulo: e.target.value })} maxLength={m.canal === 'email' ? LIMITES_MODELO.assunto : LIMITES_MODELO.tituloApp} erro={erroDe('titulo')} obrigatorio />}
            <AreaTexto tamanho="admin" rotulo="Mensagem" value={m.texto} onChange={(e) => mudar({ texto: e.target.value })} rows={m.canal === 'app' ? 4 : 8} erro={erroDe('texto')} obrigatorio ajuda={`${m.texto.length} de ${limite} caracteres. Sem travessão.`} />
            <div className="flex flex-col gap-2">
              <p className="text-admin-legenda text-texto-secundario">Variáveis autorizadas. Toque para incluir no fim da mensagem.</p>
              <ul className="flex flex-wrap gap-2">
                {VARIAVEIS.map((v) => (
                  <li key={v.chave}>
                    <Botao type="button" tamanho="adminPequeno" variante="secundario" onClick={() => mudar({ texto: `${m.texto}${m.texto && !m.texto.endsWith(' ') ? ' ' : ''}{{${v.chave}}}` })}>
                      {v.nome}
                    </Botao>
                  </li>
                ))}
              </ul>
            </div>
            {m.canal === 'whatsapp' && (
              <section aria-labelledby="modelo-meta" className="flex flex-col gap-4 border-t border-borda pt-4">
                <CabecalhoSecao id="modelo-meta" titulo="Modelo no WhatsApp (Meta)" descricao="O texto acima é o corpo. Estes campos completam o modelo como ele existe no WhatsApp da Meta, com os limites da documentação oficial." />
                <Campo
                  tamanho="admin"
                  rotulo="Nome na Meta"
                  value={meta.nome}
                  maxLength={LIMITES_META.nome}
                  onChange={(e) => mudarMeta({ nome: e.target.value.toLowerCase() })}
                  erro={erroDe('meta_nome')}
                  ajuda="Só minúsculas, números e sublinhado. É único por idioma dentro da conta."
                  obrigatorio
                />
                <Seletor tamanho="admin" rotulo="Idioma" value={meta.idioma} onChange={(e) => mudarMeta({ idioma: e.target.value })} erro={erroDe('meta_idioma')} opcoes={IDIOMAS_META.map((i) => ({ valor: i.codigo, texto: i.nome }))} obrigatorio />
                <Seletor
                  tamanho="admin"
                  rotulo="Categoria"
                  value={meta.categoria}
                  onChange={(e) => mudarMeta({ categoria: e.target.value as CategoriaModeloMeta })}
                  opcoes={(Object.keys(ROTULO_CATEGORIA_META) as CategoriaModeloMeta[]).map((c) => ({ valor: c, texto: ROTULO_CATEGORIA_META[c] }))}
                  ajuda={AJUDA_CATEGORIA_META[meta.categoria]}
                  obrigatorio
                />
                <Seletor
                  tamanho="admin"
                  rotulo="Formato dos parâmetros"
                  value={meta.formatoParametros}
                  onChange={(e) => mudarMeta({ formatoParametros: e.target.value as FormatoParametrosMeta })}
                  opcoes={(Object.keys(ROTULO_FORMATO_PARAMETROS) as FormatoParametrosMeta[]).map((f) => ({ valor: f, texto: ROTULO_FORMATO_PARAMETROS[f] }))}
                  ajuda="Precisa ser o mesmo formato escolhido ao criar o modelo no WhatsApp Manager."
                />
                <Campo
                  tamanho="admin"
                  rotulo="Cabeçalho (opcional)"
                  value={meta.cabecalho}
                  onChange={(e) => mudarMeta({ cabecalho: e.target.value })}
                  erro={erroDe('meta_cabecalho')}
                  ajuda={`${meta.cabecalho.length} de ${LIMITES_META.cabecalho} caracteres.`}
                />
                <Campo
                  tamanho="admin"
                  rotulo="Rodapé (opcional)"
                  value={meta.rodape}
                  onChange={(e) => mudarMeta({ rodape: e.target.value })}
                  erro={erroDe('meta_rodape')}
                  ajuda={`${meta.rodape.length} de ${LIMITES_META.rodape} caracteres.`}
                />
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-admin-rotulo font-semibold">Botões (opcional)</p>
                    <Botao type="button" tamanho="adminPequeno" variante="secundario" icone={Plus} onClick={() => mudarMeta({ botoes: [...meta.botoes, botaoMetaEmBranco()] })}>
                      Adicionar botão
                    </Botao>
                  </div>
                  {meta.botoes.length === 0 ? (
                    <p className="text-admin-corpo text-texto-secundario">Nenhum botão.</p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {meta.botoes.map((b, i) => (
                        <li key={i} className="grid gap-3 rounded-medio border border-borda p-3 notebook:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] notebook:items-end">
                          <Seletor
                            tamanho="admin"
                            rotulo={`Tipo do botão ${i + 1}`}
                            value={b.tipo}
                            onChange={(e) => mudarMeta({ botoes: meta.botoes.map((x, j) => (j === i ? { ...x, tipo: e.target.value as TipoBotaoMeta } : x)) })}
                            opcoes={(Object.keys(ROTULO_TIPO_BOTAO_META) as TipoBotaoMeta[]).map((t) => ({ valor: t, texto: ROTULO_TIPO_BOTAO_META[t] }))}
                          />
                          <Campo
                            tamanho="admin"
                            rotulo={`Texto do botão ${i + 1}`}
                            value={b.texto}
                            maxLength={LIMITES_META.botao}
                            onChange={(e) => mudarMeta({ botoes: meta.botoes.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })}
                            ajuda={`${b.texto.length} de ${LIMITES_META.botao} caracteres.`}
                          />
                          {b.tipo !== 'resposta_rapida' && (
                            <Campo
                              tamanho="admin"
                              rotulo={b.tipo === 'url' ? 'Endereço' : 'Telefone com DDI'}
                              value={b.valor}
                              onChange={(e) => mudarMeta({ botoes: meta.botoes.map((x, j) => (j === i ? { ...x, valor: e.target.value } : x)) })}
                            />
                          )}
                          <Botao type="button" tamanho="adminPequeno" variante="terciario" onClick={() => mudarMeta({ botoes: meta.botoes.filter((_, j) => j !== i) })}>
                            Remover
                          </Botao>
                        </li>
                      ))}
                    </ul>
                  )}
                  {erroDe('meta_botoes') && <p className="text-erro text-admin-legenda font-semibold">{erroDe('meta_botoes')}</p>}
                </div>
                <Seletor
                  tamanho="admin"
                  rotulo="Situação na Meta"
                  value={meta.situacao}
                  onChange={(e) => mudarMeta({ situacao: e.target.value as SituacaoModeloMeta })}
                  opcoes={(Object.keys(ROTULO_SITUACAO_META) as SituacaoModeloMeta[]).map((s) => ({ valor: s, texto: ROTULO_SITUACAO_META[s] }))}
                  ajuda="Em produção, o webhook da Meta atualiza esta situação. Enquanto isso, registre o que o WhatsApp Manager mostra."
                />
                {meta.idMeta && (
                  <p className="text-admin-legenda text-texto-secundario">
                    {meta.situacao === 'recusado'
                      ? `Recusado pela Meta (identificador ${meta.idMeta}). Corrija o texto e use "Corrigir e reenviar".`
                      : `Enviado à Meta com o identificador ${meta.idMeta}. A situação é atualizada em Modelos de mensagem, em "Verificar na Meta".`}
                  </p>
                )}
                {meta.situacao === 'recusado' && (
                  <AreaTexto tamanho="admin" rotulo="Motivo da recusa" value={meta.motivoRecusa ?? ''} onChange={(e) => mudarMeta({ motivoRecusa: e.target.value || null })} rows={3} ajuda="Copie o motivo informado pela Meta, sem dados pessoais." />
                )}
                <Seletor
                  tamanho="admin"
                  rotulo="Qualidade"
                  value={meta.qualidade}
                  onChange={(e) => mudarMeta({ qualidade: e.target.value as QualidadeModeloMeta })}
                  opcoes={(Object.keys(ROTULO_QUALIDADE_META) as QualidadeModeloMeta[]).map((q) => ({ valor: q, texto: ROTULO_QUALIDADE_META[q] }))}
                  ajuda="A Meta avalia a qualidade dos modelos aprovados."
                />
              </section>
            )}
          </fieldset>
          {erro && (
            <Alerta tom="erro" titulo="Não foi possível concluir" urgente>
              {erro}
            </Alerta>
          )}
          <div className="flex flex-wrap gap-3">
            {podeEditar && (
              <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando">
                {novo ? 'Salvar rascunho' : 'Salvar alterações'}
              </Botao>
            )}
            {podeEnviarMeta && (
              <Botao type="button" tamanho="admin" variante="secundario" carregando={enviandoMeta} textoCarregando="Enviando" disabled={semSalvar} onClick={() => void enviarMeta()}>
                {podeReenviar ? 'Corrigir e reenviar' : 'Enviar para a Meta'}
              </Botao>
            )}
            {!novo && permitido('automacoes', 'gerenciar') && inicial.status !== 'arquivado' && (
              <>
                {inicial.status !== 'ativo' && (
                  <Botao type="button" tamanho="admin" variante="secundario" icone={Play} onClick={() => void status('ativar')}>
                    Ativar
                  </Botao>
                )}
                {inicial.status === 'ativo' && (
                  <Botao type="button" tamanho="admin" variante="secundario" icone={Power} onClick={() => void status('desativar')}>
                    Desativar
                  </Botao>
                )}
                <Botao type="button" tamanho="admin" variante="terciario" icone={Archive} onClick={() => void status('arquivar')}>
                  Arquivar
                </Botao>
              </>
            )}
          </div>
          {semSalvar && podeEnviarMeta && (
            <p className="text-admin-legenda text-texto-secundario">Salve as alterações antes de enviar para a Meta: o texto enviado é o que está guardado.</p>
          )}
        </form>
        <div className="flex flex-col gap-6">
          <PreviaModelo modelo={m} />
          {!novo && (
            <section aria-labelledby="titulo-versoes-modelo" className="flex flex-col gap-2">
              <CabecalhoSecao id="titulo-versoes-modelo" titulo="Versões anteriores" />
              {versoes.length === 0 ? (
                <p className="text-admin-corpo text-texto-secundario">Esta é a primeira versão.</p>
              ) : (
                <ul className="flex flex-col gap-1 text-admin-corpo">
                  {versoes.map((v) => (
                    <li key={v.versao}>
                      Versão {v.versao}, guardada em {formatarDataHora(v.em)} por {v.por}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
