/**
 * B14, B14A e B14N · Central editorial, Alimentação do aplicativo e Pendências editoriais
 * (PROMPT 10, seções 2, 3 e 20). Tudo calculado da base que o aplicativo lê: cada número leva
 * à lista com os mesmos critérios e cada pendência abre o registro a corrigir.
 */
import { useMemo, useState } from 'react';
import { Download, Eye, Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { EstadoErro } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { useOperador } from '@/features/administracao/comum';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { LINK } from '@/features/editorial/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { COLUNAS_EXPORTACAO_PENDENCIAS, exportarPendencias, listarAlteracoesRecentes, obterPainelEditorial } from '@/services/editorial';
import { mensagemDeErro } from '@/types/erros';
import { AREAS_APP, HORIZONTE_DIAS, ORDEM_AREAS, ROTULO_GRAVIDADE, ROTULO_NECESSIDADE, type AreaApp, type Necessidade, type TipoNecessidade } from '@/utils/editorial';
import { formatarDataHora } from '@/utils/formatacao';

const AGORA = 'Situação atual';
const PROXIMOS = `Próximos ${HORIZONTE_DIAS} dias`;
const TOM_GRAVIDADE = { erro: 'erro', atencao: 'atencao', informacao: 'informacao' } as const;

function usePainel() {
  const operador = useOperador();
  return useConsulta(() => obterPainelEditorial(operador), [operador]);
}

export function CentralEditorial() {
  const consulta = usePainel();
  const operador = useOperador();
  const permitido = usePermissao();
  const recentes = useConsulta(() => listarAlteracoesRecentes(operador, 8), [operador]);
  const d = consulta.dados;
  const i = d?.indicadores;
  const carregando = !d;
  const erro = consulta.situacao === 'erro';
  const metrica = (titulo: string, valor: number | undefined, para: string, periodo = AGORA) => <CartaoMetrica titulo={titulo} valor={valor ?? null} periodo={periodo} para={para} carregando={carregando} erro={erro} />;

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Central editorial"
        descricao="Tudo o que alimenta o aplicativo, numa só base. Cada número abre a lista correspondente."
        acoes={
          permitido('conteudos', 'criar') ? (
            <BotaoLink to="/admin/conteudos/novo?tipo=audio" tamanho="admin" icone={Plus}>
              Novo conteúdo
            </BotaoLink>
          ) : undefined
        }
      />
      {erro && <EstadoErro tamanho="admin" titulo="Não foi possível carregar a central" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} className="mb-6" />}

      <section aria-labelledby="sec-situacao" className="mb-8 flex flex-col gap-3">
        <CabecalhoSecao variante="admin" id="sec-situacao" titulo="Conteúdos por situação" />
        <div className="grid gap-3 celular:grid-cols-2 desktop:grid-cols-4">
          {metrica('Conteúdos cadastrados', i?.cadastrados, '/admin/conteudos/lista')}
          {metrica('Publicados', i?.porStatus.publicado, '/admin/conteudos/lista?status=publicado')}
          {metrica('Programados', i?.porStatus.programado, '/admin/conteudos/lista?status=programado')}
          {metrica('Aguardando publicação', i?.porStatus.aguardando_publicacao, '/admin/conteudos/lista?status=aguardando_publicacao')}
          {metrica('Rascunhos', i?.porStatus.rascunho, '/admin/conteudos/lista?status=rascunho')}
          {metrica('Incompletos', i?.incompletos, '/admin/conteudos/lista?filtro=incompletos')}
          {metrica('Despublicados', i?.porStatus.despublicado, '/admin/conteudos/lista?status=despublicado')}
          {metrica('Arquivados', i?.porStatus.arquivado, '/admin/conteudos/lista?status=arquivado')}
        </div>
      </section>

      <section aria-labelledby="sec-disponivel" className="mb-8 flex flex-col gap-3">
        <CabecalhoSecao variante="admin" id="sec-disponivel" titulo="Disponível para o assinante" descricao="Publicado e com a data de publicação alcançada." />
        <div className="grid gap-3 celular:grid-cols-2 desktop:grid-cols-4">
          {metrica('Áudios', i?.audios, '/admin/conteudos/lista?tipo=audio&disponivel=1')}
          {metrica('Vídeos', i?.videos, '/admin/conteudos/lista?tipo=video&disponivel=1')}
          {metrica('E-books', i?.ebooks, '/admin/conteudos/lista?tipo=ebook&disponivel=1')}
          {metrica('Materiais complementares', i?.materiais, '/admin/conteudos/lista?filtro=materiais&disponivel=1')}
          {metrica('Aulas', i?.aulas, '/admin/series?disponivel=1')}
          {metrica('Travessias e retiros', i?.jornadas, '/admin/travessias?disponivel=1')}
          {metrica('Perguntas do diário', i?.perguntas, '/admin/diario/perguntas?status=publicado')}
        </div>
      </section>

      <section aria-labelledby="sec-lacunas" className="mb-8 flex flex-col gap-3">
        <CabecalhoSecao variante="admin" id="sec-lacunas" titulo="Lacunas" />
        <div className="grid gap-3 celular:grid-cols-2 desktop:grid-cols-4">
          {metrica('Datas sem programação', i?.datasSemProgramacao.length, '/admin/editorial/calendario?vista=lista&lacunas=1', PROXIMOS)}
          {metrica('Categorias sem conteúdo', i?.categoriasVazias.length, '/admin/categorias?filtro=vazias')}
          {metrica('Pendências editoriais', d?.necessidades.length, '/admin/conteudos/pendencias', PROXIMOS)}
        </div>
        <p className="text-admin-legenda text-texto-secundario">Datas sem programação: dias sem Evangelho cadastrado ou sem pergunta do diário programada no calendário.</p>
      </section>

      <section aria-labelledby="sec-recentes" className="flex flex-col gap-3">
        <CabecalhoSecao variante="admin" id="sec-recentes" titulo="Alterações recentes" acao={<Link to="/admin/conteudos/alimentacao" className={LINK}>Ver alimentação do aplicativo</Link>} />
        <Tabela
          legenda="Alterações recentes"
          itens={recentes.dados ?? []}
          carregando={!recentes.dados}
          chaveItem={(a) => a.id}
          vazio="Nenhuma alteração da equipe ainda. O acervo está como na demonstração."
          colunas={[
            { chave: 'em', titulo: 'Quando', render: (a) => formatarDataHora(a.em) },
            { chave: 'quem', titulo: 'Quem', render: (a) => a.autor.nome },
            { chave: 'resumo', titulo: 'O quê', render: (a) => a.resumo, cabecalhoLinha: true },
          ]}
        />
      </section>
    </>
  );
}

