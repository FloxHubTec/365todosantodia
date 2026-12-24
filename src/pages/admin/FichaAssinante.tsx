/**
 * B06 · Ficha do assinante (PROMPT 09, seções 14 a 17). Cada seção respeita a permissão de quem
 * está conectado. Nunca mostra diário, humor, anotações pessoais, senhas ou dados de cartão.
 */
import { useState, type ReactElement, type ReactNode } from 'react';
import { ArrowLeft, KeyRound, MessageSquarePlus, Plus, X } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Abas } from '@/components/ui/Abas';
import { Alerta } from '@/components/ui/Alerta';
import { Avatar } from '@/components/ui/Avatar';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { SeloSituacao, useOperador } from '@/features/administracao/comum';
import { BotaoExcluirAssinante } from '@/features/administracao/DialogoConta';
import { EVENTO_ASSINATURA, METODO_PAGAMENTO, OPERACAO_PAGAMENTO, SITUACAO_CONTA, SITUACAO_PAGAMENTO } from '@/features/assinaturas/situacao';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { listarObservacoes, marcarEtiqueta, obterFicha, salvarObservacao, type FichaAssinante as Ficha } from '@/services/gestao';
import { abrirChamadoPelaEquipe } from '@/services/suporte';
import type { CategoriaChamado, CategoriaObservacao, ObservacaoAdministrativa, PrioridadeChamado } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { formatarData, formatarDataHora, formatarMoeda, formatarNumero, formatarTelefone } from '@/utils/formatacao';
import { CATEGORIA_CHAMADO, PRIORIDADE_CHAMADO, STATUS_CHAMADO, TIPO_OCORRENCIA } from '@/utils/suporte';

const SECOES = ['identificacao', 'assinatura', 'financeiro', 'engajamento', 'relacionamento', 'suporte'] as const;
const CATEGORIA_OBSERVACAO: Record<CategoriaObservacao, string> = { atendimento: 'Atendimento', relacionamento: 'Relacionamento', assinatura: 'Assinatura', acesso: 'Acesso', outros: 'Outros' };

