/**
 * B12 · Gestão de acessos (PROMPT 09, seção 22). Consulta do direito de acesso e ações
 * excepcionais com justificativa. Nenhuma ação cria pagamento ou receita: a liberação é
 * registrada como liberação, não como venda. Regras em proposta (PD-137).
 */
import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { Paginacao } from '@/components/ui/Paginacao';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { OPCOES_SITUACAO, ROTULOS_SITUACAO, SeloSituacao, useOperador, type SituacaoCRM } from '@/features/administracao/comum';
import { BotaoExcluirAssinante } from '@/features/administracao/DialogoConta';
import { SITUACAO_CONTA } from '@/features/assinaturas/situacao';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import { aplicarAcaoAcesso, consultarCRM, obterAcesso, type LinhaCRM } from '@/services/gestao';
import type { Assinatura, Plano, TipoAcaoAcesso } from '@/types';
import { mensagemDeErro } from '@/types/erros';
import { avaliarAcesso, type CondicaoAcesso } from '@/utils/acesso';
import { dataCivil, formatarData, formatarDataHora, formatarNumero } from '@/utils/formatacao';
import { somarDias } from '@/utils/datas';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const TAMANHO_PAGINA = 20;

const CONDICAO: Record<CondicaoAcesso, string> = {
  sem_assinatura: 'Sem assinatura: conteúdos bloqueados',
  periodo_gratis: 'Nos 3 dias grátis',
  periodo_gratis_encerrado: '3 dias grátis encerrados',
  aguardando_pagamento: 'Aguardando pagamento: conteúdos bloqueados',
  ativa: 'Com acesso aos conteúdos',
  proxima_do_vencimento: 'Com acesso, vence em breve',
  em_atraso: 'Com acesso, pagamento em atraso',
  cancelada_com_acesso: 'Cancelada, com acesso até o fim do período',
  expirada: 'Expirada: conteúdos bloqueados',
  cancelada: 'Cancelada: conteúdos bloqueados',
  suspensa: 'Suspensa: conteúdos bloqueados',
};

const ACAO: Record<TipoAcaoAcesso, { titulo: string; descricao: string; pedeData: boolean }> = {
  liberacao_excepcional: { titulo: 'Liberação excepcional', descricao: 'Libera os conteúdos de um plano até a data escolhida, sem pagamento e sem gerar receita.', pedeData: true },
  suspensao: { titulo: 'Suspender acesso', descricao: 'Bloqueia os conteúdos até o restabelecimento. Diário, Planner e Perfil continuam abertos para a pessoa.', pedeData: false },
  restabelecimento: { titulo: 'Restabelecer acesso', descricao: 'Retira a suspensão. Se a vigência já acabou, a assinatura volta como expirada.', pedeData: false },
  ajuste_vigencia: { titulo: 'Ajustar vigência', descricao: 'Muda a data de fim do acesso. Não altera valores pagos nem cria cobrança.', pedeData: true },
  correcao_situacao: { titulo: 'Corrigir situação', descricao: 'Alinha a situação à data de vencimento: vencida vira expirada; vigente marcada como expirada volta a ativa.', pedeData: false },
};

/** Ações que fazem sentido na situação atual (as mesmas regras do serviço). */
function acoesPossiveis(a: Assinatura | null, agora = new Date()): TipoAcaoAcesso[] {
  const vigente = a ? Date.parse(a.vencimento) > agora.getTime() : false;
  const lista: TipoAcaoAcesso[] = [];
  if (!(a && ['ativa', 'em_atraso'].includes(a.situacao) && vigente)) lista.push('liberacao_excepcional');
  if (a && a.situacao !== 'suspensa') lista.push('suspensao');
  if (a?.situacao === 'suspensa') lista.push('restabelecimento');
  if (a && a.situacao !== 'pendente') lista.push('ajuste_vigencia');
  if (a && ((['ativa', 'em_atraso'].includes(a.situacao) && !vigente) || (a.situacao === 'expirada' && vigente))) lista.push('correcao_situacao');
  return lista;
}

