/**
 * Áreas do aplicativo (PROMPT 10, seções 4, 5, 7 a 9 e 14): Hoje, áudios diários, Evangelho do
 * dia, Minha Espiritualidade, Minha Mente, Preciso de uma Pausa e a vitrine do Explorar. Cada
 * tela altera a mesma base que o aplicativo lê.
 */
import { useMemo, useState } from 'react';
import { provedorDados } from '@/config/ambiente';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { ICONES_APROVADOS } from '@/features/conteudos/icones';
import { BotoesOrdem, EscolhaDeItens, LINK, ListaFaltas, PreviaMidia, SeloEditorial, mover, useBaseEditorial } from '@/features/editorial/comum';
import { usePermissao } from '@/hooks/usePermissao';
import { moverCategoria, programarAudioDoDia, salvarEvangelho, salvarMensagens, salvarVitrine } from '@/services/editorial';
import type { BaseEditorial, Conteudo, EvangelhoDoDia, ModuloConteudo, ReferenciaItem, VitrineExplorar } from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { somarDias } from '@/utils/datas';
import { AREAS_APP, MINIMO_AUDIOS_DO_DIA, NOME_MODULO, audiosDoDiaElegiveis, ehDataCivil, estaraNoAr, filtrarConteudos, paragrafosDe, textoDeParagrafos, type Falta } from '@/utils/editorial';
import { dataCivil, formatarDuracaoCurta } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';
import { diaSemanaCurto } from '@/utils/datas';

const dataComDia = (d: string) => `${diaSemanaCurto(d)}, ${formatarDataCivil(d)}`;

function Previa({ caminho, nome }: { caminho: string; nome: string }) {
  const permitido = usePermissao();
  if (!permitido('conteudos', 'previsualizar')) return null;
  return (
    <BotaoLink to={`/admin/previa?caminho=${encodeURIComponent(caminho)}`} tamanho="admin" variante="secundario" icone={Eye}>
      {`Pré-visualizar ${nome}`}
    </BotaoLink>
  );
}

function Erro({ consulta, titulo }: { consulta: ReturnType<typeof useBaseEditorial>; titulo: string }) {
  return <EstadoErro tamanho="admin" titulo={titulo} descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
}

/* ---------- Hoje ---------- */

