/**
 * B14L e B15 · Biblioteca de conteúdos e editor de conteúdo (PROMPT 10, seções 5, 12 e 17). Um só
 * editor para áudio, vídeo, leitura, e-book, material e exercício: campos agrupados por
 * finalidade, arquivos da biblioteca única de mídias, publicação conforme permissões.
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, CopyPlus, Download, Plus, Trash2 } from 'lucide-react';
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
import { Paginacao } from '@/components/ui/Paginacao';
import { Dialogo, DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { AbrirArquivo, EscolhaDeItens, Grupo, HistoricoEditorial, LINK, ListaFaltas, ListaVinculos, PainelPublicacao, PreviaMidia, SeloEditorial, tamanhoLegivel, useBaseEditorial } from '@/features/editorial/comum';
import { DialogoNovaMidia } from '@/features/editorial/DialogoMidia';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { cadastrarComoNovo, COLUNAS_EXPORTACAO_CONTEUDOS, conteudoEmBranco, excluirItem, podeExcluirPublicado, exportarConteudos, planosEfetivos, salvarConteudo } from '@/services/editorial';
import { listarPlanos } from '@/services/comercial';
import type { BaseEditorial, Biblioteca, ClassificacaoTemporal, Conteudo, ModuloConteudo, StatusEditorial, TipoMidia, TipoPratica } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import {
  NOME_MODULO,
  ROTULO_STATUS,
  ROTULO_TIPO,
  faltasDoConteudo,
  filtrarConteudos,
  idsDeMateriais,
  opcoesDeCategoria,
  paragrafosDe,
  termosDe,
  textoDeParagrafos,
  tipoEditorial,
  vinculosDoConteudo,
  type Falta,
  type TipoArquivo,
  type TipoEditorial,
} from '@/utils/editorial';
import { dataCivil, formatarDataHora } from '@/utils/formatacao';

const POR_PAGINA = 20;
const ehStatus = (v: string | null): v is StatusEditorial => !!v && v in ROTULO_STATUS;
const ehTipo = (v: string | null): v is TipoEditorial => !!v && v in ROTULO_TIPO;
const ehModulo = (v: string | null): v is ModuloConteudo => !!v && v in NOME_MODULO;

export const NOVOS: Array<{ tipo: TipoMidia; extra?: string; texto: string }> = [
  { tipo: 'audio', texto: 'Áudio' },
  { tipo: 'video', texto: 'Vídeo' },
  { tipo: 'texto', texto: 'Leitura ou reflexão' },
  { tipo: 'pdf', extra: '&ebook=1', texto: 'E-book' },
  { tipo: 'pdf', texto: 'Material em PDF' },
  { tipo: 'exercicio', texto: 'Exercício ou ferramenta' },
];

export function ListaConteudos() {
  const consulta = useBaseEditorial();
  const operador = useOperador();
  const permitido = usePermissao();
  const [parametros, setParametros] = useSearchParams();
  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState(false);
  const base = consulta.dados;
  const criterios = {
    status: ehStatus(parametros.get('status')) ? (parametros.get('status') as StatusEditorial) : null,
    tipo: ehTipo(parametros.get('tipo')) ? (parametros.get('tipo') as TipoEditorial) : null,
    modulo: ehModulo(parametros.get('modulo')) ? (parametros.get('modulo') as ModuloConteudo) : null,
    filtro: parametros.get('filtro') === 'incompletos' || parametros.get('filtro') === 'materiais' ? (parametros.get('filtro') as 'incompletos' | 'materiais') : null,
    disponivel: parametros.get('disponivel') === '1',
    termo: parametros.get('q') ?? '',
  };
  const chave = parametros.toString();
  const lista = useMemo(() => (base ? filtrarConteudos(base, criterios).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR')) : []), [base, chave]); // eslint-disable-line react-hooks/exhaustive-deps
  const materiais = useMemo(() => (base ? idsDeMateriais(base) : new Set<string>()), [base]);
  const categorias = useMemo(() => new Map((base?.categorias ?? []).map((c) => [c.id, c])), [base]);
  const autores = useMemo(() => new Map((base?.autores ?? []).map((a) => [a.id, a.nome])), [base]);
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const definir = (k: string, v: string) => {
    const p = new URLSearchParams(parametros);
    if (v) p.set(k, v);
    else p.delete(k);
    setParametros(p, { replace: true });
    setPagina(1);
  };
  const filtrosAtivos = [...parametros.keys()].length > 0;
  const descricaoFiltros =
    [
      criterios.status && `situação ${ROTULO_STATUS[criterios.status].toLowerCase()}`,
      criterios.tipo && `tipo ${ROTULO_TIPO[criterios.tipo].toLowerCase()}`,
      criterios.modulo && NOME_MODULO[criterios.modulo],
      criterios.disponivel && 'disponíveis ao assinante',
      criterios.filtro === 'incompletos' && 'com informações faltando',
      criterios.filtro === 'materiais' && 'usados como material complementar',
      criterios.termo && `busca "${criterios.termo}"`,
    ]
      .filter(Boolean)
      .join(', ') || 'nenhum';

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Biblioteca de conteúdos"
        descricao="Áudios, vídeos, leituras, e-books, materiais e exercícios do acervo. O mesmo item pode aparecer em várias áreas sem cópia."
        antes={
          <BotaoLink to="/admin/conteudos" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Central editorial
          </BotaoLink>
        }
      />
      {permitido('conteudos', 'criar') && (
        <nav aria-label="Cadastrar conteúdo" className="mb-6 flex flex-wrap gap-2">
          {NOVOS.map((n) => (
            <BotaoLink key={`${n.tipo}${n.extra ?? ''}`} to={`/admin/conteudos/novo?tipo=${n.tipo}${n.extra ?? ''}`} tamanho="adminPequeno" variante="secundario" icone={Plus}>
              {n.texto}
            </BotaoLink>
          ))}
        </nav>
      )}
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os conteúdos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-4">
          <CampoBusca tamanho="admin" rotulo="Buscar por título, descrição ou palavra-chave" valorInicial={criterios.termo} aoBuscar={(t) => definir('q', t)} />
          <div className="grid gap-3 tablet:grid-cols-2 desktop:grid-cols-4">
            <Seletor tamanho="admin" rotulo="Situação" value={criterios.status ?? ''} onChange={(e) => definir('status', e.target.value)} opcaoVazia="Todas" opcoes={(Object.keys(ROTULO_STATUS) as StatusEditorial[]).map((s) => ({ valor: s, texto: ROTULO_STATUS[s] }))} />
            <Seletor tamanho="admin" rotulo="Tipo" value={criterios.tipo ?? ''} onChange={(e) => definir('tipo', e.target.value)} opcaoVazia="Todos" opcoes={(Object.keys(ROTULO_TIPO) as TipoEditorial[]).map((t) => ({ valor: t, texto: ROTULO_TIPO[t] }))} />
            <Seletor tamanho="admin" rotulo="Módulo" value={criterios.modulo ?? ''} onChange={(e) => definir('modulo', e.target.value)} opcaoVazia="Todos" opcoes={(Object.keys(NOME_MODULO) as ModuloConteudo[]).map((m) => ({ valor: m, texto: NOME_MODULO[m] }))} />
            <Seletor
              tamanho="admin"
              rotulo="Mostrar"
              value={criterios.filtro ?? (criterios.disponivel ? 'disponivel' : '')}
              onChange={(e) => {
                const p = new URLSearchParams(parametros);
                p.delete('filtro');
                p.delete('disponivel');
                if (e.target.value === 'disponivel') p.set('disponivel', '1');
                else if (e.target.value) p.set('filtro', e.target.value);
                setParametros(p, { replace: true });
                setPagina(1);
              }}
              opcaoVazia="Tudo"
              opcoes={[
                { valor: 'disponivel', texto: 'Disponível ao assinante' },
                { valor: 'incompletos', texto: 'Com informações faltando' },
                { valor: 'materiais', texto: 'Usados como material complementar' },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-admin-corpo" role="status">
              {lista.length} {lista.length === 1 ? 'conteúdo' : 'conteúdos'}
              {criterios.disponivel && criterios.filtro ? ', disponíveis ao assinante' : ''}
            </p>
            {filtrosAtivos && (
              <Link to="/admin/conteudos/lista" className={LINK}>
                Limpar filtros
              </Link>
            )}
            {permitido('conteudos', 'exportar') && (
              <Botao tamanho="adminPequeno" variante="secundario" icone={Download} onClick={() => setExportando(true)} disabled={lista.length === 0}>
                Exportar lista
              </Botao>
            )}
          </div>
          <Tabela<Conteudo, string>
            legenda="Conteúdos"
            itens={lista.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA)}
            chaveItem={(c) => c.id}
            vazio="Nenhum conteúdo com esses filtros."
            colunas={[
              {
                chave: 'titulo',
                titulo: 'Título',
                cabecalhoLinha: true,
                render: (c) => (
                  <Link to={`/admin/conteudos/${c.id}`} className={`${LINK} break-words`}>
                    {c.titulo || 'Sem título'}
                  </Link>
                ),
              },
              { chave: 'tipo', titulo: 'Tipo', render: (c) => ROTULO_TIPO[tipoEditorial(c, materiais)] },
              { chave: 'categoria', titulo: 'Categoria', render: (c) => { const k = categorias.get(c.categoriaId); return k ? `${NOME_MODULO[k.modulo]} · ${k.nome}` : 'Sem categoria'; } },
              { chave: 'autor', titulo: 'Autor', render: (c) => autores.get(c.autorId) ?? 'Sem autor' },
              { chave: 'situacao', titulo: 'Situação', render: (c) => <SeloEditorial item={c} /> },
              { chave: 'atualizado', titulo: 'Última alteração', render: (c) => { const a = base.atualizacoes[`conteudo:${c.id}`]; return a ? `${formatarDataHora(a.em)}, ${a.por}` : 'Sem alteração registrada'; } },
            ]}
          />
          <Paginacao pagina={paginaAtual} tamanho={POR_PAGINA} total={lista.length} aoMudar={setPagina} />
        </div>
      )}
      {exportando && (
        <DialogoExportacao
          aberto
          aoFechar={() => setExportando(false)}
          titulo="Exportar conteúdos"
          descricao={`Filtros: ${descricaoFiltros}. Só informações editoriais; nenhum dado de assinante entra no arquivo.`}
          quantidade={lista.length}
          colunas={COLUNAS_EXPORTACAO_CONTEUDOS.map((c) => ({ chave: c.chave, titulo: c.titulo }))}
          aoExportar={(colunas) => exportarConteudos(operador, criterios, colunas, descricaoFiltros)}
        />
      )}
    </>
  );
}

const TIPOS_MIDIA: TipoMidia[] = ['audio', 'video', 'texto', 'pdf', 'exercicio'];
const ehTipoMidia = (v: string | null): v is TipoMidia => !!v && (TIPOS_MIDIA as string[]).includes(v);

export function EditorConteudo() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const consulta = useBaseEditorial(id);
  const base = consulta.dados;
  if (consulta.situacao === 'erro' && !base) return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o conteúdo" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!base) return <Carregando />;
  const existente = id ? base.conteudos.find((c) => c.id === id) : undefined;
  if (id && !existente) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Conteúdo não encontrado" acao={<BotaoLink to="/admin/conteudos/lista" tamanho="admin">Ver conteúdos</BotaoLink>} />;
  const tipo = ehTipoMidia(parametros.get('tipo')) ? (parametros.get('tipo') as TipoMidia) : 'audio';
  const inicial =
    existente ??
    conteudoEmBranco(
      tipo,
      {
        bibliotecas: parametros.get('ebook') === '1' ? ['ebooks'] : tipo === 'video' ? ['videos'] : tipo === 'audio' ? ['audios'] : [],
        espacos: parametros.get('espaco') === 'audio_do_dia' && tipo === 'audio' ? ['audio_do_dia'] : [],
        categoriaId: parametros.get('categoria') ?? '',
      },
      dataCivil(),
    );
  const versao = base.atualizacoes[`conteudo:${inicial.id}`]?.em ?? 'semente';
  return <FormularioConteudo key={`${inicial.id}-${versao}`} base={base} inicial={inicial} novo={!existente} aoMudar={consulta.recarregar} />;
}

interface Textos {
  palavras: string;
  texto: string;
  checklist: string;
  roteiro: string;
}
const roteiroParaTexto = (r: Conteudo['roteiro']) => (r ?? []).map((e) => [e.titulo, ...e.texto].join('\n')).join('\n\n');
const textoParaRoteiro = (s: string): Conteudo['roteiro'] => {
  const blocos = s
    .split(/\n\s*\n/)
    .map((b) => paragrafosDe(b))
    .filter((b) => b.length);
  return blocos.length ? blocos.map(([titulo = '', ...texto]) => ({ titulo, texto })) : null;
};

const TEMPORAL: Array<{ valor: ClassificacaoTemporal; texto: string; descricao: string }> = [
  { valor: 'atemporal', texto: 'Atemporal', descricao: 'Vale em qualquer dia. A data de produção não aparece para o assinante.' },
  { valor: 'sazonal', texto: 'Sazonal', descricao: 'Vale num período, como Advento ou Quaresma.' },
  { valor: 'data_especifica', texto: 'Data específica', descricao: 'Pertence a um dia, como o Natal.' },
  { valor: 'sequencial', texto: 'Sequencial', descricao: 'Faz parte de uma série, Travessia ou retiro.' },
  { valor: 'exclusivo', texto: 'Exclusivo', descricao: 'Só para os planos que o liberam.' },
];
const BIBLIOTECAS: Array<{ valor: Biblioteca; texto: string }> = [
  { valor: 'audios', texto: 'Biblioteca de Áudios' },
  { valor: 'videos', texto: 'Biblioteca de Vídeos' },
  { valor: 'leituras', texto: 'Leituras e Reflexões' },
  { valor: 'ebooks', texto: 'E-books' },
  { valor: 'ferramentas', texto: 'Ferramentas Práticas' },
];
const PRATICAS: Array<{ valor: TipoPratica; texto: string }> = [
  { valor: 'oracao_manha', texto: 'Oração da manhã' },
  { valor: 'oracao_noite', texto: 'Oração da noite' },
  { valor: 'exame_consciencia', texto: 'Exame de consciência' },
];
const MIDIA_DO_TIPO: Partial<Record<TipoMidia, TipoArquivo>> = { audio: 'audio', video: 'video', pdf: 'pdf' };

function FormularioConteudo({ base, inicial, novo, aoMudar }: { base: BaseEditorial; inicial: Conteudo; novo: boolean; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const [c, setC] = useState<Conteudo>(inicial);
  const [t, setT] = useState<Textos>({ palavras: inicial.palavrasChave.join(', '), texto: textoDeParagrafos(inicial.texto), checklist: (inicial.checklist ?? []).join('\n'), roteiro: roteiroParaTexto(inicial.roteiro) });
  const [faltasVistas, setFaltasVistas] = useState<Falta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [novaMidia, setNovaMidia] = useState<TipoArquivo | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const ehRascunho = ['rascunho', 'incompleto'].includes(inicial.statusEditorial);
  const excluiPublicado = !novo && !ehRascunho && podeExcluirPublicado(operador, 'conteudo');
  const [comoNovo, setComoNovo] = useState(false);
  const planos = useConsulta(async () => ({ efetivos: await planosEfetivos(operador), nomes: new Map((await listarPlanos()).map((p) => [p.id, p.nome])) }), [operador]);

  const podeEditar = novo ? permitido('conteudos', 'criar') : permitido('conteudos', 'editar');
  const arquivado = inicial.statusEditorial === 'arquivado';
  const mudar = (m: Partial<Conteudo>) => setC((x) => ({ ...x, ...m }));
  const montar = (): Conteudo => ({
    ...c,
    palavrasChave: termosDe(t.palavras),
    texto: c.tipoMidia === 'texto' || c.tipoMidia === 'exercicio' || t.texto.trim() ? paragrafosDe(t.texto) : null,
    checklist: t.checklist.trim() ? paragrafosDe(t.checklist) : null,
    roteiro: textoParaRoteiro(t.roteiro),
  });
  const atual = montar();
  const alterado = JSON.stringify(atual) !== JSON.stringify({ ...inicial, palavrasChave: inicial.palavrasChave, texto: inicial.texto, checklist: inicial.checklist, roteiro: inicial.roteiro });
  const erroDe = (campo: string) => (faltasVistas ?? []).find((f) => f.campo === campo)?.texto;
  const midias = base.midias.filter((m) => m.status !== 'removido');
  const tipoArquivo = MIDIA_DO_TIPO[c.tipoMidia];
  const midiaAtual = c.midiaId ? base.midias.find((m) => m.id === c.midiaId) : undefined;
  // O link protegido é emitido para o arquivo já salvo no conteúdo; um arquivo recém-escolhido abre depois de salvar.
  const salvoMidiaId = novo ? null : inicial.midiaId;
  const capa = base.midias.find((m) => m.tipo === 'imagem' && (m.id === c.capaMidiaId || (!!m.url && m.url === c.capaUrl)));
  const legenda = c.legendas[0];
  const autoresAtivos = base.autores.filter((a) => a.ativo !== false || a.id === c.autorId);
  const outrosConteudos = base.conteudos.filter((x) => x.id !== c.id && x.statusEditorial !== 'arquivado');
  const vinculos = novo ? [] : vinculosDoConteudo(c.id, base);
  const planosDoItem = planos.dados?.efetivos.get(c.id) ?? c.planosAutorizados;

  const salvar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const r = await salvarConteudo(operador, atual);
      setFaltasVistas(r.faltas);
      mostrar({ tom: 'sucesso', mensagem: r.faltas.length ? 'Salvo como incompleto. Veja o que falta para publicar.' : novo ? 'Conteúdo cadastrado como rascunho.' : 'Alterações salvas.' });
      if (novo) void navegar(`/admin/conteudos/${r.conteudo.id}`, { replace: true });
      else aoMudar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e && typeof e === 'object' && 'faltas' in e) setFaltasVistas((e as { faltas: Falta[] }).faltas);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    try {
      await excluirItem(operador, 'conteudo', c.id);
      mostrar({ tom: 'sucesso', mensagem: 'Conteúdo excluído.' });
      void navegar('/admin/conteudos/lista', { replace: true });
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
      setExcluindo(false);
    }
  };

  const informacoes = (
    <Grupo titulo="Informações principais" desabilitado={!podeEditar || arquivado}>
      <Campo tamanho="admin" rotulo="Título" value={c.titulo} onChange={(e) => mudar({ titulo: e.target.value })} maxLength={120} erro={erroDe('titulo')} obrigatorio />
      <AreaTexto tamanho="admin" rotulo="Descrição" value={c.descricao} onChange={(e) => mudar({ descricao: e.target.value })} rows={3} maxLength={400} erro={erroDe('descricao')} obrigatorio ajuda="Aparece no cartão e no detalhe do conteúdo." />
      <div className="grid gap-4 tablet:grid-cols-2">
        <Seletor tamanho="admin" rotulo="Autor" value={c.autorId} onChange={(e) => mudar({ autorId: e.target.value })} opcaoVazia="Escolha o autor" opcoes={autoresAtivos.map((a) => ({ valor: a.id, texto: a.nome }))} erro={erroDe('autorId')} obrigatorio />
        <Seletor tamanho="admin" rotulo="Categoria principal" value={c.categoriaId} onChange={(e) => mudar({ categoriaId: e.target.value })} opcaoVazia="Escolha a categoria" opcoes={opcoesDeCategoria(base.categorias, c.categoriaId)} erro={erroDe('categoriaId')} obrigatorio />
      </div>
      <EscolhaDeItens rotulo="Outras categorias" ajuda="O mesmo conteúdo aparece também nestas áreas, sem cópia." escolhidos={c.categoriasSecundarias} opcoes={opcoesDeCategoria(base.categorias).filter((o) => o.valor !== c.categoriaId)} aoMudar={(ids) => mudar({ categoriasSecundarias: ids })} />
      <Campo tamanho="admin" rotulo="Palavras-chave" value={t.palavras} onChange={(e) => setT({ ...t, palavras: e.target.value })} ajuda="Separe por vírgula. Ajudam na busca do Explorar." maxLength={300} />
    </Grupo>
  );

  const material = (
    <Grupo titulo="Arquivo e texto" desabilitado={!podeEditar || arquivado}>
      <p className="text-admin-corpo">Formato: {ROTULO_TIPO[tipoEditorial(atual, idsDeMateriais(base))]}</p>
      {tipoArquivo && (
        <div className="flex flex-col gap-2">
          <Seletor
            tamanho="admin"
            rotulo={c.tipoMidia === 'audio' ? 'Arquivo de áudio' : c.tipoMidia === 'video' ? 'Arquivo de vídeo' : 'Arquivo PDF'}
            value={c.midiaId ?? ''}
            onChange={(e) => mudar({ midiaId: e.target.value || null })}
            opcaoVazia="Escolha na biblioteca de mídias"
            opcoes={midias.filter((m) => m.tipo === tipoArquivo).map((m) => ({ valor: m.id, texto: `${m.nome} (versão ${m.versao})` }))}
            erro={erroDe('midiaId')}
            obrigatorio
          />
          {permitido('midias', 'criar') && (
            <Botao type="button" tamanho="adminPequeno" variante="secundario" icone={Plus} onClick={() => setNovaMidia(tipoArquivo)} className="self-start">
              Enviar novo arquivo
            </Botao>
          )}
          {midiaAtual && (
            <div className="flex flex-col gap-2 rounded-medio border border-borda p-3">
              <p className="text-admin-legenda text-texto-secundario">
                {midiaAtual.formato}, {tamanhoLegivel(midiaAtual.tamanhoBytes)}, versão {midiaAtual.versao}. Direitos: {midiaAtual.direitos}.{' '}
                <Link to={`/admin/midias/${midiaAtual.id}`} className={LINK}>
                  Ver na biblioteca
                </Link>
              </p>
              {midiaAtual.url && c.tipoMidia === 'audio' && <PreviaMidia tipo="audio" url={midiaAtual.url} conteudoId={midiaAtual.id === salvoMidiaId ? c.id : null} rotulo={`Prévia de ${midiaAtual.nome}`} className="w-full" />}
              {midiaAtual.url && c.tipoMidia === 'video' && <PreviaMidia tipo="video" url={midiaAtual.url} conteudoId={midiaAtual.id === salvoMidiaId ? c.id : null} rotulo={`Prévia de ${midiaAtual.nome}`} legenda={legenda?.url} className="w-full max-w-md" />}
              {midiaAtual.url && c.tipoMidia === 'pdf' && (
                <AbrirArquivo url={midiaAtual.url} conteudoId={midiaAtual.id === salvoMidiaId ? c.id : null}>
                  Abrir o PDF numa nova aba
                </AbrirArquivo>
              )}
            </div>
          )}
        </div>
      )}
      {c.tipoMidia === 'video' && (
        <Seletor
          tamanho="admin"
          rotulo="Legenda"
          value={legenda?.midiaId ?? ''}
          onChange={(e) => {
            const m = base.midias.find((x) => x.id === e.target.value);
            mudar({ legendas: m ? [{ idioma: 'pt-BR', rotulo: 'Português', midiaId: m.id, url: m.url }] : [] });
          }}
          opcaoVazia="Escolha a legenda"
          opcoes={midias.filter((m) => m.tipo === 'legenda').map((m) => ({ valor: m.id, texto: m.nome }))}
          erro={erroDe('legenda')}
          obrigatorio
        />
      )}
      <div className="flex flex-col gap-2">
        <Seletor tamanho="admin" rotulo="Capa" value={capa?.id ?? ''} onChange={(e) => { const m = base.midias.find((x) => x.id === e.target.value); mudar({ capaMidiaId: m?.id ?? null, capaUrl: m?.url || null }); }} opcaoVazia="Sem capa: o aplicativo mostra um ícone discreto" opcoes={midias.filter((m) => m.tipo === 'imagem').map((m) => ({ valor: m.id, texto: m.nome }))} />
        {permitido('midias', 'criar') && (
          <Botao type="button" tamanho="adminPequeno" variante="secundario" icone={Plus} onClick={() => setNovaMidia('imagem')} className="self-start">
            Enviar imagem de capa
          </Botao>
        )}
      </div>
      <AreaTexto tamanho="admin" rotulo={c.tipoMidia === 'texto' || c.tipoMidia === 'exercicio' ? 'Texto' : 'Texto para leitura (opcional)'} value={t.texto} onChange={(e) => setT({ ...t, texto: e.target.value })} rows={6} maxLength={20000} erro={erroDe('texto')} obrigatorio={c.tipoMidia === 'texto'} ajuda="Um parágrafo por linha. Sem formatação: o aplicativo cuida da aparência." />
      <Campo tamanho="admin" rotulo="Fonte e referências" value={c.fonte ?? ''} onChange={(e) => mudar({ fonte: e.target.value || null })} maxLength={200} ajuda="Obra, tradução ou referência religiosa, quando houver." />
      {(c.tipoMidia === 'exercicio' || t.roteiro || t.checklist) && (
        <>
          <AreaTexto tamanho="admin" rotulo="Etapas do roteiro" value={t.roteiro} onChange={(e) => setT({ ...t, roteiro: e.target.value })} rows={6} maxLength={8000} ajuda="Separe as etapas com uma linha em branco. A primeira linha de cada etapa é o título." />
          <AreaTexto tamanho="admin" rotulo="Itens do checklist" value={t.checklist} onChange={(e) => setT({ ...t, checklist: e.target.value })} rows={4} maxLength={4000} ajuda="Um item por linha." />
        </>
      )}
      {c.tipoMidia !== 'pdf' && <Seletor tamanho="admin" rotulo="Prática que este conteúdo conduz" value={c.pratica ?? ''} onChange={(e) => mudar({ pratica: (e.target.value || null) as TipoPratica | null })} opcaoVazia="Nenhuma" opcoes={PRATICAS} />}
      <EscolhaDeItens rotulo="Materiais complementares" escolhidos={c.materiais} opcoes={outrosConteudos.filter((x) => x.tipoMidia === 'pdf' || x.tipoMidia === 'exercicio').map((x) => ({ valor: x.id, texto: x.titulo }))} aoMudar={(ids) => mudar({ materiais: ids })} />
    </Grupo>
  );

  const ondeAparece = (
    <Grupo titulo="Onde aparece e acesso" desabilitado={!podeEditar || arquivado}>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-admin-rotulo font-semibold">Bibliotecas do Explorar</legend>
        {BIBLIOTECAS.map((b) => (
          <CaixaSelecao key={b.valor} tamanho="admin" rotulo={b.texto} checked={c.bibliotecas.includes(b.valor)} onChange={(e) => mudar({ bibliotecas: e.target.checked ? [...c.bibliotecas, b.valor] : c.bibliotecas.filter((x) => x !== b.valor) })} />
        ))}
      </fieldset>
      {c.tipoMidia === 'audio' && <CaixaSelecao tamanho="admin" rotulo="Pode ser o áudio do dia" descricao="O motor escolhe um áudio inédito por pessoa, entre os marcados aqui." checked={c.espacos.includes('audio_do_dia')} onChange={(e) => mudar({ espacos: e.target.checked ? [...c.espacos, 'audio_do_dia'] : c.espacos.filter((x) => x !== 'audio_do_dia') })} />}
      {c.tipoMidia === 'audio' && <CaixaSelecao tamanho="admin" rotulo="Áudio de boas-vindas" descricao="Aparece todos os dias em primeiro lugar na tela Hoje, para todas as pessoas." checked={c.espacos.includes('boas_vindas')} onChange={(e) => mudar({ espacos: e.target.checked ? [...c.espacos, 'boas_vindas'] : c.espacos.filter((x) => x !== 'boas_vindas') })} />}
      <CaixaSelecao tamanho="admin" rotulo="Só dentro de série, Travessia ou retiro" descricao="Não aparece sozinho em listas, bibliotecas e busca." checked={c.somenteEmColecao} onChange={(e) => mudar({ somenteEmColecao: e.target.checked })} />
      <CaixaSelecao tamanho="admin" rotulo="Permitir download" checked={c.permiteDownload} onChange={(e) => mudar({ permiteDownload: e.target.checked })} />
      <CaixaSelecao tamanho="admin" rotulo="Temporariamente indisponível" descricao="O assinante vê uma explicação simples em vez do conteúdo." checked={c.indisponivel} onChange={(e) => mudar({ indisponivel: e.target.checked })} />
      <div className="rounded-medio border border-borda p-3 text-admin-corpo">
        <p>
          <strong>Planos que liberam:</strong> {planosDoItem.length === 0 ? 'todos os planos' : planosDoItem.map((p) => planos.dados?.nomes.get(p) ?? 'plano').join(', ')}.
        </p>
        <p className="text-admin-legenda text-texto-secundario">
          A situação editorial não muda o plano. Os planos são definidos em{' '}
          <Link to="/admin/planos?aba=beneficios" className={LINK}>
            Conteúdos por plano
          </Link>
          .
        </p>
      </div>
    </Grupo>
  );

  const datas = (
    <Grupo titulo="Datas e sazonalidade" desabilitado={!podeEditar || arquivado}>
      <GrupoOpcoes tamanho="admin" legenda="Classificação no tempo" nome="temporal" valor={c.classificacaoTemporal} aoMudar={(v) => mudar({ classificacaoTemporal: v as ClassificacaoTemporal })} opcoes={TEMPORAL} />
      {c.classificacaoTemporal === 'data_especifica' && <Campo tamanho="admin" type="date" rotulo="Data a que se refere" value={c.dataEspecifica ?? ''} onChange={(e) => mudar({ dataEspecifica: e.target.value || null })} erro={erroDe('dataEspecifica')} obrigatorio />}
      {c.classificacaoTemporal === 'sazonal' && (
        <div className="grid gap-4 tablet:grid-cols-3">
          <Campo tamanho="admin" rotulo="Período" value={c.janela?.nome ?? ''} onChange={(e) => mudar({ janela: { inicio: c.janela?.inicio ?? '', fim: c.janela?.fim ?? '', nome: e.target.value } })} erro={erroDe('janela')} obrigatorio ajuda="Exemplo: Advento" />
          <Campo tamanho="admin" type="date" rotulo="Início" value={c.janela?.inicio ?? ''} onChange={(e) => mudar({ janela: { nome: c.janela?.nome ?? '', fim: c.janela?.fim ?? '', inicio: e.target.value } })} obrigatorio />
          <Campo tamanho="admin" type="date" rotulo="Fim" value={c.janela?.fim ?? ''} onChange={(e) => mudar({ janela: { nome: c.janela?.nome ?? '', inicio: c.janela?.inicio ?? '', fim: e.target.value } })} obrigatorio />
        </div>
      )}
      <div className="grid gap-4 tablet:grid-cols-2">
        <Campo tamanho="admin" type="date" rotulo="Data de produção" value={c.dataProducao} onChange={(e) => mudar({ dataProducao: e.target.value })} ajuda="Diferente da data de publicação." />
        <Campo tamanho="admin" type="date" rotulo="Válido até" value={c.validadeAte ?? ''} onChange={(e) => mudar({ validadeAte: e.target.value || null })} ajuda="Opcional. Depois disso, o conteúdo fica indisponível." />
      </div>
      <CaixaSelecao tamanho="admin" rotulo="Permite reutilização" descricao="Pode ser oferecido de novo a quem ainda não recebeu." checked={c.reutilizavel} onChange={(e) => mudar({ reutilizavel: e.target.checked })} />
    </Grupo>
  );

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={novo ? 'Novo conteúdo' : inicial.titulo || 'Conteúdo sem título'}
        descricao={novo ? 'Salve como rascunho a qualquer momento. Para publicar, preencha as informações essenciais.' : undefined}
        antes={
          <BotaoLink to="/admin/conteudos/lista" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Biblioteca de conteúdos
          </BotaoLink>
        }
      />
      {arquivado && <Alerta tom="informacao" titulo="Conteúdo arquivado" className="mb-6">Restaure na aba Publicação para voltar a editar.</Alerta>}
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
            rotulo="Partes do conteúdo"
            variante="admin"
            abas={[
              { id: 'informacoes', titulo: 'Informações', conteudo: informacoes },
              { id: 'material', titulo: 'Arquivo e texto', conteudo: material },
              { id: 'onde', titulo: 'Onde aparece', conteudo: ondeAparece },
              { id: 'datas', titulo: 'Datas', conteudo: datas },
            ]}
          />
          {faltasVistas && faltasVistas.length > 0 && <ListaFaltas faltas={faltasVistas} titulo="Para publicar, ainda falta" />}
          {erro && (
            <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
              {erro}
            </Alerta>
          )}
          {podeEditar && !arquivado && (
            <div className="flex flex-wrap gap-3">
              <Botao type="submit" tamanho="admin" carregando={salvando} textoCarregando="Salvando">
                {novo ? 'Salvar rascunho' : 'Salvar alterações'}
              </Botao>
              {!novo && permitido('conteudos', 'excluir') && ehRascunho && (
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
            <PainelPublicacao tipo="conteudo" id={inicial.id} item={inicial} faltas={faltasDoConteudo(inicial, base)} previa={`/app/conteudo/${inicial.id}`} aoMudar={aoMudar} alterado={alterado} />
            <section aria-labelledby="vinculos" className="flex flex-col gap-2">
              <h2 id="vinculos" className="text-admin-subtitulo font-semibold">
                Também aparece em
              </h2>
              <ListaVinculos vinculos={vinculos} vazio="Não está em séries, jornadas, vitrine ou calendário." />
            </section>
            {(inicial.derivadoDe || permitido('conteudos', 'criar')) && (
              <section aria-labelledby="identidade" className="flex flex-col gap-2">
                <h2 id="identidade" className="text-admin-subtitulo font-semibold">
                  Identidade do conteúdo
                </h2>
                {inicial.derivadoDe && (
                  <p className="text-admin-corpo">
                    Cadastrado como conteúdo novo a partir de{' '}
                    <Link className={LINK} to={`/admin/conteudos/${inicial.derivadoDe}`}>
                      {base.conteudos.find((x) => x.id === inicial.derivadoDe)?.titulo ?? 'conteúdo de origem'}
                    </Link>
                    .
                  </p>
                )}
                <p className="text-admin-corpo text-texto-secundario">Trocar o arquivo, a capa, o título ou a descrição não torna este conteúdo inédito: quem já recebeu não recebe de novo. Se o material é outro, cadastre como conteúdo novo.</p>
                {permitido('conteudos', 'criar') && (
                  <Botao type="button" tamanho="adminPequeno" variante="secundario" icone={CopyPlus} onClick={() => setComoNovo(true)} className="self-start">
                    Cadastrar como conteúdo novo
                  </Botao>
                )}
              </section>
            )}
            <HistoricoEditorial tipo="conteudo" id={inicial.id} versao={base.atualizacoes[`conteudo:${inicial.id}`]?.em} />
          </>
        )}
      </div>
      {novaMidia && <DialogoNovaMidia aberto tipoInicial={novaMidia} tipoFixo aoFechar={() => setNovaMidia(null)} aoCadastrar={(m) => { if (m.tipo === 'imagem') mudar({ capaMidiaId: m.id, capaUrl: null }); else mudar({ midiaId: m.id }); aoMudar(); }} />}
      {comoNovo && <DialogoComoNovo conteudo={inicial} aoFechar={() => setComoNovo(false)} />}
      <DialogoConfirmacao tamanho="admin" aberto={excluindo} aoFechar={() => setExcluindo(false)} aoConfirmar={() => void excluir()} titulo={ehRascunho ? 'Excluir este rascunho?' : 'Excluir este conteúdo definitivamente?'} mensagem={ehRascunho ? 'Ele não poderá ser recuperado.' : `"${inicial.titulo}" sai do aplicativo para todas as pessoas e não poderá ser recuperado. Se quiser guardar, arquive em vez de excluir.`} textoConfirmar={ehRascunho ? 'Excluir rascunho' : 'Excluir definitivamente'} textoCancelar={ehRascunho ? 'Manter rascunho' : 'Não excluir'} critico />
    </>
  );
}


/** Ação editorial autorizada (PROMPT 11, seção 4): o material é outro e vira conteúdo novo, em rascunho. */
function DialogoComoNovo({ conteudo, aoFechar }: { conteudo: Conteudo; aoFechar: () => void }) {
  const operador = useOperador();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const confirmar = async () => {
    setSalvando(true);
    setErro(null);
    try {
      const novo = await cadastrarComoNovo(operador, conteudo.id, motivo, dataCivil());
      mostrar({ tom: 'sucesso', mensagem: 'Conteúdo novo cadastrado como rascunho.' });
      aoFechar();
      void navegar(`/admin/conteudos/${novo.id}`);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      tamanho="admin"
      titulo="Cadastrar como conteúdo novo"
      descricao={`Uma cópia de "${conteudo.titulo}" começa em rascunho, com outra identidade. Para a distribuição, será inédita para todos. O original continua com o histórico.`}
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" carregando={salvando} textoCarregando="Cadastrando" onClick={() => void confirmar()}>
            Cadastrar conteúdo novo
          </Botao>
        </>
      }
    >
      <AreaTexto tamanho="admin" rotulo="Por que este material é outro conteúdo?" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} maxLength={300} erro={erro ?? undefined} obrigatorio ajuda="Por exemplo: nova gravação com outra reflexão, não só troca de áudio." />
    </Dialogo>
  );
}
