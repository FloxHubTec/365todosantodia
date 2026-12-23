/**
 * Autenticação real pelo Supabase Auth (Fase 2).
 *
 * Mesmo contrato de src/adapters/contratos.ts (AutenticacaoAdapter): as telas e
 * os contextos não mudam. O servidor Next.js é a fonte de verdade para o que é
 * crítico; aqui a SPA só usa a chave pública.
 */
import { VERSAO_DOCUMENTOS } from '@/features/legal/documentos';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type {
  Acao,
  Administrador,
  Assinante,
  Escopo,
  ModuloChave,
  NumeroAssinante,
  PermissaoIndividual,
  Sessao,
  SessaoSuporte,
  TipoUsuario,
  Usuario,
} from '@/types';
import { ErroAcesso, type MotivoErroAcesso } from '@/types/erros';
import { validarCelular, validarEmail, validarNome, validarSenhaNova } from '@/utils/validacao';
import type { AlvosSuporte, AutenticacaoAdapter } from '../contratos';
import { definirManterSessao } from './armazenamento';
import { chamarServidor as chamarApi } from './servidor';

/** Versões provisórias até os textos oficiais (PD-013, PD-141). */
const VERSOES_DOCUMENTOS = { termos_uso: VERSAO_DOCUMENTOS, politica_privacidade: VERSAO_DOCUMENTOS } as const;

interface UsuarioBanco {
  id: string;
  email: string;
  telefone: string | null;
  tipo: string;
  situacao: string;
  criado_em: string;
}

interface AssinanteBanco {
  id: string;
  usuario_id: string;
  numero_publico: string;
  nome: string;
  foto_url: string | null;
  data_ingresso: string;
  cpf_cnpj?: string | null;
}

interface AdministradorBanco {
  id: string;
  usuario_id: string;
  situacao: string;
}

interface PermissaoBanco {
  tipo: 'concessao' | 'negacao';
  motivo: string | null;
  modulo: string;
  acao: string;
  escopo: string;
}

export interface DadosDaSessao {
  usuario: UsuarioBanco | null;
  assinante: AssinanteBanco | null;
  administrador: AdministradorBanco | null;
  funcaoIds: string[];
  permissoesIndividuais: PermissaoBanco[];
}

/** Leitura da conta, separada do cliente para poder ser testada. */
export interface ConsultasSessao {
  carregar(usuarioId: string): Promise<DadosDaSessao>;
}

/** Implementação com o cliente Supabase e RLS do próprio usuário. */
export function consultasSupabase(cliente: SupabaseClient): ConsultasSessao {
  return {
    async carregar(usuarioId) {
      const { data: usuario, error } = await cliente
        .from('usuarios')
        .select('id, email, telefone, tipo, situacao, criado_em')
        .eq('id', usuarioId)
        .maybeSingle();
      if (error) throw new ErroAcesso('conexao', { cause: error });
      if (!usuario) {
        return { usuario: null, assinante: null, administrador: null, funcaoIds: [], permissoesIndividuais: [] };
      }

      const [{ data: assinante }, { data: administrador }] = await Promise.all([
        cliente
          .from('assinantes')
          .select('id, usuario_id, numero_publico, nome, foto_url, data_ingresso, cpf_cnpj')
          .eq('usuario_id', usuarioId)
          .maybeSingle(),
        cliente.from('administradores').select('id, usuario_id, situacao').eq('usuario_id', usuarioId).maybeSingle(),
      ]);

      let funcaoIds: string[] = [];
      let permissoesIndividuais: PermissaoBanco[] = [];
      if (administrador) {
        const [{ data: funcoes }, { data: individuais }] = await Promise.all([
          cliente.from('administrador_funcoes').select('funcao_id').eq('administrador_id', administrador.id),
          cliente
            .from('administrador_permissoes')
            .select('tipo, motivo, permissoes(modulo, acao, escopo)')
            .eq('administrador_id', administrador.id),
        ]);
        funcaoIds = (funcoes ?? []).map((f) => f.funcao_id as string);
        permissoesIndividuais = (individuais ?? []).flatMap((linha) => {
          // A relação pode vir como objeto ou lista, conforme a versão do PostgREST.
          const relacao = linha.permissoes as
            | { modulo: string; acao: string; escopo: string }
            | Array<{ modulo: string; acao: string; escopo: string }>
            | null;
          const permissao = Array.isArray(relacao) ? (relacao[0] ?? null) : relacao;
          if (!permissao) return [];
          return [{ tipo: linha.tipo as 'concessao' | 'negacao', motivo: linha.motivo as string | null, ...permissao }];
        });
      }

      return {
        usuario: usuario as UsuarioBanco,
        assinante: (assinante as AssinanteBanco | null) ?? null,
        administrador: (administrador as AdministradorBanco | null) ?? null,
        funcaoIds,
        permissoesIndividuais,
      };
    },
  };
}

