/**
 * B05 · Todos os assinantes (PROMPT 09, seções 11 a 13 e 37). Mesma base e mesmos
 * identificadores do aplicativo; filtros na URL; exportação só do que foi filtrado ou marcado.
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarClock, Download, ListPlus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Avatar } from '@/components/ui/Avatar';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { CaixaSelecao, GrupoOpcoes } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela, type ColunaTabela } from '@/components/ui/Tabela';
import { ROTULOS_SITUACAO, SeloSituacao, useOperador } from '@/features/administracao/comum';
import { AcoesMarcados, BotaoExcluirAssinante } from '@/features/administracao/DialogoConta';
import { DialogoExportacao } from '@/features/administracao/DialogoExportacao';
import { CriteriosEmUso, descreverCriterios, PainelFiltrosCRM, semChaves } from '@/features/administracao/FiltrosCRM';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { COLUNAS_EXPORTACAO_CRM, consultarCRM, exportarCRM, salvarSegmento, type LinhaCRM } from '@/services/gestao';
import type { CriteriosCRM, Ordenacao } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { criteriosDaBusca, criteriosNaBusca, type CampoOrdemCRM } from '@/utils/crm';
import { formatarData, formatarDataHora, formatarNumero, formatarTelefone } from '@/utils/formatacao';

const TAMANHO_PAGINA = 20;
const CAMPOS_ORDEM: CampoOrdemCRM[] = ['nome', 'numero', 'cadastro', 'vencimento', 'acesso'];
const ehCampo = (v: string | null): v is CampoOrdemCRM => !!v && (CAMPOS_ORDEM as string[]).includes(v);
/** Parâmetros de contexto que não são critério do CRM, mas acompanham a navegação. */
const CONTEXTO = ['periodo', 'de', 'ate', 'ordem', 'direcao', 'pagina'];

