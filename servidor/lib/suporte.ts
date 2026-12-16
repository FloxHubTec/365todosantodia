/**
 * Sessões de suporte do ADM Master no servidor (PD-176).
 *
 * Cada sessão tem responsável, alvo, motivo, escopo de leitura e prazo máximo
 * de 4 horas. Abrir, acessar e encerrar geram evento na auditoria. A identidade
 * devolvida é só de leitura e nunca inclui diário, humor ou dados íntimos.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { ErroApi } from './erros';

export const DURACAO_MAXIMA_HORAS = 4;

interface LinhaSessao {
  id: string;
  aberta_por: string;
  alvo_usuario_id: string;
  alvo_tipo: 'assinante' | 'administrador';
  motivo: string;
  chamado_id: string | null;
  escopo: string[];
  iniciada_em: string;
  expira_em: string;
  encerrada_em: string | null;
}

export interface RegistroSuporte {
  id: string;
  responsavel: { id: string; nome: string };
  alvo: { tipo: 'assinante' | 'administrador'; usuarioId: string; rotulo: string; numero: string | null };
  motivo: string;
  chamadoId: string | null;
  iniciadaEm: string;
  encerradaEm: string | null;
}

export interface PermissaoIndividualSuporte {
  modulo: string;
  acao: string;
  escopo: string;
  tipo: 'concessao' | 'negacao';
  motivo: string;
}

export interface IdentidadeSuporte {
  usuario: {
    id: string;
    tipo: string;
    nome: string;
    email: string;
    telefone: string;
    situacao: 'ativo' | 'suspenso';
    fotoUrl: string | null;
    criadoEm: string;
  };
  perfil: string;
  assinante: {
    id: string;
    usuarioId: string;
    numeroPublico: string;
    nome: string;
    fotoUrl: string | null;
    dataIngresso: string;
  } | null;
  administrador: {
    id: string;
    usuarioId: string;
    situacao: 'ativo' | 'suspenso';
    funcaoIds: string[];
    permissoesIndividuais: PermissaoIndividualSuporte[];
  } | null;
  iniciadaEm: string;
  demonstrativa: false;
}

const CAMPOS = 'id, aberta_por, alvo_usuario_id, alvo_tipo, motivo, chamado_id, escopo, iniciada_em, expira_em, encerrada_em';

async function rotuloDoAlvo(usuarioId: string): Promise<{ rotulo: string; numero: string | null }> {
  const cliente = clienteServidor();
  const { data: assinante } = await cliente
    .from('assinantes')
    .select('numero_publico')
    .eq('usuario_id', usuarioId)
    .maybeSingle();
  if (assinante) {
    const numero = assinante.numero_publico as string;
    return { rotulo: numero, numero };
  }
  const { data: usuario } = await cliente.from('usuarios').select('email').eq('id', usuarioId).maybeSingle();
  return { rotulo: (usuario?.email as string | undefined) ?? 'Conta administrativa', numero: null };
}

function mapear(linha: LinhaSessao, nomeResponsavel: string, alvo: { rotulo: string; numero: string | null }): RegistroSuporte {
  return {
    id: linha.id,
    responsavel: { id: linha.aberta_por, nome: nomeResponsavel },
    alvo: {
      tipo: linha.alvo_tipo,
      usuarioId: linha.alvo_usuario_id,
      rotulo: alvo.rotulo,
      numero: alvo.numero,
    },
    motivo: linha.motivo,
    chamadoId: linha.chamado_id,
    iniciadaEm: linha.iniciada_em,
    encerradaEm: linha.encerrada_em,
  };
}

export interface PedidoSessao {
  alvoUsuarioId: string;
  motivo: string;
  chamadoId: string | null;
}

export async function criarSessao(conta: ContaAutenticada, pedido: PedidoSessao): Promise<RegistroSuporte> {
  const cliente = clienteServidor();

  const { data: alvo, error: erroAlvo } = await cliente
    .from('usuarios')
    .select('id, tipo, email')
    .eq('id', pedido.alvoUsuarioId)
    .maybeSingle();
  if (erroAlvo) throw new ErroApi('INTERNO', 'Não foi possível consultar a conta agora.', { causa: erroAlvo });
  if (!alvo) throw new ErroApi('NAO_ENCONTRADO', 'A conta escolhida não existe.');
  if (alvo.tipo === 'master') {
    throw new ErroApi('SEM_PERMISSAO', 'A sessão de suporte não abre para outra conta Master.');
  }
  if (alvo.id === conta.usuario.id) {
    throw new ErroApi('DADOS_INVALIDOS', 'Escolha outra conta para a sessão de suporte.');
  }

  const { data: assinante } = await cliente
    .from('assinantes')
    .select('id')
    .eq('usuario_id', pedido.alvoUsuarioId)
    .maybeSingle();
  const { data: administrador } = await cliente
    .from('administradores')
    .select('id')
    .eq('usuario_id', pedido.alvoUsuarioId)
    .maybeSingle();
  const alvoTipo: 'assinante' | 'administrador' = assinante ? 'assinante' : administrador ? 'administrador' : 'assinante';

  const expiraEm = new Date(Date.now() + DURACAO_MAXIMA_HORAS * 3_600_000).toISOString();
  const { data, error } = await cliente
    .from('sessoes_suporte')
    .insert({
      aberta_por: conta.usuario.id,
      alvo_usuario_id: pedido.alvoUsuarioId,
      alvo_tipo: alvoTipo,
      motivo: pedido.motivo,
      chamado_id: pedido.chamadoId,
      escopo: ['visualizar'],
      expira_em: expiraEm,
    })
    .select(CAMPOS)
    .single();
  if (error || !data) throw new ErroApi('INTERNO', 'Não foi possível abrir a sessão de suporte.', { causa: error });

  const linha = data as LinhaSessao;
  await registrarEvento({
    categoria: 'suporte',
    acao: 'sessao_suporte_iniciada',
    ator: { id: conta.usuario.id, nome: conta.nome, perfil: 'master' },
    alvoUsuarioId: pedido.alvoUsuarioId,
    sessaoSuporteId: linha.id,
    detalhe: 'Sessão de suporte somente leitura iniciada.',
    dados: { escopo: linha.escopo, prazo_horas: DURACAO_MAXIMA_HORAS },
  });

  return mapear(linha, conta.nome, await rotuloDoAlvo(pedido.alvoUsuarioId));
}

async function obterVigente(conta: ContaAutenticada, id: string): Promise<LinhaSessao | null> {
  const { data, error } = await clienteServidor().from('sessoes_suporte').select(CAMPOS).eq('id', id).maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a sessão de suporte.', { causa: error });
  if (!data) return null;
  const linha = data as LinhaSessao;
  if (linha.aberta_por !== conta.usuario.id) return null;
  if (linha.encerrada_em || new Date(linha.expira_em).getTime() <= Date.now()) return null;
  return linha;
}

/** Identidade somente leitura da conta atendida, sem dados íntimos. */
export async function montarIdentidade(usuarioId: string): Promise<IdentidadeSuporte | null> {
  const cliente = clienteServidor();
  const { data: usuario, error } = await cliente
    .from('usuarios')
    .select('id, email, telefone, tipo, situacao, criado_em')
    .eq('id', usuarioId)
    .maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível carregar a conta atendida.', { causa: error });
  if (!usuario) return null;

  const [{ data: assinante }, { data: administrador }] = await Promise.all([
    cliente
      .from('assinantes')
      .select('id, usuario_id, numero_publico, nome, foto_url, data_ingresso')
      .eq('usuario_id', usuarioId)
      .maybeSingle(),
    cliente.from('administradores').select('id, usuario_id, situacao').eq('usuario_id', usuarioId).maybeSingle(),
  ]);

  let funcaoIds: string[] = [];
  let permissoesIndividuais: PermissaoIndividualSuporte[] = [];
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
      const relacao = linha.permissoes as
        | { modulo: string; acao: string; escopo: string }
        | Array<{ modulo: string; acao: string; escopo: string }>
        | null;
      const permissao = Array.isArray(relacao) ? (relacao[0] ?? null) : relacao;
      if (!permissao) return [];
      return [{ tipo: linha.tipo as 'concessao' | 'negacao', motivo: (linha.motivo as string | null) ?? '', ...permissao }];
    });
  }

  return {
    usuario: {
      id: usuario.id as string,
      tipo: usuario.tipo as string,
      nome: (assinante?.nome as string | undefined) ?? (usuario.email as string).split('@')[0] ?? 'Conta',
      email: usuario.email as string,
      telefone: (usuario.telefone as string | null) ?? '',
      situacao: usuario.situacao === 'ativo' ? 'ativo' : 'suspenso',
      fotoUrl: (assinante?.foto_url as string | null) ?? null,
      criadoEm: usuario.criado_em as string,
    },
    perfil: usuario.tipo as string,
    assinante: assinante
      ? {
          id: assinante.id as string,
          usuarioId: assinante.usuario_id as string,
          numeroPublico: assinante.numero_publico as string,
          nome: assinante.nome as string,
          fotoUrl: assinante.foto_url as string | null,
          dataIngresso: assinante.data_ingresso as string,
        }
      : null,
    administrador: administrador
      ? {
          id: administrador.id as string,
          usuarioId: administrador.usuario_id as string,
          situacao: administrador.situacao === 'ativo' ? 'ativo' : 'suspenso',
          funcaoIds,
          permissoesIndividuais,
        }
      : null,
    iniciadaEm: new Date().toISOString(),
    demonstrativa: false,
  };
}

