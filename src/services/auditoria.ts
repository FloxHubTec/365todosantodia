/**
 * Central de Logs e Auditoria (PROMPT 14, seções 18 a 21). Exclusiva do ADM Master: o módulo
 * `auditoria` não é delegável. Junta os eventos de auditoria (entrada, sessão, acesso negado,
 * sessão de suporte, erros) e os registros de operação da administração, sem copiar nada.
 * Nenhum evento é editado ou apagado pela interface. Armazenamento local não garante
 * imutabilidade: retenção, proteção e integridade chegam na Fase 2 (PD-167).
 */
import { repositorios } from '@/adapters';
import type { EventoAuditoria, Id } from '@/types';
import { ErroAcesso } from '@/types/erros';
import { CATEGORIAS_AUDITORIA, eventoDaOperacao, filtrarEventos, linhaDoTempo, nomeDoModulo, ROTULO_ORIGEM, ROTULO_RESULTADO, type FiltroAuditoria } from '@/utils/auditoria';
import { gerarCsvTabela, type ColunaCsv } from '@/utils/csv';
import { dataCivil, formatarData, formatarHora } from '@/utils/formatacao';
import { exigir, type Operador } from './gestao';

export { contextoAtual, registrarEvento } from './registroAuditoria';
import { registrarEvento } from './registroAuditoria';

/** Todos os eventos: os de auditoria e os registros de operação da administração. */
async function todos(): Promise<EventoAuditoria[]> {
  const [eventos, operacoes, base] = await Promise.all([repositorios.governanca.listarEventos(), repositorios.administracao.listarOperacoes(), repositorios.administracao.carregarBase()]);
  const numero = new Map(base.registros.map((r) => [r.assinante.id, r.assinante.numeroPublico]));
  return [...eventos, ...operacoes.map((o) => eventoDaOperacao(o, (id) => numero.get(id) ?? null))];
}

export async function listarEventos(op: Operador | null, filtro: FiltroAuditoria): Promise<EventoAuditoria[]> {
  exigir(op, 'auditoria', 'visualizar');
  return filtrarEventos(await todos(), filtro);
}

export async function obterEvento(op: Operador | null, id: Id): Promise<{ evento: EventoAuditoria; relacionados: EventoAuditoria[] } | null> {
  exigir(op, 'auditoria', 'visualizar');
  const lista = await todos();
  const evento = lista.find((e) => e.id === id);
  if (!evento) return null;
  const relacionados = evento.correlacao ? filtrarEventos(lista, { correlacao: evento.correlacao }).filter((e) => e.id !== id) : [];
  return { evento, relacionados };
}

export async function obterLinhaDoTempo(op: Operador | null, responsavelId: Id): Promise<{ nome: string; eventos: EventoAuditoria[] }> {
  exigir(op, 'auditoria', 'visualizar');
  const eventos = linhaDoTempo(await todos(), responsavelId);
  return { nome: eventos[0]?.responsavel.nome ?? 'Pessoa sem registros', eventos };
}

const COLUNAS: ColunaCsv<EventoAuditoria>[] = [
  { chave: 'data', titulo: 'Data', valor: (e) => formatarData(e.em) },
  { chave: 'hora', titulo: 'Horário (Recife)', valor: (e) => formatarHora(e.em) },
  { chave: 'categoria', titulo: 'Categoria', valor: (e) => CATEGORIAS_AUDITORIA[e.categoria] },
  { chave: 'acao', titulo: 'Ação', valor: (e) => e.acao },
  { chave: 'resultado', titulo: 'Resultado', valor: (e) => ROTULO_RESULTADO[e.resultado] },
  { chave: 'responsavel', titulo: 'Responsável', valor: (e) => e.responsavel.nome },
  { chave: 'perfil', titulo: 'Perfil', valor: (e) => e.responsavel.perfil },
  { chave: 'modulo', titulo: 'Módulo', valor: (e) => nomeDoModulo(e.modulo) },
  { chave: 'recurso', titulo: 'Recurso', valor: (e) => e.recurso?.rotulo ?? '' },
  { chave: 'origem', titulo: 'Origem', valor: (e) => ROTULO_ORIGEM[e.origem] },
  { chave: 'correlacao', titulo: 'Correlação', valor: (e) => e.correlacao ?? '' },
  { chave: 'id', titulo: 'Identificador', valor: (e) => e.id },
  { chave: 'exemplo', titulo: 'Exemplo da demonstração', valor: (e) => (e.demonstracao ? 'Sim' : 'Não') },
];

/** CSV (abre no Excel). A própria exportação vira evento de auditoria antes do arquivo sair. */
export async function exportarEventos(op: Operador | null, filtro: FiltroAuditoria, descricao: string, agora: Date = new Date()) {
  exigir(op, 'auditoria', 'exportar');
  const lista = filtrarEventos(await todos(), filtro);
  if (!lista.length) throw new ErroAcesso('dados_invalidos');
  await registrarEvento({
    categoria: 'exportacoes',
    acao: 'exportar_auditoria',
    responsavel: { id: op.autor.id, nome: op.autor.nome, perfil: op.perfil },
    modulo: 'auditoria',
    recurso: { tipo: 'exportacao', id: null, rotulo: 'Central de Logs e Auditoria (CSV)' },
    resultado: 'sucesso',
    origem: 'adm_master',
    detalhe: `${lista.length} eventos; filtros: ${descricao}`,
  });
  return { nome: `auditoria-${dataCivil(agora)}.csv`, conteudo: gerarCsvTabela(COLUNAS, lista), quantidade: lista.length };
}

/** Exportações já feitas da auditoria e dos outros módulos (C26). */
export async function listarExportacoes(op: Operador | null): Promise<EventoAuditoria[]> {
  exigir(op, 'auditoria', 'visualizar');
  return filtrarEventos(await todos(), { categoria: 'exportacoes' });
}

/** Impressão ou PDF pelo navegador: registrada antes de abrir a janela de impressão. */
export async function registrarImpressao(op: Operador | null, descricao: string) {
  exigir(op, 'auditoria', 'exportar');
  await registrarEvento({
    categoria: 'exportacoes',
    acao: 'imprimir_auditoria',
    responsavel: { id: op.autor.id, nome: op.autor.nome, perfil: op.perfil },
    modulo: 'auditoria',
    recurso: { tipo: 'exportacao', id: null, rotulo: 'Central de Logs e Auditoria (impressão ou PDF)' },
    resultado: 'sucesso',
    origem: 'adm_master',
    detalhe: `Filtros: ${descricao}`,
  });
}