export function Acessos() {
  const [parametros, setParametros] = useSearchParams();
  const operador = useOperador();
  const busca = parametros.get('busca') ?? '';
  const situacaoBruta = parametros.get('situacao');
  const situacao = OPCOES_SITUACAO.some((o) => o.valor === situacaoBruta) ? (situacaoBruta as SituacaoCRM) : undefined;
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const criterios = useMemo(() => ({ busca: busca || undefined, situacao }), [busca, situacao]);
  const consulta = useConsulta(() => consultarCRM(operador, { criterios, campo: 'nome', direcao: 'asc', pagina, tamanho: TAMANHO_PAGINA }), [operador, criterios, pagina]);
  const alterar = (k: string, v: string) => {
    const novos = new URLSearchParams(parametros);
    if (v) novos.set(k, v);
    else novos.delete(k);
    if (k !== 'pagina') novos.delete('pagina');
    setParametros(novos, { replace: true });
  };
  const agora = new Date();

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Gestão de acessos" descricao="Consulte o direito de acesso de cada pessoa. Ações excepcionais exigem justificativa e ficam registradas." />
      {operador?.perfil === 'master' && (
        <div className="mb-4">
          <Alerta tom="informacao" titulo="Aqui ficam só os assinantes">
            Para suspender, liberar ou excluir qualquer conta, inclusive administradores, <Link to="/master/usuarios" className={link}>abra Usuários</Link>.
          </Alerta>
        </div>
      )}
      <div className="mb-4 flex flex-col gap-4 tablet:flex-row tablet:items-end">
        <CampoBusca className="tablet:flex-1" tamanho="admin" rotulo="Buscar pessoa" placeholder="Nome, e-mail, telefone ou número" valorInicial={busca} aoBuscar={(t) => alterar('busca', t.trim())} />
        <Seletor tamanho="admin" rotulo="Situação" opcoes={OPCOES_SITUACAO} opcaoVazia="Todas" value={situacao ?? ''} onChange={(e) => alterar('situacao', e.target.value)} />
      </div>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <Tabela
            legenda="Acesso por pessoa"
            colunas={[
              { chave: 'nome', titulo: 'Pessoa', cabecalhoLinha: true, render: (r) => <Link to={`/admin/acessos/${r.assinante.id}`} className={link}>{r.assinante.nome}</Link> },
              ...(operador?.perfil === 'master' ? [{ chave: 'excluir', titulo: 'Excluir', render: (r: LinhaCRM) => <BotaoExcluirAssinante usuarioId={r.assinante.usuarioId} nome={r.assinante.nome} email={r.email} aoExcluir={consulta.recarregar} /> }] : []),
              { chave: 'numero', titulo: 'Número', render: (r) => r.assinante.numeroPublico },
              { chave: 'plano', titulo: 'Plano', render: (r) => r.plano?.nome ?? 'Sem plano' },
              { chave: 'situacao', titulo: 'Assinatura', render: (r) => <SeloSituacao assinatura={r.assinatura} /> },
              { chave: 'validade', titulo: 'Válida até', render: (r) => (r.assinatura ? formatarData(r.assinatura.vencimento) : 'Não se aplica') },
              { chave: 'acesso', titulo: 'Acesso aos conteúdos', render: (r) => CONDICAO[avaliarAcesso(r.assinatura, agora).condicao] },
            ]}
            itens={consulta.dados?.itens ?? []}
            chaveItem={(r) => r.assinante.id}
            carregando={consulta.situacao === 'carregando'}
            vazio={<EstadoVazio titulo="Ninguém encontrado" descricao="Revise a busca ou a situação." />}
          />
          {consulta.dados && consulta.dados.total > 0 && (
            <div className="mt-4">
              <Paginacao pagina={pagina} tamanho={TAMANHO_PAGINA} total={consulta.dados.total} aoMudar={(p) => alterar('pagina', p > 1 ? String(p) : '')} />
            </div>
          )}
        </>
      )}
    </>
  );
}

