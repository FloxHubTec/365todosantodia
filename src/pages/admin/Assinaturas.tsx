/**
 * B11 · Assinaturas, vencimentos, renovações e cancelamentos (PROMPT 09, seções 21, 23 a 25).
 * Só consulta: mudar situação não confirma pagamento. Ações de acesso ficam em Gestão de acessos.
 */
import { useMemo, useState } from 'react';
import { ArrowLeft, ListPlus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { Abas } from '@/components/ui/Abas';
import { BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { Seletor } from '@/components/ui/Campo';
import { CartaoMetrica } from '@/components/ui/CartaoMetrica';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { Tabela, type ColunaTabela } from '@/components/ui/Tabela';
import { buscaDoFiltro, FiltrosPainel, nomeDoPlano, SeloSituacao, useFiltroPainel, useOperador } from '@/features/administracao/comum';
import { BotaoExcluirAssinante } from '@/features/administracao/DialogoConta';
import { CriteriosEmUso, PainelFiltrosCRM } from '@/features/administracao/FiltrosCRM';
import { METODO_PAGAMENTO } from '@/features/assinaturas/situacao';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { consultarAssinaturas, obterCancelamentos, obterRenovacoes, obterVencimentos, type LinhaCRM } from '@/services/gestao';
import type { CriteriosCRM, EventoAssinatura, RegistroCRM } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { avaliarAcesso } from '@/utils/acesso';
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { criteriosDaBusca, criteriosNaBusca, dataContratacao, diasAte, hojeMais } from '@/utils/crm';
import { formatarData, formatarDataHora, formatarNumero, formatarPercentual } from '@/utils/formatacao';
import { contarMotivos } from '@/utils/indicadores';
import { descreverPeriodo, formatarDataCivil } from '@/utils/periodos';

const TAMANHO_PAGINA = 20;
const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';

function NomeComFicha({ r }: { r: RegistroCRM }) {
  const permitido = usePermissao();
  return permitido('crm') ? (
    <Link to={`/admin/assinantes/${r.assinante.id}`} className={link}>
      {r.assinante.nome}
    </Link>
  ) : (
    <span className="font-semibold">{r.assinante.nome}</span>
  );
}

function VoltarPainel() {
  const filtro = useFiltroPainel();
  return (
    <BotaoLink to={`/admin?${buscaDoFiltro(filtro)}`} tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      Dashboard
    </BotaoLink>
  );
}

const renovacaoTexto = (r: RegistroCRM) => (!r.assinatura ? '' : r.assinatura.recorrente ? 'Automática ligada' : r.assinatura.condicoes?.cobranca === 'recorrente' ? 'Automática desligada' : 'Pela pessoa, no vencimento');

/* Central de assinaturas (seção 21) */

export function AssinaturasAdmin() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const chave = parametros.toString();
  const criterios = useMemo(() => criteriosDaBusca(new URLSearchParams(chave)), [chave]);
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const consulta = useConsulta(() => consultarAssinaturas(operador, criterios), [operador, criterios]);
  const dados = consulta.dados;
  const aplicar = (c: CriteriosCRM, p?: number) => {
    const novos = criteriosNaBusca(c);
    if (p && p > 1) novos.set('pagina', String(p));
    setParametros(novos, { replace: true });
  };
  const ctx = { planos: dados?.planos ?? [], segmentos: dados?.base.segmentos ?? [], etiquetas: dados?.base.etiquetas.filter((e) => e.ativa) ?? [] };
  const agora = new Date();

  const colunas: ColunaTabela<LinhaCRM>[] = [
    { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (r) => <NomeComFicha r={r} /> },
    ...(operador?.perfil === 'master' ? [{ chave: 'excluir', titulo: 'Excluir', render: (r: LinhaCRM) => <BotaoExcluirAssinante usuarioId={r.assinante.usuarioId} nome={r.assinante.nome} email={r.email} aoExcluir={consulta.recarregar} /> }] : []),
    { chave: 'plano', titulo: 'Plano e versão', render: (r) => `${r.plano?.nome ?? 'Plano removido'}${r.assinatura?.condicoes ? `, versão ${r.assinatura.condicoes.planoVersao}` : ''}` },
    { chave: 'contratacao', titulo: 'Contratação', render: (r) => (dados ? (dataContratacao(dados.base, r) ? formatarData(dataContratacao(dados.base, r) ?? '') : 'Não concluída') : '') },
    { chave: 'inicio', titulo: 'Início', render: (r) => (r.assinatura ? formatarData(r.assinatura.inicio) : '') },
    { chave: 'vencimento', titulo: 'Vencimento', render: (r) => (r.assinatura ? formatarData(r.assinatura.vencimento) : '') },
    { chave: 'situacao', titulo: 'Situação', render: (r) => <SeloSituacao assinatura={r.assinatura} /> },
    { chave: 'pagamento', titulo: 'Pagamento', render: (r) => (r.assinatura?.origem === 'liberacao_excepcional' ? 'Liberação da equipe, sem pagamento' : r.assinatura?.planoId === PLANO_GRATIS ? 'Sem cobrança' : r.assinatura?.condicoes ? `${METODO_PAGAMENTO[r.assinatura.condicoes.metodo]}${r.assinatura.condicoes.parcelas > 1 ? ` em ${r.assinatura.condicoes.parcelas}x` : ''}` : 'Não registrado') },
    { chave: 'renovacao', titulo: 'Renovação', render: renovacaoTexto },
    { chave: 'acesso', titulo: 'Direito de acesso', render: (r) => (avaliarAcesso(r.assinatura, agora).acessoConteudo ? 'Com acesso' : 'Sem acesso') },
    {
      chave: 'acoes',
      titulo: 'Ações',
      render: (r) => (
        <span className="flex flex-wrap gap-2">
          {permitido('crm') && (
            <Link to={`/admin/assinantes/${r.assinante.id}?secao=assinatura`} className={link}>
              Histórico
            </Link>
          )}
          {permitido('acessos') && (
            <Link to={`/admin/acessos/${r.assinante.id}`} className={link}>
              Acesso
            </Link>
          )}
        </span>
      ),
    },
  ];

  const linhas = dados?.linhas ?? [];
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Assinaturas" descricao="Situação de cada assinatura, com plano e versão contratados. Consulta: liberar ou suspender acesso fica em Gestão de acessos." />
      <nav aria-label="Áreas de assinaturas" className="mb-4 flex flex-wrap gap-2">
        <BotaoLink to="/admin/assinaturas/vencimentos" tamanho="adminPequeno" variante="secundario">Vencimentos</BotaoLink>
        <BotaoLink to="/admin/assinaturas/renovacoes" tamanho="adminPequeno" variante="secundario">Renovações</BotaoLink>
        <BotaoLink to="/admin/assinaturas/cancelamentos" tamanho="adminPequeno" variante="secundario">Cancelamentos</BotaoLink>
      </nav>
      <div className="mb-4 flex flex-col gap-3">
        <PainelFiltrosCRM criterios={criterios} aoMudar={(c) => aplicar(c)} {...ctx} />
        <CriteriosEmUso criterios={criterios} aoMudar={(c) => aplicar(c)} {...ctx} />
      </div>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as assinaturas" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <p className="mb-3 text-admin-corpo" role="status">
            {dados ? `${formatarNumero(linhas.length)} ${linhas.length === 1 ? 'assinatura' : 'assinaturas'}, ordenadas pelo vencimento` : 'Carregando'}
          </p>
          <Tabela legenda="Assinaturas" colunas={colunas} itens={linhas.slice((pagina - 1) * TAMANHO_PAGINA, pagina * TAMANHO_PAGINA)} chaveItem={(r) => r.assinante.id} carregando={consulta.situacao === 'carregando'} vazio={<EstadoVazio titulo="Nenhuma assinatura com esses filtros" />} />
          {linhas.length > 0 && (
            <div className="mt-4">
              <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={linhas.length} aoMudar={(p) => aplicar(criterios, p)} />
            </div>
          )}
        </>
      )}
    </>
  );
}

