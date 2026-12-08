/**
 * B25 e B25A · Categorias e Autores (PROMPT 10, seção 16). Categorias e subcategorias por
 * módulo, com ordem, ativação e arquivamento; vínculos mostrados antes de excluir. Autores,
 * colaboradores, apresentadores e professores: a marca não depende de uma pessoa.
 */
import { useMemo, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Dialogo, DialogoConfirmacao } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { ICONES_APROVADOS } from '@/features/conteudos/icones';
import { BotoesOrdem, LINK, ListaVinculos, useBaseEditorial } from '@/features/editorial/comum';
import { usePermissao } from '@/hooks/usePermissao';
import { arquivarAutor, arquivarCategoria, excluirCategoria, moverCategoria, salvarAutor, salvarCategoria } from '@/services/editorial';
import type { Autor, BaseEditorial, Categoria, ModuloConteudo, PapelAutor } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { categoriasVazias, NOME_MODULO, vinculosDaCategoria, vinculosDoAutor } from '@/utils/editorial';
import { normalizar } from '@/utils/texto';

const MODULOS = Object.keys(NOME_MODULO) as ModuloConteudo[];
const ehModulo = (v: string | null): v is ModuloConteudo => !!v && v in NOME_MODULO;

interface LinhaCategoria {
  c: Categoria;
  nivel: 0 | 1;
  indice: number;
  irmas: number;
  vinculos: number;
}

