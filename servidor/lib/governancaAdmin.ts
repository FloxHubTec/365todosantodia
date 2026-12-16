/**
 * Governança de administradores no servidor.
 *
 * Criar administrador envolve o Supabase Auth e tabelas protegidas, então acontece
 * só aqui, com service_role. O navegador envia o token da sessão e nunca a chave.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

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
}

function gerarSenha(): string {
  const caracteres = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#';
  let senha = 'Adm365!';
  for (let i = 0; i < 16; i++) senha += caracteres[Math.floor(Math.random() * caracteres.length)];
  return senha;
}

async function montarFichas(): Promise<FichaRemota[]> {
  const [administradores, usuarios, vinculos, individuais, permissoes] = await Promise.all([
    banco().from('administradores').select('*').order('criado_em', { ascending: false }),
    banco().from('usuarios').select('*'),
    banco().from('administrador_funcoes').select('*'),
    banco().from('administrador_permissoes').select('*'),
    banco().from('permissoes').select('*'),
  ]);
  for (const r of [administradores, usuarios, vinculos, individuais, permissoes]) {
    if (r.error) throw new ErroApi('INTERNO', 'Não foi possível consultar administradores.', { causa: r.error });
  }
  const usuarioPorId = new Map((usuarios.data ?? []).map((u) => [u.id as string, u]));
  const permissaoPorId = new Map((permissoes.data ?? []).map((p) => [p.id as string, p]));

  return (administradores.data ?? []).map((a) => {
    const usuario = usuarioPorId.get(a.usuario_id as string);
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
    return {
      administrador: {
        id: a.id as string,
        usuarioId: a.usuario_id as string,
        situacao: a.situacao === 'ativo' ? 'ativo' : 'suspenso',
        funcaoIds: funcoes,
        permissoesIndividuais,
      },
      nome: (usuario?.email as string | undefined)?.split('@')[0] ?? 'Administrador',
      email: (usuario?.email as string | undefined) ?? '',
      telefone: (usuario?.telefone as string | null) ?? '',
      departamento: 'Equipe 365',
      fotoUrl: null,
      criadoEm: a.criado_em as string,
      arquivado,
      convite: false,
    };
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
  id: string,
  dados: Partial<Pick<NovoAdministradorRemoto, 'nome' | 'email' | 'telefone' | 'departamento' | 'funcaoIds'>> & { situacao?: 'ativo' | 'suspenso' | 'arquivado' },
): Promise<FichaRemota> {
  const cliente = banco();
  const { data: administrador, error } = await cliente.from('administradores').select('*').eq('id', id).maybeSingle();
  if (error || !administrador) throw new ErroApi('NAO_ENCONTRADO', 'Administrador não encontrado.', { causa: error });

  const usuarioId = administrador.usuario_id as string;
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
  }
  if (dados.situacao) {
    const { error: erroSituacao } = await cliente.from('administradores').update({ situacao: dados.situacao }).eq('id', id);
    if (erroSituacao) throw new ErroApi('INTERNO', 'Não foi possível alterar a situação.', { causa: erroSituacao });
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

  await registrarEvento({
    categoria: 'governanca',
    acao: 'administrador_alterado',
    ator: { id: '', nome: 'ADM Master', perfil: 'master' },
    detalhe: 'Administrador alterado no servidor.',
    dados: { id },
  });

  const fichas = await montarFichas();
  const ficha = fichas.find((f) => f.administrador.id === id);
  if (!ficha) throw new ErroApi('INTERNO', 'Administrador alterado, mas não pôde ser lido.');
  return ficha;
}