/* Central de vencimentos (seção 23) */

const JANELAS = [
  { valor: '0', texto: 'Vencem hoje' },
  { valor: '7', texto: 'Próximos 7 dias' },
  { valor: '15', texto: 'Próximos 15 dias' },
  { valor: '30', texto: 'Próximos 30 dias' },
  { valor: '60', texto: 'Próximos 60 dias' },
  { valor: '90', texto: 'Próximos 90 dias' },
];

export function Vencimentos() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const filtro = useFiltroPainel();
  const de = parametros.get('de') && /^\d{4}-\d{2}-\d{2}$/.test(parametros.get('de') ?? '') ? (parametros.get('de') ?? '') : hojeMais(0);
  const ate = parametros.get('ate') && /^\d{4}-\d{2}-\d{2}$/.test(parametros.get('ate') ?? '') ? (parametros.get('ate') ?? '') : hojeMais(30);
  const criterios: CriteriosCRM = useMemo(() => ({ planoId: filtro.planoId, segmentoId: filtro.segmentoId, vencimentoDe: de, vencimentoAte: ate }), [filtro.planoId, filtro.segmentoId, de, ate]);
  const consulta = useConsulta(() => obterVencimentos(operador, criterios), [operador, criterios]);
  const dados = consulta.dados;
  const janela = de === hojeMais(0) ? JANELAS.find((j) => hojeMais(Number(j.valor)) === ate)?.valor ?? '' : '';
  const lista = `/admin/assinantes?${criteriosNaBusca({ ...criterios, situacao: 'ativa' }).toString()}`;

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Vencimentos"
        descricao="Assinaturas ativas que vencem no intervalo escolhido. Nenhuma mensagem é enviada daqui."
        antes={<VoltarPainel />}
        acoes={
          dados && dados.linhas.length > 0 ? (
            <BotaoLink to={lista} tamanho="admin" variante="secundario" icone={ListPlus}>
              Preparar segmento
            </BotaoLink>
          ) : undefined
        }
      />
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <Seletor
          tamanho="admin"
          rotulo="Vencimento"
          opcoes={JANELAS}
          opcaoVazia={janela ? undefined : `De ${formatarDataCivil(de)} a ${formatarDataCivil(ate)}`}
          value={janela}
          onChange={(e) => {
            const novos = new URLSearchParams(parametros);
            novos.set('de', hojeMais(0));
            novos.set('ate', hojeMais(Number(e.target.value)));
            setParametros(novos, { replace: true });
          }}
        />
        <p className="text-admin-legenda text-texto-secundario">De {formatarDataCivil(de)} a {formatarDataCivil(ate)}. Os prazos de aviso de renovação serão configurados no módulo de comunicações.</p>
      </div>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os vencimentos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Assinaturas que vencem no intervalo"
          colunas={[
            { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (r) => <NomeComFicha r={r} /> },
            { chave: 'plano', titulo: 'Plano', render: (r) => r.plano?.nome ?? '' },
            { chave: 'vencimento', titulo: 'Vencimento', render: (r) => (r.assinatura ? formatarData(r.assinatura.vencimento) : '') },
            { chave: 'dias', titulo: 'Dias restantes', alinhamento: 'direita', render: (r) => (r.assinatura ? (diasAte(r.assinatura.vencimento) === 0 ? 'Vence hoje' : formatarNumero(diasAte(r.assinatura.vencimento))) : '') },
            { chave: 'renovacao', titulo: 'Renovação', render: renovacaoTexto },
            { chave: 'comunicacao', titulo: 'Última comunicação', render: (r) => (r.ultimaComunicacao ? `${r.ultimaComunicacao.titulo}, ${formatarDataHora(r.ultimaComunicacao.criadaEm)}` : 'Nenhuma registrada') },
            { chave: 'contato', titulo: 'Contato autorizado', render: (r) => (r.aceitaComunicacoes ? 'Aceita comunicações' : 'Não aceita') },
            { chave: 'relacionamento', titulo: 'Relacionamento', render: (r) => r.etiquetas.map((e) => e.nome).join(', ') || 'Sem etiquetas' },
          ]}
          itens={dados?.linhas ?? []}
          chaveItem={(r) => r.assinante.id}
          carregando={consulta.situacao === 'carregando'}
          vazio={<EstadoVazio titulo="Nenhuma assinatura vence neste intervalo" />}
        />
      )}
    </>
  );
}

