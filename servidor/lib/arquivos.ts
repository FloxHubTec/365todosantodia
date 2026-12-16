/**
 * Validação de arquivos enviados ao servidor.
 *
 * Confere o tipo declarado, o tamanho e a assinatura real do início do arquivo
 * (magic bytes), para um PDF não entrar como imagem, por exemplo.
 *
 * Isto não substitui a varredura antivírus: a análise de malware precisa de um
 * serviço próprio e continua pendente (registrada em PENDENCIAS).
 */
import { ErroApi } from './erros';

export const TAMANHO_MAXIMO_BYTES = 50 * 1024 * 1024;

/** Tipos aceitos, iguais aos do bucket `midias`. */
export const TIPOS_PERMITIDOS = [
  'audio/mpeg',
  'audio/mp4',
  'audio/ogg',
  'video/mp4',
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/vtt',
] as const;

export type TipoPermitido = (typeof TIPOS_PERMITIDOS)[number];

export interface ArquivoParaValidar {
  nome: string;
  tipo: string;
  tamanho: number;
  /** Primeiros bytes do arquivo, suficientes para a assinatura. */
  inicio: Uint8Array;
}

function comecaCom(bytes: Uint8Array, esperado: number[], deslocamento = 0): boolean {
  if (bytes.length < deslocamento + esperado.length) return false;
  return esperado.every((valor, indice) => bytes[deslocamento + indice] === valor);
}

function assinaturaConfere(tipo: TipoPermitido, inicio: Uint8Array): boolean {
  switch (tipo) {
    case 'application/pdf':
      return comecaCom(inicio, [0x25, 0x50, 0x44, 0x46]);
    case 'audio/mpeg':
      return comecaCom(inicio, [0x49, 0x44, 0x33]) || comecaCom(inicio, [0xff, 0xfb]) || comecaCom(inicio, [0xff, 0xf3]) || comecaCom(inicio, [0xff, 0xf2]);
    case 'audio/mp4':
    case 'video/mp4':
      return comecaCom(inicio, [0x66, 0x74, 0x79, 0x70], 4);
    case 'audio/ogg':
      return comecaCom(inicio, [0x4f, 0x67, 0x67, 0x53]);
    case 'image/png':
      return comecaCom(inicio, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/jpeg':
      return comecaCom(inicio, [0xff, 0xd8, 0xff]);
    case 'image/webp':
      return comecaCom(inicio, [0x52, 0x49, 0x46, 0x46]) && comecaCom(inicio, [0x57, 0x45, 0x42, 0x50], 8);
    case 'text/vtt':
      return new TextDecoder().decode(inicio.slice(0, 6)) === 'WEBVTT';
  }
}

/** Lança ErroApi com mensagem simples quando o arquivo não é aceitável. */
export function validarArquivo(arquivo: ArquivoParaValidar): asserts arquivo is ArquivoParaValidar & { tipo: TipoPermitido } {
  if (!arquivo.nome.trim()) throw new ErroApi('DADOS_INVALIDOS', 'O arquivo precisa de um nome.');
  if (!(TIPOS_PERMITIDOS as readonly string[]).includes(arquivo.tipo)) {
    throw new ErroApi('DADOS_INVALIDOS', 'Este tipo de arquivo não é aceito.');
  }
  if (arquivo.tamanho <= 0) throw new ErroApi('DADOS_INVALIDOS', 'O arquivo está vazio.');
  if (arquivo.tamanho > TAMANHO_MAXIMO_BYTES) {
    throw new ErroApi('DADOS_INVALIDOS', 'O arquivo passa do limite de 50 MB.');
  }
  if (!assinaturaConfere(arquivo.tipo as TipoPermitido, arquivo.inicio)) {
    throw new ErroApi('DADOS_INVALIDOS', 'O conteúdo do arquivo não corresponde ao tipo informado.');
  }
}
