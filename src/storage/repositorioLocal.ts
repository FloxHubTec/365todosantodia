/**
 * Interface centralizada de persistência local. Módulos (diário, planner, humor, progresso)
 * usam `criarRepositorioLocal('colecao')` e nunca acessam IndexedDB diretamente.
 * Cada gravação entra na fila de sincronização, que a Fase 2 enviará ao servidor.
 */
import type { SituacaoSincronizacao } from '@/types';
import { abrirBanco, type RegistroArmazenado } from './bancoLocal';
import { ErroAcesso } from '@/types/erros';
import { ErroArmazenamento } from './erros';

export interface RegistroLocal<T> {
  id: string;
  dados: T;
  versao: number;
  atualizadoEm: string;
  sincronizacao: SituacaoSincronizacao;
}

export interface RepositorioLocal<T> {
  obter(id: string): Promise<RegistroLocal<T> | null>;
  listar(): Promise<RegistroLocal<T>[]>;
  salvar(id: string, dados: T): Promise<RegistroLocal<T>>;
  remover(id: string): Promise<void>;
}

const converter = <T,>(r: RegistroArmazenado): RegistroLocal<T> => ({
  id: r.id,
  dados: r.dados as T,
  versao: r.versao,
  atualizadoEm: r.atualizadoEm,
  sincronizacao: r.sincronizacao,
});

async function executar<R>(operacao: () => Promise<R>, descricao: string): Promise<R> {
  try {
    return await operacao();
  } catch (erro) {
    if (erro instanceof ErroArmazenamento) throw erro;
    const cota = erro instanceof DOMException && erro.name === 'QuotaExceededError';
    throw new ErroArmazenamento(
      `Falha ao ${descricao}.`,
      cota ? 'O espaço deste dispositivo acabou. Libere espaço removendo downloads e tente de novo.' : undefined,
      { cause: erro },
    );
  }
}

export interface OpcoesRepositorio {
  /**
   * Falso para dados que nunca vão ao servidor por esta via (por exemplo, a base de
   * contas demonstrativas da Fase 1). Padrão: verdadeiro.
   */
  sincronizar?: boolean;
}

/**
 * Bloqueio de gravação da sessão de suporte (PROMPT 14): enquanto definido, salvar e remover são
 * recusados nas coleções bloqueadas, antes de tocar no banco. Leitura continua igual.
 */
let bloqueioDeEscrita: ((colecao: string) => boolean) | null = null;
export function definirBloqueioDeEscrita(bloquear: ((colecao: string) => boolean) | null) {
  bloqueioDeEscrita = bloquear;
}
const escritaBloqueada = (colecao: string) => (bloqueioDeEscrita?.(colecao) ? Promise.reject(new ErroAcesso('somente_leitura')) : null);

export function criarRepositorioLocal<T>(colecao: string, { sincronizar = true }: OpcoesRepositorio = {}): RepositorioLocal<T> {
  return {
    obter: (id) =>
      executar(async () => {
        const r = await (await abrirBanco()).get('registros', [colecao, id]);
        return r ? converter<T>(r) : null;
      }, 'ler registro local'),

    listar: () =>
      executar(async () => {
        const todos = await (await abrirBanco()).getAllFromIndex('registros', 'porColecao', colecao);
        return todos.map((r) => converter<T>(r));
      }, 'listar registros locais'),

    salvar: (id, dados) =>
      escritaBloqueada(colecao) ??
      executar(async () => {
        const db = await abrirBanco();
        const tx = db.transaction(['registros', 'fila_sincronizacao'], 'readwrite');
        const anterior = await tx.objectStore('registros').get([colecao, id]);
        const registro: RegistroArmazenado = {
          colecao,
          id,
          dados,
          versao: (anterior?.versao ?? 0) + 1,
          atualizadoEm: new Date().toISOString(),
          // Fase 1: sem servidor. O registro fica "pendente" até existir sincronização real.
          sincronizacao: sincronizar ? 'pendente' : 'local',
        };
        await tx.objectStore('registros').put(registro);
        if (sincronizar) await tx.objectStore('fila_sincronizacao').add({
          colecao,
          registroId: id,
          tipo: 'salvar',
          versao: registro.versao,
          criadaEm: registro.atualizadoEm,
          tentativas: 0,
          ultimaFalha: null,
        });
        await tx.done;
        return converter<T>(registro);
      }, 'salvar registro local'),

    remover: (id) =>
      escritaBloqueada(colecao) ??
      executar(async () => {
        const db = await abrirBanco();
        const tx = db.transaction(['registros', 'fila_sincronizacao'], 'readwrite');
        const anterior = await tx.objectStore('registros').get([colecao, id]);
        await tx.objectStore('registros').delete([colecao, id]);
        if (sincronizar) await tx.objectStore('fila_sincronizacao').add({
          colecao,
          registroId: id,
          tipo: 'remover',
          versao: (anterior?.versao ?? 0) + 1,
          criadaEm: new Date().toISOString(),
          tentativas: 0,
          ultimaFalha: null,
        });
        await tx.done;
      }, 'remover registro local'),
  };
}
