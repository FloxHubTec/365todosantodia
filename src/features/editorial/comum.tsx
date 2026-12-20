/**
 * Peças compartilhadas da gestão editorial (PROMPT 10): base, situação, publicação, histórico,
 * ordenação sem arrastar, vínculos e escolha de arquivo. Uma peça para todos os tipos, em vez
 * de um sistema por módulo (seção 25).
 */
import { useId, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Eye, X } from 'lucide-react';
import { Link } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Dialogo, DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { useOrigemArquivo } from '@/hooks/useOrigemArquivo';
import { usePermissao } from '@/hooks/usePermissao';
import { enderecoDireto } from '@/services/conteudos';
import { acoesDoItem, executarAcao, obterBaseEditorial, obterHistorico, type ArquivoEscolhido } from '@/services/editorial';
import type { ModuloChave, StatusEditorial, TipoItemEditorial } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { ROTULO_ACAO, ROTULO_STATUS, TOM_STATUS, FORMATOS, instanteDeRecife, situacaoEditorial, type AcaoEditorial, type Falta, type TipoArquivo, type Vinculo } from '@/utils/editorial';
import { dataCivil, formatarDataHora } from '@/utils/formatacao';
import { formatarTamanho } from '@/utils/texto';

export const LINK = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

/**
 * Base editorial do operador conectado. `item`: o id da rota, quando houver. Ao trocar de
 * "novo" para o item salvo, o React reaproveita o mesmo editor; o id refaz a leitura.
 */
export function useBaseEditorial(item?: string) {
  const operador = useOperador();
  return useConsulta(() => obterBaseEditorial(operador), [operador, item]);
}

