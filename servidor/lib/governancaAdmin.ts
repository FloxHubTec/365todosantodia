/**
 * Governança de administradores no servidor.
 *
 * Criar administrador envolve o Supabase Auth e tabelas protegidas, então acontece
 * só aqui, com service_role. O navegador envia o token da sessão e nunca a chave.
 */
import { registrarEvento } from './auditoria';
import { MODULOS_EXCLUSIVOS_DO_MASTER } from './autorizacaoAdministrativa';
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { ErroApi } from './erros';
import { definirBloqueio } from './gestaoContas';

const banco = () => clienteServidor();

export interface NovoAdministradorRemoto {
  nome: string;
  email: string;
  telefone: string;
  departamento: string;
  funcaoIds: string[];
  motivo: string;
}

export interface FichaRemota {
  administrador: {
    id: string;
    usuarioId: string;
    situacao: 'ativo' | 'suspenso';
    funcaoIds: string[];
    permissoesIndividuais: Array<{ modulo: string; acao: string; escopo: string; tipo: 'concessao' | 'negacao'; motivo: string }>;
  };
  nome: string;
  email: string;
  telefone: string;
  departamento: string;
  fotoUrl: string | null;
  criadoEm: string;
  arquivado: boolean;
  convite: boolean;
  /** Conta ADM Master: aparece na lista, mas não é alterada pela governança. */
  master: boolean;
}

function gerarSenha(): string {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#';
  let senha = 'Adm365!';
  for (let i = 0; i < 16; i++) senha += caracteres[Math.floor(Math.random() * caracteres.length)];
  return senha;
}

