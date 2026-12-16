/**
 * Credenciais das integrações (ADM Master, módulo `integracoes`, não delegável).
 *
 * O valor do segredo só sobe. A listagem traz origem, dica dos últimos
 * caracteres e histórico, nunca o valor. Toda alteração pede motivo e fica
 * registrada na auditoria sem o conteúdo.
 */
import { repositorios } from '@/adapters';
import type { EntradaCredencial, EntradaSalvarCredencial, IntegracaoCredenciais, ResultadoTesteIntegracao } from '@/types';
import { ErroEditorial } from '@/types/erros';
import { exigir, registrarOperacao, type Operador } from './gestao';

export async function obterIntegracoes(op: Operador | null): Promise<IntegracaoCredenciais[]> {
  exigir(op, 'integracoes', 'visualizar');
  return repositorios.integracoes.listar();
}

function conferirMotivo(motivo: string): Array<{ campo: string; texto: string }> {
  return motivo.trim().length < 10 ? [{ campo: 'motivo', texto: 'Explique o motivo em pelo menos 10 caracteres.' }] : [];
}

export async function salvarCredencial(op: Operador | null, entrada: EntradaSalvarCredencial): Promise<void> {
  exigir(op, 'integracoes', 'gerenciar');
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (!entrada.valor.trim()) faltas.push({ campo: 'valor', texto: 'Informe o valor da credencial.' });
  if (entrada.valor.length > 4096) faltas.push({ campo: 'valor', texto: 'O valor passa do tamanho máximo.' });
  faltas.push(...conferirMotivo(entrada.motivo));
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);

  await repositorios.integracoes.salvar({ ...entrada, valor: entrada.valor.trim(), motivo: entrada.motivo.trim() });
  await registrarOperacao(op, 'integracoes', 'editar', { tipo: 'integracao', id: entrada.servico, rotulo: `Integração ${entrada.servico}` }, `Credencial ${entrada.campo} atualizada`);
}

export async function removerCredencial(op: Operador | null, entrada: EntradaCredencial): Promise<void> {
  exigir(op, 'integracoes', 'gerenciar');
  const faltas = conferirMotivo(entrada.motivo);
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);

  await repositorios.integracoes.remover({ ...entrada, motivo: entrada.motivo.trim() });
  await registrarOperacao(op, 'integracoes', 'editar', { tipo: 'integracao', id: entrada.servico, rotulo: `Integração ${entrada.servico}` }, `Credencial ${entrada.campo} removida`);
}

export async function testarIntegracao(op: Operador | null, servico: string): Promise<ResultadoTesteIntegracao> {
  exigir(op, 'integracoes', 'gerenciar');
  return repositorios.integracoes.testar(servico);
}