const dataHoraRecife = (iso: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

export function SeloEditorial({ item }: { item: { statusEditorial: StatusEditorial; publicarEm: string | null } }) {
  const s = situacaoEditorial(item);
  const texto = s === 'programado' && item.publicarEm ? `Programado para ${dataHoraRecife(item.publicarEm)}` : ROTULO_STATUS[s];
  return (
    <SeloStatus tom={TOM_STATUS[s]} tamanho="admin">
      {texto}
    </SeloStatus>
  );
}

export function ListaFaltas({ faltas, titulo = 'Falta para publicar' }: { faltas: Falta[]; titulo?: string }) {
  if (!faltas.length) return null;
  return (
    <Alerta tom="atencao" titulo={titulo}>
      <ul className="ml-5 list-disc">
        {faltas.map((f, i) => (
          <li key={`${f.campo}-${i}`}>{f.texto}</li>
        ))}
      </ul>
    </Alerta>
  );
}

type TipoPublicavel = 'conteudo' | 'jornada' | 'pergunta' | 'modelo';
const MODULO: Record<TipoPublicavel, ModuloChave> = { conteudo: 'conteudos', jornada: 'jornadas', pergunta: 'perguntas_diario', modelo: 'modelos_planner' };
const CONFIRMAR: Partial<Record<AcaoEditorial, string>> = {
  despublicar: 'O item sai do aplicativo agora. Quem já recebeu mantém o histórico.',
  arquivar: 'O item sai do aplicativo e da gestão do dia a dia. Pode ser restaurado depois.',
  devolver: 'O item volta para rascunho e precisará de nova aprovação.',
};

/**
 * Situação, o que falta e as ações permitidas. Estado editorial é diferente de elegibilidade
 * comercial: os planos ficam na matriz de Planos.
 */
export function PainelPublicacao({ tipo, id, item, faltas, previa, aoMudar, alterado = false }: { tipo: TipoPublicavel; id: string; item: { statusEditorial: StatusEditorial; publicarEm: string | null }; faltas: Falta[]; previa: string | null; aoMudar: () => void; alterado?: boolean }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [confirmando, setConfirmando] = useState<AcaoEditorial | null>(null);
  const [programando, setProgramando] = useState(false);
  const [executando, setExecutando] = useState(false);
  const acoes = acoesDoItem(operador, tipo, item.statusEditorial, faltas.length);
  const modulo = MODULO[tipo];
  const precisaAprovacao = item.statusEditorial === 'rascunho' && !faltas.length && !permitido(modulo, 'aprovar');

  const executar = async (acao: AcaoEditorial, quando?: string) => {
    setExecutando(true);
    try {
      await executarAcao(operador, tipo, id, acao, { quando });
      mostrar({ tom: 'sucesso', mensagem: acao === 'programar' ? 'Publicação programada.' : `${ROTULO_ACAO[acao]}: feito.` });
      setConfirmando(null);
      setProgramando(false);
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    } finally {
      setExecutando(false);
    }
  };

  return (
    <section aria-labelledby={`pub-${id}`} className="flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-4">
      <h2 id={`pub-${id}`} className="text-admin-subtitulo font-semibold">
        Publicação
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <SeloEditorial item={item} />
      </div>
      <ListaFaltas faltas={faltas} />
      {precisaAprovacao && <p className="text-admin-legenda text-texto-secundario">Para ir ao ar, este item precisa ser aprovado por quem tem a permissão Aprovar.</p>}
      {alterado && acoes.length > 0 && <p className="text-admin-legenda text-texto-secundario">Salve as alterações antes de publicar.</p>}
      <div className="flex flex-wrap gap-2">
        {acoes.map((a) => (
          <Botao key={a} tamanho="adminPequeno" variante={a === 'publicar' || a === 'aprovar' ? 'primario' : 'secundario'} disabled={alterado || executando} onClick={() => (a === 'programar' ? setProgramando(true) : CONFIRMAR[a] ? setConfirmando(a) : void executar(a))}>
            {ROTULO_ACAO[a]}
          </Botao>
        ))}
        {previa && permitido(modulo, 'previsualizar') && (
          <BotaoLink to={`/admin/previa?caminho=${encodeURIComponent(previa)}`} tamanho="adminPequeno" variante="terciario" icone={Eye}>
            Pré-visualizar no aplicativo
          </BotaoLink>
        )}
      </div>
      <DialogoConfirmacao
        tamanho="admin"
        aberto={confirmando !== null}
        aoFechar={() => setConfirmando(null)}
        aoConfirmar={() => confirmando && void executar(confirmando)}
        titulo={confirmando ? `${ROTULO_ACAO[confirmando]}?` : ''}
        mensagem={confirmando ? (CONFIRMAR[confirmando] ?? '') : ''}
        textoConfirmar={confirmando ? ROTULO_ACAO[confirmando] : ''}
        textoCancelar="Voltar"
        critico={confirmando === 'arquivar' || confirmando === 'despublicar'}
        carregando={executando}
      />
      <DialogoProgramar aberto={programando} aoFechar={() => setProgramando(false)} aoConfirmar={(iso) => void executar('programar', iso)} carregando={executando} />
    </section>
  );
}

function DialogoProgramar({ aberto, aoFechar, aoConfirmar, carregando }: { aberto: boolean; aoFechar: () => void; aoConfirmar: (iso: string) => void; carregando: boolean }) {
  const [data, setData] = useState('');
  const [hora, setHora] = useState('06:00');
  const [erro, setErro] = useState<string | null>(null);
  const confirmar = () => {
    if (!data) return setErro('Escolha a data.');
    const iso = instanteDeRecife(data, hora);
    if (Date.parse(iso) <= Date.now()) return setErro('Escolha uma data e hora futuras.');
    setErro(null);
    aoConfirmar(iso);
  };
  return (
    <Dialogo
      tamanho="admin"
      aberto={aberto}
      aoFechar={aoFechar}
      titulo="Programar publicação"
      descricao="Horário de Recife. Até lá, o assinante não vê o item."
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={confirmar} carregando={carregando} textoCarregando="Programando">
            Programar
          </Botao>
        </>
      }
    >
      <div className="grid gap-4 tablet:grid-cols-2">
        <Campo tamanho="admin" type="date" rotulo="Data" min={dataCivil()} value={data} onChange={(e) => setData(e.target.value)} erro={erro ?? undefined} obrigatorio />
        <Campo tamanho="admin" type="time" rotulo="Hora" value={hora} onChange={(e) => setHora(e.target.value)} obrigatorio />
      </div>
    </Dialogo>
  );
}

