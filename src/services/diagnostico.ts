/**
 * Diagnóstico técnico para o ADM Master (PROMPT 06, seção 32; ferramentas nos PROMPTS 09 e
 * 14). Registra só identificadores e códigos: nunca anotações, diário ou registros
 * emocionais. Nada disso aparece ao assinante.
 */
import { repositorios } from '@/adapters';
import { abrirBanco } from '@/storage/bancoLocal';
import { contarPendentes } from '@/storage/filaSincronizacao';
import type { Conteudo, DataCivil, EstadoTecnicoLocal, Jornada, OcorrenciaTecnica, TipoOcorrenciaTecnica } from '@/types';
import { acessoAJornada, acessoAoConteudo } from './elegibilidade';

export interface DadosOcorrencia {
  tipo: TipoOcorrenciaTecnica;
  assinanteId: string;
  planoId: string | null;
  conteudoId?: string | null;
  jornadaId?: string | null;
  codigo: string;
}

/** Nunca quebra a tela: se não der para registrar, segue em silêncio. */
export function registrarOcorrencia(dados: DadosOcorrencia): void {
  const ocorrencia: OcorrenciaTecnica = {
    conteudoId: null,
    jornadaId: null,
    ...dados,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
    ocorridaEm: new Date().toISOString(),
  };
  void repositorios.diagnostico.registrar(ocorrencia).catch(() => undefined);
}

export const listarOcorrencias = (assinanteId: string) => repositorios.diagnostico.listar(assinanteId);

export interface VerificacaoDiagnostico {
  item: 'publicacao' | 'elegibilidade' | 'arquivo' | 'legenda' | 'download' | 'progresso';
  ok: boolean;
  detalhe: string;
}

/**
 * Responde "por que este conteúdo não abre para esta pessoa?" a partir dos dados, para a
 * futura ferramenta do Master. Texto técnico: nunca exibido ao assinante.
 */
export function diagnosticarConteudo(
  c: Conteudo | null,
  contexto: { planoId: string | null; hoje: DataCivil; baixado: boolean; temProgresso: boolean; online: boolean; jornada?: Jornada | null },
): VerificacaoDiagnostico[] {
  if (!c) return [{ item: 'publicacao', ok: false, detalhe: 'Conteúdo não publicado, programado para depois ou inexistente.' }];
  const acesso = acessoAoConteudo(c, contexto);
  const acessoJornada = contexto.jornada ? acessoAJornada(contexto.jornada, contexto) : null;
  const precisaArquivo = c.tipoMidia !== 'texto' && c.tipoMidia !== 'exercicio';
  return [
    { item: 'publicacao', ok: true, detalhe: `Estado editorial: ${c.statusEditorial}.` },
    { item: 'elegibilidade', ok: acesso.situacao === 'liberado' && (!acessoJornada || acessoJornada.situacao === 'liberado'), detalhe: `Conteúdo: ${acesso.situacao}${acessoJornada ? `; coleção: ${acessoJornada.situacao}` : ''}.` },
    { item: 'arquivo', ok: !precisaArquivo || Boolean(c.arquivoUrl), detalhe: precisaArquivo ? (c.arquivoUrl ? `Arquivo ${c.midiaId ?? ''} cadastrado.` : 'Sem arquivo de mídia cadastrado.') : 'Não depende de arquivo.' },
    ...(c.tipoMidia === 'video' ? [{ item: 'legenda' as const, ok: c.legendas.length > 0, detalhe: c.legendas.length ? `Legendas: ${c.legendas.map((l) => l.idioma).join(', ')}.` : 'Vídeo sem legenda cadastrada.' }] : []),
    { item: 'download', ok: contexto.online || contexto.baixado || !precisaArquivo, detalhe: contexto.baixado ? 'Arquivo guardado no aparelho.' : c.permiteDownload ? 'Download permitido, não baixado.' : 'Download não permitido.' },
    { item: 'progresso', ok: true, detalhe: contexto.temProgresso ? 'Há progresso registrado.' : 'Sem progresso registrado.' },
  ];
}

/**
 * Estado técnico do armazenamento deste aparelho, para "anotação não salva", "registro não
 * aparece" ou "sincronização pendente" (PROMPT 07, seção 38). Só números e situação: nenhum
 * texto, humor ou título pessoal.
 */
export async function estadoTecnicoLocal(): Promise<EstadoTecnicoLocal> {
  let armazenamentoDisponivel = true;
  let operacoesPendentes = 0;
  try {
    await abrirBanco();
    operacoesPendentes = await contarPendentes();
  } catch {
    armazenamentoDisponivel = false;
  }
  return {
    armazenamentoDisponivel,
    operacoesPendentes,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
    versaoAplicacao: __VERSAO_APLICACAO__,
    verificadoEm: new Date().toISOString(),
  };
}