function Dados({ itens }: { itens: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-admin-corpo tablet:grid-cols-2 notebook:grid-cols-3">
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo} className="flex min-w-0 flex-col">
          <dt className="text-admin-rotulo text-texto-secundario">{rotulo}</dt>
          <dd className="min-w-0 font-semibold wrap-anywhere">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FichaAssinante() {
  const { id = '' } = useParams();
  const [parametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const navegar = useNavigate();
  const consulta = useConsulta(() => obterFicha(operador, id), [operador, id]);
  const ficha = consulta.dados;
  const secao = parametros.get('secao');

  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir a ficha" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!ficha) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Assinante não encontrado" descricao="A conta pode ter sido removida ou o endereço está incompleto." acao={<BotaoLink to="/admin/assinantes" tamanho="admin">Ver todos os assinantes</BotaoLink>} />;

  const r = ficha.registro;
  const abas = [
    { id: 'identificacao', titulo: 'Identificação', conteudo: <Identificacao ficha={ficha} /> },
    { id: 'assinatura', titulo: 'Assinatura', conteudo: <SecaoAssinatura ficha={ficha} /> },
    permitido('financeiro') && { id: 'financeiro', titulo: 'Financeiro', conteudo: <SecaoFinanceiro ficha={ficha} /> },
    permitido('engajamento') && { id: 'engajamento', titulo: 'Engajamento', conteudo: <SecaoEngajamento ficha={ficha} /> },
    { id: 'relacionamento', titulo: 'Relacionamento', conteudo: <SecaoRelacionamento ficha={ficha} aoMudar={consulta.recarregar} /> },
    permitido('suporte') && { id: 'suporte', titulo: 'Suporte', conteudo: <SecaoSuporte ficha={ficha} aoMudar={consulta.recarregar} /> },
  ].filter((a): a is { id: string; titulo: string; conteudo: ReactElement } => !!a);

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={r.assinante.nome}
        descricao={`${r.assinante.numeroPublico} · ${r.plano?.nome ?? 'Sem plano'}`}
        antes={
          <BotaoLink to="/admin/assinantes" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Todos os assinantes
          </BotaoLink>
        }
        acoes={
          <div className="flex flex-wrap items-center gap-2">
            <SeloSituacao assinatura={r.assinatura} />
            {permitido('acessos') && (
              <BotaoLink to={`/admin/acessos/${r.assinante.id}`} tamanho="admin" variante="secundario" icone={KeyRound}>
                Gestão de acesso
              </BotaoLink>
            )}
            <BotaoExcluirAssinante usuarioId={r.assinante.usuarioId} nome={r.assinante.nome} email={r.email} aoExcluir={() => void navegar('/admin/assinantes', { replace: true })} />
          </div>
        }
      />
      <p className="mb-4 text-admin-legenda text-texto-secundario">Diário, registros emocionais e anotações pessoais são privados e não aparecem na administração.</p>
      <Abas rotulo="Seções da ficha" variante="admin" abas={abas} abaInicial={SECOES.find((s) => s === secao && abas.some((a) => a.id === s))} />
    </>
  );
}

function Identificacao({ ficha }: { ficha: Ficha }) {
  const r = ficha.registro;
  const contratacao = [...ficha.eventos].reverse().find((e) => e.tipo === 'contratacao');
  return (
    <div className="flex flex-col gap-6 tablet:flex-row">
      <Avatar nome={r.assinante.nome} fotoUrl={r.assinante.fotoUrl} tamanho={96} />
      <Dados
        itens={[
          ['Nome completo', r.assinante.nome],
          ['Número do assinante', r.assinante.numeroPublico],
          ['E-mail', r.email],
          ['Telefone', formatarTelefone(r.telefone)],
          ['Cadastro', formatarData(r.cadastradoEm)],
          ['Assinante desde', contratacao ? formatarData(contratacao.em) : 'Ainda não contratou'],
          ['Situação da conta', SITUACAO_CONTA[r.situacaoConta]],
          ['Aceita comunicações', r.aceitaComunicacoes ? 'Sim' : 'Não'],
        ]}
      />
    </div>
  );
}

function SecaoAssinatura({ ficha }: { ficha: Ficha }) {
  const { assinatura: a, plano } = ficha.registro;
  if (!a) return <EstadoVazio titulo="Sem assinatura" descricao="Esta conta ainda não contratou um plano." />;
  const c = a.condicoes;
  const gratis = a.planoId === PLANO_GRATIS;
  const historico = ficha.eventos.filter((e) => ['periodo_gratis', 'contratacao', 'alteracao_aplicada', 'renovacao', 'reativacao', 'cancelamento'].includes(e.tipo));
  return (
    <div className="flex flex-col gap-6">
      {a.origem === 'liberacao_excepcional' && (
        <Alerta tom="informacao" titulo="Acesso liberado pela equipe">
          Esta vigência veio de uma liberação excepcional registrada, sem pagamento.
        </Alerta>
      )}
      <Dados
        itens={[
          ['Plano atual', plano?.nome ?? 'Plano removido'],
          ['Versão contratada', c ? `Versão ${c.planoVersao}` : 'Não registrada'],
          ['Situação', <SeloSituacao key="s" assinatura={a} />],
          ['Início', formatarData(a.inicio)],
          ['Vencimento', formatarData(a.vencimento)],
          ['Cobrança', gratis ? 'Sem cobrança' : c?.cobranca === 'recorrente' ? 'Recorrente' : 'Pagamento único'],
          ['Renovação automática', a.recorrente ? 'Ligada' : 'Desligada'],
          ['Valor contratado', gratis ? 'Grátis' : c ? formatarMoeda(c.valorCentavos) : 'Não registrado'],
        ]}
      />
      <section aria-labelledby="ficha-beneficios">
        <CabecalhoSecao variante="admin" nivel={3} id="ficha-beneficios" titulo="Benefícios contratados" />
        <ul className="list-disc pl-6 text-admin-corpo">{(c?.beneficios ?? plano?.beneficios ?? []).map((b) => <li key={b}>{b}</li>)}</ul>
      </section>
      <section aria-labelledby="ficha-historico-planos">
        <CabecalhoSecao variante="admin" nivel={3} id="ficha-historico-planos" titulo="Histórico da assinatura" />
        <Tabela
          legenda="Histórico da assinatura"
          colunas={[
            { chave: 'em', titulo: 'Data', render: (e) => formatarData(e.em) },
            { chave: 'tipo', titulo: 'Evento', render: (e) => EVENTO_ASSINATURA[e.tipo] },
            { chave: 'motivo', titulo: 'Motivo informado', render: (e) => e.motivo ?? (e.tipo === 'cancelamento' ? 'Não informado' : '') },
          ]}
          itens={historico}
          chaveItem={(e) => e.id}
          vazio={<EstadoVazio titulo="Sem eventos registrados" />}
        />
      </section>
    </div>
  );
}

function SecaoFinanceiro({ ficha }: { ficha: Ficha }) {
  const contar = (t: string) => ficha.eventos.filter((e) => e.tipo === t).length;
  const reembolsos = ficha.pagamentos.filter((p) => p.reembolso);
  return (
    <div className="flex flex-col gap-6">
      <Dados
        itens={[
          ['Contratações', formatarNumero(contar('contratacao'))],
          ['Renovações', formatarNumero(contar('renovacao'))],
          ['Reativações', formatarNumero(contar('reativacao'))],
          ['Cancelamentos', formatarNumero(contar('cancelamento'))],
          ['Pedidos de reembolso', formatarNumero(reembolsos.length)],
        ]}
      />
      <Tabela
        legenda="Pagamentos e transações"
        colunas={[
          { chave: 'codigo', titulo: 'Cobrança', cabecalhoLinha: true, render: (p) => p.codigo },
          { chave: 'data', titulo: 'Data', render: (p) => formatarDataHora(p.criadoEm) },
          { chave: 'operacao', titulo: 'Operação', render: (p) => OPERACAO_PAGAMENTO[p.operacao] },
          { chave: 'plano', titulo: 'Plano', render: (p) => `${p.condicoes.planoNome} (versão ${p.condicoes.planoVersao})` },
          { chave: 'metodo', titulo: 'Forma', render: (p) => (p.parcelas > 1 ? `${METODO_PAGAMENTO[p.metodo]} em ${p.parcelas}x` : METODO_PAGAMENTO[p.metodo]) },
          { chave: 'valor', titulo: 'Valor', alinhamento: 'direita', render: (p) => formatarMoeda(p.valorCentavos) },
          { chave: 'situacao', titulo: 'Situação', render: (p) => <SeloStatus tom={SITUACAO_PAGAMENTO[p.situacao].tom} tamanho="admin">{SITUACAO_PAGAMENTO[p.situacao].texto}</SeloStatus> },
        ]}
        itens={ficha.pagamentos}
        chaveItem={(p) => p.id}
        vazio={<EstadoVazio titulo="Nenhum pagamento registrado" />}
      />
      <p className="text-admin-legenda text-texto-secundario">Pagamentos demonstrativos. Dados de cartão não são guardados nem exibidos.</p>
    </div>
  );
}

function SecaoEngajamento({ ficha }: { ficha: Ficha }) {
  const e = ficha.engajamento;
  return (
    <div className="flex flex-col gap-4">
      <Dados
        itens={[
          ['Último acesso conhecido', ficha.registro.ultimoAcessoEm ? formatarDataHora(ficha.registro.ultimoAcessoEm) : 'Sem registro'],
          ['Conteúdos disponibilizados', formatarNumero(e.distribuidos)],
          ['Conteúdos iniciados', formatarNumero(e.iniciados)],
          ['Conteúdos concluídos', formatarNumero(e.concluidos)],
          ['Jornadas iniciadas', formatarNumero(e.jornadasIniciadas)],
          ['Jornadas concluídas', formatarNumero(e.jornadasConcluidas)],
          ['Última atividade registrada', e.ultimaAtividade ? formatarDataHora(e.ultimaAtividade) : 'Sem registro'],
        ]}
      />
      <p className="text-admin-legenda text-texto-secundario">Mostra só uso de conteúdos. Diário, humor, gratidão, metas e anotações nunca entram aqui.</p>
    </div>
  );
}

function SecaoRelacionamento({ ficha, aoMudar }: { ficha: Ficha; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const r = ficha.registro;
  const [nova, setNova] = useState('');
  const manuais = r.etiquetas.filter((e) => e.tipo === 'manual');
  const disponiveis = ficha.etiquetasDisponiveis.filter((e) => !manuais.some((m) => m.id === e.id));

  const marcar = async (etiquetaId: string, sim: boolean) => {
    try {
      await marcarEtiqueta(operador, r.assinante.id, etiquetaId, sim);
      setNova('');
      aoMudar();
    } catch (e) {
      mostrar({ tom: 'erro', mensagem: mensagemDeErro(e) });
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="ficha-etiquetas" className="flex flex-col gap-3">
        <CabecalhoSecao variante="admin" nivel={3} id="ficha-etiquetas" titulo="Etiquetas e segmentos" />
        <ul className="flex flex-wrap gap-2">
          {r.etiquetas.length === 0 && <li className="text-admin-corpo text-texto-secundario">Sem etiquetas.</li>}
          {r.etiquetas.map((e) => (
            <li key={e.id} className="inline-flex min-h-10 items-center gap-1 rounded-total border border-borda pl-3 text-admin-rotulo">
              {e.nome}
              {e.tipo === 'calculada' ? (
                <span className="pr-3 text-texto-apoio">(automática)</span>
              ) : permitido('segmentos', 'editar') ? (
                <button type="button" onClick={() => void marcar(e.id, false)} aria-label={`Retirar etiqueta ${e.nome}`} className="inline-flex size-10 items-center justify-center rounded-total foco-visivel hover:bg-fundo-secundario">
                  <X aria-hidden size={16} />
                </button>
              ) : (
                <span className="pr-3" />
              )}
            </li>
          ))}
        </ul>
        {permitido('segmentos', 'editar') && disponiveis.length > 0 && (
          <div className="flex flex-wrap items-end gap-2">
            <Seletor tamanho="admin" rotulo="Adicionar etiqueta" opcoes={disponiveis.map((e) => ({ valor: e.id, texto: e.nome }))} opcaoVazia="Escolha" value={nova} onChange={(e) => setNova(e.target.value)} />
            <Botao tamanho="admin" variante="secundario" icone={Plus} disabled={!nova} onClick={() => void marcar(nova, true)}>
              Adicionar
            </Botao>
          </div>
        )}
        <p className="text-admin-corpo">
          <span className="text-texto-secundario">Segmentos: </span>
          {ficha.segmentos.length ? ficha.segmentos.map((s) => s.nome).join(', ') : 'nenhum'}
        </p>
      </section>

      {permitido('observacoes') && <Observacoes assinanteId={r.assinante.id} />}

      <section aria-labelledby="ficha-linha-tempo" className="flex flex-col gap-3">
        <CabecalhoSecao variante="admin" nivel={3} id="ficha-linha-tempo" titulo="Histórico de relacionamento" descricao="Eventos de conta, assinatura, pagamentos, comunicações, ações da equipe e pedidos de ajuda." />
        <Tabela
          legenda="Histórico de relacionamento"
          colunas={[
            { chave: 'em', titulo: 'Data', render: (e) => formatarDataHora(e.em) },
            { chave: 'tipo', titulo: 'Evento', cabecalhoLinha: true, render: (e) => e.tipo },
            { chave: 'descricao', titulo: 'Detalhe', render: (e) => e.descricao },
            { chave: 'origem', titulo: 'Origem', render: (e) => e.origem },
            { chave: 'responsavel', titulo: 'Responsável', render: (e) => e.responsavel ?? 'Não se aplica' },
            { chave: 'resultado', titulo: 'Resultado', render: (e) => e.resultado ?? '' },
          ]}
          itens={ficha.linhaDoTempo}
          chaveItem={(e) => e.id}
          vazio={<EstadoVazio titulo="Sem eventos" />}
        />
      </section>
    </div>
  );
}

function Observacoes({ assinanteId }: { assinanteId: string }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const consulta = useConsulta(() => listarObservacoes(operador, assinanteId), [operador, assinanteId]);
  const [editando, setEditando] = useState<Pick<ObservacaoAdministrativa, 'id' | 'texto' | 'categoria' | 'visibilidade'> & { nova: boolean } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const textoInvalido = (editando?.texto.trim().length ?? 0) < 5;

  const salvar = async () => {
    if (!editando || textoInvalido) return;
    try {
      await salvarObservacao(operador, { id: editando.id, assinanteId, texto: editando.texto.trim(), categoria: editando.categoria, visibilidade: editando.visibilidade }, editando.nova);
      setEditando(null);
      consulta.recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };

  return (
    <section aria-labelledby="ficha-observacoes" className="flex flex-col gap-3">
      <CabecalhoSecao
        variante="admin"
        nivel={3}
        id="ficha-observacoes"
        titulo="Observações da equipe"
        descricao="Registros operacionais. Não use para dados íntimos, de saúde ou espirituais da pessoa."
        acao={
          permitido('observacoes', 'criar') ? (
            <Botao tamanho="adminPequeno" variante="secundario" icone={MessageSquarePlus} onClick={() => { setErro(null); setEditando({ id: crypto.randomUUID(), texto: '', categoria: 'atendimento', visibilidade: 'equipe', nova: true }); }}>
              Nova observação
            </Botao>
          ) : undefined
        }
      />
      {consulta.dados?.length === 0 && <p className="text-admin-corpo text-texto-secundario">Nenhuma observação.</p>}
      <ul className="flex flex-col gap-3">
        {(consulta.dados ?? []).map((o) => (
          <li key={o.id} className="rounded-medio border border-borda p-4">
            <p className="text-admin-corpo">{o.texto}</p>
            <p className="mt-1 text-admin-legenda text-texto-secundario">
              {CATEGORIA_OBSERVACAO[o.categoria]} · {o.autor.nome} · {formatarDataHora(o.alteradaEm)}
              {o.versoes.length > 0 && ` · alterada ${o.versoes.length} ${o.versoes.length === 1 ? 'vez' : 'vezes'}`}
              {o.visibilidade === 'floxhub' && ' · visível só para a FloxHub'}
            </p>
            {permitido('observacoes', 'editar') && (
              <Botao tamanho="adminPequeno" variante="terciario" onClick={() => { setErro(null); setEditando({ id: o.id, texto: o.texto, categoria: o.categoria, visibilidade: o.visibilidade, nova: false }); }}>
                Editar
              </Botao>
            )}
          </li>
        ))}
      </ul>
      {editando && (
        <Dialogo
          aberto
          aoFechar={() => setEditando(null)}
          titulo={editando.nova ? 'Nova observação' : 'Editar observação'}
          descricao={editando.nova ? undefined : 'O texto anterior fica guardado no histórico da observação.'}
          tamanho="admin"
          acoes={
            <>
              <Botao tamanho="admin" variante="secundario" onClick={() => setEditando(null)}>
                Cancelar
              </Botao>
              <Botao tamanho="admin" onClick={() => void salvar()} disabled={textoInvalido}>
                Salvar
              </Botao>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <AreaTexto tamanho="admin" rotulo="Observação" value={editando.texto} onChange={(e) => setEditando({ ...editando, texto: e.target.value })} maxLength={1000} rows={4} obrigatorio />
            <Seletor tamanho="admin" rotulo="Categoria" opcoes={Object.entries(CATEGORIA_OBSERVACAO).map(([valor, texto]) => ({ valor, texto }))} value={editando.categoria} onChange={(e) => setEditando({ ...editando, categoria: e.target.value as CategoriaObservacao })} />
            {operador?.perfil === 'master' && (
              <Seletor tamanho="admin" rotulo="Quem pode ver" opcoes={[{ valor: 'equipe', texto: 'Equipe 365 e FloxHub' }, { valor: 'floxhub', texto: 'Só a FloxHub' }]} value={editando.visibilidade} onChange={(e) => setEditando({ ...editando, visibilidade: e.target.value as 'equipe' | 'floxhub' })} />
            )}
            {erro && (
              <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
                {erro}
              </Alerta>
            )}
          </div>
        </Dialogo>
      )}
    </section>
  );
}

function SecaoSuporte({ ficha, aoMudar }: { ficha: Ficha; aoMudar: () => void }) {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const [abrindo, setAbrindo] = useState(false);
  const [assunto, setAssunto] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<CategoriaChamado>('outros');
  const [prioridade, setPrioridade] = useState<PrioridadeChamado>('normal');
  const [erro, setErro] = useState<string | null>(null);
  const invalido = assunto.trim().length < 3 || descricao.trim().length < 10;

  const abrir = async () => {
    try {
      const c = await abrirChamadoPelaEquipe(operador, { assinanteId: ficha.registro.assinante.id, assunto, descricao, categoria, prioridade });
      mostrar({ tom: 'sucesso', mensagem: `Pedido ${c.numero} registrado.` });
      setAbrindo(false);
      setAssunto('');
      setDescricao('');
      aoMudar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoSecao
        variante="admin"
        nivel={3}
        titulo="Pedidos de ajuda"
        acao={
          permitido('suporte', 'criar') ? (
            <Botao tamanho="adminPequeno" variante="secundario" icone={Plus} onClick={() => { setErro(null); setAbrindo(true); }}>
              Registrar pedido
            </Botao>
          ) : undefined
        }
      />
      <Tabela
        legenda="Pedidos de ajuda da pessoa"
        colunas={[
          { chave: 'numero', titulo: 'Pedido', cabecalhoLinha: true, render: (c) => <Link to={`/admin/suporte/${c.id}`} className="font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno">{c.numero}</Link> },
          { chave: 'assunto', titulo: 'Assunto', render: (c) => c.assunto },
          { chave: 'categoria', titulo: 'Categoria', render: (c) => CATEGORIA_CHAMADO[c.categoria] },
          { chave: 'status', titulo: 'Situação', render: (c) => <SeloStatus tom={STATUS_CHAMADO[c.status].tom} tamanho="admin">{STATUS_CHAMADO[c.status].texto}</SeloStatus> },
          { chave: 'atualizado', titulo: 'Atualizado', render: (c) => formatarDataHora(c.atualizadoEm) },
        ]}
        itens={ficha.chamados}
        chaveItem={(c) => c.id}
        vazio={<EstadoVazio titulo="Nenhum pedido de ajuda" />}
      />
      <section aria-labelledby="ficha-ocorrencias" className="flex flex-col gap-3">
        <CabecalhoSecao variante="admin" nivel={3} id="ficha-ocorrencias" titulo="Ocorrências técnicas registradas" descricao="Informadas pelo aparelho da pessoa no momento da falha. Não representam o estado atual." />
        {operador?.perfil === 'master' ? (
          <Tabela
            legenda="Ocorrências técnicas"
            colunas={[
              { chave: 'em', titulo: 'Data', render: (o) => formatarDataHora(o.ocorridaEm) },
              { chave: 'tipo', titulo: 'Ocorrência', render: (o) => TIPO_OCORRENCIA[o.tipo] },
              { chave: 'codigo', titulo: 'Código', render: (o) => o.codigo },
              { chave: 'conexao', titulo: 'Conexão informada', render: (o) => (o.online ? 'Conectado' : 'Sem conexão') },
            ]}
            itens={ficha.ocorrencias}
            chaveItem={(o) => `${o.ocorridaEm}-${o.codigo}`}
            vazio={<EstadoVazio titulo="Nenhuma ocorrência registrada" />}
          />
        ) : (
          <p className="text-admin-corpo">
            {formatarNumero(ficha.totalOcorrencias)} {ficha.totalOcorrencias === 1 ? 'ocorrência registrada' : 'ocorrências registradas'}. O detalhe técnico fica com a FloxHub; encaminhe o pedido quando precisar de análise.
          </p>
        )}
      </section>
      {abrindo && (
        <Dialogo
          aberto
          aoFechar={() => setAbrindo(false)}
          titulo="Registrar pedido de ajuda"
          descricao="Para quando a pessoa pediu ajuda por outro canal. Nenhuma mensagem é enviada a ela."
          tamanho="admin"
          acoes={
            <>
              <Botao tamanho="admin" variante="secundario" onClick={() => setAbrindo(false)}>
                Cancelar
              </Botao>
              <Botao tamanho="admin" onClick={() => void abrir()} disabled={invalido}>
                Registrar
              </Botao>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <Campo tamanho="admin" rotulo="Assunto" value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={120} obrigatorio />
            <AreaTexto tamanho="admin" rotulo="O que aconteceu" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={2000} rows={4} obrigatorio ajuda="Ao menos 10 caracteres." />
            <Seletor tamanho="admin" rotulo="Categoria" opcoes={Object.entries(CATEGORIA_CHAMADO).map(([valor, texto]) => ({ valor, texto }))} value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaChamado)} />
            <Seletor tamanho="admin" rotulo="Prioridade" opcoes={Object.entries(PRIORIDADE_CHAMADO).map(([valor, texto]) => ({ valor, texto }))} value={prioridade} onChange={(e) => setPrioridade(e.target.value as PrioridadeChamado)} />
            {erro && (
              <Alerta tom="erro" titulo="Não foi possível registrar" urgente>
                {erro}
              </Alerta>
            )}
          </div>
        </Dialogo>
      )}
    </div>
  );
}
