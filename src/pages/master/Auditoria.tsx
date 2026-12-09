/**
 * Central de Logs e Auditoria (PROMPT 14, seções 18 a 21): C23 · Logs e auditoria, C24 · Registro,
 * C25 · Linha do tempo e C26 · Exportações. Exclusiva do ADM Master e não delegável. Nenhum
 * registro é editado ou apagado pela interface. Exportar e imprimir ficam registrados.
 */
import { useState, type FormEvent } from 'react';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { MODULOS } from '@/config/modulos';
import { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { exportarEventos, listarEventos, listarExportacoes, obterEvento, obterLinhaDoTempo, registrarImpressao } from '@/services/auditoria';
import { periodoPadraoLogs } from '@/services/plataforma';
import type { CategoriaAuditoria, EventoAuditoria, ModuloChave, OrigemAuditoria, ResultadoAuditoria } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { salvarNoAparelho } from '@/utils/arquivo';
import { CATEGORIAS_AUDITORIA, contarPorCategoria, nomeDoModulo, ROTULO_ORIGEM, ROTULO_RESULTADO, TOM_RESULTADO, type FiltroAuditoria } from '@/utils/auditoria';
import { formatarData, formatarDataHora, formatarHora, formatarNumero } from '@/utils/formatacao';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const TAMANHO = 25;
const CAMPOS = ['responsavel', 'numero', 'de', 'ate', 'horaDe', 'horaAte', 'categoria', 'modulo', 'acao', 'resultado', 'dispositivo', 'correlacao', 'chamado', 'origem'] as const;
const PERFIL: Record<EventoAuditoria['responsavel']['perfil'], string> = { assinante: 'Assinante', administrador: 'Administrador 365', master: 'ADM Master', sistema: 'Sistema', desconhecido: 'Não identificado' };

function AvisoExclusivo() {
  return (
    <Alerta tom="informacao" titulo="Área exclusiva do ADM Master" className="mb-6">
      Esta área não pode ser liberada a outros administradores. Registros do diário e de humor nunca aparecem aqui. Nenhum registro é editado ou apagado pela interface; nesta fase eles ficam neste aparelho, sem garantia de imutabilidade, e a proteção definitiva chega na segunda fase.
    </Alerta>
  );
}

function Resultado({ r }: { r: ResultadoAuditoria }) {
  return (
    <SeloStatus tom={TOM_RESULTADO[r]} tamanho="admin">
      {ROTULO_RESULTADO[r]}
    </SeloStatus>
  );
}

function filtroDaBusca(p: URLSearchParams): FiltroAuditoria {
  const v = (k: string) => p.get(k) || null;
  return {
    responsavel: v('responsavel') ?? undefined,
    numero: v('numero') ?? undefined,
    de: v('de'),
    ate: v('ate'),
    horaDe: v('horaDe'),
    horaAte: v('horaAte'),
    categoria: v('categoria') as CategoriaAuditoria | null,
    modulo: v('modulo') as ModuloChave | null,
    acao: v('acao'),
    resultado: v('resultado') as ResultadoAuditoria | null,
    dispositivo: v('dispositivo') as FiltroAuditoria['dispositivo'],
    correlacao: v('correlacao'),
    chamado: v('chamado'),
    origem: v('origem') as OrigemAuditoria | null,
  };
}

function descreverFiltro(p: URLSearchParams): string {
  const partes = CAMPOS.filter((k) => p.get(k)).map((k) => `${k}: ${p.get(k)}`);
  return partes.length ? partes.join('; ') : 'nenhum filtro';
}

/* ---------- C23 · Logs e auditoria ---------- */

export function Auditoria() {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [parametros, setParametros] = useSearchParams();
  // Sem nenhum filtro, vale o período padrão das Configurações gerais (C10).
  const padrao = useConsulta(() => periodoPadraoLogs(), []);
  const semFiltros = !CAMPOS.some((k) => parametros.get(k));
  const filtro: FiltroAuditoria = semFiltros && padrao.dados ? { ...filtroDaBusca(parametros), de: padrao.dados.de } : filtroDaBusca(parametros);
  const chave = JSON.stringify(filtro);
  const consulta = useConsulta(() => listarEventos(operador, filtro), [operador, chave]);
  const todos = useConsulta(() => listarEventos(operador, {}), [operador]);
  const [exportando, setExportando] = useState(false);
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const lista = consulta.dados ?? [];
  const atual = Math.min(pagina, Math.max(1, Math.ceil(lista.length / TAMANHO)));
  const descricao = semFiltros && padrao.dados ? `últimos ${padrao.dados.dias} dias (padrão das configurações)` : descreverFiltro(parametros);

  const aplicar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const novo = new URLSearchParams();
    for (const k of CAMPOS) {
      const v = String(f.get(k) ?? '').trim();
      if (v) novo.set(k, v);
    }
    setParametros(novo, { replace: true });
  };
  const definir = (k: string, v: string | null) => {
    const novo = new URLSearchParams(parametros);
    if (v) novo.set(k, v);
    else novo.delete(k);
    if (k !== 'pagina') novo.delete('pagina');
    setParametros(novo, { replace: true });
  };
  const exportar = async () => {
    setExportando(true);
    try {
      const arquivo = await exportarEventos(operador, filtro, descricao);
      salvarNoAparelho(arquivo.nome, arquivo.conteudo, 'text/csv');
      mostrar({ tom: 'sucesso', mensagem: `${formatarNumero(arquivo.quantidade)} eventos exportados. A exportação ficou registrada.` });
      todos.recarregar();
    } catch (x) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(x) });
    } finally {
      setExportando(false);
    }
  };
  const imprimir = async () => {
    try {
      await registrarImpressao(operador, descricao);
      window.print();
    } catch (x) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(x) });
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        sobretitulo="ADM Master FloxHub"
        titulo="Logs e auditoria"
        descricao="Autenticação, sessões, acessos, operações administrativas, permissões, publicações, finanças, split, saques, automações, exportações, suporte, integrações, erros e sincronização."
        acoes={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Botao tamanho="admin" icone={Download} onClick={() => void exportar()} carregando={exportando} disabled={!lista.length}>
              Exportar CSV
            </Botao>
            <Botao tamanho="admin" variante="secundario" icone={Printer} onClick={() => void imprimir()} disabled={!lista.length}>
              Imprimir ou PDF
            </Botao>
            <BotaoLink to="/master/auditoria/exportacoes" tamanho="admin" variante="secundario">
              Exportações
            </BotaoLink>
          </div>
        }
      />
      <AvisoExclusivo />
      <form key={parametros.toString()} onSubmit={aplicar} aria-label="Filtros da auditoria" className="mb-6 flex flex-col gap-4 rounded-grande border border-borda bg-superficie p-5 print:hidden">
        <div className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-4">
          <Campo tamanho="admin" rotulo="Usuário ou administrador" name="responsavel" defaultValue={parametros.get('responsavel') ?? ''} ajuda="Nome ou identificador." />
          <Campo tamanho="admin" rotulo="Número de assinante" name="numero" defaultValue={parametros.get('numero') ?? ''} />
          <Campo tamanho="admin" rotulo="De" name="de" type="date" defaultValue={parametros.get('de') ?? ''} />
          <Campo tamanho="admin" rotulo="Até" name="ate" type="date" defaultValue={parametros.get('ate') ?? ''} />
          <Campo tamanho="admin" rotulo="A partir de (horário de Recife)" name="horaDe" type="time" defaultValue={parametros.get('horaDe') ?? ''} />
          <Campo tamanho="admin" rotulo="Até (horário de Recife)" name="horaAte" type="time" defaultValue={parametros.get('horaAte') ?? ''} />
          <Seletor tamanho="admin" rotulo="Categoria" name="categoria" defaultValue={parametros.get('categoria') ?? ''} opcoes={[{ valor: '', texto: 'Todas' }, ...(Object.keys(CATEGORIAS_AUDITORIA) as CategoriaAuditoria[]).map((c) => ({ valor: c, texto: CATEGORIAS_AUDITORIA[c] }))]} />
          <Seletor tamanho="admin" rotulo="Módulo" name="modulo" defaultValue={parametros.get('modulo') ?? ''} opcoes={[{ valor: '', texto: 'Todos' }, ...(Object.keys(MODULOS) as ModuloChave[]).map((m) => ({ valor: m, texto: MODULOS[m].nome }))]} />
          <Campo tamanho="admin" rotulo="Ação" name="acao" defaultValue={parametros.get('acao') ?? ''} ajuda="Por exemplo: exportar." />
          <Seletor tamanho="admin" rotulo="Resultado" name="resultado" defaultValue={parametros.get('resultado') ?? ''} opcoes={[{ valor: '', texto: 'Todos' }, ...(Object.keys(ROTULO_RESULTADO) as ResultadoAuditoria[]).map((r) => ({ valor: r, texto: ROTULO_RESULTADO[r] }))]} />
          <Seletor tamanho="admin" rotulo="Dispositivo reportado" name="dispositivo" defaultValue={parametros.get('dispositivo') ?? ''} opcoes={[{ valor: '', texto: 'Todos' }, { valor: 'celular', texto: 'Celular' }, { valor: 'tablet', texto: 'Tablet' }, { valor: 'computador', texto: 'Computador' }]} />
          <Seletor tamanho="admin" rotulo="Origem" name="origem" defaultValue={parametros.get('origem') ?? ''} opcoes={[{ valor: '', texto: 'Todas' }, ...(Object.keys(ROTULO_ORIGEM) as OrigemAuditoria[]).map((o) => ({ valor: o, texto: ROTULO_ORIGEM[o] }))]} />
          <Campo tamanho="admin" rotulo="Identificador de correlação" name="correlacao" defaultValue={parametros.get('correlacao') ?? ''} />
          <Campo tamanho="admin" rotulo="Chamado relacionado" name="chamado" defaultValue={parametros.get('chamado') ?? ''} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Botao type="submit" tamanho="admin">
            Filtrar
          </Botao>
          <Botao type="button" tamanho="admin" variante="secundario" onClick={() => setParametros(new URLSearchParams(), { replace: true })}>
            Limpar filtros
          </Botao>
        </div>
      </form>
      <section aria-labelledby="sec-aud-categorias" className="mb-6 flex flex-col gap-3 print:hidden">
        <CabecalhoSecao variante="admin" id="sec-aud-categorias" titulo="Por categoria" descricao="Todos os registros, sem filtro. Cada número abre a lista da categoria." />
        <ul className="flex flex-wrap gap-2">
          {contarPorCategoria(todos.dados ?? []).map((c) => (
            <li key={c.categoria}>
              <button type="button" onClick={() => definir('categoria', c.categoria)} className="toque-minimo inline-flex items-center gap-2 rounded-total border border-borda bg-superficie px-3 text-admin-corpo foco-visivel hover:border-primaria">
                {c.nome}
                <span className="font-semibold numeros-tabulares">{formatarNumero(c.quantidade)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os registros" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <p className="mb-3 text-admin-corpo text-texto-secundario" aria-live="polite">
            {`${formatarNumero(lista.length)} registros. Filtros: ${descricao}.`}
          </p>
          <TabelaEventos itens={lista.slice((atual - 1) * TAMANHO, atual * TAMANHO)} carregando={consulta.situacao === 'carregando'} legenda="Registros de auditoria" />
          {lista.length > TAMANHO && <Paginacao pagina={atual} total={lista.length} tamanho={TAMANHO} aoMudar={(p) => definir('pagina', String(p))} />}
        </>
      )}
    </>
  );
}