const ACAO_HISTORICO: Record<string, string> = {
  criar: 'Cadastro',
  editar: 'Alteração',
  aprovar: 'Aprovação',
  devolver: 'Devolvido para ajustes',
  publicar: 'Publicação',
  programar: 'Programação',
  despublicar: 'Despublicação',
  arquivar: 'Arquivamento',
  restaurar: 'Restauração',
  substituir_arquivo: 'Troca de arquivo',
  remover: 'Remoção',
  reordenar: 'Nova ordem',
  excluir: 'Exclusão',
  retirar_programacao: 'Programação retirada',
};

/** Quem fez, quando e o quê. Versões anteriores ficam guardadas (preparação da auditoria, PROMPT 14). */
export function HistoricoEditorial({ tipo, id, versao }: { tipo: TipoItemEditorial; id: string; versao?: string }) {
  const operador = useOperador();
  const consulta = useConsulta(() => obterHistorico(operador, tipo, id), [operador, tipo, id, versao]);
  const dados = consulta.dados;
  return (
    <section aria-labelledby={`hist-${id}`} className="flex flex-col gap-3">
      <CabecalhoSecao variante="admin" id={`hist-${id}`} titulo="Histórico de alterações" descricao={dados ? `${dados.versoes.length} ${dados.versoes.length === 1 ? 'versão anterior guardada' : 'versões anteriores guardadas'}.` : undefined} />
      {!dados ? (
        <Carregando />
      ) : (
        <Tabela
          legenda="Histórico de alterações"
          itens={dados.alteracoes}
          chaveItem={(a) => a.id}
          vazio="Sem alterações da equipe. O item está como veio no acervo de demonstração."
          colunas={[
            { chave: 'em', titulo: 'Quando', render: (a) => formatarDataHora(a.em) },
            { chave: 'quem', titulo: 'Quem', render: (a) => a.autor.nome },
            { chave: 'acao', titulo: 'O quê', render: (a) => ACAO_HISTORICO[a.acao] ?? a.acao, cabecalhoLinha: true },
            { chave: 'resumo', titulo: 'Detalhe', render: (a) => a.resumo },
          ]}
        />
      )}
    </section>
  );
}

/** Subir e descer: reorganização por botões, sem depender de arrastar (seção 10). */
export function BotoesOrdem({ indice, total, rotulo, aoMover, desabilitado }: { indice: number; total: number; rotulo: string; aoMover: (direcao: -1 | 1) => void; desabilitado?: boolean }) {
  return (
    <div className="flex gap-1">
      <Botao tamanho="adminPequeno" variante="secundario" icone={ArrowUp} disabled={desabilitado || indice === 0} onClick={() => aoMover(-1)} aria-label={`Subir ${rotulo}`}>
        Subir
      </Botao>
      <Botao tamanho="adminPequeno" variante="secundario" icone={ArrowDown} disabled={desabilitado || indice === total - 1} onClick={() => aoMover(1)} aria-label={`Descer ${rotulo}`}>
        Descer
      </Botao>
    </div>
  );
}

export const mover = <T,>(lista: T[], i: number, direcao: -1 | 1): T[] => {
  const j = i + direcao;
  if (j < 0 || j >= lista.length) return lista;
  const nova = [...lista];
  [nova[i], nova[j]] = [nova[j] as T, nova[i] as T];
  return nova;
};