/** Traduz falhas do Supabase Auth para os motivos já usados nas telas. */
export function motivoDeFalha(erro: { name?: string; status?: number; code?: string } | null): MotivoErroAcesso {
  if (!erro) return 'desconhecido';
  if (erro.code === 'invalid_credentials') return 'credenciais';
  if (erro.code === 'user_banned') return 'sem_permissao';
  if (erro.code === 'email_exists' || erro.code === 'user_already_exists') return 'email_em_uso';
  if (erro.code === 'weak_password') return 'dados_invalidos';
  if (erro.code === 'email_not_confirmed') return 'confirmar_email';
  if (erro.code === 'insufficient_aal' || erro.code === 'mfa_verification_failed') return 'segundo_fator';
  if (erro.status === 422 || erro.code === 'validation_failed') return 'dados_invalidos';
  if (erro.code === 'otp_expired' || erro.code === 'session_not_found' || erro.code === 'refresh_token_not_found') {
    return 'link_invalido';
  }
  if (erro.name === 'AuthRetryableFetchError' || erro.status === 0 || (erro.status !== undefined && erro.status >= 500)) {
    return 'conexao';
  }
  return 'desconhecido';
}

/** Monta a sessão do domínio a partir da conta autenticada e da base. */
export async function montarSessao(
  consultas: ConsultasSessao,
  pessoa: Pick<User, 'id' | 'email' | 'user_metadata'>,
): Promise<Sessao> {
  const dados = await consultas.carregar(pessoa.id);
  if (!dados.usuario) throw new ErroAcesso('credenciais');
  if (dados.usuario.situacao !== 'ativo') throw new ErroAcesso('sem_permissao');

  const tipo = dados.usuario.tipo as TipoUsuario;
  const nomeMetadata = typeof pessoa.user_metadata?.nome === 'string' ? pessoa.user_metadata.nome : '';
  const nome = dados.assinante?.nome || nomeMetadata || dados.usuario.email.split('@')[0] || 'Conta';

  const assinante: Assinante | null = dados.assinante
    ? {
        id: dados.assinante.id,
        usuarioId: dados.assinante.usuario_id,
        numeroPublico: dados.assinante.numero_publico as NumeroAssinante,
        nome: dados.assinante.nome,
        fotoUrl: dados.assinante.foto_url,
        dataIngresso: dados.assinante.data_ingresso,
        cpfCnpj: dados.assinante.cpf_cnpj ?? null,
      }
    : null;

  const administrador: Administrador | null = dados.administrador
    ? {
        id: dados.administrador.id,
        usuarioId: dados.administrador.usuario_id,
        situacao: dados.administrador.situacao === 'ativo' ? 'ativo' : 'suspenso',
        funcaoIds: dados.funcaoIds,
        permissoesIndividuais: dados.permissoesIndividuais.map(
          (p): PermissaoIndividual => ({
            modulo: p.modulo as ModuloChave,
            acao: p.acao as Acao,
            escopo: p.escopo as Escopo,
            tipo: p.tipo,
            motivo: p.motivo ?? '',
          }),
        ),
      }
    : null;

  const usuario: Usuario = {
    id: dados.usuario.id,
    tipo,
    nome,
    email: dados.usuario.email,
    telefone: dados.usuario.telefone ?? '',
    situacao: dados.usuario.situacao === 'ativo' ? 'ativo' : 'suspenso',
    fotoUrl: assinante?.fotoUrl ?? null,
    criadoEm: dados.usuario.criado_em,
  };

  return {
    usuario,
    perfil: tipo,
    assinante,
    administrador,
    iniciadaEm: new Date().toISOString(),
    demonstrativa: false,
  };
}