function TabelaEventos({ itens, carregando, legenda }: { itens: EventoAuditoria[]; carregando?: boolean; legenda: string }) {
  return (
    <Tabela
      legenda={legenda}
      carregando={carregando}
      colunas={[
        {
          chave: 'em',
          titulo: 'Quando',
          cabecalhoLinha: true,
          render: (e) => (
            <Link to={`/master/auditoria/${encodeURIComponent(e.id)}`} className={link}>
              {formatarDataHora(e.em)}
            </Link>
          ),
        },
        { chave: 'cat', titulo: 'Categoria', render: (e) => CATEGORIAS_AUDITORIA[e.categoria] },
        { chave: 'acao', titulo: 'Ação', render: (e) => e.acao },
        {
          chave: 'quem',
          titulo: 'Responsável',
          render: (e) =>
            e.responsavel.id ? (
              <Link to={`/master/auditoria/linha-do-tempo/${encodeURIComponent(e.responsavel.id)}`} className={link}>
                {e.responsavel.nome}
              </Link>
            ) : (
              e.responsavel.nome
            ),
        },
        { chave: 'res', titulo: 'Resultado', render: (e) => <Resultado r={e.resultado} /> },
        { chave: 'rec', titulo: 'Recurso', render: (e) => e.recurso?.rotulo ?? 'Não se aplica' },
        { chave: 'ori', titulo: 'Origem', render: (e) => `${ROTULO_ORIGEM[e.origem]}${e.demonstracao ? ' · exemplo da demonstração' : ''}` },
      ]}
      itens={itens}
      chaveItem={(e) => e.id}
      vazio={<EstadoVazio titulo="Nenhum registro com esses filtros" descricao="Mude ou limpe os filtros." />}
    />
  );
}

