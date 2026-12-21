/**
 * Meu Diário (PROMPT 07). Registros, respostas, gratidão e anotações de aula compartilham uma
 * só estrutura privada (`RegistroDiario`). Nada daqui vai para administração, relatórios,
 * marketing, logs ou serviços externos (RN-05). A busca é local; não há interpretação
 * automática dos textos.
 */
import { repositorios } from '@/adapters';
import type { DataCivil, Humor, Id, RascunhoDiario, RegistroDiario, RegistroHumor, TipoRegistroDiario } from '@/types';
import { normalizar, palavras } from '@/utils/texto';

export async function obterPerguntaDoDia(assinanteId: Id, data: DataCivil, planoId: Id | null) {
  // Conta institucional sem titular: mostra a pergunta do dia sem gravar nada.
  if (!assinanteId) return repositorios.diario.obterPerguntaDoDia('', data, { jornadasAtivas: [], planoId, simular: true });
  const participacoes = await repositorios.uso.listarParticipacoes(assinanteId);
  const jornadasAtivas = participacoes.filter((p) => !p.concluidaEm).map((p) => p.jornadaId);
  return repositorios.diario.obterPerguntaDoDia(assinanteId, data, { jornadasAtivas, planoId });
}
export const obterPergunta = (id: Id) => repositorios.diario.obterPergunta(id);
export const listarRegistros = async (assinanteId: Id) => ordenarRegistros(await repositorios.diario.registros.listar(assinanteId));
export const salvarRegistro = (assinanteId: Id, r: RegistroDiario) => repositorios.diario.registros.salvar(assinanteId, r);
export const excluirRegistro = (assinanteId: Id, id: Id) => repositorios.diario.registros.excluir(assinanteId, id);
export const obterRascunho = (assinanteId: Id, chave: string) => repositorios.diario.obterRascunho(assinanteId, chave);
export const salvarRascunho = (assinanteId: Id, r: RascunhoDiario) => repositorios.diario.salvarRascunho(assinanteId, r);
export const removerRascunho = (assinanteId: Id, chave: string) => repositorios.diario.removerRascunho(assinanteId, chave);
export const listarHumores = (assinanteId: Id) => repositorios.uso.listarHumores(assinanteId);

/** Mais recentes primeiro: pela data do registro e, no mesmo dia, pela criação. */
export const ordenarRegistros = (lista: RegistroDiario[]) => [...lista].sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm));

export interface FiltroRegistros {
  termo?: string;
  tipo?: TipoRegistroDiario | '';
  data?: DataCivil | '';
}

/** Busca local nos próprios registros: título, texto, pergunta e origem; sem acento. */
export function filtrarRegistros(lista: RegistroDiario[], { termo = '', tipo = '', data = '' }: FiltroRegistros): RegistroDiario[] {
  const buscadas = palavras(termo);
  return lista.filter((r) => {
    if (tipo && r.tipo !== tipo) return false;
    if (data && r.data !== data) return false;
    if (buscadas.length === 0) return true;
    const alvo = normalizar([r.titulo, r.texto, r.pergunta?.texto, r.vinculo?.titulo].filter(Boolean).join(' '));
    return buscadas.every((p) => alvo.includes(p));
  });
}

/**
 * Visão descritiva do registro emocional num período: dias registrados e quantas vezes cada
 * sentimento foi escolhido. Sem índice, pontuação, comparação ou interpretação clínica.
 */
export function resumoEmocional(humores: RegistroHumor[], inicio: DataCivil, fim: DataCivil) {
  const doPeriodo = humores.filter((h) => h.data >= inicio && h.data <= fim);
  const porHumor = { muito_triste: 0, triste: 0, regular: 0, bem: 0, muito_bem: 0 } satisfies Record<Humor, number>;
  for (const h of doPeriodo) porHumor[h.humor] += 1;
  return { diasRegistrados: new Set(doPeriodo.map((h) => h.data)).size, porHumor };
}

export const novoId = () => crypto.randomUUID();
