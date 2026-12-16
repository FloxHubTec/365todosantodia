/**
 * Acesso do assinante. Fase 1: demonstrativo, sem servidor. Fase 2: Supabase Auth atrás
 * do mesmo contrato (AutenticacaoAdapter); contextos e telas não mudam.
 */
import { repositorios } from '@/adapters';
import type { CredenciaisEntrada, DadosCadastro, Sessao } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { registrarEvento } from './registroAuditoria';

const ORIGEM = { assinante: 'aplicativo', administrador: 'administracao_365', master: 'adm_master' } as const;

/** Entrada e saída vão para a Central de Logs (PROMPT 14). Nunca o e-mail digitado nem a senha. */
function registrarEntrada(s: Sessao, detalhe: string) {
  void registrarEvento({ categoria: 'autenticacao', acao: 'entrada', responsavel: { id: s.usuario.id, nome: s.usuario.nome, perfil: s.perfil }, resultado: 'sucesso', origem: ORIGEM[s.perfil], detalhe });
}

export async function entrar(credenciais: CredenciaisEntrada): Promise<Sessao> {
  try {
    const s = await repositorios.autenticacao.entrar(credenciais);
    registrarEntrada(s, 'Entrada com e-mail e senha.');
    return s;
  } catch (e) {
    if (e instanceof ErroAcesso && e.motivo === 'credenciais')
      void registrarEvento({ categoria: 'autenticacao', acao: 'entrada', responsavel: { id: null, nome: 'Conta não identificada', perfil: 'desconhecido' }, resultado: 'falha', origem: 'aplicativo', detalhe: 'Tentativa de entrada recusada: e-mail ou senha não conferem.' });
    throw e;
  }
}
export const cadastrar = (dados: DadosCadastro) => repositorios.autenticacao.cadastrar(dados);
export const solicitarRecuperacao = (email: string) => repositorios.autenticacao.solicitarRecuperacao(email);
export const redefinirSenha = (codigo: string, novaSenha: string) => repositorios.autenticacao.redefinirSenha(codigo, novaSenha);
export async function restaurarSessao() {
  const r = await repositorios.autenticacao.restaurarSessao();
  if (r.invalida) void registrarEvento({ categoria: 'sessao', acao: 'sessao_expirada', responsavel: { id: null, nome: 'Conta não identificada', perfil: 'desconhecido' }, resultado: 'falha', origem: 'aplicativo', detalhe: 'Sessão guardada não valia mais e foi encerrada.' });
  return r;
}

export async function sair(sessao?: Sessao | null) {
  await repositorios.autenticacao.sair();
  if (sessao) void registrarEvento({ categoria: 'sessao', acao: 'saida', responsavel: { id: sessao.usuario.id, nome: sessao.usuario.nome, perfil: sessao.perfil }, resultado: 'sucesso', origem: ORIGEM[sessao.perfil], detalhe: 'Saída da conta.' });
}
export const listarPerfisDemonstracao = () => repositorios.autenticacao.listarPerfisDemonstracao();
export async function entrarDemonstracao(usuarioId: string): Promise<Sessao> {
  const s = await repositorios.autenticacao.entrarDemonstracao(usuarioId);
  registrarEntrada(s, 'Entrada pelo perfil de demonstração, sem senha (somente desenvolvimento).');
  return s;
}
/** Identidade de leitura da sessão de suporte (PROMPT 14). Sem senha e sem guardar a sessão. */
export const identidadeParaSuporte = (usuarioId: string) => repositorios.autenticacao.identidadeParaSuporte(usuarioId);

/** Recarrega o quadro de suporte: no servidor real, revalida escopo e prazo e audita. */
export async function recarregarIdentidadeSuporte(sessaoId: string, usuarioId: string): Promise<Sessao | null> {
  const servidor = repositorios.autenticacao.suporteServidor;
  if (servidor) return (await servidor.prepararQuadro(sessaoId))?.identidade ?? null;
  return repositorios.autenticacao.identidadeParaSuporte(usuarioId);
}

/* Segundo fator (TOTP). Só o adaptador real oferece; na demonstração não existe. */

const semSegundoFator = (): Promise<never> => Promise.reject(new ErroAcesso('segundo_fator'));

export const segundoFatorDisponivel = () => Boolean(repositorios.autenticacao.mfa);
export const listarFatores = () => repositorios.autenticacao.mfa?.listar() ?? Promise.resolve([]);
export const iniciarInscricaoSegundoFator = (nome: string) => repositorios.autenticacao.mfa?.iniciarInscricao(nome) ?? semSegundoFator();
export const confirmarInscricaoSegundoFator = (fatorId: string, codigo: string) => repositorios.autenticacao.mfa?.confirmarInscricao(fatorId, codigo) ?? semSegundoFator();
export const removerFator = (fatorId: string) => repositorios.autenticacao.mfa?.remover(fatorId) ?? semSegundoFator();
export const desafioSegundoFator = () => repositorios.autenticacao.mfa?.desafioPendente() ?? Promise.resolve(null);
export const verificarDesafioSegundoFator = (fatorId: string, codigo: string) => repositorios.autenticacao.mfa?.verificarDesafio(fatorId, codigo) ?? semSegundoFator();
export const concluirEntradaSegundoFator = () => repositorios.autenticacao.mfa?.concluirEntrada() ?? semSegundoFator();
