/**
 * Sessão DEMONSTRATIVA (Fase 1). A interface não autentica de verdade: os adaptadores
 * simulados conferem os dados neste aparelho. A Fase 2 troca o adaptador por Supabase Auth
 * mantendo esta interface. Esconder rotas na interface não é segurança (RN-08.6).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { confirmarPrevia, pedidoDePrevia } from '@/services/previa';
import { confirmarSuporte, pedidoDeSuporte, prepararSessaoDoQuadro } from '@/services/sessaoSuporte';
import { avaliarAcesso, obterAssinaturaAtual, type SituacaoAcesso } from '@/services/acessoAssinatura';
import { listarFuncoes, modulosDesativadosDaSessao } from '@/services/administracao';
import * as autenticacao from '@/services/autenticacao';
import type { ContextoAutorizacao } from '@/services/permissoes';
import type { Assinatura, CredenciaisEntrada, DadosCadastro, Funcao, ModuloChave, Sessao, SessaoSuporte } from '@/types';
import { SessaoSuporteRecusada } from '@/features/suporte/SessaoSuporteRecusada';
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
  /**
   * Sessão de suporte do ADM Master dentro do quadro (PROMPT 14). Quando presente, `sessao` é a
   * identidade de leitura da conta atendida e nada é gravado em nome dela.
   */
  suporte: SessaoSuporte | null;
  /** O quadro pediu uma sessão de suporte que não vale (encerrada, vencida ou de outra conta). */
  suporteRecusado: boolean;
  entrar: (credenciais: CredenciaisEntrada) => Promise<Sessao>;
  /** Depois do código do segundo fator, aplica a sessão já verificada. */
  concluirEntradaSegundoFator: () => Promise<Sessao>;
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
  const [modulosDesativados, setModulosDesativados] = useState<ModuloChave[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [sessaoEncerrada, setSessaoEncerrada] = useState(false);
  const [suporte, setSuporte] = useState<SessaoSuporte | null>(null);
  const [suporteRecusado, setSuporteRecusado] = useState(false);

  /**
   * Funções e módulos desativados só importam nos ambientes administrativos. Carregá-los
   * para todo assinante atrasava a abertura do aplicativo sem mudar nada na experiência dele.
   */
  const carregarAutorizacao = useCallback(async (alvo: Sessao | null) => {
    if (!alvo || (alvo.perfil !== 'administrador' && alvo.perfil !== 'master')) {
      setFuncoes([]);
      setModulosDesativados([]);
      return;
    }
    const [funcoesAtuais, desativados] = await Promise.all([listarFuncoes(), modulosDesativadosDaSessao()]);
    setFuncoes(funcoesAtuais);
    setModulosDesativados(desativados);
  }, []);

  const aplicar = useCallback(async (nova: Sessao | null) => {
    const vigente = await assinaturaDe(nova);
    confirmarPrevia(nova?.perfil);
    setSessao(nova);
    setAssinatura(vigente);
    await carregarAutorizacao(nova);
  }, [carregarAutorizacao]);

  useEffect(() => {
    let ativo = true;
    autenticacao
      .restaurarSessao()
      .then(async (restauracao) => {
        const pedidoSuporte = pedidoDeSuporte();
        if (pedidoSuporte) {
          // Quadro da sessão de suporte: a identidade passa a ser a da conta atendida, só leitura.
          // Aqui as funções são as do ADM Master que abriu o quadro, mesmo que a conta atendida
          // seja assinante, por isso são lidas sem o filtro de perfil.
          const [lista, desativados] = await Promise.all([listarFuncoes(), modulosDesativadosDaSessao()]);
          const preparada = await prepararSessaoDoQuadro(pedidoSuporte, restauracao.sessao);
          const vigenteSuporte = preparada ? await assinaturaDe(preparada.identidade) : null;
          if (!ativo) return;
          setFuncoes(lista);
          setModulosDesativados(desativados);
          if (!preparada) {
            setSuporteRecusado(true);
            return;
          }
          confirmarSuporte(preparada.registro);
          setSuporte(preparada.registro);
          setSessao(preparada.identidade);
          setAssinatura(vigenteSuporte);
          return;
        }
        const vigente = await assinaturaDe(restauracao.sessao);
        if (!ativo) return;
        confirmarPrevia(restauracao.sessao?.perfil);
        setSessao(restauracao.sessao);
        setAssinatura(vigente);
        setSessaoEncerrada(restauracao.invalida);
        // Assinante abre direto; administrador espera só o que o painel dele precisa.
        await carregarAutorizacao(restauracao.sessao);
      })
      .catch(() => ativo && setSessao(null))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [carregarAutorizacao]);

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

  const concluirEntradaSegundoFator = useCallback(async () => {
    const nova = await autenticacao.concluirEntradaSegundoFator();
    await aplicar(nova);
    setSessaoEncerrada(false);
    return nova;
  }, [aplicar]);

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
    // Na sessão de suporte, sair encerraria a conta do ADM Master: o quadro só lê.
    if (suporte) return;
    await autenticacao.sair(sessao);
    confirmarPrevia(null);
    setSessao(null);
    setAssinatura(null);
    setFuncoes([]);
    setModulosDesativados([]);
  }, [suporte, sessao]);

  const recarregar = useCallback(async () => {
    // Funções, módulos e permissões podem ter mudado na governança desde o login: relê junto.
    const [funcoesAtuais, desativados] = await Promise.all([listarFuncoes(), modulosDesativadosDaSessao()]);
    setFuncoes(funcoesAtuais);
    setModulosDesativados(desativados);
    if (suporte) {
      const atual = await autenticacao.recarregarIdentidadeSuporte(suporte.id, suporte.alvo.usuarioId);
      setSessao(atual);
      setAssinatura(await assinaturaDe(atual));
      return;
    }
    const { sessao: atual } = await autenticacao.restaurarSessao();
    await aplicar(atual);
  }, [aplicar, suporte]);

  const autorizacao = useMemo<ContextoAutorizacao | null>(
    () => (sessao ? { perfil: sessao.perfil, administrador: sessao.administrador, funcoes, modulosDesativados } : null),
    [sessao, funcoes, modulosDesativados],
  );
  const acessoInstitucional = sessao ? temAcessoInstitucional(sessao.perfil, sessao.administrador) : false;
  const titularId = sessao ? (sessao.assinante?.id ?? sessao.usuario.id) : null;
  // Na pré-visualização, o plano demonstrativo escolhido pela equipe (PROMPT 10, seção 21).
  const previa = sessao ? pedidoDePrevia() : null;
  const planoAcesso = previa ? (previa.planoId ?? ACESSO_INSTITUCIONAL) : acessoInstitucional ? ACESSO_INSTITUCIONAL : (assinatura?.planoId ?? null);
  const acesso = useMemo(() => (sessao && !acessoInstitucional ? avaliarAcesso(assinatura) : null), [sessao, acessoInstitucional, assinatura]);

  const valor = useMemo(
    () => ({ sessao, carregando, sessaoEncerrada, autorizacao, titularId, acessoInstitucional, planoAcesso, assinatura, acesso, suporte, suporteRecusado, entrar, concluirEntradaSegundoFator, cadastrar, entrarDemonstracao, sair, recarregar }),
    [sessao, carregando, sessaoEncerrada, autorizacao, titularId, acessoInstitucional, planoAcesso, assinatura, acesso, suporte, suporteRecusado, entrar, concluirEntradaSegundoFator, cadastrar, entrarDemonstracao, sair, recarregar],
  );
  return <Contexto.Provider value={valor}>{suporteRecusado ? <SessaoSuporteRecusada /> : children}</Contexto.Provider>;
}

export function useSessao(): ValorSessao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSessao precisa estar dentro de ProvedorSessao.');
  return valor;
}