export function ListaVinculos({ vinculos, vazio = 'Não é usado em outros lugares.' }: { vinculos: Vinculo[]; vazio?: string }) {
  if (!vinculos.length) return <p className="text-admin-corpo text-texto-secundario">{vazio}</p>;
  return (
    <ul className="flex flex-col gap-1">
      {vinculos.map((v) => (
        <li key={`${v.tipo}-${v.id}`} className="text-admin-corpo">
          <Link to={v.destino} className={LINK}>
            {v.titulo}
          </Link>
          {!v.ativo && <span className="text-texto-secundario"> (arquivado)</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Lista de itens escolhidos com ordem e remoção, e um seletor para incluir. Usada em
 * materiais, conteúdos da aula e vitrine do Explorar.
 */
export function EscolhaDeItens({ rotulo, escolhidos, opcoes, aoMudar, desabilitado, ajuda }: { rotulo: string; escolhidos: string[]; opcoes: Array<{ valor: string; texto: string }>; aoMudar: (ids: string[]) => void; desabilitado?: boolean; ajuda?: string }) {
  const id = useId();
  const nomes = new Map(opcoes.map((o) => [o.valor, o.texto]));
  const disponiveis = opcoes.filter((o) => !escolhidos.includes(o.valor));
  return (
    <fieldset className="flex flex-col gap-2" disabled={desabilitado}>
      <legend className="mb-1 text-admin-rotulo font-semibold">{rotulo}</legend>
      {ajuda && <p className="text-admin-legenda text-texto-secundario">{ajuda}</p>}
      {escolhidos.length === 0 ? (
        <p className="text-admin-corpo text-texto-secundario">Nenhum item escolhido.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {escolhidos.map((v, i) => (
            <li key={v} className="flex flex-wrap items-center justify-between gap-2 rounded-medio border border-borda px-3 py-2">
              <span className="min-w-0 text-admin-corpo wrap-anywhere">
                {i + 1}. {nomes.get(v) ?? 'Item que não existe mais'}
              </span>
              <span className="flex flex-wrap gap-1">
                <BotoesOrdem indice={i} total={escolhidos.length} rotulo={nomes.get(v) ?? 'item'} aoMover={(d) => aoMudar(mover(escolhidos, i, d))} />
                <Botao tamanho="adminPequeno" variante="terciario" icone={X} onClick={() => aoMudar(escolhidos.filter((x) => x !== v))} aria-label={`Retirar ${nomes.get(v) ?? 'item'}`}>
                  Retirar
                </Botao>
              </span>
            </li>
          ))}
        </ol>
      )}
      {disponiveis.length > 0 && (
        <Seletor
          id={`${id}-incluir`}
          tamanho="admin"
          rotulo={`Incluir em ${rotulo.toLowerCase()}`}
          opcoes={disponiveis}
          opcaoVazia="Escolha para incluir"
          value=""
          onChange={(e) => e.target.value && aoMudar([...escolhidos, e.target.value])}
        />
      )}
    </fieldset>
  );
}

/** Lê o arquivo escolhido no aparelho. A validação de formato e tamanho é do serviço. */
export function CampoArquivo({ tipo, rotulo, aoEscolher, erro }: { tipo: TipoArquivo; rotulo: string; aoEscolher: (a: (ArquivoEscolhido & { duracaoSegundos: number | null }) | null) => void; erro?: string }) {
  const id = useId();
  const [nome, setNome] = useState<string | null>(null);
  const regra = FORMATOS[tipo];
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-admin-rotulo font-semibold">
        {rotulo}
      </label>
      <p id={`${id}-ajuda`} className="text-admin-legenda text-texto-secundario">
        {regra.rotulo}. Use somente material com autorização de uso.
      </p>
      <input
        id={id}
        type="file"
        accept={regra.extensoes.map((e) => `.${e}`).join(',')}
        aria-describedby={`${id}-ajuda`}
        aria-invalid={!!erro || undefined}
        className="altura-botao-admin rounded-pequeno border border-borda-controle bg-superficie px-2 py-2 text-admin-corpo foco-visivel"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return aoEscolher(null);
          setNome(f.name);
          const conteudo = await f.arrayBuffer();
          aoEscolher({ nome: f.name, tipo: f.type, tamanhoBytes: f.size, conteudo, duracaoSegundos: await duracaoDe(f, tipo) });
        }}
      />
      {nome && <p className="text-admin-legenda">Escolhido: {nome}</p>}
      {erro && <p className="text-admin-legenda text-erro">{erro}</p>}
    </div>
  );
}

/** Duração lida pelo próprio navegador, sem executar o arquivo. */
async function duracaoDe(f: File, tipo: TipoArquivo): Promise<number | null> {
  if ((tipo !== 'audio' && tipo !== 'video') || typeof URL.createObjectURL !== 'function') return null;
  return new Promise((resolver) => {
    const url = URL.createObjectURL(f);
    const el = document.createElement(tipo);
    const fim = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolver(v);
    };
    el.preload = 'metadata';
    el.onloadedmetadata = () => fim(Number.isFinite(el.duration) ? Math.round(el.duration) : null);
    el.onerror = () => fim(null);
    setTimeout(() => fim(null), 5000);
    el.src = url;
  });
}

export const tamanhoLegivel = (b: number | null) => (b === null ? 'Sem informação' : formatarTamanho(b));

/** Bloco de seção do formulário editorial. */
export function Grupo({ titulo, children, desabilitado }: { titulo: string; children: ReactNode; desabilitado?: boolean }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4" disabled={desabilitado}>
      <legend className="mb-2 text-admin-subtitulo font-semibold">{titulo}</legend>
      {children}
    </fieldset>
  );
}

/**
 * Prévia de áudio ou vídeo para a equipe conferir o arquivo. Sem reprodução automática.
 * O vídeo recebe a legenda vinculada ao conteúdo, quando houver; sem legenda, o conteúdo fica
 * incompleto e não pode ser publicado. Áudio não tem faixa de legenda: o texto alternativo é
 * cadastrado no próprio conteúdo.
 */
/** Link para abrir um arquivo; o da pasta protegida usa o link temporário do conteúdo a que pertence. */
export function AbrirArquivo({ url, conteudoId, children }: { url: string; conteudoId?: string | null; children: ReactNode }) {
  const arquivo = useOrigemArquivo(conteudoId, url);
  if (arquivo.situacao === 'carregando') return <span className="text-admin-legenda text-texto-secundario">Carregando...</span>;
  if (!arquivo.url || (!conteudoId && !enderecoDireto(url))) return <span className="text-admin-legenda text-texto-secundario">O arquivo abre pelo conteúdo que o usa.</span>;
  return (
    <a href={arquivo.url} target="_blank" rel="noreferrer" className={LINK}>
      {children}
    </a>
  );
}

export function PreviaMidia({ tipo, url: cadastrada, conteudoId, rotulo, legenda, className }: { tipo: 'audio' | 'video'; url: string; conteudoId?: string | null; rotulo: string; legenda?: string | null; className?: string }) {
  // Arquivo da pasta protegida: a prévia usa o link temporário do conteúdo a que pertence.
  const arquivo = useOrigemArquivo(conteudoId, cadastrada);
  if (arquivo.situacao === 'carregando') return <span className="text-admin-legenda text-texto-secundario">Carregando...</span>;
  if (!arquivo.url || (!conteudoId && !enderecoDireto(cadastrada))) return <span className="text-admin-legenda text-texto-secundario">Prévia disponível no conteúdo que usa este arquivo.</span>;
  const url = arquivo.url;
  if (tipo === 'audio')
    // eslint-disable-next-line jsx-a11y/media-has-caption
    return <audio controls preload="none" src={url} aria-label={rotulo} className={className} />;
  return (
    // eslint-disable-next-line jsx-a11y/media-has-caption
    <video controls preload="none" src={url} aria-label={rotulo} className={className}>
      {legenda && <track kind="captions" src={legenda} srcLang="pt-BR" label="Português" default />}
    </video>
  );
}