export function Categorias() {
  const consulta = useBaseEditorial();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [parametros, setParametros] = useSearchParams();
  const [editando, setEditando] = useState<Categoria | null>(null);
  const [excluindo, setExcluindo] = useState<Categoria | null>(null);
  const base = consulta.dados;
  const modulo = ehModulo(parametros.get('modulo')) ? (parametros.get('modulo') as ModuloConteudo) : null;
  const vazias = parametros.get('filtro') === 'vazias';
  const destaque = parametros.get('categoria');
  const mostrarArquivadas = parametros.get('arquivadas') === '1';
  const idsVazias = useMemo(() => new Set(base ? categoriasVazias(base).map((c) => c.id) : []), [base]);

  const linhas = useMemo(() => {
    if (!base) return [];
    const lista: LinhaCategoria[] = [];
    const visivel = (c: Categoria) => (mostrarArquivadas || !c.arquivada) && (!vazias || idsVazias.has(c.id));
    for (const m of modulo ? [modulo] : MODULOS) {
      const principais = base.categorias.filter((c) => c.modulo === m && !c.paiId && (mostrarArquivadas || !c.arquivada)).sort((a, b) => a.ordem - b.ordem);
      principais.forEach((p, i) => {
        if (visivel(p) || base.categorias.some((f) => f.paiId === p.id && visivel(f))) lista.push({ c: p, nivel: 0, indice: i, irmas: principais.length, vinculos: vinculosDaCategoria(p.id, base).length });
        const filhas = base.categorias.filter((f) => f.paiId === p.id && (mostrarArquivadas || !f.arquivada)).sort((a, b) => a.ordem - b.ordem);
        filhas.forEach((f, k) => visivel(f) && lista.push({ c: f, nivel: 1, indice: k, irmas: filhas.length, vinculos: vinculosDaCategoria(f.id, base).length }));
      });
    }
    return lista;
  }, [base, modulo, vazias, idsVazias, mostrarArquivadas]);

  const definir = (k: string, v: string) => {
    const p = new URLSearchParams(parametros);
    if (v) p.set(k, v);
    else p.delete(k);
    setParametros(p, { replace: true });
  };
  const executar = async (f: () => Promise<unknown>, ok: string) => {
    try {
      await f();
      mostrar({ tom: 'sucesso', mensagem: ok });
      consulta.recarregar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };
  const nova = (): Categoria => ({ id: `cat-${crypto.randomUUID().slice(0, 8)}`, modulo: modulo ?? 'mente', nome: '', slug: '', descricao: null, icone: null, imagemUrl: null, paiId: null, ordem: 0, ativa: true });

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Categorias"
        descricao="Categorias e subcategorias de cada módulo. A ordem aqui é a ordem no aplicativo."
        acoes={
          permitido('categorias', 'criar') ? (
            <Botao tamanho="admin" icone={Plus} onClick={() => setEditando(nova())}>
              Nova categoria
            </Botao>
          ) : undefined
        }
      />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as categorias" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 tablet:grid-cols-2">
            <Seletor tamanho="admin" rotulo="Módulo" value={modulo ?? ''} onChange={(e) => definir('modulo', e.target.value)} opcaoVazia="Todos os módulos" opcoes={MODULOS.map((m) => ({ valor: m, texto: NOME_MODULO[m] }))} />
            <Seletor tamanho="admin" rotulo="Mostrar" value={vazias ? 'vazias' : ''} onChange={(e) => definir('filtro', e.target.value)} opcaoVazia="Todas" opcoes={[{ valor: 'vazias', texto: `Sem conteúdo publicado (${idsVazias.size})` }]} />
          </div>
          <CaixaSelecao tamanho="admin" rotulo="Mostrar categorias arquivadas" checked={mostrarArquivadas} onChange={(e) => definir('arquivadas', e.target.checked ? '1' : '')} />
          <Tabela<LinhaCategoria, string>
            legenda="Categorias"
            itens={linhas}
            chaveItem={(l) => l.c.id}
            vazio="Nenhuma categoria com esses filtros."
            colunas={[
              {
                chave: 'nome',
                titulo: 'Categoria',
                cabecalhoLinha: true,
                render: (l) => (
                  <span className={l.nivel ? 'pl-6' : ''}>
                    {l.nivel ? 'Subcategoria: ' : ''}
                    <span className={l.c.id === destaque ? 'font-semibold text-destaque' : 'font-semibold'}>{l.c.nome}</span>
                  </span>
                ),
              },
              { chave: 'modulo', titulo: 'Módulo', render: (l) => NOME_MODULO[l.c.modulo] },
              { chave: 'icone', titulo: 'Ícone', render: (l) => { const i = ICONES_APROVADOS.find((x) => x.chave === l.c.icone); return i ? <span className="inline-flex items-center gap-1"><i.icone aria-hidden size={18} />{i.nome}</span> : 'Do módulo'; } },
              { chave: 'usos', titulo: 'Usada em', render: (l) => (l.vinculos ? `${l.vinculos} ${l.vinculos === 1 ? 'item' : 'itens'}` : 'Nenhum'), alinhamento: 'direita' },
              { chave: 'situacao', titulo: 'Situação', render: (l) => <SeloStatus tom={l.c.arquivada ? 'neutro' : l.c.ativa ? (idsVazias.has(l.c.id) ? 'atencao' : 'sucesso') : 'neutro'} tamanho="admin">{l.c.arquivada ? 'Arquivada' : !l.c.ativa ? 'Desativada' : idsVazias.has(l.c.id) ? 'Ativa, sem conteúdo' : 'Ativa'}</SeloStatus> },
              {
                chave: 'acoes',
                titulo: 'Ações',
                render: (l) => (
                  <span className="flex flex-wrap gap-1">
                    {permitido('categorias', 'editar') && !l.c.arquivada && <BotoesOrdem indice={l.indice} total={l.irmas} rotulo={l.c.nome} aoMover={(d) => void executar(() => moverCategoria(operador, l.c.id, d), 'Ordem alterada.')} />}
                    {permitido('categorias', 'editar') && !l.c.arquivada && (
                      <Botao tamanho="adminPequeno" variante="secundario" icone={Pencil} onClick={() => setEditando(l.c)} aria-label={`Editar ${l.c.nome}`}>
                        Editar
                      </Botao>
                    )}
                    {permitido('categorias', 'arquivar') && (
                      <Botao tamanho="adminPequeno" variante="terciario" onClick={() => void executar(() => arquivarCategoria(operador, l.c.id, !l.c.arquivada), l.c.arquivada ? 'Categoria restaurada.' : 'Categoria arquivada.')} aria-label={`${l.c.arquivada ? 'Restaurar' : 'Arquivar'} ${l.c.nome}`}>
                        {l.c.arquivada ? 'Restaurar' : 'Arquivar'}
                      </Botao>
                    )}
                    {permitido('categorias', 'excluir') && (
                      <Botao tamanho="adminPequeno" variante="terciario" onClick={() => setExcluindo(l.c)} aria-label={`Excluir ${l.c.nome}`}>
                        Excluir
                      </Botao>
                    )}
                  </span>
                ),
              },
            ]}
          />
          <PalavrasChave base={base} />
        </div>
      )}
      {editando && base && <DialogoCategoria base={base} inicial={editando} aoFechar={() => setEditando(null)} aoSalvar={consulta.recarregar} />}
      {excluindo && base && (
        <DialogoConfirmacao
          tamanho="admin"
          aberto
          aoFechar={() => setExcluindo(null)}
          aoConfirmar={() => void executar(() => excluirCategoria(operador, excluindo.id), 'Categoria excluída.').then(() => setExcluindo(null))}
          titulo={`Excluir ${excluindo.nome}?`}
          mensagem={vinculosDaCategoria(excluindo.id, base).length ? `Ela é usada em ${vinculosDaCategoria(excluindo.id, base).length} registros e não pode ser excluída. Arquive ou mova os itens: ${vinculosDaCategoria(excluindo.id, base).slice(0, 5).map((v) => v.titulo).join('; ')}.` : 'Nenhum registro usa esta categoria. Ela não poderá ser recuperada.'}
          textoConfirmar="Excluir categoria"
          textoCancelar="Manter categoria"
          critico
        />
      )}
    </>
  );
}