export function Assinantes() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const chave = parametros.toString();
  const criterios = useMemo(() => criteriosDaBusca(new URLSearchParams(chave)), [chave]);
  const campo = ehCampo(parametros.get('ordem')) ? (parametros.get('ordem') as CampoOrdemCRM) : 'nome';
  const direcao = parametros.get('direcao') === 'desc' ? 'desc' : 'asc';
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [exportando, setExportando] = useState(false);
  const [criandoSegmento, setCriandoSegmento] = useState(false);

  const consulta = useConsulta(() => consultarCRM(operador, { criterios, campo, direcao, pagina, tamanho: TAMANHO_PAGINA }), [operador, criterios, campo, direcao, pagina]);
  const dados = consulta.dados;
  const ctx = { planos: dados?.planos ?? [], segmentos: dados?.segmentos ?? [], etiquetas: dados?.etiquetas ?? [] };

  const aplicar = (c: CriteriosCRM, extras: Record<string, string | undefined> = {}) => {
    const novos = criteriosNaBusca(c);
    for (const k of CONTEXTO) {
      const v = k in extras ? extras[k] : k === 'pagina' ? undefined : (parametros.get(k) ?? undefined);
      if (v) novos.set(k, v);
    }
    setParametros(novos, { replace: true });
  };
  const ordenar = (o: Ordenacao<CampoOrdemCRM>) => aplicar(criterios, { ordem: o.campo, direcao: o.direcao });
  const veioDoPainel = parametros.has('periodo');
  const voltarPainel = `/admin?${new URLSearchParams([...parametros].filter(([k]) => ['periodo', 'de', 'ate', 'planoId', 'segmentoId'].includes(k))).toString()}`;

  const itensPagina = dados?.itens ?? [];
  const todosDaPaginaMarcados = itensPagina.length > 0 && itensPagina.every((r) => marcados.includes(r.assinante.id));
  const alternar = (id: string, marcar: boolean) => setMarcados((m) => (marcar ? [...new Set([...m, id])] : m.filter((x) => x !== id)));
  const abreFicha = permitido('crm');

  const colunas: ColunaTabela<LinhaCRM, string>[] = [
    {
      chave: 'marcar',
      titulo: 'Marcar',
      render: (r) => <CaixaSelecao tamanho="admin" rotulo={<span className="sr-only">Marcar {r.assinante.nome}</span>} checked={marcados.includes(r.assinante.id)} onChange={(e) => alternar(r.assinante.id, e.target.checked)} />,
    },
    {
      chave: 'nome',
      titulo: 'Nome',
      ordenavel: true,
      cabecalhoLinha: true,
      render: (r) => (
        <span className="flex items-center gap-3">
          <Avatar nome={r.assinante.nome} fotoUrl={r.assinante.fotoUrl} tamanho={40} decorativo />
          {abreFicha ? (
            <Link to={`/admin/assinantes/${r.assinante.id}`} className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">
              {r.assinante.nome}
            </Link>
          ) : (
            <span className="font-semibold">{r.assinante.nome}</span>
          )}
          {r.situacaoConta !== 'ativo' && <SeloStatus tom="atencao" tamanho="admin">Conta suspensa</SeloStatus>}
        </span>
      ),
    },
    ...(operador?.perfil === 'master'
      ? [{ chave: 'excluir', titulo: 'Excluir', render: (r: LinhaCRM) => <BotaoExcluirAssinante usuarioId={r.assinante.usuarioId} nome={r.assinante.nome} email={r.email} aoExcluir={() => { alternar(r.assinante.id, false); consulta.recarregar(); }} /> }]
      : []),
    { chave: 'numero', titulo: 'Número', ordenavel: true, render: (r) => r.assinante.numeroPublico },
    { chave: 'email', titulo: 'E-mail', render: (r) => r.email },
    { chave: 'telefone', titulo: 'Telefone', render: (r) => formatarTelefone(r.telefone) },
    { chave: 'plano', titulo: 'Plano', render: (r) => r.plano?.nome ?? 'Sem plano' },
    { chave: 'situacao', titulo: 'Situação', render: (r) => <SeloSituacao assinatura={r.assinatura} /> },
    { chave: 'cadastro', titulo: 'Ingresso', ordenavel: true, render: (r) => formatarData(r.cadastradoEm) },
    { chave: 'vencimento', titulo: 'Vencimento', ordenavel: true, render: (r) => (r.assinatura ? formatarData(r.assinatura.vencimento) : 'Não se aplica') },
    { chave: 'acesso', titulo: 'Último acesso', ordenavel: true, render: (r) => (r.ultimoAcessoEm ? formatarDataHora(r.ultimoAcessoEm) : 'Sem registro') },
    { chave: 'relacionamento', titulo: 'Relacionamento', render: (r) => (r.etiquetas.length ? r.etiquetas.map((e) => e.nome).join(', ') : 'Sem etiquetas') },
  ];

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Todos os assinantes"
        descricao="Contas do aplicativo, com a situação da assinatura e do relacionamento."
        antes={
          veioDoPainel ? (
            <BotaoLink to={voltarPainel} tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
              Voltar ao dashboard
            </BotaoLink>
          ) : undefined
        }
        acoes={
          <div className="flex flex-wrap gap-2">
            <BotaoLink tamanho="admin" variante="secundario" icone={CalendarClock} to={`/admin/assinantes?planoId=${PLANO_GRATIS}`}>
              Período grátis
            </BotaoLink>
            {permitido('segmentos', 'criar') && (
              <Botao tamanho="admin" variante="secundario" icone={ListPlus} onClick={() => setCriandoSegmento(true)} disabled={!dados || dados.total === 0}>
                Salvar como segmento
              </Botao>
            )}
            {permitido('assinantes', 'exportar') && (
              <Botao tamanho="admin" icone={Download} onClick={() => setExportando(true)} disabled={!dados || dados.total === 0}>
                Exportar
              </Botao>
            )}
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-4">
        <CampoBusca tamanho="admin" rotulo="Buscar assinante" placeholder="Nome, e-mail, telefone, número ou código de transação" valorInicial={criterios.busca ?? ''} aoBuscar={(termo) => aplicar({ ...criterios, busca: termo.trim() || undefined })} />
        <PainelFiltrosCRM criterios={criterios} aoMudar={(c) => aplicar(c)} {...ctx} />
        <CriteriosEmUso criterios={criterios} aoMudar={(c) => aplicar(c)} {...ctx} />
      </div>

      {criterios.planoId === PLANO_GRATIS && dados && (
        <p className="mb-4 text-admin-corpo">
          Nos 3 dias grátis agora: {formatarNumero(dados.gratis.abertos)}. Terminaram e não contrataram: {formatarNumero(dados.gratis.encerrados)}. Contrataram depois: {formatarNumero(dados.gratis.contrataram)}. Confirmaram que entraram no grupo do WhatsApp, entre os que não contrataram: {formatarNumero(dados.gratis.noGrupo)}.
        </p>
      )}

      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os assinantes" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-admin-corpo" role="status">
              {dados ? `${formatarNumero(dados.total)} ${dados.total === 1 ? 'pessoa encontrada' : 'pessoas encontradas'}` : 'Carregando'}
              {marcados.length > 0 && `. ${formatarNumero(marcados.length)} ${marcados.length === 1 ? 'marcada' : 'marcadas'}`}
            </p>
            <div className="flex flex-wrap gap-2">
              {itensPagina.length > 0 && (
                <Botao tamanho="adminPequeno" variante="secundario" onClick={() => itensPagina.forEach((r) => alternar(r.assinante.id, !todosDaPaginaMarcados))}>
                  {todosDaPaginaMarcados ? 'Desmarcar esta página' : 'Marcar esta página'}
                </Botao>
              )}
              {dados && dados.total > itensPagina.length && (
                <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setMarcados(dados.idsFiltrados)}>
                  Marcar todas as {formatarNumero(dados.total)}
                </Botao>
              )}
              <AcoesMarcados
                pessoas={itensPagina.filter((r) => marcados.includes(r.assinante.id)).map((r) => ({ usuarioId: r.assinante.usuarioId, nome: r.assinante.nome, email: r.email, telefone: r.telefone, situacao: r.situacaoConta === 'ativo' ? 'ativa' : 'suspensa' }))}
                aoFeito={(excluidas) => {
                  if (excluidas) setMarcados([]);
                  consulta.recarregar();
                }}
              />
              {marcados.length > 0 && (
                <Botao tamanho="adminPequeno" variante="terciario" onClick={() => setMarcados([])}>
                  Desmarcar todas
                </Botao>
              )}
            </div>
          </div>
          <Tabela
            legenda="Lista de assinantes"
            colunas={colunas}
            itens={itensPagina}
            chaveItem={(r) => r.assinante.id}
            ordenacao={{ campo, direcao }}
            aoOrdenar={(o) => ordenar(o as Ordenacao<CampoOrdemCRM>)}
            carregando={consulta.situacao === 'carregando'}
            vazio={<EstadoVazio titulo={Object.keys(criterios).length ? 'Nenhuma pessoa com esses filtros' : 'Ainda não há contas cadastradas'} descricao={Object.keys(criterios).length ? 'Revise a busca ou retire algum filtro.' : undefined} />}
          />
          {dados && dados.total > 0 && (
            <div className="mt-4">
              <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={dados.total} aoMudar={(p) => aplicar(criterios, { pagina: p > 1 ? String(p) : undefined })} />
            </div>
          )}
        </>
      )}

      {exportando && dados && (
        <DialogoExportacao
          aberto
          aoFechar={() => setExportando(false)}
          titulo="Exportar assinantes"
          descricao={marcados.length ? 'Só as pessoas marcadas entram no arquivo.' : 'Entram todas as pessoas do filtro atual.'}
          quantidade={marcados.length ? dados.idsFiltrados.filter((id) => marcados.includes(id)).length : dados.total}
          colunas={COLUNAS_EXPORTACAO_CRM}
          aoExportar={(cols) => exportarCRM(operador, { criterios, colunas: cols, selecionados: marcados, rotulosSituacao: ROTULOS_SITUACAO })}
        />
      )}
      {criandoSegmento && dados && (
        <DialogoNovoSegmento
          criterios={criterios}
          descricaoCriterios={descreverCriterios(criterios, ctx).map((c) => c.texto)}
          marcados={marcados}
          total={dados.total}
          aoFechar={() => setCriandoSegmento(false)}
          aoSalvar={async (segmento) => {
            if (!operador) return;
            await salvarSegmento(operador, segmento, true);
            mostrar({ tom: 'sucesso', mensagem: `Segmento "${segmento.nome}" criado.` });
            void navegar(`/admin/assinantes?segmentoId=${segmento.id}`);
          }}
        />
      )}
    </>
  );
}

