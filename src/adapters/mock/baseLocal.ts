/**
 * Base demonstrativa da Fase 1: dados fixos (mocks/dados) mais o que foi criado neste
 * aparelho (contas, senhas trocadas, fotos e situações simuladas), guardado no IndexedDB.
 * Faz o papel do servidor só para demonstração. Nada disso é autenticação real.
 */
import * as dados from '@/mocks/dados';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { AceiteDocumento, Assinante, Assinatura, Plano, Usuario } from '@/types';
import { ACESSO_INSTITUCIONAL, temAcessoInstitucional } from '@/utils/acessoInstitucional';
import { aplicarMudancaVencida } from '@/utils/comercial';
import { planosAtuais } from './catalogo';

export interface ContaLocal {
  usuario: Usuario;
  assinante: Assinante;
  aceites: AceiteDocumento[];
  aceitaComunicacoes: boolean;
}

/** Derivação PBKDF2 da senha. A senha em si nunca é guardada. */
export interface CredencialLocal {
  sal: string;
  hash: string;
}

export const contasLocais = criarRepositorioLocal<ContaLocal>('demo_contas', { sincronizar: false });
/** Suspensão, liberação e exclusão feitas pelo ADM Master na demonstração. */
export const situacoesLocais = criarRepositorioLocal<{ situacao: 'ativo' | 'suspenso' | 'excluido' }>('demo_situacao_contas', { sincronizar: false });
export const credenciaisLocais = criarRepositorioLocal<CredencialLocal>('demo_credenciais', { sincronizar: false });
export const assinaturasSimuladas = criarRepositorioLocal<{ assinatura: Assinatura | null }>('demo_assinaturas', { sincronizar: false });
/** Fotos entram na fila de sincronização: na Fase 2 vão para o Supabase Storage. */
export const fotosLocais = criarRepositorioLocal<{ fotoUrl: string }>('fotos_perfil');
/** Nome, e-mail e telefone alterados em Meus dados (Fase 2: servidor, com confirmação real). */
export const dadosPessoaisLocais = criarRepositorioLocal<{ nome: string; email: string; telefone: string; cpfCnpj?: string | null }>('dados_pessoais');

/** Senha única dos perfis fixos de demonstração. Não é credencial real. */
export const SENHA_DEMONSTRACAO = 'demonstracao365';

export interface Base {
  usuarios: Usuario[];
  assinantes: Assinante[];
  /** Assinatura vigente de cada assinante (null: sem assinatura). */
  assinaturas: Map<string, Assinatura | null>;
  /** Catálogo atual de planos (PROMPT 09): o mesmo para o aplicativo e a administração. */
  planos: Plano[];
}

async function seguro<T>(ler: () => Promise<T>, padrao: T): Promise<T> {
  try {
    return await ler();
  } catch {
    return padrao; // Sem IndexedDB: segue só com os dados fixos.
  }
}

export async function carregarBase(): Promise<Base> {
  const [contas, simuladas, fotos, pessoais, planos, situacoes] = await Promise.all([
    seguro(() => contasLocais.listar(), []),
    seguro(() => assinaturasSimuladas.listar(), []),
    seguro(() => fotosLocais.listar(), []),
    seguro(() => dadosPessoaisLocais.listar(), []),
    planosAtuais(),
    seguro(() => situacoesLocais.listar(), []),
  ]);
  const situacaoPor = new Map(situacoes.map((s) => [s.id, s.dados.situacao]));
  const existe = (usuarioId: string) => situacaoPor.get(usuarioId) !== 'excluido';
  const dadosPorUsuario = new Map(pessoais.map((p) => [p.id, p.dados]));
  // Fotos por titular: id do assinante ou, nas contas administrativas, id do usuário.
  const fotoPorTitular = new Map(fotos.map((f) => [f.id, f.dados.fotoUrl]));
  const comFoto = <T extends { id: string; fotoUrl: string | null }>(item: T): T =>
    fotoPorTitular.has(item.id) ? { ...item, fotoUrl: fotoPorTitular.get(item.id) ?? null } : item;
  const assinantes = [...dados.assinantes, ...contas.map((c) => c.dados.assinante)]
    .filter((a) => existe(a.usuarioId))
    .map(comFoto)
    .map((a) => {
      const d = dadosPorUsuario.get(a.usuarioId);
      return d ? { ...a, nome: d.nome, cpfCnpj: d.cpfCnpj ?? a.cpfCnpj ?? null } : a;
    });
  const assinaturas = new Map<string, Assinatura | null>();
  for (const a of assinantes) assinaturas.set(a.id, dados.assinaturas.find((s) => s.assinanteId === a.id) ?? null);
  for (const s of simuladas) assinaturas.set(s.id, s.dados.assinatura);
  for (const [id, a] of assinaturas) if (a) assinaturas.set(id, aplicarMudancaVencida(a));
  const usuarios = [...dados.usuarios, ...contas.map((c) => c.dados.usuario)]
    .filter((u) => existe(u.id))
    .map(comFoto)
    .map((u) => {
      const d = dadosPorUsuario.get(u.id);
      const local = situacaoPor.get(u.id);
      const situacao = local === 'ativo' || local === 'suspenso' ? local : u.situacao;
      return d ? { ...u, situacao, nome: d.nome, email: d.email, telefone: d.telefone } : { ...u, situacao };
    });
  return { usuarios, assinantes, assinaturas, planos };
}

/**
 * Plano que vale para o titular dos registros pessoais: acesso institucional nas contas
 * administrativas autorizadas (RN-02.10), senão o plano da assinatura. Na Fase 2, servidor.
 */
export async function planoDoTitular(titularId: string): Promise<string | null> {
  const base = await carregarBase();
  const usuarioId = base.assinantes.find((a) => a.id === titularId)?.usuarioId ?? titularId;
  const usuario = base.usuarios.find((u) => u.id === usuarioId);
  const administrador = dados.administradores.find((a) => a.usuarioId === usuarioId) ?? null;
  if (usuario?.situacao === 'ativo' && temAcessoInstitucional(usuario.tipo, administrador)) return ACESSO_INSTITUCIONAL;
  return base.assinaturas.get(titularId)?.planoId ?? null;
}

const ITERACOES = 100_000;
const paraBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const deBase64 = (texto: string) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));

async function derivar(senha: string, sal: Uint8Array): Promise<string> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: sal as BufferSource, iterations: ITERACOES, hash: 'SHA-256' }, chave, 256);
  return paraBase64(new Uint8Array(bits));
}

export async function criarCredencial(senha: string): Promise<CredencialLocal> {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return { sal: paraBase64(sal), hash: await derivar(senha, sal) };
}

/** Perfis fixos aceitam a senha de demonstração até que alguém a troque neste aparelho. Só em desenvolvimento: no build ela não vale, como a entrada sem senha. */
export async function conferirSenha(usuarioId: string, senha: string): Promise<boolean> {
  const credencial = await seguro(() => credenciaisLocais.obter(usuarioId), null);
  if (credencial) return (await derivar(senha, deBase64(credencial.dados.sal))) === credencial.dados.hash;
  return import.meta.env.DEV && dados.usuarios.some((u) => u.id === usuarioId) && senha === SENHA_DEMONSTRACAO;
}
