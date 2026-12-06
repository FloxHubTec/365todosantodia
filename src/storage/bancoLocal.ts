/**
 * Banco local em IndexedDB (DT-002). Versionado: cada mudança de estrutura entra como nova
 * migração no fim da lista; nunca editar migrações antigas.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { SituacaoSincronizacao } from '@/types';
import { ErroArmazenamento } from './erros';

export const NOME_BANCO = '365-todo-santo-dia';

export interface RegistroArmazenado {
  colecao: string;
  id: string;
  dados: unknown;
  versao: number;
  atualizadoEm: string;
  sincronizacao: SituacaoSincronizacao;
}

export interface OperacaoFila {
  chave?: number;
  colecao: string;
  registroId: string;
  tipo: 'salvar' | 'remover';
  versao: number;
  criadaEm: string;
  tentativas: number;
  ultimaFalha: string | null;
}

interface Esquema extends DBSchema {
  registros: { key: [string, string]; value: RegistroArmazenado; indexes: { porColecao: string; porSincronizacao: SituacaoSincronizacao } };
  fila_sincronizacao: { key: number; value: OperacaoFila; indexes: { porColecao: string } };
}

type Migracao = (db: IDBPDatabase<Esquema>) => void;

const MIGRACOES: Migracao[] = [
  // v1: registros genéricos por coleção e fila de sincronização.
  (db) => {
    const registros = db.createObjectStore('registros', { keyPath: ['colecao', 'id'] });
    registros.createIndex('porColecao', 'colecao');
    registros.createIndex('porSincronizacao', 'sincronizacao');
    const fila = db.createObjectStore('fila_sincronizacao', { keyPath: 'chave', autoIncrement: true });
    fila.createIndex('porColecao', 'colecao');
  },
];

export const VERSAO_BANCO = MIGRACOES.length;

let conexao: Promise<IDBPDatabase<Esquema>> | null = null;

export function abrirBanco(): Promise<IDBPDatabase<Esquema>> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new ErroArmazenamento('IndexedDB indisponível neste navegador.', 'Este navegador não permite salvar informações no dispositivo.'));
  }
  conexao ??= openDB<Esquema>(NOME_BANCO, VERSAO_BANCO, {
    upgrade(db, versaoAntiga) {
      MIGRACOES.slice(versaoAntiga).forEach((migrar) => migrar(db));
    },
    blocking() {
      // Outra aba precisa de versão nova: libera a conexão.
      void conexao?.then((db) => db.close());
      conexao = null;
    },
  }).catch((erro: unknown) => {
    conexao = null;
    throw new ErroArmazenamento('Falha ao abrir o IndexedDB.', undefined, { cause: erro });
  });
  return conexao;
}

/** Usado em testes para começar de um banco limpo. */
export async function fecharBanco(): Promise<void> {
  const atual = conexao;
  conexao = null;
  if (atual) (await atual).close();
}