/** Adaptador real. Recebe o cliente e as consultas para ser testável. */
export function criarAutenticacaoSupabase(
  cliente: SupabaseClient,
  consultas: ConsultasSessao = consultasSupabase(cliente),
): AutenticacaoAdapter {
  async function abrirSessao(pessoa: User): Promise<Sessao> {
    try {
      return await montarSessao(consultas, pessoa);
    } catch (erro) {
      // Conta suspensa ou inconsistente não fica conectada.
      await cliente.auth.signOut().catch(() => undefined);
      throw erro;
    }
  }

  /** A conta tem fator verificado e o token ainda não é de segundo fator. */
  async function segundoFatorPendente(): Promise<boolean> {
    const { data } = await cliente.auth.mfa.getAuthenticatorAssuranceLevel();
    return data?.nextLevel === 'aal2' && data.currentLevel !== 'aal2';
  }

  async function desafiarEVerificar(fatorId: string, codigo: string): Promise<void> {
    const { data: desafio, error: erroDesafio } = await cliente.auth.mfa.challenge({ factorId: fatorId });
    if (erroDesafio || !desafio) throw new ErroAcesso(motivoDeFalha(erroDesafio));
    const { error } = await cliente.auth.mfa.verify({ factorId: fatorId, challengeId: desafio.id, code: codigo });
    if (error) throw new ErroAcesso(motivoDeFalha(error));
  }

  /** Chama o servidor Next.js com o token da sessão. Nunca com chave privilegiada. */
  const chamarServidor = <T>(caminho: string, corpo?: unknown): Promise<T> => chamarApi<T>(cliente, caminho, corpo);

  return {
    async entrar({ email, senha, manterConectado }) {
      if (!email.trim() || !senha) throw new ErroAcesso('dados_invalidos');
      definirManterSessao(manterConectado);
      const { data, error } = await cliente.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error || !data.user) throw new ErroAcesso(motivoDeFalha(error));
      // A senha certa não basta quando a conta tem segundo fator.
      if (await segundoFatorPendente()) throw new ErroAcesso('segundo_fator');
      const sessao = await abrirSessao(data.user);
      // Último acesso da própria conta (PD-139): a RLS permite só a própria linha.
      // Se falhar, a entrada continua: é informação de apoio, não condição de acesso.
      await cliente
        .from('usuarios')
        .update({ ultimo_acesso: new Date().toISOString() })
        .eq('id', data.user.id);
      return sessao;
    },

    async cadastrar(dados) {
      const invalido =
        validarNome(dados.nome) ??
        validarEmail(dados.email) ??
        validarCelular(dados.telefone) ??
        validarSenhaNova(dados.senha) ??
        (!dados.aceitouTermos || !dados.cienciaPrivacidade ? 'aceites' : null);
      if (invalido) throw new ErroAcesso('dados_invalidos');

      definirManterSessao(true);
      const { data, error } = await cliente.auth.signUp({
        email: dados.email.trim(),
        password: dados.senha,
        options: {
          // Quem confirma o e-mail volta direto para começar os 3 dias grátis.
          ...(dados.periodoGratis && typeof window !== 'undefined' ? { emailRedirectTo: `${window.location.origin}/gratis` } : {}),
          data: {
            nome: dados.nome.trim().replace(/\s+/g, ' '),
            telefone: dados.telefone.replace(/\D/g, ''),
            aceitou_termos: dados.aceitouTermos,
            ciencia_privacidade: dados.cienciaPrivacidade,
            aceita_comunicacoes: dados.aceitaComunicacoes,
            versoes: VERSOES_DOCUMENTOS,
          },
        },
      });
      if (error) throw new ErroAcesso(motivoDeFalha(error));
      // Com confirmação de e-mail ligada, a conta existe mas a sessão só vem depois do link.
      if (!data.session || !data.user) throw new ErroAcesso('confirmar_email');
      return abrirSessao(data.user);
    },

    async solicitarRecuperacao(email) {
      const destino = typeof window === 'undefined' ? undefined : `${window.location.origin}/redefinir-senha`;
      const { error } = await cliente.auth.resetPasswordForEmail(email.trim(), { redirectTo: destino });
      if (error) throw new ErroAcesso(motivoDeFalha(error));
      return { simulada: false, codigoDemonstracao: '' };
    },

    async redefinirSenha(codigo, novaSenha) {
      if (validarSenhaNova(novaSenha)) throw new ErroAcesso('dados_invalidos');
      if (codigo) {
        // Link com token próprio: não depende do aparelho em que o pedido foi feito.
        const { error: erroLink } = await cliente.auth.verifyOtp({ token_hash: codigo, type: 'recovery' });
        if (erroLink) {
          const motivo = motivoDeFalha(erroLink);
          throw new ErroAcesso(motivo === 'conexao' ? 'conexao' : 'link_invalido');
        }
      }
      const { data } = await cliente.auth.getSession();
      if (!data.session) throw new ErroAcesso('link_invalido');
      const { error } = await cliente.auth.updateUser({ password: novaSenha });
      if (error) throw new ErroAcesso(motivoDeFalha(error));
      // Depois de redefinir, entra de novo com a senha nova.
      await cliente.auth.signOut();
    },

    async restaurarSessao() {
      const { data, error } = await cliente.auth.getSession();
      if (error) return { sessao: null, invalida: true };
      if (!data.session) return { sessao: null, invalida: false };
      // Sessão de senha sem o segundo fator não vale como entrada.
      if (await segundoFatorPendente()) {
        await cliente.auth.signOut().catch(() => undefined);
        return { sessao: null, invalida: false };
      }
      try {
        return { sessao: await montarSessao(consultas, data.session.user), invalida: false };
      } catch {
        await cliente.auth.signOut().catch(() => undefined);
        return { sessao: null, invalida: true };
      }
    },

    async sair() {
      await cliente.auth.signOut();
    },

    async alterarSenha(usuarioId, senhaAtual, novaSenha) {
      if (validarSenhaNova(novaSenha)) throw new ErroAcesso('dados_invalidos');
      const { data } = await cliente.auth.getUser();
      const pessoa = data.user;
      if (!pessoa || pessoa.id !== usuarioId || !pessoa.email) throw new ErroAcesso('sem_permissao');
      // Confere a senha atual antes de trocar.
      const { error: erroEntrada } = await cliente.auth.signInWithPassword({ email: pessoa.email, password: senhaAtual });
      if (erroEntrada) throw new ErroAcesso('credenciais');
      const { error } = await cliente.auth.updateUser({ password: novaSenha });
      if (error) throw new ErroAcesso(motivoDeFalha(error));
    },

    // Contas de demonstração existem só no adaptador simulado.
    listarPerfisDemonstracao: async () => [],
    entrarDemonstracao: async () => {
      throw new ErroAcesso('sem_permissao');
    },
    // A sessão de suporte real precisa do servidor com escopo, prazo e auditoria.
    identidadeParaSuporte: async () => {
      throw new ErroAcesso('sem_permissao');
    },

    mfa: {
      async listar() {
        const { data, error } = await cliente.auth.mfa.listFactors();
        if (error) throw new ErroAcesso(motivoDeFalha(error));
        return (data?.totp ?? []).map((fator) => ({
          id: fator.id,
          nome: fator.friendly_name ?? 'Aplicativo autenticador',
          criadoEm: fator.created_at,
          verificado: fator.status === 'verified',
        }));
      },

      async iniciarInscricao(nome) {
        // Uma tentativa anterior pode ter deixado um fator não verificado.
        // O Supabase recusa um segundo fator TOTP enquanto ele existir.
        const pendentes = await cliente.auth.mfa.listFactors();
        for (const fator of (pendentes.data?.totp ?? []).filter((f) => f.status !== 'verified')) {
          await cliente.auth.mfa.unenroll({ factorId: fator.id });
        }
        const { data, error } = await cliente.auth.mfa.enroll({ factorType: 'totp', friendlyName: nome });
        if (error || !data) throw new ErroAcesso(motivoDeFalha(error));
        return { fatorId: data.id, qrCode: data.totp.qr_code, segredo: data.totp.secret };
      },

      confirmarInscricao: (fatorId, codigo) => desafiarEVerificar(fatorId, codigo),

      async remover(fatorId) {
        const { error } = await cliente.auth.mfa.unenroll({ factorId: fatorId });
        if (error) throw new ErroAcesso(motivoDeFalha(error));
      },

      async desafioPendente() {
        if (!(await segundoFatorPendente())) return null;
        const { data } = await cliente.auth.mfa.listFactors();
        const verificado = (data?.totp ?? []).find((fator) => fator.status === 'verified');
        return verificado ? { fatorId: verificado.id } : null;
      },

      verificarDesafio: (fatorId, codigo) => desafiarEVerificar(fatorId, codigo),

      async concluirEntrada() {
        const { data } = await cliente.auth.getSession();
        if (!data.session) throw new ErroAcesso('credenciais');
        return abrirSessao(data.session.user);
      },
    },

    suporteServidor: {
      listarAlvos: () => chamarServidor<AlvosSuporte>('/api/suporte/alvos'),
      listarSessoes: async () => (await chamarServidor<{ sessoes: SessaoSuporte[] }>('/api/suporte/sessoes')).sessoes,
      iniciar: async (pedido) =>
        (await chamarServidor<{ sessao: SessaoSuporte }>('/api/suporte/sessoes', pedido)).sessao,
      encerrar: async (id) =>
        (await chamarServidor<{ sessao: SessaoSuporte }>(`/api/suporte/sessoes/${encodeURIComponent(id)}/encerrar`, {})).sessao,
      async prepararQuadro(id) {
        try {
          return await chamarServidor<{ registro: SessaoSuporte; identidade: Sessao }>('/api/suporte/quadro', { sessaoSuporteId: id });
        } catch (erro) {
          if (erro instanceof ErroAcesso && erro.motivo === 'link_invalido') return null;
          throw erro;
        }
      },
    },
  };
}
