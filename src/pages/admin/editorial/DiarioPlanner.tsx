/**
 * B25 e B26 · Perguntas do diário, programação, categorias de pergunta, modelos do Planner e
 * categorias de metas (PROMPT 10, seção 12). Só conteúdo editorial: respostas, registros e
 * humor das pessoas nunca aparecem aqui (RN-05).
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { BotoesOrdem, Grupo, HistoricoEditorial, LINK, ListaFaltas, PainelPublicacao, SeloEditorial, mover, useBaseEditorial } from '@/features/editorial/comum';
import { usePermissao } from '@/hooks/usePermissao';
import { excluirItem, modeloEmBranco, novaCategoriaPergunta, perguntaEmBranco, programarPergunta, salvarCategoriaPergunta, salvarCategoriasMeta, salvarModelo, salvarPergunta } from '@/services/editorial';
import type { BaseEditorial, CategoriaPergunta, ModeloPlanner, ModoPergunta, PerguntaDiario, TipoModeloPlanner } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { diaSemanaCurto, somarDias } from '@/utils/datas';
import { ROTULO_STATUS, ehDataCivil, estaraNoAr, faltasDaPergunta, faltasDoModelo, type Falta } from '@/utils/editorial';
import { dataCivil } from '@/utils/formatacao';
import { formatarDataCivil } from '@/utils/periodos';
import { normalizar } from '@/utils/texto';

const MODOS: Array<{ valor: ModoPergunta; texto: string; descricao: string }> = [
  { valor: 'atemporal', texto: 'Qualquer dia', descricao: 'Entra no rodízio, sem repetir para a mesma pessoa.' },
  { valor: 'calendario', texto: 'Só quando programada', descricao: 'Aparece nos dias em que a equipe a programar.' },
  { valor: 'data_especifica', texto: 'Dia específico', descricao: 'Aparece para todos num único dia.' },
  { valor: 'tematica', texto: 'Tema por período', descricao: 'Vale num período, como Advento ou Quaresma.' },
  { valor: 'jornada', texto: 'De uma jornada ou série', descricao: 'Aparece para quem participa dela.' },
];
const ROTULO_MODO = Object.fromEntries(MODOS.map((m) => [m.valor, m.texto])) as Record<ModoPergunta, string>;

export const ROTULO_MODELO: Record<TipoModeloPlanner, string> = { semana: 'Semana', mes: 'Mês', reflexao: 'Reflexão', checklist: 'Lista de verificação', metas: 'Metas', habitos: 'Hábitos' };
const TIPOS_MODELO = Object.keys(ROTULO_MODELO) as TipoModeloPlanner[];

const dataComDia = (d: string) => `${diaSemanaCurto(d)}, ${formatarDataCivil(d)}`;

function useFiltros() {
  const [parametros, setParametros] = useSearchParams();
  const definir = (k: string, v: string) => {
    const p = new URLSearchParams(parametros);
    if (v) p.set(k, v);
    else p.delete(k);
    setParametros(p, { replace: true });
  };
  return { parametros, definir };
}

/* ---------- Perguntas ---------- */

