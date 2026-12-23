/**
 * ADM Master (PROMPT 14, seções 5 a 9): C03 · Administradores, C04 · Administrador, C05 · Novo
 * administrador, C06 · Funções, C07 · Editor de função, C06M · Matriz de permissões, C06S ·
 * Simulador de permissões, C08 · Módulos da plataforma e C09 · Usuários. Só o ADM Master entra
 * (módulo `governanca`, não delegável). Toda mudança pede motivo e fica no histórico.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, Copy, Eye, Plus, UserPlus } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CabecalhoPagina, CabecalhoSecao } from '@/components/ui/Cabecalhos';
import { AreaTexto, Campo, Seletor } from '@/components/ui/Campo';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { Carregando } from '@/components/ui/Carregando';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { Paginacao } from '@/components/ui/Paginacao';
import { Dialogo } from '@/components/ui/Sobreposicao';
import { Tabela } from '@/components/ui/Tabela';
import { useAvisos } from '@/components/feedback/Avisos';
import { MODULOS, NOME_ACAO } from '@/config/modulos';
import { useOperador } from '@/features/administracao/comum';
import { useConsulta } from '@/hooks/useConsulta';
import { usePermissao } from '@/hooks/usePermissao';
import {
  atribuirFuncoes,
  criarAdministrador,
  definirPermissaoIndividual,
  duplicarFuncao,
  editarAdministrador,
  editarConta,
  listarAdministradores,
  listarContas,
  listarFuncoes,
  listarModulosDesativados,
  mudarConta,
  mudarSituacao,
  mudarSituacaoFuncao,
  obterAdministrador,
  obterFuncao,
  obterMatriz,
  revogarPermissaoIndividual,
  ROTULO_SITUACAO_FICHA,
  salvarFuncao,
  salvarModulosDesativados,
  simular,
  TOM_SITUACAO_FICHA,
  type ContaPlataforma,
  type MudancaSituacao,
  type SituacaoConta,
  type SituacaoFicha,
} from '@/services/governanca';
import type { Acao, AcaoConta, Escopo, Funcao, HistoricoGovernanca, ModuloChave, Permissao, PermissaoIndividual } from '@/types';
import { ErroEditorial, mensagemDeErro } from '@/types/erros';
import { formatarDataHora, formatarNumero, formatarTelefone } from '@/utils/formatacao';
import { AREAS_MODULOS, escoposDoModulo, TEXTO_MOTIVO_PERMISSAO } from '@/utils/permissoes';
import type { ResultadoSimulacaoPermissoes } from '@/utils/simuladorPermissoes';

const link = 'font-semibold text-link underline underline-offset-4 foco-visivel rounded-pequeno';
const errosDoCampo = (e: unknown): Record<string, string> => (e instanceof ErroEditorial ? Object.fromEntries(e.faltas.map((f) => [f.campo, f.texto])) : {});
const NOME_ESCOPO: Record<Escopo, string> = { todos: 'Toda a operação', proprios: 'Somente os próprios', conta_365: 'Somente a conta 365', agregado: 'Visão agregada' };
const DELEGAVEIS = AREAS_MODULOS.filter((a) => a.ambiente === 'Administração 365');

function useDefinir() {
  const [parametros, setParametros] = useSearchParams();
  return (mudanca: Record<string, string | null>) => {
    const novo = new URLSearchParams(parametros);
    for (const [k, v] of Object.entries(mudanca)) {
      if (v === null || v === '') novo.delete(k);
      else novo.set(k, v);
    }
    setParametros(novo, { replace: true });
  };
}

function Voltar({ para, children }: { para: string; children: string }) {
  return (
    <BotaoLink to={para} tamanho="adminPequeno" variante="terciario" icone={ArrowLeft}>
      {children}
    </BotaoLink>
  );
}

function TabelaHistorico({ itens, legenda }: { itens: HistoricoGovernanca[]; legenda: string }) {
  return (
    <Tabela
      legenda={legenda}
      colunas={[
        { chave: 'em', titulo: 'Quando', render: (h) => formatarDataHora(h.em) },
        { chave: 'detalhe', titulo: 'O que mudou', cabecalhoLinha: true, render: (h) => h.detalhe },
        { chave: 'motivo', titulo: 'Motivo', render: (h) => h.motivo },
        { chave: 'por', titulo: 'Responsável', render: (h) => h.por.nome },
      ]}
      itens={itens}
      chaveItem={(h) => h.id}
      vazio={<EstadoVazio titulo="Nenhuma alteração registrada" descricao="Está como foi criado na demonstração." />}
    />
  );
}

/** Confirmação reforçada (seção 25): motivo obrigatório antes de executar. */
function ConfirmarComMotivo({ aberto, aoFechar, titulo, mensagem, textoConfirmar, critico, aoConfirmar }: { aberto: boolean; aoFechar: () => void; titulo: string; mensagem: string; textoConfirmar: string; critico?: boolean; aoConfirmar: (motivo: string) => Promise<void> }) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const confirmar = async () => {
    setErro(null);
    if (motivo.trim().length < 10) return setErro('Explique o motivo em pelo menos 10 caracteres.');
    setEnviando(true);
    try {
      await aoConfirmar(motivo);
      setMotivo('');
      aoFechar();
    } catch (x) {
      setErro(mensagemDeErro(x));
    } finally {
      setEnviando(false);
    }
  };
  return (
    <Dialogo
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={titulo}
      descricao={mensagem}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" variante={critico ? 'critico' : 'primario'} onClick={() => void confirmar()} carregando={enviando}>
            {textoConfirmar}
          </Botao>
        </>
      }
    >
      <AreaTexto tamanho="admin" rotulo="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} erro={erro ?? undefined} obrigatorio />
    </Dialogo>
  );
}

/* ---------- C03 · Administradores ---------- */

export function AdministradoresMaster() {
  const operador = useOperador();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const busca = parametros.get('busca') ?? '';
  const situacao = (parametros.get('situacao') as SituacaoFicha | null) || null;
  const funcaoId = parametros.get('funcao') || null;
  const consulta = useConsulta(() => listarAdministradores(operador, { busca, situacao, funcaoId }), [operador, busca, situacao, funcaoId]);
  const funcoes = useConsulta(() => listarFuncoes(operador, true), [operador]);
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Administradores"
        descricao="Contas com acesso à Administração 365. Só o ADM Master cria, altera, suspende ou arquiva."
        acoes={
          <BotaoLink to="/master/administradores/novo" tamanho="admin" icone={UserPlus}>
            Novo administrador
          </BotaoLink>
        }
      />
      <div className="mb-6 grid gap-4 tablet:grid-cols-3">
        <CampoBusca tamanho="admin" rotulo="Buscar por nome, e-mail ou departamento" valorInicial={busca} aoBuscar={(t) => definir({ busca: t })} />
        <Seletor
          tamanho="admin"
          rotulo="Situação"
          value={situacao ?? ''}
          onChange={(e) => definir({ situacao: e.target.value })}
          opcoes={[{ valor: '', texto: 'Ativos e suspensos' }, ...(Object.keys(ROTULO_SITUACAO_FICHA) as SituacaoFicha[]).map((valor) => ({ valor, texto: ROTULO_SITUACAO_FICHA[valor] }))]}
        />
        <Seletor tamanho="admin" rotulo="Função" value={funcaoId ?? ''} onChange={(e) => definir({ funcao: e.target.value })} opcoes={[{ valor: '', texto: 'Todas as funções' }, ...(funcoes.dados ?? []).map((l) => ({ valor: l.funcao.id, texto: l.funcao.nome }))]} />
      </div>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar os administradores" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Administradores"
          carregando={consulta.situacao === 'carregando'}
          colunas={[
            {
              chave: 'nome',
              titulo: 'Nome',
              cabecalhoLinha: true,
              render: (l) => (
                <Link to={`/master/administradores/${l.ficha.administrador.id}`} className={link}>
                  {l.ficha.nome}
                </Link>
              ),
            },
            { chave: 'departamento', titulo: 'Departamento', render: (l) => (l.master ? 'FloxHub' : l.ficha.departamento) },
            { chave: 'funcoes', titulo: 'Funções', render: (l) => (l.master ? 'ADM Master (acesso integral)' : l.funcoes.map((f) => (f.ativa ? f.nome : `${f.nome} (arquivada)`)).join(', ') || 'Nenhuma') },
            {
              chave: 'situacao',
              titulo: 'Situação',
              render: (l) => (
                <SeloStatus tom={TOM_SITUACAO_FICHA[l.situacao]} tamanho="admin">
                  {ROTULO_SITUACAO_FICHA[l.situacao]}
                </SeloStatus>
              ),
            },
            { chave: 'acesso', titulo: 'Último acesso', render: (l) => (l.ultimoAcesso ? formatarDataHora(l.ultimoAcesso) : l.ficha.convite ? 'Convite, ainda sem acesso' : 'Sem registro') },
            { chave: 'permitidas', titulo: 'Ações liberadas', alinhamento: 'direita', render: (l) => formatarNumero(l.permitidas) },
            { chave: 'conflitos', titulo: 'Conflitos', alinhamento: 'direita', render: (l) => formatarNumero(l.conflitos) },
          ]}
          itens={consulta.dados ?? []}
          chaveItem={(l) => l.ficha.administrador.id}
          vazio={<EstadoVazio titulo="Nenhum administrador com esses filtros" descricao="Mude os filtros para ver outras contas." />}
        />
      )}
    </>
  );
}