/* Central de renovações (seção 24) */

const ABAS_RENOVACAO = ['previstas', 'pendentes', 'pagamento_pendente', 'nao_concluidas', 'realizadas', 'reativacoes'] as const;

export function Renovacoes() {
  const [parametros] = useSearchParams();
  const operador = useOperador();
  const filtro = useFiltroPainel();
  const consulta = useConsulta(() => obterRenovacoes(operador, filtro), [operador, filtro]);
  const dados = consulta.dados;
  const aba = ABAS_RENOVACAO.find((a) => a === parametros.get('aba')) ?? 'previstas';
  const periodo = descreverPeriodo(filtro.periodo);

  const pessoas = (lista: RegistroCRM[], legenda: string, vazio: string) => (
    <Tabela
      legenda={legenda}
      colunas={[
        { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (r) => <NomeComFicha r={r} /> },
        { chave: 'plano', titulo: 'Plano', render: (r) => r.plano?.nome ?? '' },
        { chave: 'vencimento', titulo: 'Vencimento', render: (r) => (r.assinatura ? formatarData(r.assinatura.vencimento) : '') },
        { chave: 'situacao', titulo: 'Situação', render: (r) => <SeloSituacao assinatura={r.assinatura} /> },
        { chave: 'renovacao', titulo: 'Renovação', render: renovacaoTexto },
      ]}
      itens={lista}
      chaveItem={(r) => r.assinante.id}
      vazio={<EstadoVazio titulo={vazio} />}
    />
  );
  const eventos = (lista: EventoAssinatura[], legenda: string, vazio: string) => (
    <Tabela
      legenda={legenda}
      colunas={[
        { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (e) => { const r = dados?.registros.get(e.assinanteId); return r ? <NomeComFicha r={r} /> : 'Conta removida'; } },
        { chave: 'em', titulo: 'Data', render: (e) => formatarDataHora(e.em) },
        { chave: 'plano', titulo: 'Plano', render: (e) => nomeDoPlano(dados?.planos ?? [], e.planoPara) },
      ]}
      itens={lista}
      chaveItem={(e) => e.id}
      vazio={<EstadoVazio titulo={vazio} />}
    />
  );

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Renovações" descricao="Expectativa de renovação e renovações confirmadas ficam separadas. Nada aqui gera cobrança." antes={<VoltarPainel />} />
      <FiltrosPainel planos={dados?.planos} comSituacao={false} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as renovações" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 tablet:grid-cols-2">
            <CartaoMetrica titulo="Taxa de renovação" valor={dados.resumo.taxa.valor} formatar={formatarPercentual} periodo={dados.resumo.taxa.denominador ? `${periodo}. ${dados.resumo.taxa.numerador} renovações de ${dados.resumo.taxa.denominador} assinaturas que venceram ou renovaram no período` : `${periodo}. Sem assinaturas que venceram no período`} />
            <CartaoMetrica titulo="Renovações confirmadas" valor={dados.resumo.realizadas.length} unidade="renovações" periodo={periodo} />
          </div>
          <p className="text-admin-legenda text-texto-secundario">Taxa: renovações confirmadas no período, divididas pela soma delas com as assinaturas que venceram no período sem renovar (expiradas, em atraso ou canceladas).</p>
          <Abas
            key={aba}
            rotulo="Situação das renovações"
            variante="admin"
            abaInicial={aba}
            abas={[
              { id: 'previstas', titulo: `Previstas (${dados.resumo.previstas.length})`, conteudo: pessoas(dados.resumo.previstas, 'Renovações previstas', 'Nenhuma renovação automática prevista nos próximos 30 dias') },
              { id: 'pendentes', titulo: `Pendentes (${dados.resumo.pendentes.length})`, conteudo: pessoas(dados.resumo.pendentes, 'Renovações pendentes', 'Nenhuma renovação pendente') },
              { id: 'pagamento_pendente', titulo: `Pagamento pendente (${dados.resumo.comPagamentoPendente.length})`, conteudo: pessoas(dados.resumo.comPagamentoPendente, 'Renovações com pagamento pendente', 'Nenhum pagamento de renovação pendente') },
              { id: 'nao_concluidas', titulo: `Não concluídas (${dados.resumo.naoConcluidas.length})`, conteudo: pessoas(dados.resumo.naoConcluidas, 'Renovações não concluídas', 'Nenhuma tentativa não concluída no período') },
              { id: 'realizadas', titulo: `Realizadas (${dados.resumo.realizadas.length})`, conteudo: eventos(dados.resumo.realizadas, 'Renovações realizadas', 'Nenhuma renovação no período') },
              { id: 'reativacoes', titulo: `Reativações (${dados.resumo.reativacoes.length})`, conteudo: eventos(dados.resumo.reativacoes, 'Reativações realizadas', 'Nenhuma reativação no período') },
            ]}
          />
          <p className="text-admin-legenda text-texto-secundario">Previstas e pendentes são expectativa, não receita. Só renovações confirmadas contam como realizadas.</p>
        </div>
      )}
    </>
  );
}

