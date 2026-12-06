/**
 * Exportação dos próprios registros (RN-05.5; PROMPT 07, seção 30). Gera o arquivo no aparelho,
 * por iniciativa da pessoa, só com os dados dela. Nada é enviado a serviço externo.
 * Formatos: texto (.txt) e planilha (.csv, separador ";" e BOM para abrir no Excel em pt-BR).
 */
import type { DataCivil, Habito, Meta, RegistroDiario, RegistroHumor, Tarefa, TipoRegistroDiario } from '@/types';
import { formatarDataHora, formatarDiaMes } from '@/utils/formatacao';
import { progressoMeta } from './planner';

export type ItemExportavel = TipoRegistroDiario | 'humor' | 'tarefas' | 'metas' | 'habitos';

export const ROTULO_EXPORTAVEL: Record<ItemExportavel, string> = {
  pergunta: 'Respostas à pergunta do dia',
  livre: 'Escrita livre',
  jornada: 'Reflexões de jornadas',
  aula: 'Anotações de aulas',
  gratidao: 'Registros de gratidão',
  humor: 'Como me senti (registro emocional)',
  tarefas: 'Tarefas e compromissos',
  metas: 'Metas',
  habitos: 'Hábitos',
};

const HUMOR: Record<RegistroHumor['humor'], string> = { muito_triste: 'Muito triste', triste: 'Triste', regular: 'Regular', bem: 'Bem', muito_bem: 'Muito bem' };

export interface DadosPessoais {
  registros: RegistroDiario[];
  humores: RegistroHumor[];
  tarefas: Tarefa[];
  metas: Meta[];
  habitos: Habito[];
}

export interface LinhaExportacao {
  tipo: string;
  data: DataCivil | '';
  titulo: string;
  texto: string;
  detalhe: string;
}

/** Só os itens e o período escolhidos. Sem período, tudo. */
export function montarLinhas(d: DadosPessoais, itens: ItemExportavel[], inicio: DataCivil | '', fim: DataCivil | ''): LinhaExportacao[] {
  const noPeriodo = (data: DataCivil | null) => !data || ((!inicio || data >= inicio) && (!fim || data <= fim));
  const quer = new Set(itens);
  const linhas: LinhaExportacao[] = [];
  for (const r of d.registros)
    if (quer.has(r.tipo) && noPeriodo(r.data))
      linhas.push({ tipo: ROTULO_EXPORTAVEL[r.tipo], data: r.data, titulo: r.titulo ?? r.pergunta?.texto ?? r.vinculo?.titulo ?? '', texto: r.texto, detalhe: `Atualizado em ${formatarDataHora(r.atualizadoEm)}` });
  if (quer.has('humor')) for (const h of d.humores) if (noPeriodo(h.data)) linhas.push({ tipo: ROTULO_EXPORTAVEL.humor, data: h.data, titulo: HUMOR[h.humor], texto: '', detalhe: '' });
  if (quer.has('tarefas'))
    for (const t of d.tarefas)
      if (noPeriodo(t.data))
        linhas.push({ tipo: t.tipo === 'compromisso' ? 'Compromisso' : 'Tarefa', data: t.data ?? '', titulo: t.titulo, texto: t.descricao ?? '', detalhe: [t.horario, t.prioridade ? 'Prioridade' : null, t.status === 'concluida' ? 'Realizada' : t.status === 'reprogramada' ? 'Reprogramada' : t.status === 'cancelada' ? 'Cancelada' : 'Pendente'].filter(Boolean).join(', ') });
  if (quer.has('metas'))
    for (const m of d.metas)
      if (noPeriodo(m.inicio)) {
        const p = progressoMeta(m);
        linhas.push({ tipo: 'Meta', data: m.inicio, titulo: m.titulo, texto: [m.descricao, ...m.etapas.map((e) => `${e.concluidaEm ? '[x]' : '[ ]'} ${e.titulo}`)].filter(Boolean).join('\n'), detalhe: [m.categoria, p === null ? null : `${p}%`, m.prazo ? `Prazo: ${formatarDiaMes(m.prazo)}` : null].filter(Boolean).join(', ') });
      }
  if (quer.has('habitos'))
    for (const h of d.habitos) {
      const dias = h.registros.filter((r) => noPeriodo(r));
      linhas.push({ tipo: 'Hábito', data: h.inicio, titulo: h.titulo, texto: h.descricao ?? '', detalhe: `${dias.length} ${dias.length === 1 ? 'dia registrado' : 'dias registrados'} no período` });
    }
  return linhas.sort((a, b) => b.data.localeCompare(a.data));
}

export function gerarTexto(linhas: LinhaExportacao[], geradoEm: Date = new Date()): string {
  const cabecalho = ['365 Todo Santo Dia: meus registros', `Gerado em ${formatarDataHora(geradoEm)} neste aparelho.`, 'Este arquivo contém informações pessoais. Guarde-o em local seguro.', ''];
  const blocos = linhas.map((l) => [`${l.tipo}${l.data ? ` · ${l.data.split('-').reverse().join('/')}` : ''}`, l.titulo, l.texto, l.detalhe].filter(Boolean).join('\n'));
  return [...cabecalho, ...(blocos.length ? blocos : ['Nenhum registro no período escolhido.'])].join('\n\n');
}

/** Marca de ordem de bytes: faz o Excel em pt-BR reconhecer os acentos (UTF-8). */
const BOM = String.fromCharCode(0xfeff);
const celula = (v: string) => `"${v.replaceAll('"', '""')}"`;

export function gerarCsv(linhas: LinhaExportacao[]): string {
  const corpo = [['Tipo', 'Data', 'Título', 'Texto', 'Detalhes'], ...linhas.map((l) => [l.tipo, l.data, l.titulo, l.texto, l.detalhe])];
  return `${BOM}${corpo.map((c) => c.map(celula).join(';')).join('\r\n')}\r\n`;
}