export function GestaoHoje() {
  const consulta = useBaseEditorial();
  const base = consulta.dados;
  const hoje = dataCivil();
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Tela Hoje" descricao="Mensagem de acolhimento, áudio do dia e o que aparece ao abrir o aplicativo." acoes={<Previa caminho="/app/hoje" nome="Hoje" />} />
      {consulta.situacao === 'erro' && !base ? (
        <Erro consulta={consulta} titulo="Não foi possível carregar" />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex max-w-4xl flex-col gap-8">
          <EditorMensagens key={base.atualizacoes['mensagens:lista']?.em ?? 'semente'} base={base} aoMudar={consulta.recarregar} />
          <section aria-labelledby="hoje-resumo" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="hoje-resumo" titulo="Também na tela Hoje" />
            <ul className="flex flex-col gap-2 text-admin-corpo">
              <li>
                Áudio do dia (pausa diária): {audiosDoDiaElegiveis(base).length} áudios disponíveis.{' '}
                <Link to="/admin/conteudos/audios-diarios" className={LINK}>
                  Gerenciar áudios diários
                </Link>
              </li>
              <li>
                Evangelho de hoje: {base.evangelhos.some((e) => e.data === hoje) ? 'cadastrado' : 'sem cadastro'}.{' '}
                <Link to={`/admin/evangelho?data=${hoje}`} className={LINK}>
                  Abrir Evangelho de hoje
                </Link>
              </li>
              <li>
                Pergunta do diário:{' '}
                <Link to="/admin/diario/perguntas" className={LINK}>
                  Perguntas e programação
                </Link>
              </li>
              <li>
                Destaques e recomendados:{' '}
                <Link to="/admin/explorar" className={LINK}>
                  Vitrine do Explorar
                </Link>
              </li>
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

function EditorMensagens({ base, aoMudar }: { base: BaseEditorial; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [lista, setLista] = useState(base.mensagens);
  const [salvando, setSalvando] = useState(false);
  const pode = permitido('areas_app', 'editar');
  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarMensagens(operador, lista);
      mostrar({ tom: 'sucesso', mensagem: 'Mensagens salvas. O aplicativo já usa a nova lista.' });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    } finally {
      setSalvando(false);
    }
  };
  return (
    <section aria-labelledby="mensagens" className="flex flex-col gap-3">
      <CabecalhoSecao variante="admin" id="mensagens" titulo="Mensagens de acolhimento" descricao="Uma por dia, em sequência. Frases curtas, sem tom motivacional exagerado." />
      <fieldset className="flex flex-col gap-3" disabled={!pode}>
        <legend className="sr-only">Mensagens de acolhimento</legend>
        {lista.map((m, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <Campo tamanho="admin" rotulo={`Mensagem ${i + 1}`} value={m} onChange={(e) => setLista(lista.map((x, k) => (k === i ? e.target.value : x)))} maxLength={280} className="min-w-0 flex-1 basis-64" />
            <BotoesOrdem indice={i} total={lista.length} rotulo={`mensagem ${i + 1}`} aoMover={(d) => setLista(mover(lista, i, d))} />
            <Botao type="button" tamanho="adminPequeno" variante="terciario" icone={Trash2} disabled={lista.length === 1} onClick={() => setLista(lista.filter((_, k) => k !== i))} aria-label={`Retirar mensagem ${i + 1}`}>
              Retirar
            </Botao>
          </div>
        ))}
      </fieldset>
      {pode && (
        <div className="flex flex-wrap gap-2">
          <Botao tamanho="admin" variante="secundario" icone={Plus} onClick={() => setLista([...lista, ''])}>
            Incluir mensagem
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Salvando">
            Salvar mensagens
          </Botao>
        </div>
      )}
    </section>
  );
}

/* ---------- Áudios diários ---------- */

export function AudiosDiarios() {
  const consulta = useBaseEditorial();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [parametros] = useSearchParams();
  const base = consulta.dados;
  const hoje = dataCivil();
  const dataFoco = parametros.get('data');
  const inicio = dataFoco && ehDataCivil(dataFoco) && dataFoco >= hoje ? dataFoco : hoje;
  const dias = Array.from({ length: 14 }, (_, i) => somarDias(inicio, i));
  const audios = useMemo(() => (base?.conteudos ?? []).filter((c) => c.tipoMidia === 'audio' && c.espacos.includes('audio_do_dia') && c.statusEditorial !== 'arquivado'), [base]);
  const elegiveis = base ? audiosDoDiaElegiveis(base).length : 0;
  const programar = async (data: string, id: string | null) => {
    try {
      await programarAudioDoDia(operador, data, id);
      mostrar({ tom: 'sucesso', mensagem: id ? 'Áudio programado para o dia.' : 'Programação retirada. O motor escolhe o áudio deste dia.' });
      consulta.recarregar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Áudios diários"
        descricao="Áudios que podem ser a pausa diária. Cada pessoa recebe um áudio inédito por dia, sem repetição."
        acoes={
          permitido('conteudos', 'criar') ? (
            <BotaoLink to="/admin/conteudos/novo?tipo=audio&espaco=audio_do_dia" tamanho="admin" icone={Plus}>
              Novo áudio do dia
            </BotaoLink>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' && !base ? (
        <Erro consulta={consulta} titulo="Não foi possível carregar os áudios" />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          {elegiveis < MINIMO_AUDIOS_DO_DIA && (
            <Alerta tom="atencao" titulo={`${elegiveis} ${elegiveis === 1 ? 'áudio disponível' : 'áudios disponíveis'} para o áudio do dia`}>
              Com menos de {MINIMO_AUDIOS_DO_DIA}, a reserva cobre menos de um mês para quem começa hoje. Publique novos áudios marcados para o áudio do dia.
            </Alerta>
          )}
          <section aria-labelledby="lista-audios" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="lista-audios" titulo="Áudios marcados para o áudio do dia" />
            <Tabela<Conteudo, string>
              legenda="Áudios do dia"
              itens={audios}
              chaveItem={(c) => c.id}
              vazio="Nenhum áudio marcado para o áudio do dia."
              colunas={[
                { chave: 'titulo', titulo: 'Título', cabecalhoLinha: true, render: (c) => <Link to={`/admin/conteudos/${c.id}`} className={`${LINK} break-words`}>{c.titulo}</Link> },
                { chave: 'tempo', titulo: 'Quando vale', render: (c) => (c.classificacaoTemporal === 'sazonal' && c.janela ? `${c.janela.nome}, ${formatarDataCivil(c.janela.inicio)} a ${formatarDataCivil(c.janela.fim)}` : c.classificacaoTemporal === 'data_especifica' && c.dataEspecifica ? formatarDataCivil(c.dataEspecifica) : 'Qualquer dia') },
                { chave: 'duracao', titulo: 'Duração', render: (c) => (c.duracaoSegundos ? formatarDuracaoCurta(c.duracaoSegundos) : 'Sem informação') },
                { chave: 'ouvir', titulo: 'Ouvir', render: (c) => (c.arquivoUrl ? <PreviaMidia tipo="audio" url={c.arquivoUrl} conteudoId={c.id} rotulo={`Ouvir ${c.titulo}`} className="w-56" /> : 'Sem arquivo') },
                { chave: 'situacao', titulo: 'Situação', render: (c) => <SeloEditorial item={c} /> },
              ]}
            />
          </section>
          <section aria-labelledby="programacao-audio" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="programacao-audio" titulo="Programação dos próximos dias" descricao="Dia sem programação: o motor escolhe um áudio inédito para cada pessoa. Programar fixa o áudio para quem ainda não o recebeu." />
            <ul className="flex flex-col gap-2">
              {dias.map((d) => {
                const programado = base.calendarioAudio.find((p) => p.data === d);
                const opcoes = audios.filter((c) => estaraNoAr(c, d));
                return (
                  <li key={d} className={`flex flex-wrap items-end gap-3 rounded-medio border p-3 ${d === dataFoco ? 'border-destaque' : 'border-borda'}`}>
                    <p className="basis-40 font-semibold">{dataComDia(d)}</p>
                    {permitido('audios_diarios', 'agendar') ? (
                      <Seletor tamanho="admin" rotulo={`Áudio de ${formatarDataCivil(d)}`} rotuloOculto value={programado?.conteudoId ?? ''} onChange={(e) => void programar(d, e.target.value || null)} opcaoVazia="O motor escolhe" opcoes={opcoes.map((c) => ({ valor: c.id, texto: c.titulo }))} className="min-w-0 flex-1 basis-64" />
                    ) : (
                      <p className="text-admin-corpo">{programado ? (audios.find((c) => c.id === programado.conteudoId)?.titulo ?? 'Conteúdo indisponível') : 'O motor escolhe'}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

/* ---------- Evangelho do dia ---------- */

const evangelhoVazio = (data: string): EvangelhoDoDia => ({ data, tempoLiturgico: null, referencia: null, texto: null, fonte: 'Liturgia diária Canção Nova', traducao: null, reflexao: null, audioConteudoId: null, autorId: null, demonstrativo: provedorDados === 'mock' });

export function Evangelhos() {
  const consulta = useBaseEditorial();
  const permitido = usePermissao();
  const [parametros, setParametros] = useSearchParams();
  const base = consulta.dados;
  const hoje = dataCivil();
  const pedida = parametros.get('data');
  const aberta = pedida && ehDataCivil(pedida) ? pedida : null;
  const inicio = aberta && aberta < hoje ? aberta : hoje;
  const dias = Array.from({ length: 45 }, (_, i) => somarDias(inicio, i));
  const porData = new Map((base?.evangelhos ?? []).map((e) => [e.data, e]));
  const abrir = (d: string | null) => {
    const p = new URLSearchParams(parametros);
    if (d) p.set('data', d);
    else p.delete('data');
    setParametros(p, { replace: true });
  };
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Evangelho do dia" descricao="Cada Evangelho pertence a uma data. Conteúdo atemporal nunca é apresentado como Evangelho do dia." acoes={<Previa caminho="/app/espiritualidade" nome="Minha Espiritualidade" />} />
      <Alerta tom="informacao" titulo="Texto bíblico aguardando fonte autorizada" className="mb-6">
        O texto só deve ser cadastrado com a tradução e os direitos de uso definidos. Até lá, cadastre a referência e a reflexão.
      </Alerta>
      {consulta.situacao === 'erro' && !base ? (
        <Erro consulta={consulta} titulo="Não foi possível carregar" />
      ) : !base ? (
        <Carregando />
      ) : (
        <Tabela<string, string>
          legenda="Evangelho por data"
          itens={dias}
          chaveItem={(d) => d}
          vazio="Nenhuma data."
          colunas={[
            { chave: 'data', titulo: 'Data', cabecalhoLinha: true, render: (d) => dataComDia(d) },
            { chave: 'tempo', titulo: 'Tempo litúrgico', render: (d) => porData.get(d)?.tempoLiturgico ?? '' },
            { chave: 'referencia', titulo: 'Referência', render: (d) => porData.get(d)?.referencia ?? (porData.has(d) ? 'Sem referência' : 'Sem cadastro') },
            { chave: 'texto', titulo: 'Texto', render: (d) => (porData.get(d)?.texto ? 'Cadastrado' : 'Aguardando fonte') },
            { chave: 'reflexao', titulo: 'Reflexão', render: (d) => (porData.get(d)?.reflexao ? 'Sim' : 'Não') },
            {
              chave: 'acao',
              titulo: 'Ação',
              render: (d) =>
                permitido('areas_app', 'editar') ? (
                  <Botao tamanho="adminPequeno" variante="secundario" icone={Pencil} onClick={() => abrir(d)} aria-label={`${porData.has(d) ? 'Editar' : 'Cadastrar'} Evangelho de ${formatarDataCivil(d)}`}>
                    {porData.has(d) ? 'Editar' : 'Cadastrar'}
                  </Botao>
                ) : (
                  'Somente leitura'
                ),
            },
          ]}
        />
      )}
      {aberta && base && permitido('areas_app', 'editar') && <DialogoEvangelho key={aberta} base={base} inicial={porData.get(aberta) ?? evangelhoVazio(aberta)} aoFechar={() => abrir(null)} aoSalvar={consulta.recarregar} />}
    </>
  );
}

function DialogoEvangelho({ base, inicial, aoFechar, aoSalvar }: { base: BaseEditorial; inicial: EvangelhoDoDia; aoFechar: () => void; aoSalvar: () => void }) {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [e, setE] = useState(inicial);
  const [texto, setTexto] = useState(textoDeParagrafos(inicial.texto));
  const [reflexao, setReflexao] = useState(textoDeParagrafos(inicial.reflexao?.texto));
  const [autorReflexao, setAutorReflexao] = useState(inicial.reflexao?.autorId ?? '');
  const [faltas, setFaltas] = useState<Falta[]>([]);
  const [salvando, setSalvando] = useState(false);
  const audios = base.conteudos.filter((c) => c.tipoMidia === 'audio' && c.classificacaoTemporal === 'data_especifica' && c.dataEspecifica === e.data);
  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarEvangelho(operador, { ...e, texto: texto.trim() ? paragrafosDe(texto) : null, reflexao: reflexao.trim() ? { autorId: autorReflexao, texto: paragrafosDe(reflexao) } : null });
      mostrar({ tom: 'sucesso', mensagem: 'Evangelho salvo.' });
      aoSalvar();
      aoFechar();
    } catch (err) {
      setFaltas(err instanceof ErroEditorial && err.faltas.length ? err.faltas : [{ campo: 'geral', texto: mensagemDeErro(err) }]);
    } finally {
      setSalvando(false);
    }
  };
  return (
    <Dialogo
      tamanho="admin"
      aberto
      aoFechar={aoFechar}
      titulo={`Evangelho de ${formatarDataCivil(e.data)}`}
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Salvando">
            Salvar Evangelho
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 tablet:grid-cols-2">
          <Campo tamanho="admin" rotulo="Referência" value={e.referencia ?? ''} onChange={(x) => setE({ ...e, referencia: x.target.value || null })} maxLength={60} obrigatorio ajuda="Exemplo: Mt 5,1-12" />
          <Campo tamanho="admin" rotulo="Tempo litúrgico" value={e.tempoLiturgico ?? ''} onChange={(x) => setE({ ...e, tempoLiturgico: x.target.value || null })} maxLength={60} ajuda="Exemplo: Advento" />
        </div>
        <AreaTexto tamanho="admin" rotulo="Texto bíblico" value={texto} onChange={(x) => setTexto(x.target.value)} rows={5} maxLength={8000} ajuda="Cole o Evangelho da liturgia diária da Canção Nova. Um parágrafo por linha. Mantenha a fonte e a tradução preenchidas." />
        <div className="grid gap-4 tablet:grid-cols-2">
          <Campo tamanho="admin" rotulo="Fonte" value={e.fonte ?? ''} onChange={(x) => setE({ ...e, fonte: x.target.value || null })} maxLength={120} />
          <Campo tamanho="admin" rotulo="Tradução" value={e.traducao ?? ''} onChange={(x) => setE({ ...e, traducao: x.target.value || null })} maxLength={120} />
        </div>
        <Seletor tamanho="admin" rotulo="Assinatura do Evangelho" value={e.autorId ?? ''} onChange={(x) => setE({ ...e, autorId: x.target.value || null })} opcaoVazia="Sem assinatura" opcoes={base.autores.filter((a) => a.ativo !== false || a.id === e.autorId).map((a) => ({ valor: a.id, texto: a.nome }))} ajuda="Autor que assina o Evangelho no app. A fonte aparece como referência." />
        <AreaTexto tamanho="admin" rotulo={new Date(`${e.data}T12:00:00Z`).getUTCDay() === 0 ? 'Homilia dominical' : 'Reflexão'} value={reflexao} onChange={(x) => setReflexao(x.target.value)} rows={4} maxLength={6000} />
        <Seletor tamanho="admin" rotulo="Autor da reflexão ou homilia" value={autorReflexao} onChange={(x) => setAutorReflexao(x.target.value)} opcaoVazia="Escolha o autor" opcoes={base.autores.filter((a) => a.ativo !== false || a.id === autorReflexao).map((a) => ({ valor: a.id, texto: a.nome }))} />
        <Seletor tamanho="admin" rotulo="Áudio do Evangelho" value={e.audioConteudoId ?? ''} onChange={(x) => setE({ ...e, audioConteudoId: x.target.value || null })} opcaoVazia={audios.length ? 'Sem áudio' : 'Nenhum áudio desta data cadastrado'} opcoes={audios.map((c) => ({ valor: c.id, texto: c.titulo }))} ajuda="Só aparecem áudios marcados com esta data específica." />
        <ListaFaltas faltas={faltas} titulo="Confira antes de salvar" />
      </div>
    </Dialogo>
  );
}

/* ---------- Módulos com categorias ---------- */

const AREAS_MODULO: ModuloConteudo[] = ['espiritualidade', 'mente', 'pausa', 'escola'];
const COLECOES: Partial<Record<ModuloConteudo, { titulo: string; lista: string }>> = {
  espiritualidade: { titulo: 'Retiros', lista: '/admin/travessias?tipo=retiro' },
  mente: { titulo: 'Treinamentos', lista: '/admin/series?tipo=treinamento' },
  escola: { titulo: 'Séries, cursos e treinamentos', lista: '/admin/series' },
};

export function AreaModulo() {
  const { area } = useParams();
  const consulta = useBaseEditorial();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const base = consulta.dados;
  if (!AREAS_MODULO.includes(area as ModuloConteudo)) return <EstadoVazio nivelTitulo={1} titulo="Área não encontrada" acao={<BotaoLink to="/admin/conteudos/alimentacao" tamanho="admin">Ver áreas do aplicativo</BotaoLink>} />;
  const modulo = area as ModuloConteudo;
  const def = AREAS_APP[modulo as 'espiritualidade' | 'mente' | 'pausa' | 'escola'];
  const grupo = COLECOES[modulo];
  const categorias = (base?.categorias ?? []).filter((c) => c.modulo === modulo && !c.paiId && !c.arquivada).sort((a, b) => a.ordem - b.ordem);
  const conteudos = base ? filtrarConteudos(base, { modulo }).filter((c) => c.statusEditorial !== 'arquivado') : [];
  const colecoes = (base?.jornadas ?? []).filter((j) => j.modulo === modulo && j.statusEditorial !== 'arquivado');
  const moverCat = async (id: string, d: -1 | 1) => {
    try {
      await moverCategoria(operador, id, d);
      consulta.recarregar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };
  return (
    <>
      <CabecalhoPagina variante="admin" titulo={NOME_MODULO[modulo]} descricao={def.conteudos} acoes={<Previa caminho={def.previa} nome={NOME_MODULO[modulo]} />} />
      {modulo === 'pausa' && <Alerta tom="informacao" titulo="Acolhimento, não atendimento" className="mb-6">Esta área oferece conteúdos de acolhimento. Não é atendimento individual, psicológico ou suporte técnico.</Alerta>}
      {modulo === 'mente' && <Alerta tom="informacao" titulo="Sem diagnóstico" className="mb-6">Conteúdos de cuidado emocional, sem diagnóstico psicológico e sem acesso às respostas das pessoas.</Alerta>}
      {consulta.situacao === 'erro' && !base ? (
        <Erro consulta={consulta} titulo="Não foi possível carregar" />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="cats" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="cats" titulo="Categorias, na ordem do aplicativo" acao={<Link to={`/admin/categorias?modulo=${modulo}`} className={LINK}>Editar categorias</Link>} />
            <ol className="flex flex-col gap-2">
              {categorias.map((c, i) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-medio border border-borda px-3 py-2">
                  <span className="text-admin-corpo">
                    {i + 1}. {c.nome}
                    {!c.ativa && <span className="text-texto-secundario"> (desativada)</span>}
                  </span>
                  {permitido('categorias', 'editar') && <BotoesOrdem indice={i} total={categorias.length} rotulo={c.nome} aoMover={(d) => void moverCat(c.id, d)} />}
                </li>
              ))}
            </ol>
          </section>
          {modulo === 'espiritualidade' && (
            <p className="text-admin-corpo">
              <Link to="/admin/evangelho" className={LINK}>
                Evangelho do dia
              </Link>{' '}
              tem gestão própria, por data.
            </p>
          )}
          <section aria-labelledby="conts" className="flex flex-col gap-3">
            <CabecalhoSecao
              variante="admin"
              id="conts"
              titulo="Conteúdos desta área"
              acao={
                permitido('conteudos', 'criar') ? (
                  <BotaoLink to={`/admin/conteudos/novo?tipo=audio${categorias[0] ? `&categoria=${categorias[0].id}` : ''}`} tamanho="adminPequeno" variante="secundario" icone={Plus}>
                    Novo conteúdo nesta área
                  </BotaoLink>
                ) : undefined
              }
            />
            <Tabela<Conteudo, string>
              legenda={`Conteúdos de ${NOME_MODULO[modulo]}`}
              itens={conteudos}
              chaveItem={(c) => c.id}
              vazio="Nenhum conteúdo nesta área."
              colunas={[
                { chave: 'titulo', titulo: 'Título', cabecalhoLinha: true, render: (c) => <Link to={`/admin/conteudos/${c.id}`} className={`${LINK} break-words`}>{c.titulo || 'Sem título'}</Link> },
                { chave: 'categoria', titulo: 'Categoria', render: (c) => base.categorias.find((k) => k.id === c.categoriaId)?.nome ?? 'Sem categoria' },
                { chave: 'situacao', titulo: 'Situação', render: (c) => <SeloEditorial item={c} /> },
              ]}
            />
          </section>
          {grupo && (
            <section aria-labelledby="cols" className="flex flex-col gap-2">
              <CabecalhoSecao variante="admin" id="cols" titulo={grupo.titulo} acao={<Link to={grupo.lista} className={LINK}>Gerenciar {grupo.titulo.toLowerCase()}</Link>} />
              {colecoes.length === 0 && <p className="text-admin-corpo text-texto-secundario">Nenhuma coleção nesta área.</p>}
              <ul className="flex flex-col gap-1">
                {colecoes.map((j) => (
                  <li key={j.id} className="flex flex-wrap items-center gap-3">
                    <Link to={`/admin/jornadas/${j.id}`} className={LINK}>
                      {j.titulo}
                    </Link>
                    <SeloEditorial item={j} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}

/* ---------- Explorar ---------- */

const chaveRef = (r: ReferenciaItem) => `${r.tipo}:${r.id}`;
const refDeChave = (k: string): ReferenciaItem => {
  const [tipo, ...id] = k.split(':');
  return { tipo: tipo === 'jornada' ? 'jornada' : 'conteudo', id: id.join(':') };
};

export function VitrineExplorarAdmin() {
  const consulta = useBaseEditorial();
  const base = consulta.dados;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Explorar" descricao="Áreas, destaques, recomendados e novidades. Recomendações editoriais valem para todos; as personalizadas por pessoa são calculadas à parte." acoes={<Previa caminho="/app/explorar" nome="Explorar" />} />
      {consulta.situacao === 'erro' && !base ? <Erro consulta={consulta} titulo="Não foi possível carregar a vitrine" /> : !base ? <Carregando /> : <FormularioVitrine key={base.atualizacoes['vitrine:lista']?.em ?? 'semente'} base={base} aoMudar={consulta.recarregar} />}
    </>
  );
}

function FormularioVitrine({ base, aoMudar }: { base: BaseEditorial; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [v, setV] = useState<VitrineExplorar>(() => ({ ...base.vitrine, areas: [...base.vitrine.areas].sort((a, b) => a.ordem - b.ordem) }));
  const [salvando, setSalvando] = useState(false);
  const pode = permitido('areas_app', 'editar');
  const opcoes = [
    ...base.jornadas.filter((j) => j.statusEditorial !== 'arquivado').map((j) => ({ valor: `jornada:${j.id}`, texto: `${j.titulo} (coleção)` })),
    ...base.conteudos.filter((c) => c.statusEditorial !== 'arquivado' && !c.somenteEmColecao).map((c) => ({ valor: `conteudo:${c.id}`, texto: c.titulo })),
  ];
  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarVitrine(operador, v);
      mostrar({ tom: 'sucesso', mensagem: 'Vitrine salva. O Explorar já mostra a nova organização.' });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    } finally {
      setSalvando(false);
    }
  };
  const lista = (k: 'destaques' | 'recomendados' | 'novidades', rotulo: string, ajuda: string) => <EscolhaDeItens rotulo={rotulo} ajuda={ajuda} escolhidos={v[k].map(chaveRef)} opcoes={opcoes} aoMudar={(ids) => setV({ ...v, [k]: ids.map(refDeChave) })} desabilitado={!pode} />;
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <fieldset className="flex flex-col gap-3" disabled={!pode}>
        <legend className="mb-2 text-admin-subtitulo font-semibold">Áreas do Explorar</legend>
        <p className="text-admin-legenda text-texto-secundario">O destino de cada área é fixo. Mude o texto, o ícone, a ordem e se aparece.</p>
        {v.areas.map((a, i) => (
          <div key={a.id} className="flex flex-col gap-3 rounded-medio border border-borda p-3">
            <div className="grid gap-3 tablet:grid-cols-2">
              <Campo tamanho="admin" rotulo={`Título da área ${i + 1}`} value={a.titulo} onChange={(e) => setV({ ...v, areas: v.areas.map((x) => (x.id === a.id ? { ...x, titulo: e.target.value } : x)) })} maxLength={40} obrigatorio />
              <Seletor tamanho="admin" rotulo="Ícone" value={a.icone} onChange={(e) => setV({ ...v, areas: v.areas.map((x) => (x.id === a.id ? { ...x, icone: e.target.value } : x)) })} opcoes={ICONES_APROVADOS.map((x) => ({ valor: x.chave, texto: x.nome }))} />
            </div>
            <AreaTexto tamanho="admin" rotulo="Descrição" value={a.descricao} onChange={(e) => setV({ ...v, areas: v.areas.map((x) => (x.id === a.id ? { ...x, descricao: e.target.value } : x)) })} rows={2} maxLength={120} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CaixaSelecao tamanho="admin" rotulo="Aparece no Explorar" checked={a.ativa} onChange={(e) => setV({ ...v, areas: v.areas.map((x) => (x.id === a.id ? { ...x, ativa: e.target.checked } : x)) })} />
              <BotoesOrdem indice={i} total={v.areas.length} rotulo={a.titulo} aoMover={(d) => setV({ ...v, areas: mover(v.areas, i, d) })} />
            </div>
          </div>
        ))}
      </fieldset>
      {lista('destaques', 'Destaques', 'Aparecem no topo do Explorar.')}
      {lista('recomendados', 'Recomendados pela equipe', 'Iguais para todas as pessoas. Itens não publicados ficam de fora automaticamente.')}
      {lista('novidades', 'Novidades', 'O que acabou de chegar.')}
      {pode && (
        <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Salvando" className="self-start">
          Salvar vitrine
        </Botao>
      )}
    </div>
  );
}