export function AlimentacaoApp() {
  const consulta = usePainel();
  const permitido = usePermissao();
  const d = consulta.dados;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Alimentação do aplicativo" descricao="Cada área que o assinante vê, o que a alimenta e o que precisa de atenção." />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as áreas" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !d ? (
        <Carregando />
      ) : (
        <Tabela
          legenda="Alimentação do aplicativo por área"
          itens={d.areas}
          chaveItem={(a) => a.area}
          vazio="Nenhuma área encontrada."
          colunas={[
            { chave: 'area', titulo: 'Área', render: (a) => a.nome, cabecalhoLinha: true },
            { chave: 'conteudos', titulo: 'O que alimenta', render: (a) => a.conteudos },
            { chave: 'publicados', titulo: 'Publicados', render: (a) => a.publicados, alinhamento: 'direita' },
            { chave: 'programados', titulo: 'Programados', render: (a) => a.programados, alinhamento: 'direita' },
            { chave: 'incompletos', titulo: 'Incompletos', render: (a) => a.incompletos, alinhamento: 'direita' },
            { chave: 'ultima', titulo: 'Última atualização', render: (a) => (a.ultimaAtualizacao ? `${formatarDataHora(a.ultimaAtualizacao.em)} por ${a.ultimaAtualizacao.por}` : 'Como na demonstração') },
            {
              chave: 'necessidades',
              titulo: 'Necessidades',
              render: (a) =>
                a.necessidades ? (
                  <Link to={`/admin/conteudos/pendencias?area=${a.area}`} className={LINK}>
                    {a.necessidades} {a.necessidades === 1 ? 'pendência' : 'pendências'}
                  </Link>
                ) : (
                  'Nenhuma'
                ),
            },
            {
              chave: 'acoes',
              titulo: 'Ações',
              render: (a) => (
                <span className="flex flex-wrap gap-2">
                  <BotaoLink to={a.gerenciar} tamanho="adminPequeno" variante="secundario" aria-label={`Gerenciar ${a.nome}`}>
                    Gerenciar
                  </BotaoLink>
                  {permitido('conteudos', 'previsualizar') && (
                    <BotaoLink to={`/admin/previa?caminho=${encodeURIComponent(a.previa)}`} tamanho="adminPequeno" variante="terciario" icone={Eye} aria-label={`Pré-visualizar ${a.nome}`}>
                      Pré-visualizar
                    </BotaoLink>
                  )}
                </span>
              ),
            },
          ]}
        />
      )}
    </>
  );
}

const POR_PAGINA = 20;
const ehTipo = (v: string | null): v is TipoNecessidade => !!v && v in ROTULO_NECESSIDADE;
const ehArea = (v: string | null): v is AreaApp => !!v && v in AREAS_APP;