/** Abre o quadro: confere dono e prazo, audita o acesso e devolve a identidade. */
export async function abrirQuadro(
  conta: ContaAutenticada,
  id: string,
): Promise<{ registro: RegistroSuporte; identidade: IdentidadeSuporte } | null> {
  const linha = await obterVigente(conta, id);
  if (!linha) return null;

  const identidade = await montarIdentidade(linha.alvo_usuario_id);
  if (!identidade || identidade.perfil === 'master') return null;

  await registrarEvento({
    categoria: 'suporte',
    acao: 'acesso_suporte',
    ator: { id: conta.usuario.id, nome: conta.nome, perfil: 'master' },
    alvoUsuarioId: linha.alvo_usuario_id,
    sessaoSuporteId: linha.id,
    detalhe: 'Acesso somente leitura à conta atendida.',
  });

  return { registro: mapear(linha, conta.nome, await rotuloDoAlvo(linha.alvo_usuario_id)), identidade };
}

export async function encerrarSessao(conta: ContaAutenticada, id: string): Promise<RegistroSuporte | null> {
  const cliente = clienteServidor();
  const { data, error } = await cliente.from('sessoes_suporte').select(CAMPOS).eq('id', id).maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar a sessão de suporte.', { causa: error });
  if (!data) return null;
  const linha = data as LinhaSessao;
  if (linha.aberta_por !== conta.usuario.id) return null;

  let atual = linha;
  if (!linha.encerrada_em) {
    const { data: encerrada, error: erroEncerrar } = await cliente
      .from('sessoes_suporte')
      .update({ encerrada_em: new Date().toISOString() })
      .eq('id', id)
      .select(CAMPOS)
      .single();
    if (erroEncerrar || !encerrada) {
      throw new ErroApi('INTERNO', 'Não foi possível encerrar a sessão de suporte.', { causa: erroEncerrar });
    }
    atual = encerrada as LinhaSessao;
    await registrarEvento({
      categoria: 'suporte',
      acao: 'sessao_suporte_encerrada',
      ator: { id: conta.usuario.id, nome: conta.nome, perfil: 'master' },
      alvoUsuarioId: linha.alvo_usuario_id,
      sessaoSuporteId: linha.id,
      detalhe: 'Sessão de suporte encerrada.',
    });
  }

  return mapear(atual, conta.nome, await rotuloDoAlvo(atual.alvo_usuario_id));
}