/* ---------- C24 · Registro ---------- */

export function RegistroAuditoria() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const consulta = useConsulta(() => obterEvento(operador, id), [operador, id]);
  const voltar = (
    <BotaoLink to="/master/auditoria" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Logs e auditoria
    </BotaoLink>
  );
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o registro" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  const d = consulta.dados;
  if (!d) return <CabecalhoPagina variante="admin" titulo="Registro não encontrado" descricao="Confira o endereço ou volte à lista." antes={voltar} />;
  const e = d.evento;
  const campos: Array<[string, string]> = [
    ['Identificador', e.id],
    ['Categoria', CATEGORIAS_AUDITORIA[e.categoria]],
    ['Ação', e.acao],
    ['Data', formatarData(e.em)],
    ['Horário (Recife)', formatarHora(e.em)],
    ['Responsável', e.responsavel.nome],
    ['Perfil', PERFIL[e.responsavel.perfil]],
    ['Módulo', nomeDoModulo(e.modulo)],
    ['Recurso', e.recurso ? `${e.recurso.rotulo} (${e.recurso.tipo})` : 'Não se aplica'],
    ['Resultado', ROTULO_RESULTADO[e.resultado]],
    ['Identificador de correlação', e.correlacao ?? 'Nenhum'],
    ['Origem', ROTULO_ORIGEM[e.origem]],
    ['Número de assinante', e.assinanteNumero ?? 'Não se aplica'],
    ['Chamado relacionado', e.chamadoId ?? 'Nenhum'],
    ['Dispositivo reportado', e.contexto?.dispositivo ?? 'Não informado'],
    ['Conexão', e.contexto?.online === null || e.contexto?.online === undefined ? 'Não informada' : e.contexto.online ? 'Com internet' : 'Sem internet'],
    ['Versão do aplicativo', e.contexto?.versao ?? 'Não informada'],
  ];
  return (
    <>
      <CabecalhoPagina variante="admin" titulo={`${CATEGORIAS_AUDITORIA[e.categoria]}: ${e.acao}`} descricao={`${formatarDataHora(e.em)} · ${e.responsavel.nome}`} antes={voltar} />
      {e.demonstracao && (
        <Alerta tom="informacao" titulo="Exemplo da demonstração" className="mb-4">
          Este registro foi criado para mostrar a categoria. Não corresponde a uma ocorrência real.
        </Alerta>
      )}
      <div className="flex flex-col gap-8">
        <dl className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
          {campos.map(([t, v]) => (
            <div key={t} className="min-w-0 rounded-medio border border-borda bg-superficie p-4">
              <dt className="text-admin-legenda text-texto-secundario">{t}</dt>
              <dd className="text-admin-corpo font-semibold wrap-anywhere">{v}</dd>
            </div>
          ))}
        </dl>
        <section aria-labelledby="sec-reg-detalhe" className="flex flex-col gap-2">
          <CabecalhoSecao variante="admin" id="sec-reg-detalhe" titulo="Detalhe" descricao="Só o que foi feito, por quem e em quê. Nunca senha, token, cartão, diário ou registro emocional." />
          <p className="rounded-medio border border-borda bg-superficie p-4 text-admin-corpo wrap-anywhere">{e.detalhe}</p>
        </section>
        {e.correlacao && (
          <section aria-labelledby="sec-reg-rel" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-reg-rel" titulo="Registros relacionados" descricao="Mesmo identificador de correlação." />
            <TabelaEventos itens={d.relacionados} legenda="Registros relacionados" />
          </section>
        )}
      </div>
    </>
  );
}