/* Cancelamentos e reativações (seção 25) */

export function Cancelamentos() {
  const operador = useOperador();
  const filtro = useFiltroPainel();
  const consulta = useConsulta(() => obterCancelamentos(operador, filtro), [operador, filtro]);
  const dados = consulta.dados;
  const motivos = dados ? contarMotivos(dados.linhas) : [];
  const [motivo, setMotivo] = useState('');
  const linhas = (dados?.linhas ?? []).filter((l) => !motivo || (l.evento.motivo?.trim() || 'Não informado') === motivo);

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Cancelamentos"
        descricao="Pedidos de cancelamento no período, com o motivo informado pela pessoa. Motivo não informado continua não informado."
        antes={<VoltarPainel />}
        acoes={
          <BotaoLink to="/admin/assinantes?cancelamento=sim&reativacao=nao" tamanho="admin" variante="secundario" icone={ListPlus}>
            Preparar segmento de reativação
          </BotaoLink>
        }
      />
      <FiltrosPainel planos={dados?.planos} comSituacao={false} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os cancelamentos" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : !dados ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <section aria-labelledby="motivos" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="motivos" titulo="Motivos informados" descricao={descreverPeriodo(filtro.periodo)} />
            <Tabela
              legenda="Motivos informados"
              colunas={[
                { chave: 'motivo', titulo: 'Motivo', cabecalhoLinha: true, render: (m) => m.motivo },
                { chave: 'quantidade', titulo: 'Pedidos', alinhamento: 'direita', render: (m) => <button type="button" className={link} onClick={() => setMotivo(m.motivo === motivo ? '' : m.motivo)} aria-pressed={m.motivo === motivo}>{formatarNumero(m.quantidade)}</button> },
                { chave: 'parte', titulo: 'Parte do total', alinhamento: 'direita', render: (m) => formatarPercentual(m.quantidade / Math.max(1, dados.linhas.length)) },
              ]}
              itens={motivos}
              chaveItem={(m) => m.motivo}
              vazio={<EstadoVazio titulo="Nenhum cancelamento no período" />}
            />
          </section>
          <section aria-labelledby="pedidos-cancelamento" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="pedidos-cancelamento" titulo={motivo ? `Pedidos com o motivo "${motivo}"` : 'Pedidos de cancelamento'} />
            <Tabela
              legenda="Pedidos de cancelamento"
              colunas={[
                { chave: 'assinante', titulo: 'Assinante', cabecalhoLinha: true, render: (l) => <NomeComFicha r={l.registro} /> },
                { chave: 'plano', titulo: 'Plano', render: (l) => nomeDoPlano(dados.planos, l.evento.planoDe ?? l.registro.assinatura?.planoId) },
                { chave: 'pedido', titulo: 'Pedido em', render: (l) => formatarData(l.evento.em) },
                { chave: 'efetiva', titulo: 'Fim do acesso', render: (l) => (l.dataEfetiva ? formatarData(l.dataEfetiva) : 'Não se aplica') },
                { chave: 'motivo', titulo: 'Motivo informado', render: (l) => l.evento.motivo ?? 'Não informado' },
                { chave: 'acesso', titulo: 'Acesso hoje', render: (l) => (l.comAcesso ? 'Com acesso' : 'Sem acesso') },
                { chave: 'financeiro', titulo: 'Situação financeira', render: (l) => `${l.ultimoPagamentoConfirmado ? `Último pagamento em ${formatarData(l.ultimoPagamentoConfirmado)}` : 'Sem pagamento confirmado'}${l.reembolsoPedido ? '; reembolso pedido' : ''}` },
                { chave: 'reativacao', titulo: 'Reativação', render: (l) => (l.reativadaEm ? `Reativou em ${formatarData(l.reativadaEm)}` : 'Não reativou') },
                { chave: 'historico', titulo: 'Histórico', render: (l) => <Link to={`/admin/assinantes/${l.registro.assinante.id}?secao=relacionamento`} className={link}>Ver histórico</Link> },
              ]}
              itens={linhas}
              chaveItem={(l) => l.evento.id}
              vazio={<EstadoVazio titulo="Nenhum pedido de cancelamento no período" />}
            />
          </section>
          <p className="text-admin-legenda text-texto-secundario">A identidade e o histórico de quem cancelou continuam preservados. Campanhas de reativação não usam registros pessoais nem emocionais.</p>
        </div>
      )}
    </>
  );
}
