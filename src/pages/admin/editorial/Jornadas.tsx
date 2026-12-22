/**
 * B19, B21, B23 e B20 · Séries, cursos e treinamentos; Travessias e retiros (PROMPT 10,
 * seções 10 e 11). Uma só estrutura (DT-044): módulos, etapas ou aulas, regras de liberação,
 * período e materiais. Reorganização por botões, sem arrastar.
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Abas } from '@/components/ui/Abas';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao, GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { rotaDaJornada } from '@/features/conteudos/jornadas';
import { BotoesOrdem, EscolhaDeItens, Grupo, HistoricoEditorial, LINK, ListaFaltas, PainelPublicacao, SeloEditorial, mover, useBaseEditorial } from '@/features/editorial/comum';
import { usePermissao } from '@/hooks/usePermissao';
import { excluirItem, podeExcluirPublicado, jornadaEmBranco, novaEtapa, novoModulo, reordenarJornadas, salvarJornada } from '@/services/editorial';
import type { BaseEditorial, EtapaJornada, Jornada, ModoLiberacao, TipoJornada } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { faltasDaJornada, nomeEtapa, opcoesDeCategoria, paragrafosDe, ROTULO_STATUS, termosDe, textoDeParagrafos, type Falta } from '@/utils/editorial';
import { visivelAoAssinante } from '@/utils/publicacao';
import { normalizar } from '@/utils/texto';

export const ROTULO_JORNADA: Record<TipoJornada, string> = { serie: 'Série', curso: 'Curso', treinamento: 'Treinamento', travessia: 'Travessia', retiro: 'Retiro' };
const GRUPOS = {
  escola: { titulo: 'Séries e aulas', descricao: 'Cursos, séries e treinamentos da Escola da Vida e de Bem estar, com módulos e aulas.', tipos: ['serie', 'curso', 'treinamento'] as TipoJornada[] },
  travessias: { titulo: 'Travessias e retiros', descricao: 'Jornadas em etapas, individuais ou coletivas, incluindo retiros e o Retiro Quaresmal.', tipos: ['travessia', 'retiro'] as TipoJornada[] },
};
const MODOS: Array<{ valor: ModoLiberacao; texto: string; descricao: string }> = [
  { valor: 'imediata', texto: 'Tudo liberado', descricao: 'A pessoa escolhe a ordem.' },
  { valor: 'sequencial', texto: 'Em sequência', descricao: 'Cada etapa abre depois de concluir a anterior.' },
  { valor: 'diaria', texto: 'Uma por dia', descricao: 'Conta a partir do dia em que a pessoa começou.' },
  { valor: 'datas', texto: 'Por datas', descricao: 'Cada etapa abre numa data definida.' },
  { valor: 'calendario_coletivo', texto: 'Calendário coletivo', descricao: 'Todos começam juntos, a partir de uma data.' },
];

export function ListaJornadas({ grupo }: { grupo: 'escola' | 'travessias' }) {
  const consulta = useBaseEditorial();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [parametros, setParametros] = useSearchParams();
  const def = GRUPOS[grupo];
  const base = consulta.dados;
  const tipo = parametros.get('tipo') ?? '';
  const status = parametros.get('status') ?? '';
  const disponivel = parametros.get('disponivel') === '1';
  const termo = parametros.get('q') ?? '';
  const todas = useMemo(() => (base?.jornadas ?? []).filter((j) => def.tipos.includes(j.tipo)).sort((a, b) => a.ordem - b.ordem), [base, def]);
  const lista = todas.filter((j) => (!tipo || j.tipo === tipo) && (!status || j.statusEditorial === status) && (!disponivel || visivelAoAssinante(j)) && (!termo || normalizar(`${j.titulo} ${j.descricao}`).includes(normalizar(termo))));
  const semFiltro = !tipo && !status && !disponivel && !termo;
  const aulas = lista.reduce((n, j) => n + j.etapas.length, 0);
  const definir = (k: string, v: string) => {
    const p = new URLSearchParams(parametros);
    if (v) p.set(k, v);
    else p.delete(k);
    setParametros(p, { replace: true });
  };
  const reordenar = async (i: number, d: -1 | 1) => {
    try {
      await reordenarJornadas(operador, mover(todas, i, d).map((j) => j.id));
      consulta.recarregar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={def.titulo}
        descricao={def.descricao}
        acoes={
          permitido('jornadas', 'criar') ? (
            <span className="flex flex-wrap gap-2">
              {def.tipos.map((t) => (
                <BotaoLink key={t} to={`/admin/jornadas/nova?tipo=${t}`} tamanho="admin" variante={t === def.tipos[0] ? 'primario' : 'secundario'} icone={Plus}>
                  {`Nov${t === 'serie' || t === 'travessia' ? 'a' : 'o'} ${ROTULO_JORNADA[t].toLowerCase()}`}
                </BotaoLink>
              ))}
            </span>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 tablet:grid-cols-3">
            <CampoBusca tamanho="admin" rotulo="Buscar pelo nome" valorInicial={termo} aoBuscar={(t) => definir('q', t)} />
            <Seletor tamanho="admin" rotulo="Tipo" value={tipo} onChange={(e) => definir('tipo', e.target.value)} opcaoVazia="Todos" opcoes={def.tipos.map((t) => ({ valor: t, texto: ROTULO_JORNADA[t] }))} />
            <Seletor tamanho="admin" rotulo="Situação" value={status} onChange={(e) => definir('status', e.target.value)} opcaoVazia="Todas" opcoes={Object.entries(ROTULO_STATUS).map(([valor, texto]) => ({ valor, texto }))} />
          </div>
          <CaixaSelecao tamanho="admin" rotulo="Só o que o assinante vê agora" checked={disponivel} onChange={(e) => definir('disponivel', e.target.checked ? '1' : '')} />
          <p className="text-admin-corpo" role="status">
            {lista.length} {lista.length === 1 ? 'coleção' : 'coleções'}, {aulas} {grupo === 'escola' ? (aulas === 1 ? 'aula' : 'aulas') : aulas === 1 ? 'etapa' : 'etapas'}
          </p>
          {!semFiltro && <p className="text-admin-legenda text-texto-secundario">Para mudar a ordem de apresentação, limpe os filtros.</p>}
          <Tabela<Jornada, string>
            legenda={def.titulo}
            itens={lista}
            chaveItem={(j) => j.id}
            vazio="Nenhuma coleção com esses filtros."
            colunas={[
              { chave: 'titulo', titulo: 'Nome', cabecalhoLinha: true, render: (j) => <Link to={`/admin/jornadas/${j.id}`} className={`${LINK} break-words`}>{j.titulo || 'Sem nome'}</Link> },
              { chave: 'tipo', titulo: 'Tipo', render: (j) => ROTULO_JORNADA[j.tipo] },
              { chave: 'etapas', titulo: grupo === 'escola' ? 'Aulas' : 'Etapas', render: (j) => j.etapas.length, alinhamento: 'direita' },
              { chave: 'liberacao', titulo: 'Liberação', render: (j) => MODOS.find((m) => m.valor === j.liberacao.modo)?.texto ?? j.liberacao.modo },
              { chave: 'situacao', titulo: 'Situação', render: (j) => <SeloEditorial item={j} /> },
              ...(semFiltro && permitido('jornadas', 'editar')
                ? [{ chave: 'ordem', titulo: 'Ordem', render: (j: Jornada) => <BotoesOrdem indice={todas.indexOf(j)} total={todas.length} rotulo={j.titulo} aoMover={(d) => void reordenar(todas.indexOf(j), d)} /> }]
                : []),
            ]}
          />
        </div>
      )}
    </>
  );
}

const TIPOS: TipoJornada[] = ['serie', 'curso', 'treinamento', 'travessia', 'retiro'];

export function EditorJornada() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const consulta = useBaseEditorial(id);
  const base = consulta.dados;
  if (consulta.situacao === 'erro' && !base) return <EstadoErro tamanho="admin" titulo="Não foi possível abrir" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!base) return <Carregando />;
  const existente = id ? base.jornadas.find((j) => j.id === id) : undefined;
  if (id && !existente) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Coleção não encontrada" acao={<BotaoLink to="/admin/series" tamanho="admin">Ver séries e aulas</BotaoLink>} />;
  const tipo = (TIPOS as string[]).includes(parametros.get('tipo') ?? '') ? (parametros.get('tipo') as TipoJornada) : 'serie';
  const inicial = existente ?? jornadaEmBranco(tipo, tipo === 'travessia' ? 'explorar' : tipo === 'retiro' ? 'espiritualidade' : 'escola');
  return <FormularioJornada key={`${inicial.id}-${base.atualizacoes[`jornada:${inicial.id}`]?.em ?? ''}`} base={base} inicial={inicial} novo={!existente} etapaAberta={parametros.get('etapa')} aoMudar={consulta.recarregar} />;
}

function FormularioJornada({ base, inicial, novo, etapaAberta, aoMudar }: { base: BaseEditorial; inicial: Jornada; novo: boolean; etapaAberta: string | null; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const [j, setJ] = useState<Jornada>(inicial);
  const [palavras, setPalavras] = useState(inicial.palavrasChave.join(', '));
  const [faltasVistas, setFaltasVistas] = useState<Falta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const ehRascunho = ['rascunho', 'incompleto'].includes(inicial.statusEditorial);
  const excluiPublicado = !novo && !ehRascunho && podeExcluirPublicado(operador, 'jornada');
  const mudar = (m: Partial<Jornada>) => setJ((x) => ({ ...x, ...m }));
  const mudarEtapa = (eid: string, m: Partial<EtapaJornada>) => setJ((x) => ({ ...x, etapas: x.etapas.map((e) => (e.id === eid ? { ...e, ...m } : e)) }));
  const atual: Jornada = { ...j, palavrasChave: termosDe(palavras), etapas: j.etapas.map((e, i) => ({ ...e, numero: i + 1 })) };
  const alterado = JSON.stringify(atual) !== JSON.stringify(inicial);
  const podeEditar = (novo ? permitido('jornadas', 'criar') : permitido('jornadas', 'editar')) && inicial.statusEditorial !== 'arquivado';
  const etapa = nomeEtapa(j.tipo);
  const escola = j.tipo === 'serie' || j.tipo === 'curso' || j.tipo === 'treinamento';
  const conteudos = base.conteudos.filter((c) => c.statusEditorial !== 'arquivado').map((c) => ({ valor: c.id, texto: `${c.titulo}${c.somenteEmColecao ? '' : ' (também solto no acervo)'}` }));
  const materiais = base.conteudos.filter((c) => c.statusEditorial !== 'arquivado' && (c.tipoMidia === 'pdf' || c.tipoMidia === 'exercicio')).map((c) => ({ valor: c.id, texto: c.titulo }));
  const autores = base.autores.filter((a) => a.ativo !== false || a.id === j.autorId || a.id === j.apresentadorId);
  const imagens = base.midias.filter((m) => m.tipo === 'imagem' && m.status !== 'removido');
  const capa = imagens.find((m) => m.id === j.capaMidiaId || (!!m.url && m.url === j.capaUrl));
  const erroDe = (campo: string) => (faltasVistas ?? []).find((f) => f.campo === campo)?.texto;

  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const r = await salvarJornada(operador, atual);
      setFaltasVistas(r.faltas);
      mostrar({ tom: 'sucesso', mensagem: r.faltas.length ? 'Salvo como incompleto. Veja o que falta para publicar.' : 'Salvo.' });
      if (novo) void navegar(`/admin/jornadas/${r.jornada.id}`, { replace: true });
      else aoMudar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e && typeof e === 'object' && 'faltas' in e) setFaltasVistas((e as { faltas: Falta[] }).faltas);
    } finally {
      setSalvando(false);
    }
  };

  const informacoes = (
    <Grupo titulo="Informações" desabilitado={!podeEditar}>
      {novo && <Seletor tamanho="admin" rotulo="Tipo" value={j.tipo} onChange={(e) => mudar({ tipo: e.target.value as TipoJornada })} opcoes={TIPOS.map((t) => ({ valor: t, texto: ROTULO_JORNADA[t] }))} />}
      {j.tipo === 'treinamento' && <Seletor tamanho="admin" rotulo="Onde aparece" value={j.modulo} onChange={(e) => mudar({ modulo: e.target.value as Jornada['modulo'], categoriaId: null })} opcoes={[{ valor: 'escola', texto: 'Escola da Vida' }, { valor: 'mente', texto: 'Bem estar' }]} />}
      <Campo tamanho="admin" rotulo="Nome" value={j.titulo} onChange={(e) => mudar({ titulo: e.target.value })} maxLength={120} erro={erroDe('titulo')} obrigatorio />
      <Campo tamanho="admin" rotulo="Subtítulo" value={j.subtitulo ?? ''} onChange={(e) => mudar({ subtitulo: e.target.value || null })} maxLength={160} />
      <AreaTexto tamanho="admin" rotulo="Descrição" value={j.descricao} onChange={(e) => mudar({ descricao: e.target.value })} rows={3} maxLength={600} erro={erroDe('descricao')} obrigatorio />
      <AreaTexto tamanho="admin" rotulo="Objetivo" value={j.finalidade} onChange={(e) => mudar({ finalidade: e.target.value })} rows={2} maxLength={400} erro={erroDe('finalidade')} obrigatorio ajuda="O que a pessoa leva desta experiência." />
      <div className="grid gap-4 tablet:grid-cols-2">
        <Seletor tamanho="admin" rotulo="Autor" value={j.autorId} onChange={(e) => mudar({ autorId: e.target.value })} opcaoVazia="Escolha o autor" opcoes={autores.map((a) => ({ valor: a.id, texto: a.nome }))} erro={erroDe('autorId')} obrigatorio />
        <Seletor tamanho="admin" rotulo={escola ? 'Professor ou apresentador' : 'Apresentador'} value={j.apresentadorId ?? ''} onChange={(e) => mudar({ apresentadorId: e.target.value || null })} opcaoVazia="Nenhum" opcoes={autores.map((a) => ({ valor: a.id, texto: a.nome }))} />
        <Seletor tamanho="admin" rotulo="Categoria" value={j.categoriaId ?? ''} onChange={(e) => mudar({ categoriaId: e.target.value || null })} opcaoVazia="Sem categoria" opcoes={opcoesDeCategoria(base.categorias.filter((c) => c.modulo === j.modulo), j.categoriaId)} />
        <Seletor tamanho="admin" rotulo="Capa" value={capa?.id ?? ''} onChange={(e) => { const m = imagens.find((x) => x.id === e.target.value); mudar({ capaMidiaId: m?.id ?? null, capaUrl: m?.url || null }); }} opcaoVazia="Sem capa: ícone discreto" opcoes={imagens.map((m) => ({ valor: m.id, texto: m.nome }))} />
        <Campo tamanho="admin" type="number" min={1} max={366} rotulo="Duração em dias" value={j.duracaoDias ?? ''} onChange={(e) => mudar({ duracaoDias: e.target.value ? Number(e.target.value) : null })} ajuda="Opcional. Nunca fixa no código." />
        <Campo tamanho="admin" type="number" min={1} max={6000} rotulo="Tempo estimado (minutos)" value={j.duracaoEstimadaMinutos ?? ''} onChange={(e) => mudar({ duracaoEstimadaMinutos: e.target.value ? Number(e.target.value) : null })} ajuda="Sem valor, o aplicativo soma as mídias." />
      </div>
      <Campo tamanho="admin" rotulo="Palavras-chave" value={palavras} onChange={(e) => setPalavras(e.target.value)} maxLength={300} ajuda="Separe por vírgula." />
    </Grupo>
  );

  const estrutura = (
    <Grupo titulo="Estrutura" desabilitado={!podeEditar}>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-admin-rotulo font-semibold">Módulos (opcional)</legend>
        {j.modulos.length === 0 && <p className="text-admin-corpo text-texto-secundario">Sem módulos: as {etapa.toLowerCase()}s ficam numa lista única.</p>}
        {j.modulos.map((m, i) => (
          <div key={m.id} className="flex flex-wrap items-end gap-2">
            <Campo tamanho="admin" rotulo={`Módulo ${i + 1}`} value={m.titulo} onChange={(e) => mudar({ modulos: j.modulos.map((x) => (x.id === m.id ? { ...x, titulo: e.target.value } : x)) })} maxLength={120} className="min-w-0 flex-1 basis-48" />
            <BotoesOrdem indice={i} total={j.modulos.length} rotulo={`módulo ${i + 1}`} aoMover={(d) => mudar({ modulos: mover(j.modulos, i, d) })} />
            <Botao type="button" tamanho="adminPequeno" variante="terciario" icone={Trash2} onClick={() => mudar({ modulos: j.modulos.filter((x) => x.id !== m.id), etapas: j.etapas.map((e) => (e.moduloId === m.id ? { ...e, moduloId: null } : e)) })} aria-label={`Retirar módulo ${i + 1}`}>
              Retirar
            </Botao>
          </div>
        ))}
        <Botao type="button" tamanho="adminPequeno" variante="secundario" icone={Plus} onClick={() => mudar({ modulos: [...j.modulos, novoModulo()] })} className="self-start">
          Incluir módulo
        </Botao>
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-admin-rotulo font-semibold">{escola ? 'Aulas' : 'Etapas'}</legend>
        {erroDe('etapas') && <p className="text-admin-legenda text-erro">{erroDe('etapas')}</p>}
        {j.etapas.map((e, i) => (
          <details key={e.id} open={e.id === etapaAberta || (!e.titulo && novo)} className="rounded-medio border border-borda bg-superficie p-3">
            <summary className="cursor-pointer font-semibold foco-visivel toque-minimo flex items-center">
              {etapa} {i + 1}: {e.titulo || 'sem título'}
            </summary>
            <div className="mt-3 flex flex-col gap-3">
              <Campo tamanho="admin" rotulo="Título" value={e.titulo} onChange={(ev) => mudarEtapa(e.id, { titulo: ev.target.value })} maxLength={120} erro={erroDe(`etapa-${e.id}`)} obrigatorio />
              <AreaTexto tamanho="admin" rotulo="Descrição" value={e.descricao ?? ''} onChange={(ev) => mudarEtapa(e.id, { descricao: ev.target.value || null })} rows={2} maxLength={400} />
              {j.modulos.length > 0 && <Seletor tamanho="admin" rotulo="Módulo" value={e.moduloId ?? ''} onChange={(ev) => mudarEtapa(e.id, { moduloId: ev.target.value || null })} opcaoVazia="Sem módulo" opcoes={j.modulos.map((m, k) => ({ valor: m.id, texto: m.titulo || `Módulo ${k + 1}` }))} />}
              <AreaTexto tamanho="admin" rotulo="Texto da etapa" value={textoDeParagrafos(e.texto)} onChange={(ev) => mudarEtapa(e.id, { texto: ev.target.value ? paragrafosDe(ev.target.value) : null })} rows={3} maxLength={6000} ajuda="Um parágrafo por linha." />
              <EscolhaDeItens rotulo="Conteúdos da etapa" ajuda="Vídeos, áudios, leituras e exercícios, na ordem de apresentação." escolhidos={e.conteudoIds} opcoes={conteudos} aoMudar={(ids) => mudarEtapa(e.id, { conteudoIds: ids })} />
              <EscolhaDeItens rotulo="Materiais da etapa" escolhidos={e.materiais} opcoes={materiais} aoMudar={(ids) => mudarEtapa(e.id, { materiais: ids })} />
              <Campo tamanho="admin" rotulo="Pergunta para o diário" value={e.pergunta ?? ''} onChange={(ev) => mudarEtapa(e.id, { pergunta: ev.target.value || null })} maxLength={200} ajuda="Opcional. A resposta fica só com a pessoa." />
              {j.liberacao.modo === 'datas' && <Campo tamanho="admin" type="date" rotulo="Abre em" value={e.liberaEm ?? ''} onChange={(ev) => mudarEtapa(e.id, { liberaEm: ev.target.value || null })} obrigatorio />}
              <CaixaSelecao tamanho="admin" rotulo="Permitir anotações pessoais" checked={e.permiteAnotacoes} onChange={(ev) => mudarEtapa(e.id, { permiteAnotacoes: ev.target.checked })} />
              <div className="flex flex-wrap gap-2">
                <BotoesOrdem indice={i} total={j.etapas.length} rotulo={`${etapa.toLowerCase()} ${i + 1}`} aoMover={(d) => mudar({ etapas: mover(j.etapas, i, d) })} />
                <Botao type="button" tamanho="adminPequeno" variante="terciario" icone={Trash2} onClick={() => mudar({ etapas: j.etapas.filter((x) => x.id !== e.id) })} aria-label={`Retirar ${etapa.toLowerCase()} ${i + 1}`}>
                  Retirar
                </Botao>
              </div>
            </div>
          </details>
        ))}
        <Botao type="button" tamanho="adminPequeno" variante="secundario" icone={Plus} onClick={() => mudar({ etapas: [...j.etapas, novaEtapa(j.etapas.length + 1)] })} className="self-start">
          {escola ? 'Incluir aula' : 'Incluir etapa'}
        </Botao>
      </fieldset>
      <EscolhaDeItens rotulo="Materiais da coleção" escolhidos={j.materiais} opcoes={materiais} aoMudar={(ids) => mudar({ materiais: ids })} />
    </Grupo>
  );

  const liberacao = (
    <Grupo titulo="Liberação e período" desabilitado={!podeEditar}>
      <GrupoOpcoes tamanho="admin" legenda="Como as etapas abrem" nome="liberacao" valor={j.liberacao.modo} aoMudar={(v) => mudar({ liberacao: { ...j.liberacao, modo: v as ModoLiberacao } })} opcoes={MODOS} />
      {j.liberacao.modo === 'calendario_coletivo' && <Campo tamanho="admin" type="date" rotulo="Dia em que a primeira etapa abre" value={j.liberacao.inicioColetivo ?? ''} onChange={(e) => mudar({ liberacao: { ...j.liberacao, inicioColetivo: e.target.value || null } })} erro={erroDe('liberacao')} obrigatorio />}
      <div className="grid gap-4 tablet:grid-cols-3">
        <Campo tamanho="admin" rotulo="Período (opcional)" value={j.janela?.nome ?? ''} onChange={(e) => mudar({ janela: e.target.value ? { inicio: j.janela?.inicio ?? '', fim: j.janela?.fim ?? '', nome: e.target.value } : null })} ajuda="Exemplo: Quaresma" />
        <Campo tamanho="admin" type="date" rotulo="Início do período" value={j.janela?.inicio ?? ''} disabled={!j.janela} onChange={(e) => j.janela && mudar({ janela: { ...j.janela, inicio: e.target.value } })} />
        <Campo tamanho="admin" type="date" rotulo="Fim do período" value={j.janela?.fim ?? ''} disabled={!j.janela} onChange={(e) => j.janela && mudar({ janela: { ...j.janela, fim: e.target.value } })} />
      </div>
      <Campo tamanho="admin" rotulo="Edição" value={j.edicao ?? ''} onChange={(e) => mudar({ edicao: e.target.value || null })} maxLength={60} ajuda="Opcional. Exemplo: Quaresma 2027." />
      <CaixaSelecao tamanho="admin" rotulo="Continua aberta depois do período" checked={j.acessoAposPeriodo} onChange={(e) => mudar({ acessoAposPeriodo: e.target.checked })} />
      <p className="text-admin-legenda text-texto-secundario">Conclusão: a coleção conta como concluída quando a pessoa conclui todas as etapas incluídas no plano dela (RN-03.11). Planos são definidos em Conteúdos por plano.</p>
    </Grupo>
  );

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={novo ? `Nova coleção: ${ROTULO_JORNADA[j.tipo].toLowerCase()}` : inicial.titulo || 'Coleção sem nome'}
        descricao={novo ? 'Salve como rascunho a qualquer momento. Para publicar, preencha as informações essenciais.' : `${ROTULO_JORNADA[inicial.tipo]} com ${inicial.etapas.length} ${etapa.toLowerCase()}${inicial.etapas.length === 1 ? '' : 's'}.`}
        antes={
          <BotaoLink to={escola ? '/admin/series' : '/admin/travessias'} tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            {escola ? 'Séries e aulas' : 'Travessias e retiros'}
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
          <Abas
            rotulo="Partes da coleção"
            variante="admin"
            abaInicial={etapaAberta ? 'estrutura' : undefined}
            abas={[
              { id: 'informacoes', titulo: 'Informações', conteudo: informacoes },
              { id: 'estrutura', titulo: escola ? 'Módulos e aulas' : 'Etapas', conteudo: estrutura },
              { id: 'liberacao', titulo: 'Liberação', conteudo: liberacao },
            ]}
          />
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
              {!novo && permitido('jornadas', 'excluir') && ehRascunho && (
                <Botao type="button" tamanho="admin" variante="terciario" icone={Trash2} onClick={() => setExcluindo(true)}>
                  Excluir rascunho
                </Botao>
              )}
            </div>
          )}
          {excluiPublicado && (
            <div>
              <Botao type="button" tamanho="admin" variante="critico" icone={Trash2} onClick={() => setExcluindo(true)}>
                Excluir definitivamente
              </Botao>
            </div>
          )}
        </form>
        {!novo && (
          <>
            <PainelPublicacao tipo="jornada" id={inicial.id} item={inicial} faltas={faltasDaJornada(inicial, base)} previa={rotaDaJornada(inicial)} aoMudar={aoMudar} alterado={alterado} />
            <HistoricoEditorial tipo="jornada" id={inicial.id} versao={base.atualizacoes[`jornada:${inicial.id}`]?.em} />
          </>
        )}
      </div>
      <DialogoConfirmacao
        tamanho="admin"
        aberto={excluindo}
        aoFechar={() => setExcluindo(false)}
        aoConfirmar={() =>
          void excluirItem(operador, 'jornada', inicial.id)
            .then(() => void navegar(escola ? '/admin/series' : '/admin/travessias', { replace: true }))
            .catch((e: unknown) => {
              mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
              setExcluindo(false);
            })
        }
        titulo={ehRascunho ? 'Excluir este rascunho?' : 'Excluir esta jornada definitivamente?'}
        mensagem={ehRascunho ? 'Ele não poderá ser recuperado.' : `"${inicial.titulo}" sai do aplicativo para todas as pessoas e não poderá ser recuperado. Se quiser guardar, arquive em vez de excluir.`}
        textoConfirmar={ehRascunho ? 'Excluir rascunho' : 'Excluir definitivamente'}
        textoCancelar={ehRascunho ? 'Manter rascunho' : 'Não excluir'}
        critico
      />
    </>
  );
}