/** Converte o id de assinante ou de administrador escolhido na tela em usuario. */
export async function resolverAlvo(
  tipo: 'assinante' | 'administrador',
  alvoId: string,
): Promise<{ usuarioId: string; rotulo: string; numero: string | null }> {
  const cliente = clienteServidor();
  if (tipo === 'assinante') {
    const { data } = await cliente.from('assinantes').select('usuario_id, numero_publico').eq('id', alvoId).maybeSingle();
    if (!data) throw new ErroApi('NAO_ENCONTRADO', 'Assinante não encontrado.');
    return { usuarioId: data.usuario_id as string, rotulo: data.numero_publico as string, numero: data.numero_publico as string };
  }
  const { data } = await cliente.from('administradores').select('usuario_id').eq('id', alvoId).maybeSingle();
  if (!data) throw new ErroApi('NAO_ENCONTRADO', 'Administrador não encontrado.');
  const { data: usuario } = await cliente.from('usuarios').select('email').eq('id', data.usuario_id).maybeSingle();
  return { usuarioId: data.usuario_id as string, rotulo: (usuario?.email as string | undefined) ?? 'Administrador', numero: null };
}

/** Sessões abertas pela conta atual, mais recentes primeiro. */
export async function listarSessoes(conta: ContaAutenticada): Promise<RegistroSuporte[]> {
  const { data, error } = await clienteServidor()
    .from('sessoes_suporte')
    .select(CAMPOS)
    .eq('aberta_por', conta.usuario.id)
    .order('iniciada_em', { ascending: false })
    .limit(50);
  if (error) throw new ErroApi('INTERNO', 'Não foi possível listar as sessões de suporte.', { causa: error });
  const lista: RegistroSuporte[] = [];
  for (const linha of (data ?? []) as LinhaSessao[]) {
    lista.push(mapear(linha, conta.nome, await rotuloDoAlvo(linha.alvo_usuario_id)));
  }
  return lista;
}