export function AcessoAssinante() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterAcesso(operador, id), [operador, id]);
  const [acao, setAcao] = useState<TipoAcaoAcesso | null>(null);
  const dados = consulta.dados;

  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o acesso" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (!dados) return consulta.situacao === 'carregando' ? <Carregando /> : <EstadoVazio nivelTitulo={1} titulo="Pessoa não encontrada" acao={<BotaoLink to="/admin/acessos" tamanho="admin">Voltar à busca</BotaoLink>} />;

  const r = dados.registro;
  const a = r.assinatura;
  const possiveis = acoesPossiveis(a);
  const comAcesso = dados.avaliacao.acessoConteudo;

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={`Acesso de ${r.assinante.nome}`}
        descricao={`${r.assinante.numeroPublico} · ${r.plano?.nome ?? 'Sem plano'}`}
        antes={
          <BotaoLink to="/admin/acessos" tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
            Gestão de acessos
          </BotaoLink>
        }
        acoes={permitido('crm') ? <BotaoLink to={`/admin/assinantes/${r.assinante.id}`} tamanho="admin" variante="secundario">Abrir ficha</BotaoLink> : undefined}
      />
      <div className="flex flex-col gap-8">
        <dl className="grid gap-x-6 gap-y-3 text-admin-corpo tablet:grid-cols-2 notebook:grid-cols-3">
          {(
            [
              ['Situação da conta', SITUACAO_CONTA[r.situacaoConta]],
              ['Situação da assinatura', <SeloSituacao key="s" assinatura={a} />],
              ['Acesso aos conteúdos', CONDICAO[dados.avaliacao.condicao]],
              ['Válida até', a ? formatarData(a.vencimento) : 'Não se aplica'],
              ['Origem da vigência', a?.origem === 'liberacao_excepcional' ? 'Liberação excepcional da equipe' : a ? 'Contratação' : 'Não se aplica'],
              ['Conteúdos elegíveis', `${formatarNumero(dados.elegiveis.conteudos)} de ${formatarNumero(dados.elegiveis.totalConteudos)} conteúdos e ${formatarNumero(dados.elegiveis.jornadas)} de ${formatarNumero(dados.elegiveis.totalJornadas)} coleções`],
            ] as const
          ).map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt className="text-admin-rotulo text-texto-secundario">{rotulo}</dt>
              <dd className="min-w-0 font-semibold wrap-anywhere">{valor}</dd>
            </div>
          ))}
        </dl>
        <section aria-labelledby="modulos" className="flex flex-col gap-2">
          <CabecalhoSecao variante="admin" nivel={3} id="modulos" titulo="Módulos e restrições" />
          <p className="text-admin-corpo">
            {comAcesso
              ? 'Todos os módulos de conteúdo do aplicativo estão liberados, respeitando os conteúdos do plano.'
              : 'Hoje, Explorar, Escola da Vida, Meu minuto com Deus, Bem estar, Travessias e Preciso de uma Pausa ficam bloqueados. Meu Diário, Meu Planner, Perfil, Avisos e Planos continuam abertos.'}
          </p>
          {r.plano && (
            <ul className="list-disc pl-6 text-admin-corpo">
              {(a?.condicoes?.beneficios ?? r.plano.beneficios).map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>

        {permitido('acessos', 'autorizar') ? (
          <section aria-labelledby="acoes-acesso" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" nivel={3} id="acoes-acesso" titulo="Ações excepcionais" descricao="Regras em proposta, a validar com a coordenação. Toda ação pede justificativa e fica no histórico." />
            <div className="flex flex-wrap gap-2">
              {possiveis.map((t) => (
                <Botao key={t} tamanho="admin" variante={t === 'suspensao' ? 'critico' : 'secundario'} onClick={() => setAcao(t)}>
                  {ACAO[t].titulo}
                </Botao>
              ))}
            </div>
          </section>
        ) : (
          <p className="text-admin-corpo text-texto-secundario">Seu perfil consulta o acesso, mas não autoriza ações excepcionais.</p>
        )}

        <section aria-labelledby="historico-acesso" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" nivel={3} id="historico-acesso" titulo="Histórico de alterações de acesso" />
          <Tabela
            legenda="Histórico de alterações de acesso"
            colunas={[
              { chave: 'em', titulo: 'Data', render: (x) => formatarDataHora(x.em) },
              { chave: 'tipo', titulo: 'Ação', cabecalhoLinha: true, render: (x) => ACAO[x.tipo].titulo },
              { chave: 'mudanca', titulo: 'Mudança', render: (x) => `${x.antes.situacao ? ROTULOS_SITUACAO[x.antes.situacao] : 'Sem assinatura'}${x.antes.vencimento ? ` até ${formatarData(x.antes.vencimento)}` : ''} para ${ROTULOS_SITUACAO[x.depois.situacao]} até ${formatarData(x.depois.vencimento)}` },
              { chave: 'justificativa', titulo: 'Justificativa', render: (x) => x.justificativa },
              { chave: 'autor', titulo: 'Responsável', render: (x) => x.autor.nome },
            ]}
            itens={dados.acoes}
            chaveItem={(x) => x.id}
            vazio={<EstadoVazio titulo="Nenhuma ação excepcional registrada" />}
          />
        </section>
      </div>
      {acao && (
        <DialogoAcao
          tipo={acao}
          assinatura={a}
          planos={dados.planos.filter((p) => !p.arquivadoEm)}
          aoFechar={() => setAcao(null)}
          aoConfirmar={async (pedido) => {
            await aplicarAcaoAcesso(operador, { assinanteId: r.assinante.id, tipo: acao, ...pedido });
            mostrar({ tom: 'sucesso', mensagem: `${ACAO[acao].titulo}: registrada.` });
            consulta.recarregar();
          }}
        />
      )}
    </>
  );
}

function DialogoAcao({ tipo, assinatura, planos, aoFechar, aoConfirmar }: { tipo: TipoAcaoAcesso; assinatura: Assinatura | null; planos: Plano[]; aoFechar: () => void; aoConfirmar: (p: { justificativa: string; ate: string | null; planoId: string | null }) => Promise<void> }) {
  const [justificativa, setJustificativa] = useState('');
  const [data, setData] = useState(somarDias(dataCivil(), 30));
  const [planoId, setPlanoId] = useState(assinatura?.planoId ?? planos[0]?.id ?? '');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const info = ACAO[tipo];
  const invalido = justificativa.trim().length < 10 || (info.pedeData && (!data || (tipo === 'liberacao_excepcional' && data <= dataCivil())));

  const confirmar = async () => {
    setEnviando(true);
    setErro(null);
    try {
      await aoConfirmar({ justificativa: justificativa.trim(), ate: info.pedeData ? new Date(`${data}T23:59:00-03:00`).toISOString() : null, planoId: tipo === 'liberacao_excepcional' ? planoId : null });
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
      titulo={info.titulo}
      descricao={info.descricao}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" variante={tipo === 'suspensao' ? 'critico' : 'primario'} onClick={() => void confirmar()} disabled={invalido} carregando={enviando}>
            Confirmar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {tipo === 'liberacao_excepcional' && !assinatura && <Seletor tamanho="admin" rotulo="Conteúdos de qual plano" opcoes={planos.map((p) => ({ valor: p.id, texto: p.nome }))} value={planoId} onChange={(e) => setPlanoId(e.target.value)} />}
        {info.pedeData && <Campo tamanho="admin" type="date" rotulo={tipo === 'ajuste_vigencia' ? 'Nova data de fim do acesso' : 'Acesso liberado até'} value={data} min={tipo === 'liberacao_excepcional' ? somarDias(dataCivil(), 1) : undefined} onChange={(e) => setData(e.target.value)} obrigatorio />}
        <AreaTexto tamanho="admin" rotulo="Justificativa" value={justificativa} onChange={(e) => setJustificativa(e.target.value)} rows={3} maxLength={500} obrigatorio ajuda="Ao menos 10 caracteres. Fica no histórico e no registro de operações." />
        <Alerta tom="informacao" titulo="Sem efeito financeiro">
          Nenhum pagamento é criado ou alterado. Nada é enviado à pessoa.
        </Alerta>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível concluir" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}