/* ---------- C25 · Linha do tempo ---------- */

export function LinhaDoTempoAuditoria() {
  const { usuarioId = '' } = useParams();
  const operador = useOperador();
  const consulta = useConsulta(() => obterLinhaDoTempo(operador, usuarioId), [operador, usuarioId]);
  const voltar = (
    <BotaoLink to="/master/auditoria" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Logs e auditoria
    </BotaoLink>
  );
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível montar a linha do tempo" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando />;
  const d = consulta.dados;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo={`Linha do tempo · ${d.nome}`} descricao="Atividades registradas desta pessoa, da mais antiga à mais recente." antes={voltar} />
      {d.eventos.length === 0 ? (
        <EstadoVazio titulo="Nenhuma atividade registrada" descricao="Esta pessoa ainda não tem registros na auditoria." />
      ) : (
        <ol className="flex flex-col gap-3">
          {d.eventos.map((e) => (
            <li key={e.id} className="flex flex-col gap-1 rounded-medio border border-borda bg-superficie p-4">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-admin-corpo">
                <Link to={`/master/auditoria/${encodeURIComponent(e.id)}`} className={link}>
                  {formatarDataHora(e.em)}
                </Link>
                <span className="font-semibold">{`${CATEGORIAS_AUDITORIA[e.categoria]}: ${e.acao}`}</span>
                <Resultado r={e.resultado} />
              </p>
              <p className="text-admin-corpo text-texto-secundario wrap-anywhere">{e.detalhe}</p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

/* ---------- C26 · Exportações ---------- */

export function ExportacoesAuditoria() {
  const operador = useOperador();
  const consulta = useConsulta(() => listarExportacoes(operador), [operador]);
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Exportações"
        descricao="Toda exportação e impressão da plataforma, de qualquer módulo, com quem fez e quais filtros usou. Excel por CSV e PDF pela impressão do navegador; formatos nativos ficam para a segunda fase (PD-156)."
        antes={
          <BotaoLink to="/master/auditoria" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Logs e auditoria
          </BotaoLink>
        }
        acoes={
          <BotaoLink to="/master/auditoria" tamanho="admin">
            Nova exportação da auditoria
          </BotaoLink>
        }
      />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as exportações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <TabelaEventos itens={consulta.dados ?? []} carregando={consulta.situacao === 'carregando'} legenda="Exportações registradas" />
      )}
    </>
  );
}
