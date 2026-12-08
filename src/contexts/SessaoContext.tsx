/**
 * Sessão DEMONSTRATIVA (Fase 1). A interface não autentica de verdade: os adaptadores
 * simulados conferem os dados neste aparelho. A Fase 2 troca o adaptador por Supabase Auth
 * mantendo esta interface. Esconder rotas na interface não é segurança (RN-08.6).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { confirmarPrevia, pedidoDePrevia } from '@/services/previa';
import { avaliarAcesso, obterAssinaturaAtual, type SituacaoAcesso } from '@/services/acessoAssinatura';
import { listarFuncoes } from '@/services/administracao';
import * as autenticacao from '@/services/autenticacao';
import type { ContextoAutorizacao } from '@/services/permissoes';
import type { Assinatura, CredenciaisEntrada, DadosCadastro, Funcao, Sessao } from '@/types';
import { ACESSO_INSTITUCIONAL, temAcessoInstitucional } from '@/utils/acessoInstitucional';

interface ValorSessao {
  sessao: Sessao | null;
  carregando: boolean;
  /** A sessão guardada não valia mais e foi encerrada. */
  sessaoEncerrada: boolean;
  autorizacao: ContextoAutorizacao | null;
  /**
   * Dono dos registros pessoais (diário, planner, humor, favoritos, progresso, downloads):
   * id do assinante ou, nas contas administrativas sem assinatura, id do usuário. Cada
   * conta só lê e grava os próprios registros (diretriz de acesso unificado).
   */
  titularId: string | null;
  /** Administrador 365 ativo ou ADM Master: usa o app sem assinatura comercial (RN-02.10). */
  acessoInstitucional: boolean;
  /** Plano usado nas regras de elegibilidade de conteúdo; ACESSO_INSTITUCIONAL nas contas administrativas. */
  planoAcesso: string | null;
  /** Assinatura comercial do titular, quando existe. */
  assinatura: Assinatura | null;
  /** Situação da assinatura. Null quando o acesso é institucional (não depende de assinatura). */
  acesso: SituacaoAcesso | null;
  entrar: (credenciais: CredenciaisEntrada) => Promise<Sessao>;
  cadastrar: (dados: DadosCadastro) => Promise<Sessao>;
  entrarDemonstracao: (usuarioId: string) => Promise<Sessao>;
  sair: () => Promise<void>;
  /** Lê de novo sessão e assinatura (depois de trocar foto ou simular situação). */
  recarregar: () => Promise<void>;
}

const Contexto = createContext<ValorSessao | null>(null);

async function assinaturaDe(sessao: Sessao | null): Promise<Assinatura | null> {
  return sessao?.assinante ? obterAssinaturaAtual(sessao.assinante.id) : null;
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [assinatura, setAssinatura] = useState<Assinatura | null>(null);
  const [funcoes, setFuncoes] = useState<Funcao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [sessaoEncerrada, setSessaoEncerrada] = useState(false);

  const aplicar = useCallback(async (nova: Sessao | null) => {
    const vigente = await assinaturaDe(nova);
    confirmarPrevia(nova?.perfil);
    setSessao(nova);
    setAssinatura(vigente);
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([autenticacao.restaurarSessao(), listarFuncoes()])
      .then(async ([restauracao, lista]) => {
        const vigente = await assinaturaDe(restauracao.sessao);
        if (!ativo) return;
        confirmarPrevia(restauracao.sessao?.perfil);
        setSessao(restauracao.sessao);
        setAssinatura(vigente);
        setSessaoEncerrada(restauracao.invalida);
        setFuncoes(lista);
      })
      .catch(() => ativo && setSessao(null))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  const entrar = useCallback(
    async (credenciais: CredenciaisEntrada) => {
      const nova = await autenticacao.entrar(credenciais);
      await aplicar(nova);
      setSessaoEncerrada(false);
      return nova;
    },
    [aplicar],
  );

  const cadastrar = useCallback(
    async (dados: DadosCadastro) => {
      const nova = await autenticacao.cadastrar(dados);
      await aplicar(nova);
      return nova;
    },
    [aplicar],
  );

  const entrarDemonstracao = useCallback(
    async (usuarioId: string) => {
      const nova = await autenticacao.entrarDemonstracao(usuarioId);
      await aplicar(nova);
      setSessaoEncerrada(false);
      return nova;
    },
    [aplicar],
  );

  const sair = useCallback(async () => {
    await autenticacao.sair();
    confirmarPrevia(null);
    setSessao(null);
    setAssinatura(null);
  }, []);

  const recarregar = useCallback(async () => {
    const { sessao: atual } = await autenticacao.restaurarSessao();
    await aplicar(atual);
  }, [aplicar]);

  const autorizacao = useMemo<ContextoAutorizacao | null>(
    () => (sessao ? { perfil: sessao.perfil, administrador: sessao.administrador, funcoes } : null),
    [sessao, funcoes],
  );
  const acessoInstitucional = sessao ? temAcessoInstitucional(sessao.perfil, sessao.administrador) : false;
  const titularId = sessao ? (sessao.assinante?.id ?? sessao.usuario.id) : null;
  // Na pré-visualização, o plano demonstrativo escolhido pela equipe (PROMPT 10, seção 21).
  const previa = sessao ? pedidoDePrevia() : null;
  const planoAcesso = previa ? (previa.planoId ?? ACESSO_INSTITUCIONAL) : acessoInstitucional ? ACESSO_INSTITUCIONAL : (assinatura?.planoId ?? null);
  const acesso = useMemo(() => (sessao && !acessoInstitucional ? avaliarAcesso(assinatura) : null), [sessao, acessoInstitucional, assinatura]);

  const valor = useMemo(
    () => ({ sessao, carregando, sessaoEncerrada, autorizacao, titularId, acessoInstitucional, planoAcesso, assinatura, acesso, entrar, cadastrar, entrarDemonstracao, sair, recarregar }),
    [sessao, carregando, sessaoEncerrada, autorizacao, titularId, acessoInstitucional, planoAcesso, assinatura, acesso, entrar, cadastrar, entrarDemonstracao, sair, recarregar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): ValorSessao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSessao precisa estar dentro de ProvedorSessao.');
  return valor;
}
