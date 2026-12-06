/**
 * Sessão DEMONSTRATIVA (Fase 1). A interface não autentica de verdade: os adaptadores
 * simulados conferem os dados neste aparelho. A Fase 2 troca o adaptador por Supabase Auth
 * mantendo esta interface. Esconder rotas na interface não é segurança (RN-08.6).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { avaliarAcesso, obterAssinaturaAtual, type SituacaoAcesso } from '@/services/acessoAssinatura';
import { listarFuncoes } from '@/services/administracao';
import * as autenticacao from '@/services/autenticacao';
import type { ContextoAutorizacao } from '@/services/permissoes';
import type { Assinatura, CredenciaisEntrada, DadosCadastro, Funcao, Sessao } from '@/types';

interface ValorSessao {
  sessao: Sessao | null;
  carregando: boolean;
  /** A sessão guardada não valia mais e foi encerrada. */
  sessaoEncerrada: boolean;
  autorizacao: ContextoAutorizacao | null;
  /** Só para assinantes. */
  assinatura: Assinatura | null;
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
    setSessao(nova);
    setAssinatura(vigente);
  }, []);

  useEffect(() => {
    let ativo = true;
    Promise.all([autenticacao.restaurarSessao(), listarFuncoes()])
      .then(async ([restauracao, lista]) => {
        const vigente = await assinaturaDe(restauracao.sessao);
        if (!ativo) return;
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
  const acesso = useMemo(() => (sessao?.perfil === 'assinante' ? avaliarAcesso(assinatura) : null), [sessao, assinatura]);

  const valor = useMemo(
    () => ({ sessao, carregando, sessaoEncerrada, autorizacao, assinatura, acesso, entrar, cadastrar, entrarDemonstracao, sair, recarregar }),
    [sessao, carregando, sessaoEncerrada, autorizacao, assinatura, acesso, entrar, cadastrar, entrarDemonstracao, sair, recarregar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): ValorSessao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSessao precisa estar dentro de ProvedorSessao.');
  return valor;
}
