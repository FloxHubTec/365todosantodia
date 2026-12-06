/**
 * Base demonstrativa da Fase 1: dados fixos (mocks/dados) mais o que foi criado neste
 * aparelho (contas, senhas trocadas, fotos e situações simuladas), guardado no IndexedDB.
 * Faz o papel do servidor só para demonstração. Nada disso é autenticação real.
 */
import * as dados from '@/mocks/dados';
import { criarRepositorioLocal } from '@/storage/repositorioLocal';
import type { AceiteDocumento, Assinante, Assinatura, Usuario } from '@/types';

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
export const credenciaisLocais = criarRepositorioLocal<CredencialLocal>('demo_credenciais', { sincronizar: false });
export const assinaturasSimuladas = criarRepositorioLocal<{ assinatura: Assinatura | null }>('demo_assinaturas', { sincronizar: false });
/** Fotos entram na fila de sincronização: na Fase 2 vão para o Supabase Storage. */
export const fotosLocais = criarRepositorioLocal<{ fotoUrl: string }>('fotos_perfil');

/** Senha única dos perfis fixos de demonstração. Não é credencial real. */
export const SENHA_DEMONSTRACAO = 'demonstracao365';

export interface Base {
  usuarios: Usuario[];
  assinantes: Assinante[];
  /** Assinatura vigente de cada assinante (null: sem assinatura). */
  assinaturas: Map<string, Assinatura | null>;
}

async function seguro<T>(ler: () => Promise<T>, padrao: T): Promise<T> {
  try {
    return await ler();
  } catch {
    return padrao; // Sem IndexedDB: segue só com os dados fixos.
  }
}

export async function carregarBase(): Promise<Base> {
  const [contas, simuladas, fotos] = await Promise.all([
    seguro(() => contasLocais.listar(), []),
    seguro(() => assinaturasSimuladas.listar(), []),
    seguro(() => fotosLocais.listar(), []),
  ]);
  const fotoPorAssinante = new Map(fotos.map((f) => [f.id, f.dados.fotoUrl]));
  const assinantes = [...dados.assinantes, ...contas.map((c) => c.dados.assinante)].map((a) =>
    fotoPorAssinante.has(a.id) ? { ...a, fotoUrl: fotoPorAssinante.get(a.id) ?? null } : a,
  );
  const assinaturas = new Map<string, Assinatura | null>();
  for (const a of assinantes) assinaturas.set(a.id, dados.assinaturas.find((s) => s.assinanteId === a.id) ?? null);
  for (const s of simuladas) assinaturas.set(s.id, s.dados.assinatura);
  return { usuarios: [...dados.usuarios, ...contas.map((c) => c.dados.usuario)], assinantes, assinaturas };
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

/** Perfis fixos aceitam a senha de demonstração até que alguém a troque neste aparelho. */
export async function conferirSenha(usuarioId: string, senha: string): Promise<boolean> {
  const credencial = await seguro(() => credenciaisLocais.obter(usuarioId), null);
  if (credencial) return (await derivar(senha, deBase64(credencial.dados.sal))) === credencial.dados.hash;
  return dados.usuarios.some((u) => u.id === usuarioId) && senha === SENHA_DEMONSTRACAO;
}