type NovoSegmento = Parameters<typeof salvarSegmento>[1];

function DialogoNovoSegmento({ criterios, descricaoCriterios, marcados, total, aoFechar, aoSalvar }: { criterios: CriteriosCRM; descricaoCriterios: string[]; marcados: string[]; total: number; aoFechar: () => void; aoSalvar: (s: NovoSegmento) => Promise<void> }) {
  const operador = useOperador();
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [tipo, setTipo] = useState<'dinamico' | 'estatico'>(marcados.length ? 'estatico' : 'dinamico');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const nomeInvalido = nome.trim().length < 3;
  // Busca por texto e o próprio segmento não viram critério do novo segmento.
  const semBusca = semChaves(criterios, ['busca', 'segmentoId']);

  const salvar = async () => {
    if (nomeInvalido || !operador) return;
    setEnviando(true);
    setErro(null);
    const agora = new Date().toISOString();
    try {
      await aoSalvar({ id: crypto.randomUUID(), nome: nome.trim(), descricao: descricao.trim(), tipo, criterios: tipo === 'dinamico' ? semBusca : {}, membros: tipo === 'estatico' ? marcados : [], criadoEm: agora, criadoPor: operador.autor, atualizadoEm: agora });
      aoFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo="Salvar como segmento"
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={enviando} disabled={nomeInvalido || (tipo === 'estatico' && marcados.length === 0)}>
            Criar segmento
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo tamanho="admin" rotulo="Nome do segmento" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} obrigatorio erro={nome && nomeInvalido ? 'Use ao menos 3 letras.' : undefined} />
        <AreaTexto tamanho="admin" rotulo="Para que serve (opcional)" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={200} rows={2} />
        <GrupoOpcoes
          tamanho="admin"
          legenda="Quem entra"
          nome="tipo-segmento"
          valor={tipo}
          aoMudar={(v) => setTipo(v as 'dinamico' | 'estatico')}
          opcoes={[
            { valor: 'dinamico', texto: 'Dinâmico', descricao: `Recalculado sempre pelos filtros atuais. Hoje: ${formatarNumero(total)} pessoas.` },
            { valor: 'estatico', texto: 'Estático', descricao: marcados.length ? `Lista fixa com as ${formatarNumero(marcados.length)} pessoas marcadas.` : 'Marque pessoas na lista para criar uma lista fixa.' },
          ]}
        />
        {tipo === 'dinamico' && (
          <p className="text-admin-legenda text-texto-secundario">{descricaoCriterios.filter((t) => !t.startsWith('Busca') && !t.startsWith('Segmento')).join('; ') || 'Sem filtros: toda a base.'}</p>
        )}
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível criar o segmento" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