export function PerguntasDiario() {
  const consulta = useBaseEditorial();
  const permitido = usePermissao();
  const { parametros, definir } = useFiltros();
  const base = consulta.dados;
  const status = parametros.get('status') ?? '';
  const categoria = parametros.get('categoria') ?? '';
  const modo = parametros.get('modo') ?? '';
  const termo = parametros.get('q') ?? '';
  const lista = useMemo(
    () => (base?.perguntas ?? []).filter((p) => (!status || p.statusEditorial === status) && (!categoria || p.categoriaId === categoria) && (!modo || p.modo === modo) && (!termo || normalizar(`${p.titulo ?? ''} ${p.texto}`).includes(normalizar(termo)))),
    [base, status, categoria, modo, termo],
  );
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Perguntas do diário"
        descricao="Uma pergunta por dia para cada pessoa. As respostas ficam só com ela e nunca aparecem aqui."
        acoes={
          permitido('perguntas_diario', 'criar') ? (
            <BotaoLink to="/admin/diario/perguntas/nova" tamanho="admin" icone={Plus}>
              Nova pergunta
            </BotaoLink>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' && !base ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as perguntas" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="lista-perguntas" className="flex flex-col gap-4">
            <h2 id="lista-perguntas" className="sr-only">
              Lista de perguntas
            </h2>
            <div className="grid gap-3 tablet:grid-cols-2 desktop:grid-cols-4">
              <CampoBusca tamanho="admin" rotulo="Buscar pelo texto" valorInicial={termo} aoBuscar={(t) => definir('q', t)} />
              <Seletor tamanho="admin" rotulo="Situação" value={status} onChange={(e) => definir('status', e.target.value)} opcaoVazia="Todas" opcoes={Object.entries(ROTULO_STATUS).map(([valor, texto]) => ({ valor, texto }))} />
              <Seletor tamanho="admin" rotulo="Categoria" value={categoria} onChange={(e) => definir('categoria', e.target.value)} opcaoVazia="Todas" opcoes={base.categoriasPergunta.map((c) => ({ valor: c.id, texto: c.nome }))} />
              <Seletor tamanho="admin" rotulo="Quando aparece" value={modo} onChange={(e) => definir('modo', e.target.value)} opcaoVazia="Todos" opcoes={MODOS.map((m) => ({ valor: m.valor, texto: m.texto }))} />
            </div>
            <p className="text-admin-corpo" role="status">
              {lista.length} {lista.length === 1 ? 'pergunta' : 'perguntas'}
            </p>
            <Tabela<PerguntaDiario, string>
              legenda="Perguntas do diário"
              itens={lista}
              chaveItem={(p) => p.id}
              vazio="Nenhuma pergunta com esses filtros."
              colunas={[
                { chave: 'texto', titulo: 'Pergunta', cabecalhoLinha: true, render: (p) => <Link to={`/admin/diario/perguntas/${p.id}`} className={`${LINK} break-words`}>{p.texto || 'Sem texto'}</Link> },
                { chave: 'categoria', titulo: 'Categoria', render: (p) => base.categoriasPergunta.find((c) => c.id === p.categoriaId)?.nome ?? 'Sem categoria' },
                { chave: 'modo', titulo: 'Quando aparece', render: (p) => (p.modo === 'data_especifica' && p.dataReferencia ? `${ROTULO_MODO[p.modo]}: ${formatarDataCivil(p.dataReferencia)}` : p.modo === 'tematica' && p.janela ? `${p.janela.nome}` : ROTULO_MODO[p.modo]) },
                { chave: 'situacao', titulo: 'Situação', render: (p) => <SeloEditorial item={p} /> },
              ]}
            />
          </section>
          <ProgramacaoPerguntas base={base} dataFoco={parametros.get('programar')} aoMudar={consulta.recarregar} />
          <CategoriasPergunta key={Object.keys(base.atualizacoes).filter((k) => k.startsWith('categoria_pergunta:')).join()} base={base} aoMudar={consulta.recarregar} />
        </div>
      )}
    </>
  );
}

