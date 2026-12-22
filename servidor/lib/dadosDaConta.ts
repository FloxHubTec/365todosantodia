/**
 * Dados da própria conta. Trocar o e-mail muda também o e-mail de entrada, por isso só a
 * própria pessoa troca, e com a senha atual conferida aqui no servidor.
 */
import { createClient } from '@supabase/supabase-js';
import { ambienteSupabase } from './ambiente';
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { somenteDigitos, validarCpfCnpj } from './documento';
import { ErroApi } from './erros';
import { verificarLimite } from './limitacao';

type Dados = Record<string, unknown>;

const txt = (v: unknown): string => (typeof v === 'string' ? v : '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EM_USO = 'Este e-mail já é usado em outra conta. Use outro e-mail.';

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível concluir a operação agora.', { causa: error });
}

async function conferirSenha(conta: ContaAutenticada, emailDeEntrada: string, senha: string): Promise<void> {
  if (!senha) throw new ErroApi('DADOS_INVALIDOS', 'Informe sua senha atual para trocar o e-mail.');
  if (!verificarLimite('troca_email', conta.usuario.id, 5, 10 * 60_000).permitido) {
    throw new ErroApi('LIMITE_EXCEDIDO', 'Muitas tentativas. Aguarde alguns minutos e tente de novo.');
  }
  // Cliente descartável: entrar com senha no cliente compartilhado trocaria a chave dele.
  const { url, chaveServico } = ambienteSupabase();
  const avulso = createClient(url, chaveServico, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await avulso.auth.signInWithPassword({ email: emailDeEntrada, password: senha });
  if (error || data.user?.id !== conta.usuario.id) throw new ErroApi('DADOS_INVALIDOS', 'A senha atual não confere.');
  await avulso.auth.signOut({ scope: 'local' });
}

export async function salvarDadosDaConta(conta: ContaAutenticada, dados: Dados): Promise<void> {
  const cliente = clienteServidor();
  const usuarioId = txt(dados.usuarioId);
  if (!usuarioId) throw new ErroApi('DADOS_INVALIDOS', 'Informe a conta.');
  const nome = txt(dados.nome).trim();
  const email = txt(dados.email).trim().toLowerCase();
  if (!nome || !EMAIL.test(email)) throw new ErroApi('DADOS_INVALIDOS', 'Confira o nome e o e-mail.');
  if (usuarioId !== conta.usuario.id && conta.tipo !== 'master') {
    const { data: alvo, error } = await cliente.from('usuarios').select('tipo').eq('id', usuarioId).maybeSingle();
    conferir(error);
    if (alvo?.tipo !== 'assinante') throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem permissão para esta ação.');
  }
  const mudanca: Dados = { nome };
  // Documento é opcional no perfil, mas, quando enviado, precisa ser válido.
  if ('cpfCnpj' in dados) {
    const documento = somenteDigitos(txt(dados.cpfCnpj));
    if (documento && !validarCpfCnpj(documento)) throw new ErroApi('DADOS_INVALIDOS', 'Este CPF ou CNPJ não é válido.');
    mudanca.cpf_cnpj = documento || null;
  }

  const { data: atual, error: erroConta } = await cliente.auth.admin.getUserById(usuarioId);
  if (erroConta || !atual.user) throw new ErroApi('NAO_ENCONTRADO', 'Conta não encontrada.', { causa: erroConta });
  const emailDeEntrada = (atual.user.email ?? '').toLowerCase();
  const trocaEmail = email !== emailDeEntrada;
  if (trocaEmail) {
    if (usuarioId !== conta.usuario.id) throw new ErroApi('SEM_PERMISSAO', 'Só a própria pessoa pode trocar o e-mail de entrada.');
    const { data: outra, error } = await cliente.from('usuarios').select('id').eq('email', email).neq('id', usuarioId).limit(1);
    conferir(error);
    if (outra?.length) throw new ErroApi('DADOS_INVALIDOS', EM_USO);
    await conferirSenha(conta, emailDeEntrada, txt(dados.senhaAtual));
  }

  // O nome da equipe, que não tem cadastro de assinante, vem destes metadados.
  const { error: erroAuth } = await cliente.auth.admin.updateUserById(usuarioId, {
    user_metadata: { ...atual.user.user_metadata, nome },
    ...(trocaEmail ? { email, email_confirm: true } : {}),
  });
  if (erroAuth) {
    if (erroAuth.code === 'email_exists') throw new ErroApi('DADOS_INVALIDOS', EM_USO);
    conferir(erroAuth);
  }
  const { error: erroUsuario } = await cliente.from('usuarios').update({ email, telefone: txt(dados.telefone) || null }).eq('id', usuarioId);
  if (erroUsuario && trocaEmail) {
    // Sem isto, a pessoa entraria com um e-mail e veria outro no perfil.
    await cliente.auth.admin.updateUserById(usuarioId, { email: emailDeEntrada, email_confirm: true });
  }
  conferir(erroUsuario);
  const { error: erroNome } = await cliente.from('assinantes').update(mudanca).eq('usuario_id', usuarioId);
  conferir(erroNome);
}