function DialogoCategoria({ base, inicial, aoFechar, aoSalvar }: { base: BaseEditorial; inicial: Categoria; aoFechar: () => void; aoSalvar: () => void }) {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [c, setC] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const nova = !base.categorias.some((x) => x.id === inicial.id);
  const maes = base.categorias.filter((x) => x.modulo === c.modulo && !x.paiId && x.id !== c.id && !x.arquivada);
  const vinculos = nova ? [] : vinculosDaCategoria(c.id, base);
  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarCategoria(operador, c);
      mostrar({ tom: 'sucesso', mensagem: nova ? 'Categoria criada.' : 'Categoria salva.' });
      aoSalvar();
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };
  return (
    <Dialogo
      tamanho="admin"
      aberto
      aoFechar={aoFechar}
      titulo={nova ? 'Nova categoria' : `Editar ${inicial.nome}`}
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Salvando">
            Salvar categoria
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {nova && <Seletor tamanho="admin" rotulo="Módulo" value={c.modulo} onChange={(e) => setC({ ...c, modulo: e.target.value as ModuloConteudo, paiId: null })} opcoes={MODULOS.map((m) => ({ valor: m, texto: NOME_MODULO[m] }))} />}
        <Campo tamanho="admin" rotulo="Nome" value={c.nome} onChange={(e) => setC({ ...c, nome: e.target.value })} maxLength={60} obrigatorio />
        <AreaTexto tamanho="admin" rotulo="Descrição" value={c.descricao ?? ''} onChange={(e) => setC({ ...c, descricao: e.target.value || null })} rows={2} maxLength={200} ajuda="Aparece no cartão da categoria." />
        <Seletor tamanho="admin" rotulo="Ícone" value={c.icone ?? ''} onChange={(e) => setC({ ...c, icone: e.target.value || null })} opcaoVazia="Ícone do módulo" opcoes={ICONES_APROVADOS.map((i) => ({ valor: i.chave, texto: i.nome }))} ajuda="Somente ícones aprovados, sempre acompanhados do nome." />
        <Seletor tamanho="admin" rotulo="Categoria mãe" value={c.paiId ?? ''} onChange={(e) => setC({ ...c, paiId: e.target.value || null })} opcaoVazia="Nenhuma: é uma categoria principal" opcoes={maes.map((m) => ({ valor: m.id, texto: m.nome }))} />
        <CaixaSelecao tamanho="admin" rotulo="Ativa no aplicativo" checked={c.ativa} onChange={(e) => setC({ ...c, ativa: e.target.checked })} />
        {!nova && (
          <div className="flex flex-col gap-1">
            <p className="text-admin-rotulo font-semibold">Usada em</p>
            <ListaVinculos vinculos={vinculos.slice(0, 8)} vazio="Nenhum registro usa esta categoria." />
            {vinculos.length > 8 && <p className="text-admin-legenda text-texto-secundario">E mais {vinculos.length - 8}.</p>}
          </div>
        )}
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

/** Palavras-chave em uso, com quantos conteúdos as usam. Editadas no próprio conteúdo. */
function PalavrasChave({ base }: { base: BaseEditorial }) {
  const lista = useMemo(() => {
    const m = new Map<string, { termo: string; n: number }>();
    for (const c of base.conteudos) for (const p of c.palavrasChave) {
      const k = normalizar(p);
      m.set(k, { termo: m.get(k)?.termo ?? p, n: (m.get(k)?.n ?? 0) + 1 });
    }
    return [...m.values()].sort((a, b) => b.n - a.n || a.termo.localeCompare(b.termo, 'pt-BR'));
  }, [base]);
  return (
    <section aria-labelledby="palavras" className="flex flex-col gap-2">
      <CabecalhoSecao variante="admin" id="palavras" titulo="Palavras-chave em uso" descricao="Editadas em cada conteúdo. Clique para ver os conteúdos com a palavra." />
      {lista.length === 0 ? (
        <p className="text-admin-corpo text-texto-secundario">Nenhuma palavra-chave cadastrada.</p>
      ) : (
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {lista.map((p) => (
            <li key={p.termo}>
              <Link to={`/admin/conteudos/lista?q=${encodeURIComponent(p.termo)}`} className={LINK}>
                {p.termo} ({p.n})
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const PAPEIS: Array<{ valor: PapelAutor; texto: string }> = [
  { valor: 'autor', texto: 'Autor' },
  { valor: 'colaborador', texto: 'Colaborador' },
  { valor: 'apresentador', texto: 'Apresentador' },
  { valor: 'professor', texto: 'Professor' },
];

export function Autores() {
  const consulta = useBaseEditorial();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [editando, setEditando] = useState<Autor | null>(null);
  const base = consulta.dados;
  const alternar = async (a: Autor) => {
    try {
      await arquivarAutor(operador, a.id, a.ativo !== false);
      mostrar({ tom: 'sucesso', mensagem: a.ativo !== false ? `${a.nome} fora das novas escolhas.` : `${a.nome} disponível de novo.` });
      consulta.recarregar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Autores"
        descricao="Autores, colaboradores, apresentadores e professores dos créditos. A marca 365 Todo Santo Dia não depende de uma pessoa."
        acoes={
          permitido('autores', 'criar') ? (
            <Botao tamanho="admin" icone={Plus} onClick={() => setEditando({ id: `autor-${crypto.randomUUID().slice(0, 8)}`, nome: '', fotoUrl: null, apresentacao: null, papeis: ['autor'], ativo: true })}>
              Novo autor
            </Botao>
          ) : undefined
        }
      />
      <Alerta tom="informacao" titulo="Créditos verdadeiros" className="mb-6">
        Material de demonstração não pode ser atribuído ao Padre Alex. Fotografias só com autorização, na Fase 2.
      </Alerta>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os autores" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !base ? (
        <Carregando />
      ) : (
        <Tabela<Autor, string>
          legenda="Autores"
          itens={base.autores}
          chaveItem={(a) => a.id}
          vazio="Nenhum autor cadastrado."
          colunas={[
            { chave: 'nome', titulo: 'Nome', cabecalhoLinha: true, render: (a) => a.nome },
            { chave: 'papeis', titulo: 'Papéis', render: (a) => (a.papeis ?? ['autor']).map((p) => PAPEIS.find((x) => x.valor === p)?.texto ?? p).join(', ') },
            { chave: 'usos', titulo: 'Créditos', render: (a) => vinculosDoAutor(a.id, base).length, alinhamento: 'direita' },
            { chave: 'situacao', titulo: 'Situação', render: (a) => <SeloStatus tom={a.ativo === false ? 'neutro' : 'sucesso'} tamanho="admin">{a.ativo === false ? 'Arquivado' : 'Ativo'}</SeloStatus> },
            {
              chave: 'acoes',
              titulo: 'Ações',
              render: (a) => (
                <span className="flex flex-wrap gap-1">
                  {permitido('autores', 'editar') && (
                    <Botao tamanho="adminPequeno" variante="secundario" icone={Pencil} onClick={() => setEditando(a)} aria-label={`Editar ${a.nome}`}>
                      Editar
                    </Botao>
                  )}
                  {permitido('autores', 'arquivar') && (
                    <Botao tamanho="adminPequeno" variante="terciario" onClick={() => void alternar(a)} aria-label={`${a.ativo === false ? 'Restaurar' : 'Arquivar'} ${a.nome}`}>
                      {a.ativo === false ? 'Restaurar' : 'Arquivar'}
                    </Botao>
                  )}
                </span>
              ),
            },
          ]}
        />
      )}
      {editando && base && <DialogoAutor base={base} inicial={editando} aoFechar={() => setEditando(null)} aoSalvar={consulta.recarregar} />}
    </>
  );
}

function DialogoAutor({ base, inicial, aoFechar, aoSalvar }: { base: BaseEditorial; inicial: Autor; aoFechar: () => void; aoSalvar: () => void }) {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [a, setA] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const novo = !base.autores.some((x) => x.id === inicial.id);
  const papeis = a.papeis ?? ['autor'];
  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarAutor(operador, a);
      mostrar({ tom: 'sucesso', mensagem: 'Autor salvo.' });
      aoSalvar();
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };
  return (
    <Dialogo
      tamanho="admin"
      aberto
      aoFechar={aoFechar}
      titulo={novo ? 'Novo autor' : `Editar ${inicial.nome}`}
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={salvando} textoCarregando="Salvando">
            Salvar autor
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo tamanho="admin" rotulo="Nome" value={a.nome} onChange={(e) => setA({ ...a, nome: e.target.value })} maxLength={80} obrigatorio />
        <AreaTexto tamanho="admin" rotulo="Apresentação" value={a.apresentacao ?? ''} onChange={(e) => setA({ ...a, apresentacao: e.target.value || null })} rows={3} maxLength={400} />
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-admin-rotulo font-semibold">Papéis</legend>
          {PAPEIS.map((p) => (
            <CaixaSelecao key={p.valor} tamanho="admin" rotulo={p.texto} checked={papeis.includes(p.valor)} onChange={(e) => setA({ ...a, papeis: e.target.checked ? [...papeis, p.valor] : papeis.filter((x) => x !== p.valor) })} />
          ))}
        </fieldset>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