export interface AlvosSuporte {
  assinantes: Array<{ id: string; nome: string; numero: string; email: string }>;
  administradores: Array<{ id: string; nome: string; email: string; departamento: string }>;
}

/** Candidatos da sessão de suporte: assinantes e administradores, nunca um Master. */
export async function listarAlvos(): Promise<AlvosSuporte> {
  const cliente = clienteServidor();

  const { data: assinantes, error: erroAssinantes } = await cliente
    .from('assinantes')
    .select('id, nome, numero_publico, usuario_id')
    .order('nome')
    .limit(500);
  if (erroAssinantes) throw new ErroApi('INTERNO', 'Não foi possível listar as contas.', { causa: erroAssinantes });

  const { data: administradores } = await cliente
    .from('administradores')
    .select('id, usuario_id, situacao')
    .limit(200);

  const usuarioIds = [
    ...new Set([
      ...(assinantes ?? []).map((a) => a.usuario_id as string),
      ...(administradores ?? []).map((a) => a.usuario_id as string),
    ]),
  ];

  const { data: usuarios } = usuarioIds.length
    ? await cliente.from('usuarios').select('id, email, tipo').in('id', usuarioIds)
    : { data: [] as Array<{ id: string; email: string; tipo: string }> };
  const emailPorUsuario = new Map((usuarios ?? []).map((u) => [u.id as string, u.email as string]));
  const tipoPorUsuario = new Map((usuarios ?? []).map((u) => [u.id as string, u.tipo as string]));
  const nomePorUsuario = new Map((assinantes ?? []).map((a) => [a.usuario_id as string, a.nome as string]));

  const administradorIds = (administradores ?? []).map((a) => a.id as string);
  const { data: vinculos } = administradorIds.length
    ? await cliente.from('administrador_funcoes').select('administrador_id, funcoes(nome)').in('administrador_id', administradorIds)
    : { data: [] as Array<{ administrador_id: string; funcoes: unknown }> };
  const departamentoPorAdministrador = new Map<string, string>();
  for (const vinculo of vinculos ?? []) {
    const relacao = vinculo.funcoes as { nome?: string } | Array<{ nome?: string }> | null;
    const nome = Array.isArray(relacao) ? relacao[0]?.nome : relacao?.nome;
    if (nome && !departamentoPorAdministrador.has(vinculo.administrador_id as string)) {
      departamentoPorAdministrador.set(vinculo.administrador_id as string, nome);
    }
  }

  return {
    assinantes: (assinantes ?? []).map((a) => ({
      id: a.id as string,
      nome: a.nome as string,
      numero: a.numero_publico as string,
      email: emailPorUsuario.get(a.usuario_id as string) ?? '',
    })),
    administradores: (administradores ?? [])
      .filter((a) => tipoPorUsuario.get(a.usuario_id as string) !== 'master')
      .map((a) => ({
        id: a.id as string,
        nome: nomePorUsuario.get(a.usuario_id as string) ?? emailPorUsuario.get(a.usuario_id as string) ?? 'Administrador',
        email: emailPorUsuario.get(a.usuario_id as string) ?? '',
        departamento: departamentoPorAdministrador.get(a.id as string) ?? '',
      })),
  };
}