/* ---------- C05 · Novo administrador ---------- */

export function NovoAdministrador() {
  const operador = useOperador();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const funcoes = useConsulta(() => listarFuncoes(operador), [operador]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [senhaTemporaria, setSenhaTemporaria] = useState<string | null>(null);
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErros({});
    setErroGeral(null);
    setSenhaTemporaria(null);
    setEnviando(true);
    try {
      const ficha = await criarAdministrador(
        operador,
        { nome: String(f.get('nome') ?? ''), email: String(f.get('email') ?? ''), telefone: String(f.get('telefone') ?? ''), departamento: String(f.get('departamento') ?? ''), funcaoIds: f.getAll('funcoes').map(String) },
        String(f.get('motivo') ?? ''),
      );
      if (ficha.senhaTemporaria) {
        setSenhaTemporaria(ficha.senhaTemporaria);
        mostrar({ tom: 'sucesso', mensagem: `${ficha.nome} foi criado. Informe a senha provisória abaixo.` });
        return;
      }
      mostrar({ tom: 'sucesso', mensagem: `Convite de ${ficha.nome} registrado. Na demonstração nenhum e-mail é enviado.` });
      navegar(`/master/administradores/${ficha.administrador.id}`);
    } catch (x) {
      setErros(errosDoCampo(x));
      setErroGeral(mensagemDeErro(x));
    } finally {
      setEnviando(false);
    }
  };
  if (funcoes.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível preparar o cadastro" descricao={mensagemDeErro(funcoes.erro)} aoTentarNovamente={funcoes.recarregar} />;
  if (!funcoes.dados) return <Carregando />;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Novo administrador" descricao="Cria a conta com as funções escolhidas. Na demonstração, vira um convite sem e-mail e sem senha." antes={<Voltar para="/master/administradores">Administradores</Voltar>} />
      {senhaTemporaria && (
        <Alerta tom="sucesso" titulo="Conta criada" className="mb-6">
          <p>Guarde esta senha provisória e informe-a à pessoa. Ela poderá trocá-la em Segurança e privacidade.</p>
          <code className="mt-2 block break-all rounded-pequeno bg-fundo-secundario p-3 text-apoio">{senhaTemporaria}</code>
          <div className="mt-3">
            <BotaoLink to="/master/administradores" tamanho="admin" variante="secundario">Ver administradores</BotaoLink>
          </div>
        </Alerta>
      )}
      {!senhaTemporaria && (
      <form onSubmit={enviar} className="flex max-w-2xl flex-col gap-4" aria-label="Novo administrador" noValidate>
        <Campo tamanho="admin" rotulo="Nome completo" name="nome" erro={erros.nome} obrigatorio />
        <Campo tamanho="admin" rotulo="E-mail" name="email" type="email" erro={erros.email} obrigatorio />
        <Campo tamanho="admin" rotulo="Telefone" name="telefone" inputMode="tel" ajuda="DDD e número. Opcional." erro={erros.telefone} />
        <Campo tamanho="admin" rotulo="Departamento" name="departamento" erro={erros.departamento} obrigatorio />
        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="mb-2 text-admin-corpo font-semibold">Funções</legend>
          {funcoes.dados.map((l) => (
            <CaixaSelecao key={l.funcao.id} tamanho="admin" name="funcoes" value={l.funcao.id} rotulo={l.funcao.nome} descricao={l.funcao.descricao} />
          ))}
          {erros.funcoes && <p className="text-admin-legenda text-erro">{erros.funcoes}</p>}
        </fieldset>
        <AreaTexto tamanho="admin" rotulo="Motivo do cadastro" name="motivo" erro={erros.motivo} obrigatorio />
        {erroGeral && !Object.keys(erros).length && <Alerta tom="erro" titulo={erroGeral} />}
        <div>
          <Botao type="submit" tamanho="admin" carregando={enviando}>
            Criar convite
          </Botao>
        </div>
      </form>
      )}
    </>
  );
}

/* ---------- C04 · Administrador ---------- */

const ACOES_SITUACAO: Record<SituacaoFicha, Array<{ mudanca: MudancaSituacao; texto: string; critico: boolean; mensagem: string }>> = {
  ativo: [{ mudanca: 'suspender', texto: 'Suspender', critico: true, mensagem: 'A pessoa não consegue mais entrar nos painéis nem no aplicativo. Nada é apagado.' }],
  suspenso: [
    { mudanca: 'reativar', texto: 'Reativar', critico: false, mensagem: 'A pessoa volta a ter as permissões das funções e as individuais.' },
    { mudanca: 'arquivar', texto: 'Arquivar', critico: true, mensagem: 'A conta sai das listas e continua sem acesso. O histórico fica preservado.' },
  ],
  arquivado: [{ mudanca: 'restaurar', texto: 'Restaurar do arquivo', critico: false, mensagem: 'A conta volta às listas, ainda suspensa.' }],
};