export function PendenciasEditoriais() {
  const consulta = usePainel();
  const operador = useOperador();
  const permitido = usePermissao();
  const [parametros, setParametros] = useSearchParams();
  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState(false);
  const tipo = ehTipo(parametros.get('tipo')) ? (parametros.get('tipo') as TipoNecessidade) : null;
  const area = ehArea(parametros.get('area')) ? (parametros.get('area') as AreaApp) : null;
  const todas = consulta.dados?.necessidades;
  const lista = useMemo(() => (todas ?? []).filter((n) => (!tipo || n.tipo === tipo) && (!area || n.area === area)), [todas, tipo, area]);
  const contagem = useMemo(() => {
    const m = new Map<TipoNecessidade, number>();
    for (const n of (todas ?? []).filter((x) => !area || x.area === area)) m.set(n.tipo, (m.get(n.tipo) ?? 0) + 1);
    return m;
  }, [todas, area]);
  const paginaAtual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / POR_PAGINA)));
  const descricaoFiltros = [tipo && ROTULO_NECESSIDADE[tipo], area && `área ${AREAS_APP[area].nome}`].filter(Boolean).join(', ') || 'nenhum';
  const definir = (chave: string, valor: string) => {
    const p = new URLSearchParams(parametros);
    if (valor) p.set(chave, valor);
    else p.delete(chave);
    setParametros(p, { replace: true });
    setPagina(1);
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Pendências editoriais" descricao={`O que falta para o aplicativo funcionar bem nos próximos ${HORIZONTE_DIAS} dias. Cada item abre o registro a corrigir.`} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível calcular as pendências" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !todas ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 tablet:grid-cols-2">
            <Seletor tamanho="admin" rotulo="Tipo de pendência" value={tipo ?? ''} onChange={(e) => definir('tipo', e.target.value)} opcaoVazia={`Todos os tipos (${[...contagem.values()].reduce((a, b) => a + b, 0)})`} opcoes={(Object.keys(ROTULO_NECESSIDADE) as TipoNecessidade[]).map((t) => ({ valor: t, texto: `${ROTULO_NECESSIDADE[t]} (${contagem.get(t) ?? 0})` }))} />
            <Seletor tamanho="admin" rotulo="Área do aplicativo" value={area ?? ''} onChange={(e) => definir('area', e.target.value)} opcaoVazia="Todas as áreas" opcoes={ORDEM_AREAS.map((a) => ({ valor: a, texto: AREAS_APP[a].nome }))} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-admin-corpo" role="status">
              {lista.length} {lista.length === 1 ? 'pendência' : 'pendências'}
            </p>
            {permitido('editorial', 'exportar') && (
              <Botao tamanho="adminPequeno" variante="secundario" icone={Download} onClick={() => setExportando(true)} disabled={lista.length === 0}>
                Exportar lista
              </Botao>
            )}
          </div>
          <Tabela<Necessidade, string>
            legenda="Pendências editoriais"
            itens={lista.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA)}
            chaveItem={(n) => n.id}
            vazio="Nenhuma pendência com esses filtros."
            colunas={[
              { chave: 'gravidade', titulo: 'Gravidade', render: (n) => <SeloStatus tom={TOM_GRAVIDADE[n.gravidade]} tamanho="admin">{ROTULO_GRAVIDADE[n.gravidade]}</SeloStatus> },
              { chave: 'tipo', titulo: 'Tipo', render: (n) => ROTULO_NECESSIDADE[n.tipo] },
              { chave: 'titulo', titulo: 'Registro', render: (n) => <span className="break-words">{n.titulo}</span>, cabecalhoLinha: true },
              { chave: 'detalhe', titulo: 'O que acontece', render: (n) => n.detalhe },
              { chave: 'area', titulo: 'Área', render: (n) => AREAS_APP[n.area].nome },
              {
                chave: 'abrir',
                titulo: 'Corrigir',
                render: (n) => (
                  <BotaoLink to={n.destino} tamanho="adminPequeno" variante="secundario" aria-label={`${n.textoDestino}: ${n.titulo}`}>
                    {n.textoDestino}
                  </BotaoLink>
                ),
              },
            ]}
          />
          <Paginacao pagina={paginaAtual} tamanho={POR_PAGINA} total={lista.length} aoMudar={setPagina} />
        </div>
      )}
      {exportando && (
        <DialogoExportacao
          aberto
          aoFechar={() => setExportando(false)}
          titulo="Exportar pendências editoriais"
          descricao={`Filtros: ${descricaoFiltros}. Situação calculada agora, para os próximos ${HORIZONTE_DIAS} dias.`}
          quantidade={lista.length}
          colunas={COLUNAS_EXPORTACAO_PENDENCIAS.map((c) => ({ chave: c.chave, titulo: c.titulo }))}
          aoExportar={(colunas) => exportarPendencias(operador, { tipo, area }, colunas, descricaoFiltros)}
        />
      )}
    </>
  );
}