function ProgramacaoPerguntas({ base, dataFoco, aoMudar }: { base: BaseEditorial; dataFoco: string | null; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const hoje = dataCivil();
  const inicio = dataFoco && ehDataCivil(dataFoco) && dataFoco >= hoje ? dataFoco : hoje;
  const dias = Array.from({ length: 14 }, (_, i) => somarDias(inicio, i));
  const pode = permitido('perguntas_diario', 'agendar');
  const programar = async (data: string, id: string | null) => {
    try {
      await programarPergunta(operador, data, id);
      mostrar({ tom: 'sucesso', mensagem: id ? 'Pergunta programada.' : 'Programação retirada. O dia segue as regras automáticas.' });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };
  return (
    <section aria-labelledby="programacao-perguntas" className="flex flex-col gap-3">
      <CabecalhoSecao
        variante="admin"
        id="programacao-perguntas"
        titulo="Programação dos próximos dias"
        descricao="Pergunta de dia específico vem primeiro. Depois a programada aqui, a da jornada, a do tema e, por fim, uma de qualquer dia que a pessoa ainda não recebeu."
      />
      <ul className="flex flex-col gap-2">
        {dias.map((d) => {
          const programada = base.programacaoPerguntas.find((p) => p.data === d);
          const doDia = base.perguntas.find((p) => p.modo === 'data_especifica' && p.dataReferencia === d && estaraNoAr(p, d));
          const opcoes = base.perguntas.filter((p) => p.modo !== 'data_especifica' && p.modo !== 'jornada' && estaraNoAr(p, d));
          return (
            <li key={d} className={`flex flex-wrap items-end gap-3 rounded-medio border p-3 ${d === dataFoco ? 'border-destaque' : 'border-borda'}`}>
              <p className="basis-40 font-semibold">{dataComDia(d)}</p>
              {doDia ? (
                <p className="text-admin-corpo">
                  Pergunta do dia específico:{' '}
                  <Link to={`/admin/diario/perguntas/${doDia.id}`} className={LINK}>
                    {doDia.texto}
                  </Link>
                </p>
              ) : pode ? (
                <Seletor tamanho="admin" rotulo={`Pergunta de ${formatarDataCivil(d)}`} rotuloOculto value={programada?.perguntaId ?? ''} onChange={(e) => void programar(d, e.target.value || null)} opcaoVazia="Regras automáticas" opcoes={opcoes.map((p) => ({ valor: p.id, texto: p.texto }))} className="min-w-0 flex-1 basis-64" />
              ) : (
                <p className="text-admin-corpo">{programada ? (base.perguntas.find((p) => p.id === programada.perguntaId)?.texto ?? 'Pergunta indisponível') : 'Regras automáticas'}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CategoriasPergunta({ base, aoMudar }: { base: BaseEditorial; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [nomes, setNomes] = useState<Record<string, string>>(() => Object.fromEntries(base.categoriasPergunta.map((c) => [c.id, c.nome])));
  const [nova, setNova] = useState('');
  const pode = permitido('perguntas_diario', 'editar');
  const salvar = async (c: CategoriaPergunta) => {
    try {
      await salvarCategoriaPergunta(operador, c);
      mostrar({ tom: 'sucesso', mensagem: 'Categoria salva.' });
      setNova('');
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };
  return (
    <section aria-labelledby="categorias-pergunta" className="flex max-w-3xl flex-col gap-3">
      <CabecalhoSecao variante="admin" id="categorias-pergunta" titulo="Categorias de pergunta" />
      <ul className="flex flex-col gap-2">
        {base.categoriasPergunta.map((c) => {
          const usos = base.perguntas.filter((p) => p.categoriaId === c.id).length;
          return (
            <li key={c.id} className="flex flex-wrap items-end gap-2">
              <Campo tamanho="admin" rotulo={`Categoria (${usos} ${usos === 1 ? 'pergunta' : 'perguntas'})`} value={nomes[c.id] ?? ''} onChange={(e) => setNomes({ ...nomes, [c.id]: e.target.value })} maxLength={60} disabled={!pode} className="min-w-0 flex-1 basis-64" />
              {pode && nomes[c.id] !== c.nome && (
                <Botao tamanho="adminPequeno" variante="secundario" onClick={() => void salvar({ id: c.id, nome: nomes[c.id] ?? '' })}>
                  Salvar nome
                </Botao>
              )}
            </li>
          );
        })}
      </ul>
      {pode && (
        <div className="flex flex-wrap items-end gap-2">
          <Campo tamanho="admin" rotulo="Nova categoria" value={nova} onChange={(e) => setNova(e.target.value)} maxLength={60} className="min-w-0 flex-1 basis-64" />
          <Botao tamanho="admin" variante="secundario" icone={Plus} onClick={() => void salvar(novaCategoriaPergunta(nova))}>
            Criar categoria
          </Botao>
        </div>
      )}
    </section>
  );
}

export function EditorPergunta() {
  const { id } = useParams();
  const consulta = useBaseEditorial(id);
  const base = consulta.dados;
  if (consulta.situacao === 'erro' && !base) return <EstadoErro tamanho="admin" titulo="Não foi possível abrir" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!base) return <Carregando />;
  const existente = id ? base.perguntas.find((p) => p.id === id) : undefined;
  if (id && !existente) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Pergunta não encontrada" acao={<BotaoLink to="/admin/diario/perguntas" tamanho="admin">Ver perguntas</BotaoLink>} />;
  const inicial = existente ?? perguntaEmBranco();
  return <FormularioPergunta key={`${inicial.id}-${base.atualizacoes[`pergunta:${inicial.id}`]?.em ?? ''}`} base={base} inicial={inicial} novo={!existente} aoMudar={consulta.recarregar} />;
}

function FormularioPergunta({ base, inicial, novo, aoMudar }: { base: BaseEditorial; inicial: PerguntaDiario; novo: boolean; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const [p, setP] = useState(inicial);
  const [faltasVistas, setFaltasVistas] = useState<Falta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const mudar = (m: Partial<PerguntaDiario>) => setP((x) => ({ ...x, ...m }));
  const alterado = JSON.stringify(p) !== JSON.stringify(inicial);
  const podeEditar = (novo ? permitido('perguntas_diario', 'criar') : permitido('perguntas_diario', 'editar')) && inicial.statusEditorial !== 'arquivado';
  const erroDe = (campo: string) => (faltasVistas ?? []).find((f) => f.campo === campo)?.texto;
  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const r = await salvarPergunta(operador, p);
      setFaltasVistas(r.faltas);
      mostrar({ tom: 'sucesso', mensagem: r.faltas.length ? 'Salvo como incompleto. Veja o que falta para publicar.' : 'Salvo.' });
      if (novo) void navegar(`/admin/diario/perguntas/${r.pergunta.id}`, { replace: true });
      else aoMudar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e && typeof e === 'object' && 'faltas' in e) setFaltasVistas((e as { faltas: Falta[] }).faltas);
    } finally {
      setSalvando(false);
    }
  };
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={novo ? 'Nova pergunta do diário' : 'Pergunta do diário'}
        descricao="Editar a pergunta não muda respostas já dadas: cada resposta guarda o texto que a pessoa viu."
        antes={
          <BotaoLink to="/admin/diario/perguntas" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Perguntas do diário
          </BotaoLink>
        }
      />
      <div className="flex max-w-4xl flex-col gap-6">
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            void salvar();
          }}
        >
          <Grupo titulo="Pergunta" desabilitado={!podeEditar}>
            <AreaTexto tamanho="admin" rotulo="Pergunta" value={p.texto} onChange={(e) => mudar({ texto: e.target.value })} rows={2} maxLength={280} erro={erroDe('texto')} obrigatorio ajuda="Uma frase direta, que a pessoa responda com calma." />
            <Campo tamanho="admin" rotulo="Título (opcional)" value={p.titulo ?? ''} onChange={(e) => mudar({ titulo: e.target.value || null })} maxLength={80} />
            <AreaTexto tamanho="admin" rotulo="Orientação (opcional)" value={p.descricao ?? ''} onChange={(e) => mudar({ descricao: e.target.value || null })} rows={2} maxLength={400} />
            <div className="grid gap-4 tablet:grid-cols-2">
              <Seletor tamanho="admin" rotulo="Categoria" value={p.categoriaId} onChange={(e) => mudar({ categoriaId: e.target.value })} opcaoVazia="Escolha a categoria" opcoes={base.categoriasPergunta.map((c) => ({ valor: c.id, texto: c.nome }))} erro={erroDe('categoriaId')} obrigatorio />
              <Seletor tamanho="admin" rotulo="Autor (opcional)" value={p.autorId ?? ''} onChange={(e) => mudar({ autorId: e.target.value || null })} opcaoVazia="Sem crédito" opcoes={base.autores.filter((a) => a.ativo !== false || a.id === p.autorId).map((a) => ({ valor: a.id, texto: a.nome }))} />
            </div>
          </Grupo>
          <Grupo titulo="Quando aparece" desabilitado={!podeEditar}>
            <GrupoOpcoes tamanho="admin" legenda="Regra" nome="modo" valor={p.modo} aoMudar={(v) => mudar({ modo: v as ModoPergunta })} opcoes={MODOS} />
            {p.modo === 'data_especifica' && <Campo tamanho="admin" type="date" rotulo="Dia da pergunta" value={p.dataReferencia ?? ''} onChange={(e) => mudar({ dataReferencia: e.target.value || null })} erro={erroDe('dataReferencia')} obrigatorio />}
            {p.modo === 'tematica' && (
              <div className="grid gap-4 tablet:grid-cols-3">
                <Campo tamanho="admin" rotulo="Nome do tema" value={p.janela?.nome ?? ''} onChange={(e) => mudar({ janela: { inicio: p.janela?.inicio ?? '', fim: p.janela?.fim ?? '', nome: e.target.value } })} erro={erroDe('janela')} obrigatorio />
                <Campo tamanho="admin" type="date" rotulo="Início" value={p.janela?.inicio ?? ''} onChange={(e) => mudar({ janela: { nome: p.janela?.nome ?? '', fim: p.janela?.fim ?? '', inicio: e.target.value } })} obrigatorio />
                <Campo tamanho="admin" type="date" rotulo="Fim" value={p.janela?.fim ?? ''} onChange={(e) => mudar({ janela: { nome: p.janela?.nome ?? '', inicio: p.janela?.inicio ?? '', fim: e.target.value } })} obrigatorio />
              </div>
            )}
            {p.modo === 'jornada' && <Seletor tamanho="admin" rotulo="Jornada ou série" value={p.jornadaId ?? ''} onChange={(e) => mudar({ jornadaId: e.target.value || null })} opcaoVazia="Escolha" opcoes={base.jornadas.filter((j) => j.statusEditorial !== 'arquivado').map((j) => ({ valor: j.id, texto: j.titulo }))} erro={erroDe('jornadaId')} obrigatorio />}
            {p.modo === 'calendario' && <p className="text-admin-legenda text-texto-secundario">Depois de publicar, programe os dias na lista de perguntas.</p>}
          </Grupo>
          {faltasVistas && faltasVistas.length > 0 && <ListaFaltas faltas={faltasVistas} titulo="Para publicar, ainda falta" />}
          {erro && (
            <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
              {erro}
            </Alerta>
          )}
          {podeEditar && (
            <div className="flex flex-wrap gap-3">
              <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando">
                {novo ? 'Salvar rascunho' : 'Salvar alterações'}
              </Botao>
              {!novo && permitido('perguntas_diario', 'excluir') && ['rascunho', 'incompleto'].includes(inicial.statusEditorial) && (
                <Botao type="button" tamanho="admin" variante="terciario" icone={Trash2} onClick={() => setExcluindo(true)}>
                  Excluir rascunho
                </Botao>
              )}
            </div>
          )}
        </form>
        {!novo && (
          <>
            <PainelPublicacao tipo="pergunta" id={inicial.id} item={inicial} faltas={faltasDaPergunta(inicial, base)} previa="/app/diario" aoMudar={aoMudar} alterado={alterado} />
            <HistoricoEditorial tipo="pergunta" id={inicial.id} versao={base.atualizacoes[`pergunta:${inicial.id}`]?.em} />
          </>
        )}
      </div>
      <DialogoConfirmacao
        tamanho="admin"
        aberto={excluindo}
        aoFechar={() => setExcluindo(false)}
        aoConfirmar={() =>
          void excluirItem(operador, 'pergunta', inicial.id)
            .then(() => void navegar('/admin/diario/perguntas', { replace: true }))
            .catch((e: unknown) => {
              mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
              setExcluindo(false);
            })
        }
        titulo="Excluir este rascunho?"
        mensagem="Ele nunca foi publicado e não poderá ser recuperado."
        textoConfirmar="Excluir rascunho"
        textoCancelar="Manter rascunho"
        critico
      />
    </>
  );
}

/* ---------- Modelos do Planner ---------- */

export function ModelosPlanner() {
  const consulta = useBaseEditorial();
  const permitido = usePermissao();
  const { parametros, definir } = useFiltros();
  const base = consulta.dados;
  const tipo = parametros.get('tipo') ?? '';
  const status = parametros.get('status') ?? '';
  const lista = (base?.modelos ?? []).filter((m) => (!tipo || m.tipo === tipo) && (!status || m.statusEditorial === status));
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Modelos do Planner"
        descricao="Sugestões que a pessoa pode usar. Usar um modelo cria uma cópia pessoal: mudanças aqui não alteram cópias já feitas."
        acoes={
          permitido('modelos_planner', 'criar') ? (
            <BotaoLink to="/admin/planner/modelos/novo" tamanho="admin" icone={Plus}>
              Novo modelo
            </BotaoLink>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' && !base ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os modelos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="lista-modelos" className="flex flex-col gap-4">
            <h2 id="lista-modelos" className="sr-only">
              Lista de modelos
            </h2>
            <div className="grid gap-3 tablet:grid-cols-2">
              <Seletor tamanho="admin" rotulo="Tipo" value={tipo} onChange={(e) => definir('tipo', e.target.value)} opcaoVazia="Todos" opcoes={TIPOS_MODELO.map((t) => ({ valor: t, texto: ROTULO_MODELO[t] }))} />
              <Seletor tamanho="admin" rotulo="Situação" value={status} onChange={(e) => definir('status', e.target.value)} opcaoVazia="Todas" opcoes={Object.entries(ROTULO_STATUS).map(([valor, texto]) => ({ valor, texto }))} />
            </div>
            <Tabela<ModeloPlanner, string>
              legenda="Modelos do Planner"
              itens={lista}
              chaveItem={(m) => m.id}
              vazio="Nenhum modelo com esses filtros."
              colunas={[
                { chave: 'titulo', titulo: 'Modelo', cabecalhoLinha: true, render: (m) => <Link to={`/admin/planner/modelos/${m.id}`} className={`${LINK} break-words`}>{m.titulo || 'Sem título'}</Link> },
                { chave: 'tipo', titulo: 'Tipo', render: (m) => ROTULO_MODELO[m.tipo] },
                { chave: 'itens', titulo: 'Itens', render: (m) => m.itens.length, alinhamento: 'direita' },
                { chave: 'versao', titulo: 'Versão', render: (m) => m.versao, alinhamento: 'direita' },
                { chave: 'situacao', titulo: 'Situação', render: (m) => <SeloEditorial item={m} /> },
              ]}
            />
          </section>
          <CategoriasMeta key={base.atualizacoes['categorias_meta:lista']?.em ?? 'semente'} base={base} aoMudar={consulta.recarregar} />
        </div>
      )}
    </>
  );
}

function CategoriasMeta({ base, aoMudar }: { base: BaseEditorial; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [lista, setLista] = useState(base.categoriasMeta);
  const [salvando, setSalvando] = useState(false);
  const pode = permitido('modelos_planner', 'editar');
  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarCategoriasMeta(operador, lista);
      mostrar({ tom: 'sucesso', mensagem: 'Categorias de metas salvas.' });
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    } finally {
      setSalvando(false);
    }
  };
  return (
    <section aria-labelledby="categorias-meta" className="flex max-w-3xl flex-col gap-3">
      <CabecalhoSecao variante="admin" id="categorias-meta" titulo="Categorias de metas" descricao="Opções que a pessoa vê ao criar uma meta. Metas já criadas mantêm a categoria escolhida." />
      <fieldset className="flex flex-col gap-2" disabled={!pode}>
        <legend className="sr-only">Categorias de metas</legend>
        {lista.map((c, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <Campo tamanho="admin" rotulo={`Categoria ${i + 1}`} value={c} onChange={(e) => setLista(lista.map((x, k) => (k === i ? e.target.value : x)))} maxLength={60} className="min-w-0 flex-1 basis-64" />
            <BotoesOrdem indice={i} total={lista.length} rotulo={c || `categoria ${i + 1}`} aoMover={(d) => setLista(mover(lista, i, d))} />
            <Botao type="button" tamanho="adminPequeno" variante="terciario" icone={Trash2} disabled={lista.length === 1} onClick={() => setLista(lista.filter((_, k) => k !== i))} aria-label={`Retirar categoria ${c || i + 1}`}>
              Retirar
            </Botao>
          </div>
        ))}
      </fieldset>
      {pode && (
        <div className="flex flex-wrap gap-2">
          <Botao tamanho="admin" variante="secundario" icone={Plus} onClick={() => setLista([...lista, ''])}>
            Incluir categoria
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Salvando">
            Salvar categorias
          </Botao>
        </div>
      )}
    </section>
  );
}

export function EditorModelo() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const consulta = useBaseEditorial(id);
  const base = consulta.dados;
  if (consulta.situacao === 'erro' && !base) return <EstadoErro tamanho="admin" titulo="Não foi possível abrir" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!base) return <Carregando />;
  const existente = id ? base.modelos.find((m) => m.id === id) : undefined;
  if (id && !existente) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Modelo não encontrado" acao={<BotaoLink to="/admin/planner/modelos" tamanho="admin">Ver modelos</BotaoLink>} />;
  const tipo = (TIPOS_MODELO as string[]).includes(parametros.get('tipo') ?? '') ? (parametros.get('tipo') as TipoModeloPlanner) : 'checklist';
  const inicial = existente ?? modeloEmBranco(tipo);
  return <FormularioModelo key={`${inicial.id}-${base.atualizacoes[`modelo:${inicial.id}`]?.em ?? ''}`} base={base} inicial={inicial} novo={!existente} aoMudar={consulta.recarregar} />;
}

function FormularioModelo({ base, inicial, novo, aoMudar }: { base: BaseEditorial; inicial: ModeloPlanner; novo: boolean; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const [m, setM] = useState(inicial);
  const [itens, setItens] = useState(inicial.itens.join('\n'));
  const [faltasVistas, setFaltasVistas] = useState<Falta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const atual: ModeloPlanner = { ...m, itens: itens.split('\n') };
  const alterado = JSON.stringify({ ...atual, itens: atual.itens.map((i) => i.trim()).filter(Boolean) }) !== JSON.stringify(inicial);
  const podeEditar = (novo ? permitido('modelos_planner', 'criar') : permitido('modelos_planner', 'editar')) && inicial.statusEditorial !== 'arquivado';
  const erroDe = (campo: string) => (faltasVistas ?? []).find((f) => f.campo === campo)?.texto;
  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const r = await salvarModelo(operador, atual);
      setFaltasVistas(r.faltas);
      mostrar({ tom: 'sucesso', mensagem: r.faltas.length ? 'Salvo como incompleto. Veja o que falta para publicar.' : 'Salvo.' });
      if (novo) void navegar(`/admin/planner/modelos/${r.modelo.id}`, { replace: true });
      else aoMudar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e && typeof e === 'object' && 'faltas' in e) setFaltasVistas((e as { faltas: Falta[] }).faltas);
    } finally {
      setSalvando(false);
    }
  };
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={novo ? 'Novo modelo do Planner' : inicial.titulo || 'Modelo sem título'}
        descricao={novo ? 'Salve como rascunho a qualquer momento.' : `Versão ${inicial.versao}. Mudar o título ou os itens cria uma nova versão; cópias pessoais já feitas não mudam.`}
        antes={
          <BotaoLink to="/admin/planner/modelos" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Modelos do Planner
          </BotaoLink>
        }
      />
      <div className="flex max-w-4xl flex-col gap-6">
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            void salvar();
          }}
        >
          <Grupo titulo="Modelo" desabilitado={!podeEditar}>
            <Seletor tamanho="admin" rotulo="Tipo" value={m.tipo} onChange={(e) => setM({ ...m, tipo: e.target.value as TipoModeloPlanner })} opcoes={TIPOS_MODELO.map((t) => ({ valor: t, texto: ROTULO_MODELO[t] }))} disabled={!novo} />
            <Campo tamanho="admin" rotulo="Título" value={m.titulo} onChange={(e) => setM({ ...m, titulo: e.target.value })} maxLength={80} erro={erroDe('titulo')} obrigatorio />
            <AreaTexto tamanho="admin" rotulo="Descrição" value={m.descricao} onChange={(e) => setM({ ...m, descricao: e.target.value })} rows={2} maxLength={300} erro={erroDe('descricao')} obrigatorio />
            <AreaTexto tamanho="admin" rotulo="Itens" value={itens} onChange={(e) => setItens(e.target.value)} rows={6} maxLength={3000} erro={erroDe('itens')} obrigatorio ajuda="Um item por linha." />
            {m.tipo === 'metas' && <Seletor tamanho="admin" rotulo="Categoria de meta sugerida" value={m.categoriaMeta ?? ''} onChange={(e) => setM({ ...m, categoriaMeta: e.target.value || null })} opcaoVazia="Nenhuma" opcoes={base.categoriasMeta.map((c) => ({ valor: c, texto: c }))} />}
          </Grupo>
          {faltasVistas && faltasVistas.length > 0 && <ListaFaltas faltas={faltasVistas} titulo="Para publicar, ainda falta" />}
          {erro && (
            <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
              {erro}
            </Alerta>
          )}
          {podeEditar && (
            <div className="flex flex-wrap gap-3">
              <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando">
                {novo ? 'Salvar rascunho' : 'Salvar alterações'}
              </Botao>
              {!novo && permitido('modelos_planner', 'excluir') && ['rascunho', 'incompleto'].includes(inicial.statusEditorial) && (
                <Botao type="button" tamanho="admin" variante="terciario" icone={Trash2} onClick={() => setExcluindo(true)}>
                  Excluir rascunho
                </Botao>
              )}
            </div>
          )}
        </form>
        {!novo && (
          <>
            <PainelPublicacao tipo="modelo" id={inicial.id} item={inicial} faltas={faltasDoModelo(inicial)} previa="/app/planner/modelos" aoMudar={aoMudar} alterado={alterado} />
            <HistoricoEditorial tipo="modelo" id={inicial.id} versao={base.atualizacoes[`modelo:${inicial.id}`]?.em} />
          </>
        )}
      </div>
      <DialogoConfirmacao
        tamanho="admin"
        aberto={excluindo}
        aoFechar={() => setExcluindo(false)}
        aoConfirmar={() =>
          void excluirItem(operador, 'modelo', inicial.id)
            .then(() => void navegar('/admin/planner/modelos', { replace: true }))
            .catch((e: unknown) => {
              mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
              setExcluindo(false);
            })
        }
        titulo="Excluir este rascunho?"
        mensagem="Ele nunca foi publicado e não poderá ser recuperado."
        textoConfirmar="Excluir rascunho"
        textoCancelar="Manter rascunho"
        critico
      />
    </>
  );
}