export function AdministradorMaster() {
  const { id = '' } = useParams();
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => obterAdministrador(operador, id), [operador, id]);
  const [editando, setEditando] = useState(false);
  const [confirmando, setConfirmando] = useState<(typeof ACOES_SITUACAO)[SituacaoFicha][number] | null>(null);
  const [revogando, setRevogando] = useState<PermissaoIndividual | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  const voltar = <Voltar para="/master/administradores">Administradores</Voltar>;
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir o administrador" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  const d = consulta.dados;
  if (!d) return <CabecalhoPagina variante="admin" titulo="Administrador não encontrado" descricao="Confira o endereço ou volte à lista." antes={voltar} />;
  const editavel = !d.master && !d.proprio;
  const f = d.ficha;

  const aoFeito = (mensagem: string) => {
    mostrar({ tom: 'sucesso', mensagem });
    setErros({});
    consulta.recarregar();
  };
  const tratar = async (acao: () => Promise<unknown>, mensagem: string) => {
    setErros({});
    try {
      await acao();
      aoFeito(mensagem);
      return true;
    } catch (x) {
      setErros({ ...errosDoCampo(x), geral: mensagemDeErro(x) });
      return false;
    }
  };

  const salvarDados = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const ok = await tratar(
      () => editarAdministrador(operador, id, { nome: String(form.get('nome') ?? ''), email: String(form.get('email') ?? ''), telefone: String(form.get('telefone') ?? ''), departamento: String(form.get('departamento') ?? '') }, String(form.get('motivo') ?? '')),
      'Dados atualizados e registrados no histórico.',
    );
    if (ok) setEditando(false);
  };
  const salvarFuncoes = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await tratar(() => atribuirFuncoes(operador, id, form.getAll('funcoes').map(String), String(form.get('motivoFuncoes') ?? '')), 'Funções atualizadas. As permissões valem a partir de agora.');
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={f.nome}
        descricao={d.master ? 'Conta ADM Master: acesso integral, não alterada pela governança.' : `${f.departamento} · ${ROTULO_SITUACAO_FICHA[d.situacao]}`}
        antes={voltar}
        acoes={
          editavel ? (
            <div className="flex flex-wrap gap-2">
              {ACOES_SITUACAO[d.situacao].map((a) => (
                <Botao key={a.mudanca} tamanho="admin" variante={a.critico ? 'critico' : 'secundario'} onClick={() => setConfirmando(a)}>
                  {a.texto}
                </Botao>
              ))}
              <BotaoLink to={`/master/suporte?administrador=${id}`} tamanho="admin" variante="secundario" icone={Eye}>
                Visualizar como
              </BotaoLink>
            </div>
          ) : undefined
        }
      />
      {d.proprio && <Alerta tom="informacao" titulo="Esta é a sua conta">Ninguém altera as próprias permissões.</Alerta>}
      {erros.geral && <Alerta tom="erro" titulo={erros.geral} className="mb-4" />}
      <div className="flex flex-col gap-10">
        <section aria-labelledby="sec-adm-dados" className="flex flex-col gap-3">
          <CabecalhoSecao
            variante="admin"
            id="sec-adm-dados"
            titulo="Dados da conta"
            acao={
              editavel && !editando ? (
                <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setEditando(true)}>
                  Editar dados
                </Botao>
              ) : undefined
            }
          />
          {editando ? (
            <form onSubmit={salvarDados} className="flex max-w-2xl flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label="Editar dados do administrador" noValidate>
              <Campo tamanho="admin" rotulo="Nome completo" name="nome" defaultValue={f.nome} erro={erros.nome} obrigatorio />
              <Campo tamanho="admin" rotulo="E-mail" name="email" type="email" defaultValue={f.email} erro={erros.email} obrigatorio />
              <Campo tamanho="admin" rotulo="Telefone" name="telefone" defaultValue={f.telefone} erro={erros.telefone} />
              <Campo tamanho="admin" rotulo="Departamento" name="departamento" defaultValue={f.departamento} erro={erros.departamento} obrigatorio />
              <AreaTexto tamanho="admin" rotulo="Motivo da alteração" name="motivo" erro={erros.motivo} obrigatorio />
              <div className="flex flex-wrap gap-3">
                <Botao type="submit" tamanho="admin">
                  Salvar dados
                </Botao>
                <Botao type="button" tamanho="admin" variante="secundario" onClick={() => setEditando(false)}>
                  Cancelar
                </Botao>
              </div>
            </form>
          ) : (
            <dl className="grid gap-4 tablet:grid-cols-2 notebook:grid-cols-3">
              {(
                [
                  ['E-mail', f.email || 'Não informado'],
                  ['Telefone', f.telefone ? formatarTelefone(f.telefone) : 'Não informado'],
                  ['Departamento', f.departamento],
                  ['Criado em', formatarDataHora(f.criadoEm)],
                  ['Último acesso conhecido', d.ultimoAcesso ? formatarDataHora(d.ultimoAcesso) : f.convite ? 'Convite, ainda sem acesso' : 'Sem registro'],
                  ['Ações liberadas', formatarNumero(d.permitidas)],
                ] as Array<[string, string]>
              ).map(([t, v]) => (
                <div key={t} className="min-w-0 rounded-medio border border-borda bg-superficie p-4">
                  <dt className="text-admin-legenda text-texto-secundario">{t}</dt>
                  <dd className="text-admin-corpo font-semibold wrap-anywhere">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {!d.master && (
          <>
            <section aria-labelledby="sec-adm-funcoes" className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" id="sec-adm-funcoes" titulo="Funções" descricao="A pessoa recebe a união das permissões das funções ativas." />
              {editavel ? (
                <form onSubmit={salvarFuncoes} className="flex max-w-2xl flex-col gap-3" aria-label="Funções do administrador">
                  <fieldset className="flex min-w-0 flex-col gap-2">
                    <legend className="sr-only">Funções atribuídas</legend>
                    {d.todasFuncoes
                      .filter((x) => x.ativa || f.administrador.funcaoIds.includes(x.id))
                      .map((x) => (
                        <CaixaSelecao key={x.id} tamanho="admin" name="funcoes" value={x.id} defaultChecked={f.administrador.funcaoIds.includes(x.id)} disabled={!x.ativa} rotulo={x.ativa ? x.nome : `${x.nome} (arquivada)`} descricao={x.descricao} />
                      ))}
                  </fieldset>
                  <AreaTexto tamanho="admin" rotulo="Motivo da mudança de funções" name="motivoFuncoes" erro={erros.motivo} obrigatorio />
                  <div>
                    <Botao type="submit" tamanho="admin">
                      Salvar funções
                    </Botao>
                  </div>
                </form>
              ) : (
                <p className="text-admin-corpo">{d.funcoes.map((x) => x.nome).join(', ') || 'Nenhuma função.'}</p>
              )}
            </section>

            <section aria-labelledby="sec-adm-individuais" className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" id="sec-adm-individuais" titulo="Permissões individuais" descricao="Concessões e negações só para esta pessoa. A negação vence qualquer função ou concessão." />
              <Tabela
                legenda="Permissões individuais"
                colunas={[
                  { chave: 'permissao', titulo: 'Permissão', cabecalhoLinha: true, render: (p) => `${MODULOS[p.modulo].nome}: ${NOME_ACAO[p.acao]}` },
                  { chave: 'tipo', titulo: 'Tipo', render: (p) => (p.tipo === 'concessao' ? 'Concessão' : 'Negação') },
                  { chave: 'escopo', titulo: 'Escopo', render: (p) => NOME_ESCOPO[p.escopo] },
                  { chave: 'motivo', titulo: 'Motivo', render: (p) => p.motivo },
                  {
                    chave: 'acao',
                    titulo: 'Ação',
                    render: (p) =>
                      editavel ? (
                        <Botao tamanho="adminPequeno" variante="secundario" onClick={() => setRevogando(p)}>
                          Revogar
                        </Botao>
                      ) : (
                        'Somente consulta'
                      ),
                  },
                ]}
                itens={f.administrador.permissoesIndividuais}
                chaveItem={(p) => `${p.modulo}:${p.acao}`}
                vazio={<EstadoVazio titulo="Nenhuma permissão individual" descricao="Vale só o que as funções concedem." />}
              />
              {editavel && <FormPermissaoIndividual aoSalvar={(p) => tratar(() => definirPermissaoIndividual(operador, id, p), p.tipo === 'concessao' ? 'Permissão concedida.' : 'Permissão negada.')} />}
            </section>

            {d.conflitosDetalhe.length > 0 && (
              <section aria-labelledby="sec-adm-conflitos" className="flex flex-col gap-3">
                <CabecalhoSecao variante="admin" id="sec-adm-conflitos" titulo="Conflitos encontrados" descricao="Como a regra de resolução trata cada caso." />
                <ul className="flex flex-col gap-2">
                  {d.conflitosDetalhe.map((c) => (
                    <li key={c.texto} className="rounded-medio border border-borda bg-superficie p-3 text-admin-corpo">
                      {c.texto}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {d.simulacao && (
              <section aria-labelledby="sec-adm-efetivas" className="flex flex-col gap-3">
                <CabecalhoSecao
                  variante="admin"
                  id="sec-adm-efetivas"
                  titulo="Permissões efetivas"
                  descricao={`Escopo financeiro: ${d.simulacao.escopoFinanceiro}.`}
                  acao={
                    <Link to={`/master/permissoes/simulador?administrador=${id}`} className={link}>
                      Abrir no simulador
                    </Link>
                  }
                />
                <ResumoEfetivas sim={d.simulacao} />
              </section>
            )}
          </>
        )}

        <section aria-labelledby="sec-adm-hist" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-adm-hist" titulo="Histórico administrativo" descricao="Somente inserção, com responsável e motivo." />
          <TabelaHistorico itens={d.historico} legenda="Histórico do administrador" />
        </section>
        <section aria-labelledby="sec-adm-ops" className="flex flex-col gap-3">
          <CabecalhoSecao variante="admin" id="sec-adm-ops" titulo="Operações recentes desta pessoa" acao={<Link to={`/master/auditoria/linha-do-tempo/${f.administrador.usuarioId}`} className={link}>Ver linha do tempo</Link>} />
          <Tabela
            legenda="Operações recentes"
            colunas={[
              { chave: 'em', titulo: 'Quando', render: (o) => formatarDataHora(o.em) },
              { chave: 'o', titulo: 'Operação', cabecalhoLinha: true, render: (o) => `${MODULOS[o.modulo].nome}: ${o.acao}` },
              { chave: 'alvo', titulo: 'Em', render: (o) => o.alvo.rotulo },
            ]}
            itens={d.operacoesRecentes}
            chaveItem={(o) => o.id}
            vazio={<EstadoVazio titulo="Nenhuma operação registrada" />}
          />
        </section>
      </div>
      {confirmando && (
        <ConfirmarComMotivo
          aberto
          aoFechar={() => setConfirmando(null)}
          titulo={`${confirmando.texto}: ${f.nome}`}
          mensagem={confirmando.mensagem}
          textoConfirmar={confirmando.texto}
          critico={confirmando.critico}
          aoConfirmar={async (motivo) => {
            await mudarSituacao(operador, id, confirmando.mudanca, motivo);
            aoFeito(`${confirmando.texto}: registrado no histórico.`);
          }}
        />
      )}
      {revogando && (
        <ConfirmarComMotivo
          aberto
          aoFechar={() => setRevogando(null)}
          titulo="Revogar permissão individual"
          mensagem={`${MODULOS[revogando.modulo].nome}: ${NOME_ACAO[revogando.acao]} (${revogando.tipo === 'concessao' ? 'concessão' : 'negação'}). Depois disso vale só o que as funções concedem.`}
          textoConfirmar="Revogar"
          critico
          aoConfirmar={async (motivo) => {
            await revogarPermissaoIndividual(operador, id, { modulo: revogando.modulo, acao: revogando.acao }, motivo);
            aoFeito('Permissão individual revogada.');
          }}
        />
      )}
    </>
  );
}

function FormPermissaoIndividual({ aoSalvar }: { aoSalvar: (p: PermissaoIndividual) => Promise<boolean> }) {
  const delegaveis = DELEGAVEIS.flatMap((a) => a.modulos);
  const [modulo, setModulo] = useState<ModuloChave>(delegaveis[0] ?? 'dashboard');
  const [chave, setChave] = useState(0);
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ok = await aoSalvar({ modulo, acao: String(f.get('acao')) as Acao, escopo: String(f.get('escopo')) as Escopo, tipo: String(f.get('tipo')) as PermissaoIndividual['tipo'], motivo: String(f.get('motivo') ?? '') });
    if (ok) setChave((c) => c + 1);
  };
  return (
    <form key={chave} onSubmit={enviar} className="flex max-w-2xl flex-col gap-4 rounded-grande border border-borda bg-superficie p-5" aria-label="Conceder ou negar permissão">
      <p className="text-admin-corpo font-semibold">Conceder ou negar uma permissão</p>
      <div className="grid gap-4 tablet:grid-cols-2">
        <Seletor tamanho="admin" rotulo="Tipo" name="tipo" defaultValue="concessao" opcoes={[{ valor: 'concessao', texto: 'Conceder' }, { valor: 'negacao', texto: 'Negar' }]} />
        <Seletor tamanho="admin" rotulo="Módulo" value={modulo} onChange={(e) => setModulo(e.target.value as ModuloChave)} opcoes={delegaveis.map((m) => ({ valor: m, texto: MODULOS[m].nome }))} />
        <Seletor tamanho="admin" rotulo="Ação" name="acao" opcoes={MODULOS[modulo].acoes.map((a) => ({ valor: a, texto: NOME_ACAO[a] }))} />
        <Seletor tamanho="admin" rotulo="Escopo" name="escopo" opcoes={escoposDoModulo(modulo).map((e) => ({ valor: e, texto: NOME_ESCOPO[e] }))} />
      </div>
      <AreaTexto tamanho="admin" rotulo="Motivo" name="motivo" obrigatorio />
      <p className="text-admin-legenda text-texto-secundario">Módulos exclusivos do ADM Master não aparecem aqui: não podem ser concedidos.</p>
      <div>
        <Botao type="submit" tamanho="admin">
          Registrar permissão
        </Botao>
      </div>
    </form>
  );
}

function ResumoEfetivas({ sim }: { sim: ResultadoSimulacaoPermissoes }) {
  return (
    <div className="flex flex-col gap-4">
      {sim.areas.map((a) => {
        const liberadas = a.modulos.flatMap((m) => m.acoes.filter((x) => x.permitida).map((x) => `${m.nome}: ${x.nome}`));
        return (
          <div key={a.area} className="rounded-medio border border-borda bg-superficie p-4">
            <p className="text-admin-corpo font-semibold">{a.area}</p>
            <p className="text-admin-corpo text-texto-secundario">{liberadas.length ? liberadas.join('; ') : 'Nenhuma ação liberada.'}</p>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- C06 · Funções ---------- */

export function FuncoesMaster() {
  const operador = useOperador();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const arquivadas = parametros.get('arquivadas') === '1';
  const consulta = useConsulta(() => listarFuncoes(operador, arquivadas), [operador, arquivadas]);
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Funções e permissões"
        descricao="Funções dinâmicas, sem conjunto fixo. Módulos exclusivos do ADM Master nunca entram numa função."
        acoes={
          <div className="flex flex-wrap gap-2">
            <BotaoLink to="/master/funcoes/nova" tamanho="admin" icone={Plus}>
              Nova função
            </BotaoLink>
            <BotaoLink to="/master/permissoes" tamanho="admin" variante="secundario">
              Matriz de permissões
            </BotaoLink>
            <BotaoLink to="/master/permissoes/simulador" tamanho="admin" variante="secundario">
              Simular permissões
            </BotaoLink>
          </div>
        }
      />
      <CaixaSelecao tamanho="admin" className="mb-4" rotulo="Mostrar funções arquivadas" checked={arquivadas} onChange={(e) => definir({ arquivadas: e.target.checked ? '1' : null })} />
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as funções" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <Tabela
          legenda="Funções administrativas"
          carregando={consulta.situacao === 'carregando'}
          colunas={[
            {
              chave: 'nome',
              titulo: 'Função',
              cabecalhoLinha: true,
              render: (l) => (
                <Link to={`/master/funcoes/${l.funcao.id}`} className={link}>
                  {l.funcao.nome}
                </Link>
              ),
            },
            { chave: 'descricao', titulo: 'Descrição', render: (l) => l.funcao.descricao },
            { chave: 'adms', titulo: 'Administradores', alinhamento: 'direita', render: (l) => formatarNumero(l.administradores.length) },
            { chave: 'modulos', titulo: 'Módulos', alinhamento: 'direita', render: (l) => formatarNumero(l.modulos) },
            { chave: 'criticas', titulo: 'Operações críticas', alinhamento: 'direita', render: (l) => formatarNumero(l.criticas) },
            {
              chave: 'situacao',
              titulo: 'Situação',
              render: (l) => (
                <SeloStatus tom={l.funcao.ativa ? 'sucesso' : 'neutro'} tamanho="admin">
                  {l.funcao.ativa ? 'Ativa' : 'Arquivada'}
                </SeloStatus>
              ),
            },
          ]}
          itens={consulta.dados ?? []}
          chaveItem={(l) => l.funcao.id}
          vazio={<EstadoVazio titulo="Nenhuma função" descricao="Crie a primeira função." />}
        />
      )}
    </>
  );
}

/* ---------- C07 · Editor de função ---------- */

export function EditorFuncao() {
  const { id } = useParams();
  const operador = useOperador();
  const navegar = useNavigate();
  const { mostrar } = useAvisos();
  const consulta = useConsulta(() => (id ? obterFuncao(operador, id) : Promise.resolve(null)), [operador, id]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [confirmando, setConfirmando] = useState<'duplicar' | 'arquivar' | 'reativar' | null>(null);
  const voltar = <Voltar para="/master/funcoes">Funções e permissões</Voltar>;
  if (id && consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível abrir a função" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  if (id && consulta.situacao === 'carregando' && !consulta.dados) return <Carregando />;
  const d = consulta.dados;
  if (id && !d) return <CabecalhoPagina variante="admin" titulo="Função não encontrada" descricao="Confira o endereço ou volte à lista." antes={voltar} />;
  const funcao: Funcao | null = d?.funcao ?? null;
  const tem = (m: ModuloChave, a: Acao) => funcao?.permissoes.find((p) => p.modulo === m && p.acao === a);

  const salvar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const permissoes: Permissao[] = f.getAll('permissao').map((v) => {
      const [modulo, acao] = String(v).split(':') as [ModuloChave, Acao];
      return { modulo, acao, escopo: (String(f.get(`escopo:${modulo}`) || escoposDoModulo(modulo)[0]) as Escopo) };
    });
    setErros({});
    try {
      const salva = await salvarFuncao(operador, { id: funcao?.id, nome: String(f.get('nome') ?? ''), descricao: String(f.get('descricao') ?? ''), permissoes }, String(f.get('motivo') ?? ''));
      mostrar({ tom: 'sucesso', mensagem: funcao ? 'Função atualizada. Quem tem esta função já recebe as mudanças.' : 'Função criada.' });
      if (funcao) consulta.recarregar();
      else navegar(`/master/funcoes/${salva.id}`);
    } catch (x) {
      setErros({ ...errosDoCampo(x), geral: mensagemDeErro(x) });
    }
  };

  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo={funcao ? funcao.nome : 'Nova função'}
        descricao={funcao ? `${funcao.ativa ? 'Ativa' : 'Arquivada'} · ${formatarNumero(d?.administradores.length ?? 0)} administradores` : 'Escolha as permissões por módulo e ação. Cada função pode ser duplicada e arquivada depois.'}
        antes={voltar}
        acoes={
          funcao ? (
            <div className="flex flex-wrap gap-2">
              <Botao tamanho="admin" variante="secundario" icone={Copy} onClick={() => setConfirmando('duplicar')}>
                Duplicar
              </Botao>
              <Botao tamanho="admin" variante={funcao.ativa ? 'critico' : 'secundario'} onClick={() => setConfirmando(funcao.ativa ? 'arquivar' : 'reativar')}>
                {funcao.ativa ? 'Arquivar' : 'Reativar'}
              </Botao>
              <BotaoLink to={`/master/permissoes/simulador?funcao=${funcao.id}`} tamanho="admin" variante="secundario">
                Simular esta função
              </BotaoLink>
            </div>
          ) : undefined
        }
      />
      {erros.geral && <Alerta tom="erro" titulo={erros.geral} className="mb-4" />}
      <form key={funcao?.id ?? 'nova'} onSubmit={salvar} className="flex flex-col gap-6" aria-label={funcao ? 'Editar função' : 'Nova função'} noValidate>
        <div className="grid max-w-3xl gap-4">
          <Campo tamanho="admin" rotulo="Nome" name="nome" defaultValue={funcao?.nome} erro={erros.nome} obrigatorio />
          <AreaTexto tamanho="admin" rotulo="Descrição" name="descricao" defaultValue={funcao?.descricao} erro={erros.descricao} obrigatorio />
        </div>
        <section aria-labelledby="sec-func-perm" className="flex flex-col gap-4">
          <CabecalhoSecao variante="admin" id="sec-func-perm" titulo="Permissões" descricao="Ambiente Administração 365. Operações críticas pedem atenção especial." />
          {erros.permissoes && <Alerta tom="erro" titulo={erros.permissoes} />}
          {DELEGAVEIS.map((a) => (
            <fieldset key={a.area} className="flex min-w-0 flex-col gap-3 rounded-grande border border-borda bg-superficie p-4">
              <legend className="px-1 text-admin-corpo font-semibold">{a.area}</legend>
              {a.modulos.map((m) => {
                const escopos = escoposDoModulo(m);
                return (
                  <div key={m} className="flex min-w-0 flex-col gap-2 border-t border-divisor pt-3 first-of-type:border-t-0 first-of-type:pt-0">
                    <p className="text-admin-corpo font-semibold">{MODULOS[m].nome}</p>
                    <div className="flex flex-wrap gap-x-6 gap-y-1">
                      {MODULOS[m].acoes.map((acao) => (
                        <CaixaSelecao key={acao} tamanho="admin" name="permissao" value={`${m}:${acao}`} defaultChecked={!!tem(m, acao)} aria-label={`${NOME_ACAO[acao]} em ${MODULOS[m].nome}`} rotulo={NOME_ACAO[acao]} />
                      ))}
                    </div>
                    {escopos.length > 1 && (
                      <Seletor tamanho="admin" rotulo={`Escopo em ${MODULOS[m].nome}`} name={`escopo:${m}`} defaultValue={funcao?.permissoes.find((p) => p.modulo === m)?.escopo ?? escopos[0]} opcoes={escopos.map((e) => ({ valor: e, texto: NOME_ESCOPO[e] }))} />
                    )}
                    {escopos.length === 1 && escopos[0] !== 'todos' && <p className="text-admin-legenda text-texto-secundario">Escopo: {NOME_ESCOPO[escopos[0] ?? 'todos']}.</p>}
                  </div>
                );
              })}
            </fieldset>
          ))}
          <Alerta tom="informacao" titulo="Exclusivos do ADM Master">
            Administradores e funções, integrações, beneficiários e split, motor de distribuição, ajustes financeiros, infraestrutura e a Central de Logs e Auditoria não podem entrar em nenhuma função.
          </Alerta>
        </section>
        <div className="max-w-3xl">
          <AreaTexto tamanho="admin" rotulo="Motivo" name="motivo" erro={erros.motivo} obrigatorio />
        </div>
        <div>
          <Botao type="submit" tamanho="admin">
            {funcao ? 'Salvar função' : 'Criar função'}
          </Botao>
        </div>
      </form>
      {funcao && d && (
        <div className="mt-10 flex flex-col gap-10">
          <section aria-labelledby="sec-func-adms" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-func-adms" titulo="Administradores com esta função" />
            <Tabela
              legenda="Administradores com esta função"
              colunas={[
                { chave: 'nome', titulo: 'Nome', cabecalhoLinha: true, render: (x) => <Link to={`/master/administradores/${x.administrador.id}`} className={link}>{x.nome}</Link> },
                { chave: 'dep', titulo: 'Departamento', render: (x) => x.departamento },
                { chave: 'sit', titulo: 'Situação', render: (x) => (x.administrador.situacao === 'ativo' ? 'Ativo' : 'Suspenso') },
              ]}
              itens={d.administradores}
              chaveItem={(x) => x.administrador.id}
              vazio={<EstadoVazio titulo="Ninguém tem esta função" />}
            />
          </section>
          <section aria-labelledby="sec-func-hist" className="flex flex-col gap-3">
            <CabecalhoSecao variante="admin" id="sec-func-hist" titulo="Histórico da função" descricao="Somente inserção, com o que entrou e saiu." />
            <TabelaHistorico itens={d.historico} legenda="Histórico da função" />
          </section>
        </div>
      )}
      {funcao && confirmando && (
        <ConfirmarComMotivo
          aberto
          aoFechar={() => setConfirmando(null)}
          titulo={confirmando === 'duplicar' ? `Duplicar ${funcao.nome}` : confirmando === 'arquivar' ? `Arquivar ${funcao.nome}` : `Reativar ${funcao.nome}`}
          mensagem={
            confirmando === 'duplicar'
              ? 'Cria uma função nova com as mesmas permissões, sem nenhum administrador.'
              : confirmando === 'arquivar'
                ? 'Quem tem esta função perde o que ela concede, na hora. O histórico fica preservado.'
                : 'Quem tem esta função volta a receber o que ela concede.'
          }
          textoConfirmar={confirmando === 'duplicar' ? 'Duplicar' : confirmando === 'arquivar' ? 'Arquivar' : 'Reativar'}
          critico={confirmando === 'arquivar'}
          aoConfirmar={async (motivo) => {
            if (confirmando === 'duplicar') {
              const copia = await duplicarFuncao(operador, funcao.id, motivo);
              mostrar({ tom: 'sucesso', mensagem: `${copia.nome} criada.` });
              navegar(`/master/funcoes/${copia.id}`);
              return;
            }
            await mudarSituacaoFuncao(operador, funcao.id, confirmando === 'reativar', motivo);
            mostrar({ tom: 'sucesso', mensagem: confirmando === 'arquivar' ? 'Função arquivada.' : 'Função reativada.' });
            consulta.recarregar();
          }}
        />
      )}
    </>
  );
}

/* ---------- C06M · Matriz de permissões ---------- */

export function MatrizPermissoes() {
  const operador = useOperador();
  const consulta = useConsulta(() => obterMatriz(operador), [operador]);
  if (consulta.situacao === 'erro') return <EstadoErro tamanho="admin" titulo="Não foi possível montar a matriz" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />;
  const d = consulta.dados;
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Matriz de permissões"
        descricao="Ambiente, área, módulo e ação por função ativa, com o escopo de dados. Regra de resolução: bloqueio absoluto, depois situação da conta, negação individual, concessão individual e, por fim, a união das funções."
        antes={<Voltar para="/master/funcoes">Funções e permissões</Voltar>}
      />
      {!d ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          {d.areas.map((a) => (
            <section key={a.area} aria-label={`${a.ambiente}: ${a.area}`} className="flex flex-col gap-3">
              <CabecalhoSecao variante="admin" titulo={`${a.area}`} descricao={a.ambiente === 'ADM Master' ? 'Exclusivos do ADM Master: nenhuma função recebe.' : a.ambiente} />
              <Tabela
                legenda={`Permissões em ${a.area}`}
                colunas={[
                  { chave: 'p', titulo: 'Módulo e ação', cabecalhoLinha: true, render: (x) => `${x.modulo}: ${x.nome}${x.critica ? ' (crítica)' : ''}` },
                  ...d.funcoes.map((f, i) => ({ chave: `f${i}`, titulo: f.nome, render: (x: LinhaMatriz) => { const e = x.porFuncao[i]; return e ? NOME_ESCOPO[e] : 'Não'; } })),
                ]}
                itens={a.modulos.flatMap((m) => m.acoes.map((x) => ({ ...x, modulo: m.nome, chave: `${m.modulo}:${x.acao}` })))}
                chaveItem={(x) => x.chave}
                vazio={null}
              />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
interface LinhaMatriz {
  modulo: string;
  nome: string;
  critica: boolean;
  porFuncao: Array<Escopo | null>;
  chave: string;
}

/* ---------- C06S · Simulador de permissões ---------- */

export function SimuladorPermissoes() {
  const operador = useOperador();
  const [parametros, setParametros] = useSearchParams();
  const definir = useDefinir();
  const administradorId = parametros.get('administrador');
  const funcaoIds = parametros.getAll('funcao');
  const adms = useConsulta(() => listarAdministradores(operador, {}), [operador]);
  const funcoes = useConsulta(() => listarFuncoes(operador), [operador]);
  const alvo = adms.dados?.find((l) => l.ficha.administrador.id === administradorId && !l.master) ?? null;
  const chave = alvo ? `a:${alvo.ficha.administrador.id}` : `f:${funcaoIds.join(',')}`;
  const resultado = useConsulta(
    () => (alvo ? simular(operador, { funcaoIds: alvo.ficha.administrador.funcaoIds, individuais: alvo.ficha.administrador.permissoesIndividuais }) : funcaoIds.length ? simular(operador, { funcaoIds, individuais: [] }) : Promise.resolve(null)),
    [operador, chave, alvo?.ficha.administrador.situacao],
  );
  const marcar = (id: string, ligado: boolean) => {
    const novo = new URLSearchParams(parametros);
    novo.delete('administrador');
    novo.delete('funcao');
    for (const f of [...funcaoIds.filter((x) => x !== id), ...(ligado ? [id] : [])]) novo.append('funcao', f);
    setParametros(novo, { replace: true });
  };
  const r = resultado.dados;
  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Simulador de permissões" descricao="Veja o que um administrador ou uma combinação de funções libera, sem mudar nenhuma permissão real." antes={<Voltar para="/master/funcoes">Funções e permissões</Voltar>} />
      <div className="mb-8 grid gap-6 notebook:grid-cols-2">
        <Seletor
          tamanho="admin"
          rotulo="Administrador"
          value={alvo ? alvo.ficha.administrador.id : ''}
          onChange={(e) => definir({ administrador: e.target.value, funcao: null })}
          opcoes={[{ valor: '', texto: 'Escolher funções em vez de uma pessoa' }, ...(adms.dados ?? []).filter((l) => !l.master).map((l) => ({ valor: l.ficha.administrador.id, texto: `${l.ficha.nome} (${ROTULO_SITUACAO_FICHA[l.situacao]})` }))]}
        />
        {!alvo && (
          <fieldset className="flex min-w-0 flex-col gap-1">
            <legend className="mb-2 text-admin-corpo font-semibold">Funções a combinar</legend>
            {(funcoes.dados ?? []).map((l) => (
              <CaixaSelecao key={l.funcao.id} tamanho="admin" rotulo={l.funcao.nome} checked={funcaoIds.includes(l.funcao.id)} onChange={(e) => marcar(l.funcao.id, e.target.checked)} />
            ))}
          </fieldset>
        )}
      </div>
      {alvo?.situacao === 'suspenso' && <Alerta tom="atencao" titulo="Administrador suspenso" className="mb-4">A simulação mostra o que as funções e permissões concederiam se a conta estivesse ativa. Hoje, nada vale.</Alerta>}
      {resultado.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível simular" descricao={mensagemDeErro(resultado.erro)} aoTentarNovamente={resultado.recarregar} />
      ) : !r ? (
        <EstadoVazio titulo="Escolha um administrador ou funções" descricao="O resultado aparece aqui e nada é gravado." />
      ) : (
        <ResultadoSimulacao r={r} />
      )}
    </>
  );
}

function Bloco({ titulo, id, children, descricao }: { titulo: string; id: string; children: ReactNode; descricao?: string }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <CabecalhoSecao variante="admin" id={id} titulo={titulo} descricao={descricao} />
      {children}
    </section>
  );
}

function ResultadoSimulacao({ r }: { r: ResultadoSimulacaoPermissoes }) {
  return (
    <div className="flex flex-col gap-10">
      <dl className="grid gap-4 tablet:grid-cols-3">
        {(
          [
            ['Ações liberadas', formatarNumero(r.permitidas)],
            ['Ações bloqueadas', formatarNumero(r.bloqueadas)],
            ['Escopo financeiro', r.escopoFinanceiro],
          ] as Array<[string, string]>
        ).map(([t, v]) => (
          <div key={t} className="min-w-0 rounded-medio border border-borda bg-superficie p-4">
            <dt className="text-admin-legenda text-texto-secundario">{t}</dt>
            <dd className="text-admin-subtitulo font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <Bloco titulo="Conflitos" id="sim-conflitos">
        {r.conflitos.length ? (
          <ul className="flex flex-col gap-2">
            {r.conflitos.map((c) => (
              <li key={c.texto} className="rounded-medio border border-borda bg-superficie p-3 text-admin-corpo">
                {c.texto}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-admin-corpo text-texto-secundario">Nenhum conflito.</p>
        )}
      </Bloco>
      <Bloco titulo="Restrições especiais" id="sim-restricoes">
        <ul className="flex list-disc flex-col gap-1 pl-5 text-admin-corpo">
          {r.restricoes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Bloco>
      <Bloco titulo="Menu disponível" id="sim-menu">
        <Tabela
          legenda="Menu disponível"
          colunas={[
            { chave: 'g', titulo: 'Grupo', render: (m) => m.grupo },
            { chave: 't', titulo: 'Item', cabecalhoLinha: true, render: (m) => m.titulo },
            { chave: 'c', titulo: 'Endereço', render: (m) => m.caminho },
          ]}
          itens={r.menu}
          chaveItem={(m) => m.caminho}
          vazio={<EstadoVazio titulo="Nenhum item de menu" descricao="A pessoa veria só o painel sem módulos." />}
        />
      </Bloco>
      <Bloco titulo="Ações por módulo" id="sim-acoes" descricao="Com o motivo de cada decisão.">
        {r.areas.map((a) => (
          <Tabela
            key={a.area}
            legenda={`Ações em ${a.area}`}
            colunas={[
              { chave: 'm', titulo: `${a.area}`, cabecalhoLinha: true, render: (x) => `${x.modulo}: ${x.nome}` },
              { chave: 'd', titulo: 'Decisão', render: (x) => (x.permitida ? 'Liberada' : 'Bloqueada') },
              { chave: 'mo', titulo: 'Motivo', render: (x) => `${TEXTO_MOTIVO_PERMISSAO[x.motivo]}${x.funcoes.length ? ` (${x.funcoes.join(', ')})` : ''}` },
            ]}
            itens={a.modulos.flatMap((m) => m.acoes.map((x) => ({ ...x, modulo: m.nome, chave: `${m.modulo}:${x.acao}` })))}
            chaveItem={(x) => x.chave}
            vazio={null}
          />
        ))}
      </Bloco>
      <Bloco titulo="Rotas da Administração 365" id="sim-rotas">
        <Tabela
          legenda="Rotas autorizadas e bloqueadas"
          colunas={[
            { chave: 't', titulo: 'Tela', cabecalhoLinha: true, render: (x) => `${x.id} · ${x.titulo}` },
            { chave: 'c', titulo: 'Endereço', render: (x) => x.caminho },
            { chave: 'p', titulo: 'Acesso', render: (x) => (x.permitida ? 'Autorizada' : 'Bloqueada') },
          ]}
          itens={r.rotas}
          chaveItem={(x) => x.id}
          vazio={null}
        />
      </Bloco>
    </div>
  );
}

/* ---------- C08 · Módulos da plataforma ---------- */

/** Nunca desligados: porta de entrada e atendimento. Os exclusivos do Master também não. */
const MODULOS_SEMPRE_ATIVOS: readonly ModuloChave[] = ['dashboard', 'suporte'];

export function ModulosPlataforma() {
  const operador = useOperador();
  const permitido = usePermissao();
  const { mostrar } = useAvisos();
  const funcoes = useConsulta(() => listarFuncoes(operador), [operador]);
  const desativadosConsulta = useConsulta(() => listarModulosDesativados(operador), [operador]);
  const desativados = desativadosConsulta.dados ?? [];
  const [mudanca, setMudanca] = useState<{ modulo: ModuloChave; desativar: boolean } | null>(null);
  const [motivo, setMotivo] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const usadoPor = (m: ModuloChave) => (funcoes.dados ?? []).filter((l) => l.funcao.permissoes.some((p) => p.modulo === m)).map((l) => l.funcao.nome);

  const salvar = async () => {
    if (!mudanca) return;
    setSalvando(true);
    setErro(null);
    try {
      const proximos = mudanca.desativar ? [...new Set([...desativados, mudanca.modulo])] : desativados.filter((m) => m !== mudanca.modulo);
      await salvarModulosDesativados(operador, proximos, motivo);
      mostrar({ tom: 'sucesso', mensagem: mudanca.desativar ? 'Módulo desativado para a Administração 365.' : 'Módulo ativado.' });
      setMudanca(null);
      setMotivo('');
      desativadosConsulta.recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina variante="admin" titulo="Módulos da plataforma" descricao="Catálogo de módulos, ações e quem pode recebê-los. Um módulo desativado deixa de valer para a Administração 365 inteira, mesmo com função ou concessão; o ADM Master continua com acesso." antes={<Voltar para="/master/funcoes">Funções e permissões</Voltar>} />
      <div className="flex flex-col gap-8">
        {AREAS_MODULOS.map((a) => (
          <Tabela
            key={a.area}
            legenda={`${a.ambiente}: ${a.area}`}
            colunas={[
              { chave: 'm', titulo: a.area, cabecalhoLinha: true, render: (m) => MODULOS[m].nome },
              { chave: 'a', titulo: 'Ações', render: (m) => MODULOS[m].acoes.map((x) => NOME_ACAO[x]).join(', ') },
              { chave: 'd', titulo: 'Pode ser concedido', render: (m) => (MODULOS[m].delegavel ? 'Sim' : 'Não, exclusivo do ADM Master') },
              { chave: 'e', titulo: 'Escopos', render: (m) => escoposDoModulo(m).map((e) => NOME_ESCOPO[e]).join(', ') },
              { chave: 'f', titulo: 'Funções que usam', render: (m) => usadoPor(m).join(', ') || 'Nenhuma' },
              {
                chave: 's',
                titulo: 'Situação',
                render: (m) => {
                  if (!MODULOS[m].delegavel) return <SeloStatus tom="neutro" tamanho="admin">Exclusivo do Master</SeloStatus>;
                  if (MODULOS_SEMPRE_ATIVOS.includes(m)) return <SeloStatus tom="sucesso" tamanho="admin">Sempre ativo</SeloStatus>;
                  const desativado = desativados.includes(m);
                  return (
                    <span className="flex flex-wrap items-center gap-2">
                      <SeloStatus tom={desativado ? 'atencao' : 'sucesso'} tamanho="admin">{desativado ? 'Desativado' : 'Ativo'}</SeloStatus>
                      {permitido('governanca', 'gerenciar') && (
                        <Botao tamanho="adminPequeno" variante="terciario" onClick={() => { setErro(null); setMotivo(''); setMudanca({ modulo: m, desativar: !desativado }); }}>
                          {desativado ? 'Ativar' : 'Desativar'}
                        </Botao>
                      )}
                    </span>
                  );
                },
              },
            ]}
            itens={a.modulos}
            chaveItem={(m) => m}
            vazio={null}
          />
        ))}
      </div>
      {mudanca && (
        <Dialogo
          aberto
          aoFechar={() => { if (!salvando) setMudanca(null); }}
          titulo={`${mudanca.desativar ? 'Desativar' : 'Ativar'} ${MODULOS[mudanca.modulo].nome}`}
          descricao="Vale para a Administração 365 inteira. O ADM Master nunca é afetado."
          tamanho="admin"
          acoes={
            <>
              <Botao tamanho="admin" variante="secundario" onClick={() => setMudanca(null)} disabled={salvando}>
                Cancelar
              </Botao>
              <Botao tamanho="admin" variante={mudanca.desativar ? 'critico' : 'primario'} onClick={() => void salvar()} disabled={motivo.trim().length < 10} carregando={salvando}>
                {mudanca.desativar ? 'Desativar módulo' : 'Ativar módulo'}
              </Botao>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <p className="text-admin-corpo">
              {mudanca.desativar
                ? 'Enquanto estiver desativado, ninguém da Administração 365 usa este módulo, mesmo com função ou concessão individual. As permissões continuam guardadas e voltam a valer ao ativar.'
                : 'O módulo volta a valer para quem tiver função ou concessão.'}
            </p>
            <AreaTexto tamanho="admin" rotulo="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3} maxLength={500} obrigatorio ajuda="Ao menos 10 caracteres. Fica no histórico da governança e no registro de operações." />
            {erro && (
              <Alerta tom="erro" titulo="Não foi possível concluir" urgente>
                {erro}
              </Alerta>
            )}
          </div>
        </Dialogo>
      )}
    </>
  );
}

/* ---------- C09 · Usuários ---------- */

const ROTULO_TIPO_CONTA: Record<ContaPlataforma['tipo'], string> = { assinante: 'Assinante', administrador: 'Administrador 365', master: 'ADM Master' };

const ROTULO_SITUACAO_CONTA: Record<SituacaoConta, string> = { ativa: 'Liberada', suspensa: 'Suspensa' };

const TEXTO_ACAO_CONTA: Record<AcaoConta, { titulo: string; mensagem: string; confirmar: string; feito: string }> = {
  suspender: { titulo: 'Suspender', mensagem: 'A pessoa não consegue mais entrar. Nada é apagado e você pode liberar de novo quando quiser. A cobrança e o plano não mudam.', confirmar: 'Suspender', feito: 'Conta suspensa.' },
  liberar: { titulo: 'Liberar', mensagem: 'A pessoa volta a entrar com a mesma senha, com o plano ou a função que já tinha.', confirmar: 'Liberar', feito: 'Conta liberada.' },
  excluir: { titulo: 'Excluir', mensagem: 'Não dá para desfazer. O login, o cadastro, a assinatura, o diário e o planner da pessoa são apagados do banco de dados. Ficam só os pagamentos já feitos, sem o nome dela, e o histórico de operações. Excluir não devolve valores pagos.', confirmar: 'Excluir para sempre', feito: 'Conta excluída.' },
};

function DialogoConta({ conta, acao, aoFechar, aoConfirmar }: { conta: ContaPlataforma; acao: AcaoConta; aoFechar: () => void; aoConfirmar: (motivo: string, confirmacao: string) => Promise<void> }) {
  const [motivo, setMotivo] = useState('');
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const texto = TEXTO_ACAO_CONTA[acao];
  const excluindo = acao === 'excluir';
  const pronto = motivo.trim().length >= 10 && (!excluindo || email.trim().toLowerCase() === conta.email.toLowerCase());
  const confirmar = async () => {
    setErro(null);
    setEnviando(true);
    try {
      await aoConfirmar(motivo, email);
      aoFechar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      setEnviando(false);
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={`${texto.titulo}: ${conta.nome}`}
      descricao={texto.mensagem}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" variante={acao === 'liberar' ? 'primario' : 'critico'} onClick={() => void confirmar()} disabled={!pronto} carregando={enviando}>
            {texto.confirmar}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <AreaTexto tamanho="admin" rotulo="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} ajuda="Ao menos 10 caracteres. Fica no histórico." obrigatorio />
        {excluindo && <Campo tamanho="admin" rotulo={`Para confirmar, digite ${conta.email}`} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} obrigatorio />}
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível concluir" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

function DialogoEditarConta({ conta, aoFechar, aoSalvar }: { conta: ContaPlataforma; aoFechar: () => void; aoSalvar: (dados: { nome: string; telefone: string }) => Promise<void> }) {
  const [nome, setNome] = useState(conta.nome);
  const [telefone, setTelefone] = useState(conta.telefone);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const salvar = async () => {
    setErro(null);
    setEnviando(true);
    try {
      await aoSalvar({ nome, telefone });
      aoFechar();
    } catch (x) {
      setErro(mensagemDeErro(x));
      setEnviando(false);
    }
  };
  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={`Editar: ${conta.nome}`}
      tamanho="admin"
      acoes={
        <>
          <Botao tamanho="admin" variante="secundario" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </Botao>
          <Botao tamanho="admin" onClick={() => void salvar()} carregando={enviando}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo tamanho="admin" rotulo="Nome completo" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoComplete="off" obrigatorio />
        <Campo tamanho="admin" type="tel" rotulo="Celular com DDD" value={telefone} onChange={(e) => setTelefone(e.target.value)} autoComplete="off" />
        <p className="text-admin-corpo text-texto-secundario">
          E-mail de entrada: {conta.email}. {conta.tipo === 'administrador' ? 'Para trocar o e-mail ou a função, use "Mudar função".' : 'Só a própria pessoa troca, em Meus dados, com a senha dela.'}
        </p>
        {erro && (
          <Alerta tom="erro" titulo="Não foi possível salvar" urgente>
            {erro}
          </Alerta>
        )}
      </div>
    </Dialogo>
  );
}

export function UsuariosMaster() {
  const operador = useOperador();
  const { mostrar } = useAvisos();
  const [parametros] = useSearchParams();
  const definir = useDefinir();
  const [editando, setEditando] = useState<ContaPlataforma | null>(null);
  const [mudando, setMudando] = useState<{ conta: ContaPlataforma; acao: AcaoConta } | null>(null);
  const busca = parametros.get('busca') ?? '';
  const tipo = (parametros.get('tipo') as ContaPlataforma['tipo'] | null) || null;
  const situacao = (parametros.get('situacao') as SituacaoConta | null) || null;
  const pagina = Math.max(1, Number(parametros.get('pagina')) || 1);
  const consulta = useConsulta(() => listarContas(operador, { busca, tipo, situacao }), [operador, busca, tipo, situacao]);
  const todas = consulta.dados ?? [];
  const TAMANHO = 25;
  const atual = Math.min(pagina, Math.max(1, Math.ceil(todas.length / TAMANHO)));
  return (
    <>
      <CabecalhoPagina
        variante="admin"
        titulo="Usuários"
        descricao="Todas as pessoas com conta, assinantes e equipe. Aqui você suspende, libera, exclui e muda o plano ou a função de cada uma."
        acoes={
          <BotaoLink to="/master/administradores/novo" tamanho="admin" icone={UserPlus}>
            Adicionar à equipe
          </BotaoLink>
        }
      />
      <div className="mb-6 grid gap-4 tablet:grid-cols-3">
        <CampoBusca tamanho="admin" rotulo="Buscar por nome, e-mail ou número" valorInicial={busca} aoBuscar={(t) => definir({ busca: t, pagina: null })} />
        <Seletor tamanho="admin" rotulo="Tipo de conta" value={tipo ?? ''} onChange={(e) => definir({ tipo: e.target.value, pagina: null })} opcoes={[{ valor: '', texto: 'Todas as contas' }, ...(Object.keys(ROTULO_TIPO_CONTA) as ContaPlataforma['tipo'][]).map((valor) => ({ valor, texto: ROTULO_TIPO_CONTA[valor] }))]} />
        <Seletor tamanho="admin" rotulo="Situação da conta" value={situacao ?? ''} onChange={(e) => definir({ situacao: e.target.value, pagina: null })} opcoes={[{ valor: '', texto: 'Liberadas e suspensas' }, { valor: 'ativa', texto: 'Só liberadas' }, { valor: 'suspensa', texto: 'Só suspensas' }]} />
      </div>
      {consulta.situacao === 'erro' ? (
        <EstadoErro tamanho="admin" titulo="Não foi possível carregar as contas" descricao={mensagemDeErro(consulta.erro)} aoTentarNovamente={consulta.recarregar} />
      ) : (
        <>
          <p className="mb-3 text-admin-corpo text-texto-secundario" aria-live="polite">
            {formatarNumero(todas.length)} {todas.length === 1 ? 'conta' : 'contas'}
          </p>
          <Tabela
            legenda="Contas da plataforma"
            carregando={consulta.situacao === 'carregando'}
            colunas={[
              {
                chave: 'nome',
                titulo: 'Pessoa',
                cabecalhoLinha: true,
                render: (c) => (
                  <span className="flex flex-col">
                    <Link to={c.para} className={link}>{c.nome}</Link>
                    <span className="text-admin-legenda font-normal text-texto-secundario">{c.email}</span>
                  </span>
                ),
              },
              { chave: 'tipo', titulo: 'Tipo', render: (c) => ROTULO_TIPO_CONTA[c.tipo] },
              {
                chave: 'papel',
                titulo: 'Plano ou função',
                render: (c) => (
                  <span className="flex flex-col">
                    <span>{c.papel}</span>
                    {c.acesso && <Link to={c.acesso.para} className={link} aria-label={`${c.acesso.texto} de ${c.nome}`}>{c.acesso.texto}</Link>}
                  </span>
                ),
              },
              { chave: 'sit', titulo: 'Conta', render: (c) => <SeloStatus tom={c.situacao === 'ativa' ? 'sucesso' : 'atencao'}>{ROTULO_SITUACAO_CONTA[c.situacao]}</SeloStatus> },
              {
                chave: 'ac',
                titulo: 'Último acesso',
                render: (c) => (
                  <span className="flex flex-col">
                    <span>{c.ultimoAcesso ? formatarDataHora(c.ultimoAcesso) : 'Sem registro'}</span>
                    {c.suporte && <Link to={c.suporte} className={link} aria-label={`Visualizar como ${c.nome}`}>Visualizar como</Link>}
                  </span>
                ),
              },
              {
                chave: 'acoes',
                titulo: 'Ações',
                render: (c) => {
                  if (!c.alteravel) return <span className="text-texto-secundario">Conta protegida</span>;
                  const alternar = c.situacao === 'ativa' ? ('suspender' as const) : ('liberar' as const);
                  return (
                    <span className="flex gap-2">
                      <Botao tamanho="adminPequeno" variante="secundario" aria-label={`Editar ${c.nome}`} onClick={() => setEditando(c)}>
                        Editar
                      </Botao>
                      <Botao tamanho="adminPequeno" variante="secundario" aria-label={`${TEXTO_ACAO_CONTA[alternar].titulo} ${c.nome}`} onClick={() => setMudando({ conta: c, acao: alternar })}>
                        {TEXTO_ACAO_CONTA[alternar].titulo}
                      </Botao>
                      <Botao tamanho="adminPequeno" variante="critico" aria-label={`Excluir ${c.nome}`} onClick={() => setMudando({ conta: c, acao: 'excluir' })}>
                        Excluir
                      </Botao>
                    </span>
                  );
                },
              },
            ]}
            itens={todas.slice((atual - 1) * TAMANHO, atual * TAMANHO)}
            chaveItem={(c) => `${c.tipo}:${c.id}`}
            vazio={<EstadoVazio titulo="Nenhuma conta com esses filtros" />}
          />
          {todas.length > TAMANHO && <Paginacao pagina={atual} total={todas.length} tamanho={TAMANHO} aoMudar={(p) => definir({ pagina: String(p) })} />}
        </>
      )}
      {editando && (
        <DialogoEditarConta
          conta={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={async (dados) => {
            await editarConta(operador, editando, dados);
            mostrar({ tom: 'sucesso', mensagem: 'Dados atualizados.' });
            consulta.recarregar();
          }}
        />
      )}
      {mudando && (
        <DialogoConta
          conta={mudando.conta}
          acao={mudando.acao}
          aoFechar={() => setMudando(null)}
          aoConfirmar={async (motivo, confirmacao) => {
            await mudarConta(operador, mudando.conta, mudando.acao, motivo, confirmacao);
            mostrar({ tom: 'sucesso', mensagem: TEXTO_ACAO_CONTA[mudando.acao].feito });
            consulta.recarregar();
          }}
        />
      )}
    </>
  );
}