async function montarFichas(): Promise<FichaRemota[]> {
  const [administradores, usuarios, vinculos, individuais, permissoes, assinantes, contas] = await Promise.all([
    banco().from('administradores').select('*').order('criado_em', { ascending: false }),
    banco().from('usuarios').select('*'),
    banco().from('administrador_funcoes').select('*'),
    banco().from('administrador_permissoes').select('*'),
    banco().from('permissoes').select('*'),
    banco().from('assinantes').select('usuario_id, nome'),
    banco().auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  for (const r of [administradores, usuarios, vinculos, individuais, permissoes, assinantes]) {
    if (r.error) throw new ErroApi('INTERNO', 'Não foi possível consultar administradores.', { causa: r.error });
  }
  const usuarioPorId = new Map((usuarios.data ?? []).map((u) => [u.id as string, u]));
  const permissaoPorId = new Map((permissoes.data ?? []).map((p) => [p.id as string, p]));

  const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  // O nome e o departamento de quem é só da equipe ficam na conta do Auth.
  const dadosDaConta = new Map((contas.data?.users ?? []).map((u) => [u.id, u.user_metadata as Record<string, unknown> | undefined]));
  const nomeDeAssinante = new Map((assinantes.data ?? []).map((a) => [a.usuario_id as string, a.nome as string]));

  return (administradores.data ?? []).flatMap((a) => {
    const usuario = usuarioPorId.get(a.usuario_id as string);
    // Conta excluída: a linha existe só para o histórico.
    if (usuario?.situacao === 'arquivado') return [];
    const conta = dadosDaConta.get(a.usuario_id as string);
    const funcoes = (vinculos.data ?? []).filter((v) => v.administrador_id === a.id).map((v) => v.funcao_id as string);
    const individuaisDaFicha = (individuais.data ?? []).filter((p) => p.administrador_id === a.id);
    const permissoesIndividuais = individuaisDaFicha.flatMap((p) => {
      const permissao = permissaoPorId.get(p.permissao_id as string);
      if (!permissao) return [];
      return [{
        modulo: permissao.modulo as string,
        acao: permissao.acao as string,
        escopo: permissao.escopo as string,
        tipo: p.tipo as 'concessao' | 'negacao',
        motivo: (p.motivo as string | null) ?? '',
      }];
    });
    const arquivado = a.situacao === 'arquivado';
    return [{
      administrador: {
        id: a.id as string,
        usuarioId: a.usuario_id as string,
        situacao: a.situacao === 'ativo' && usuario?.situacao === 'ativo' ? ('ativo' as const) : ('suspenso' as const),
        funcaoIds: funcoes,
        permissoesIndividuais,
      },
      nome: texto(nomeDeAssinante.get(a.usuario_id as string)) ?? texto(conta?.nome) ?? (usuario?.email as string | undefined)?.split('@')[0] ?? 'Administrador',
      email: (usuario?.email as string | undefined) ?? '',
      telefone: (usuario?.telefone as string | null) ?? '',
      departamento: texto(conta?.departamento) ?? 'Equipe 365',
      fotoUrl: null,
      criadoEm: a.criado_em as string,
      arquivado,
      convite: false,
      master: usuario?.tipo === 'master',
    }];
  });
}

export async function listar(): Promise<FichaRemota[]> {
  return montarFichas();
}

export async function criar(dados: NovoAdministradorRemoto): Promise<{ ficha: FichaRemota; senhaTemporaria: string }> {
  const senha = gerarSenha();
  const { data: criado, error: erroAuth } = await banco().auth.admin.createUser({
    email: dados.email,
    password: senha,
    email_confirm: true,
    user_metadata: { nome: dados.nome, telefone: dados.telefone, tipo: 'administrador', departamento: dados.departamento },
    app_metadata: { tipo: 'administrador' },
  });
  if (erroAuth || !criado.user) {
    const codigo = (erroAuth as { code?: string } | null)?.code ?? '';
    const status = (erroAuth as { status?: number } | null)?.status;
    const mensagem =
      codigo === 'email_exists' || codigo === 'user_already_exists'
        ? 'Já existe uma conta com este e-mail. Use outro e-mail.'
        : codigo === 'weak_password'
          ? 'A senha provisória não foi aceita. Tente de novo.'
          : status === 429
            ? 'Muitas tentativas em pouco tempo. Aguarde um momento e tente de novo.'
            : 'Não foi possível criar a conta deste administrador.';
    throw new ErroApi('DADOS_INVALIDOS', mensagem, { causa: erroAuth });
  }

  const cliente = banco();
  const { error: erroTipo } = await cliente.from('usuarios').update({ tipo: 'administrador', situacao: 'ativo' }).eq('id', criado.user.id);
  if (erroTipo) throw new ErroApi('INTERNO', 'Não foi possível definir o perfil do administrador.', { causa: erroTipo });

  const { error: erroAdmin } = await cliente.from('administradores').upsert({
    usuario_id: criado.user.id,
    situacao: 'ativo',
  }, { onConflict: 'usuario_id' });
  if (erroAdmin) throw new ErroApi('INTERNO', 'Não foi possível gravar o administrador.', { causa: erroAdmin });

  const { data: administrador } = await cliente.from('administradores').select('id').eq('usuario_id', criado.user.id).maybeSingle();
  if (administrador && dados.funcaoIds.length) {
    const { error } = await cliente.from('administrador_funcoes').upsert(
      dados.funcaoIds.map((funcaoId) => ({ administrador_id: administrador.id as string, funcao_id: funcaoId })),
      { onConflict: 'administrador_id,funcao_id', ignoreDuplicates: true },
    );
    if (error) throw new ErroApi('INTERNO', 'Não foi possível vincular as funções.', { causa: error });
  }

  await registrarEvento({
    categoria: 'governanca',
    acao: 'administrador_criado',
    ator: { id: '', nome: 'ADM Master', perfil: 'master' },
    detalhe: 'Administrador criado no servidor.',
    dados: { email: dados.email, funcoes: dados.funcaoIds.length },
  });

  const fichas = await montarFichas();
  const ficha = fichas.find((f) => f.administrador.usuarioId === criado.user.id);
  if (!ficha) throw new ErroApi('INTERNO', 'Administrador criado, mas não pôde ser lido.');
  return { ficha, senhaTemporaria: senha };
}

export async function atualizar(
  operador: ContaAutenticada,
  id: string,
  dados: Partial<Pick<NovoAdministradorRemoto, 'nome' | 'email' | 'telefone' | 'departamento' | 'funcaoIds'>> & {
    situacao?: 'ativo' | 'suspenso' | 'arquivado';
    permissoesIndividuais?: Array<{ modulo?: unknown; acao?: unknown; escopo?: unknown; tipo?: unknown; motivo?: unknown }>;
  },
): Promise<FichaRemota> {
  const cliente = banco();
  const { data: administrador, error } = await cliente.from('administradores').select('*').eq('id', id).maybeSingle();
  if (error || !administrador) throw new ErroApi('NAO_ENCONTRADO', 'Administrador não encontrado.', { causa: error });

  const usuarioId = administrador.usuario_id as string;
  const { data: alvo, error: erroAlvo } = await cliente.from('usuarios').select('tipo, situacao').eq('id', usuarioId).maybeSingle();
  if (erroAlvo) throw new ErroApi('INTERNO', 'Não foi possível consultar a conta agora.', { causa: erroAlvo });
  if (!alvo || alvo.situacao === 'arquivado') throw new ErroApi('NAO_ENCONTRADO', 'Administrador não encontrado.');
  // A interface já impede; a decisão é repetida aqui.
  if (alvo.tipo === 'master' || usuarioId === operador.usuario.id) throw new ErroApi('SEM_PERMISSAO', 'Esta conta não é alterada por aqui.');
  if (dados.email || dados.nome || dados.telefone) {
    const { error: erroAuth } = await cliente.auth.admin.updateUserById(usuarioId, {
      email: dados.email,
      user_metadata: { nome: dados.nome, telefone: dados.telefone, departamento: dados.departamento },
    });
    if (erroAuth) throw new ErroApi('DADOS_INVALIDOS', 'Não foi possível atualizar a conta.', { causa: erroAuth });
    const { error: erroUsuario } = await cliente.from('usuarios').update({
      email: dados.email,
      telefone: dados.telefone || null,
    }).eq('id', usuarioId);
    if (erroUsuario) throw new ErroApi('INTERNO', 'Não foi possível atualizar o perfil.', { causa: erroUsuario });
    if (dados.nome) {
      const { error: erroNome } = await cliente.from('assinantes').update({ nome: dados.nome }).eq('usuario_id', usuarioId);
      if (erroNome) throw new ErroApi('INTERNO', 'Não foi possível atualizar o nome.', { causa: erroNome });
    }
  }
  if (dados.situacao) {
    const { error: erroSituacao } = await cliente.from('administradores').update({ situacao: dados.situacao }).eq('id', id);
    if (erroSituacao) throw new ErroApi('INTERNO', 'Não foi possível alterar a situação.', { causa: erroSituacao });
    // Mesmo efeito da tela Usuários: suspenso não entra; reativado volta a entrar.
    if ((alvo.situacao === 'ativo') !== (dados.situacao === 'ativo')) await definirBloqueio(usuarioId, dados.situacao !== 'ativo');
  }
  if (dados.funcaoIds) {
    await cliente.from('administrador_funcoes').delete().eq('administrador_id', id);
    if (dados.funcaoIds.length) {
      const { error: erroFuncoes } = await cliente.from('administrador_funcoes').upsert(
        dados.funcaoIds.map((funcaoId) => ({ administrador_id: id, funcao_id: funcaoId })),
        { onConflict: 'administrador_id,funcao_id', ignoreDuplicates: true },
      );
      if (erroFuncoes) throw new ErroApi('INTERNO', 'Não foi possível atualizar as funções.', { causa: erroFuncoes });
    }
  }
  if (dados.permissoesIndividuais) {
    const { data: catalogo, error: erroCatalogo } = await cliente.from('permissoes').select('id, modulo, acao, escopo');
    if (erroCatalogo) throw new ErroApi('INTERNO', 'Não foi possível conferir as permissões.', { causa: erroCatalogo });
    const linhas = dados.permissoesIndividuais.map((p) => {
      const permissao = (catalogo ?? []).find((c) => c.modulo === p.modulo && c.acao === p.acao && c.escopo === p.escopo);
      if (!permissao || MODULOS_EXCLUSIVOS_DO_MASTER.has(String(p.modulo))) throw new ErroApi('DADOS_INVALIDOS', 'Esta permissão não pode ser concedida.');
      return { administrador_id: id, permissao_id: permissao.id as string, tipo: p.tipo === 'negacao' ? 'negacao' : 'concessao', motivo: String(p.motivo ?? '') };
    });
    const { error: erroLimpeza } = await cliente.from('administrador_permissoes').delete().eq('administrador_id', id);
    if (erroLimpeza) throw new ErroApi('INTERNO', 'Não foi possível atualizar as permissões.', { causa: erroLimpeza });
    if (linhas.length) {
      const { error: erroPermissoes } = await cliente.from('administrador_permissoes').insert(linhas);
      if (erroPermissoes) throw new ErroApi('INTERNO', 'Não foi possível atualizar as permissões.', { causa: erroPermissoes });
    }
  }

  await registrarEvento({
    categoria: 'governanca',
    acao: 'administrador_alterado',
    ator: { id: operador.usuario.id, nome: operador.nome, perfil: operador.tipo },
    alvoUsuarioId: usuarioId,
    detalhe: 'Administrador alterado no servidor.',
    dados: { id },
  });

  const fichas = await montarFichas();
  const ficha = fichas.find((f) => f.administrador.id === id);
  if (!ficha) throw new ErroApi('INTERNO', 'Administrador alterado, mas não pôde ser lido.');
  return ficha;
}
