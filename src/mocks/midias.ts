/**
 * Biblioteca centralizada de mídias DEMONSTRATIVAS (PROMPT 06, seção 28). Cada arquivo
 * existe uma vez; os conteúdos apontam para ele pelo id. Arquivos gerados pelos scripts
 * de `scripts/`, sem voz e sem obras de terceiros. Fase 2: armazenamento remoto.
 */
import type { ArquivoMidia } from '@/types';

const DEMO = { origem: 'Gerado para demonstração (scripts/)', direitos: 'Próprio, uso livre na homologação', versao: 1, status: 'ativo' as const };

export const midias: ArquivoMidia[] = [
  { id: 'midia-amanhecer', tipo: 'audio', nome: 'Trilha ambiente: amanhecer', formato: 'audio/webm', tamanhoBytes: 391_104, duracaoSegundos: 64, paginas: null, url: '/midias-demo/ambiente-amanhecer.webm', permiteDownload: true, ...DEMO },
  { id: 'midia-entardecer', tipo: 'audio', nome: 'Trilha ambiente: entardecer', formato: 'audio/webm', tamanhoBytes: 475_739, duracaoSegundos: 78, paginas: null, url: '/midias-demo/ambiente-entardecer.webm', permiteDownload: true, ...DEMO },
  { id: 'midia-noite', tipo: 'audio', nome: 'Trilha ambiente: noite', formato: 'audio/webm', tamanhoBytes: 293_153, duracaoSegundos: 48, paginas: null, url: '/midias-demo/ambiente-noite.webm', permiteDownload: true, ...DEMO },
  { id: 'midia-video-escola', tipo: 'video', nome: 'Vídeo de demonstração da Escola da Vida', formato: 'video/webm', tamanhoBytes: 1_342_914, duracaoSegundos: 36, paginas: null, url: '/midias-demo/video-escola-demo.webm', permiteDownload: true, ...DEMO },
  { id: 'midia-legenda-escola', tipo: 'legenda', nome: 'Legenda do vídeo de demonstração', formato: 'text/vtt', tamanhoBytes: 298, duracaoSegundos: null, paginas: null, url: '/midias-demo/video-escola-demo.pt-BR.vtt', permiteDownload: false, ...DEMO },
  { id: 'midia-ebook-oracao', tipo: 'pdf', nome: 'E-book: pequeno guia de oração pessoal', formato: 'application/pdf', tamanhoBytes: 4_333, duracaoSegundos: null, paginas: 6, url: '/midias-demo/ebook-oracao-pessoal-demo.pdf', permiteDownload: true, ...DEMO },
  { id: 'midia-ficha-semana', tipo: 'pdf', nome: 'Ficha: planejar a semana', formato: 'application/pdf', tamanhoBytes: 1_907, duracaoSegundos: null, paginas: 2, url: '/midias-demo/ficha-planejar-semana-demo.pdf', permiteDownload: true, ...DEMO },
];

export const midiaPorId = (id: string): ArquivoMidia => {
  const m = midias.find((x) => x.id === id);
  if (!m) throw new Error(`Mídia ${id} inexistente.`);
  return m;
};
