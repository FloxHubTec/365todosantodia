/**
 * Download automático e limpeza de downloads (PROMPT 15, seções 13 a 15). Regras puras: decidem,
 * não baixam nem apagam. O download automático só acontece com o aplicativo aberto; nenhum
 * navegador garante download com o aplicativo fechado.
 */
import type { DownloadConteudo } from '@/types';

export interface PreferenciasDownloadAutomatico {
  automaticoAudioDiario: boolean;
  somenteWifi: boolean;
  removerAposDias: number | null;
}

export type MotivoSemDownload = 'desligado' | 'sem_conteudo' | 'nao_permitido' | 'ja_baixado' | 'sem_internet' | 'sem_wifi' | 'conexao_desconhecida' | 'pouco_espaco' | 'sessao_de_leitura';

export interface DecisaoDownload {
  baixar: boolean;
  motivo: MotivoSemDownload | null;
}

export interface EntradaDecisao {
  preferencias: PreferenciasDownloadAutomatico;
  conteudo: { id: string; permiteDownload: boolean; arquivoUrl?: string | null } | null;
  jaBaixado: boolean;
  online: boolean;
  /** Tipo de conexão informado pelo navegador (`wifi`, `cellular`...). Null: o navegador não informa. */
  tipoConexao: string | null;
  /** Espaço livre estimado em bytes. Null: o navegador não informa. */
  espacoLivre: number | null;
  /** Prévia da equipe ou sessão de suporte: nada é baixado em nome da pessoa. */
  somenteLeitura: boolean;
}

/** Margem mínima para não ocupar o aparelho inteiro com um download automático. */
export const ESPACO_MINIMO_BYTES = 50 * 1024 * 1024;

export function decidirDownloadAutomatico(e: EntradaDecisao): DecisaoDownload {
  const nao = (motivo: MotivoSemDownload): DecisaoDownload => ({ baixar: false, motivo });
  if (e.somenteLeitura) return nao('sessao_de_leitura');
  if (!e.preferencias.automaticoAudioDiario) return nao('desligado');
  if (!e.conteudo) return nao('sem_conteudo');
  if (!e.conteudo.permiteDownload || !e.conteudo.arquivoUrl) return nao('nao_permitido');
  if (e.jaBaixado) return nao('ja_baixado');
  if (!e.online) return nao('sem_internet');
  // "Só no Wi-Fi" só vale com informação confiável. Sem ela, espera a pessoa desligar a opção.
  if (e.preferencias.somenteWifi) {
    if (e.tipoConexao === null) return nao('conexao_desconhecida');
    if (e.tipoConexao !== 'wifi' && e.tipoConexao !== 'ethernet') return nao('sem_wifi');
  }
  if (e.espacoLivre !== null && e.espacoLivre < ESPACO_MINIMO_BYTES) return nao('pouco_espaco');
  return { baixar: true, motivo: null };
}

export const TEXTO_SEM_DOWNLOAD: Record<MotivoSemDownload, string> = {
  desligado: 'O download automático está desligado.',
  sem_conteudo: 'Ainda não há áudio do dia.',
  nao_permitido: 'Este áudio não pode ser baixado.',
  ja_baixado: 'O áudio do dia já está guardado neste aparelho.',
  sem_internet: 'Você está sem internet. O download fica para quando a conexão voltar.',
  sem_wifi: 'Aguardando uma rede Wi-Fi para baixar.',
  conexao_desconhecida: 'Este navegador não informa se a conexão é Wi-Fi. Para baixar em qualquer conexão, desligue "Baixar só no Wi-Fi".',
  pouco_espaco: 'Há pouco espaço livre neste aparelho. Libere espaço em Meus downloads.',
  sessao_de_leitura: 'Nada é baixado nesta visualização.',
};

/** Downloads concluídos há mais dias que o escolhido. Só arquivos de mídia; registros pessoais nunca entram. */
export function downloadsVencidos(registros: DownloadConteudo[], dias: number | null, agora: Date): DownloadConteudo[] {
  if (dias === null || dias <= 0) return [];
  const limite = agora.getTime() - dias * 86_400_000;
  return registros.filter((r) => r.situacao === 'concluido' && r.baixadoEm !== null && new Date(r.baixadoEm).getTime() < limite);
}

/** Maiores primeiro, para liberar espaço com menos toques. */
export const porTamanho = (registros: DownloadConteudo[]) => [...registros].sort((a, b) => b.bytes - a.bytes || a.conteudoId.localeCompare(b.conteudoId));
