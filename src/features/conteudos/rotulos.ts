import type { Biblioteca, TipoJornada, TipoMidia, TipoPratica, TipoResultadoBusca } from '@/types';

export const TIPO_MIDIA: Record<TipoMidia, string> = { audio: 'Áudio', video: 'Vídeo', texto: 'Leitura', pdf: 'PDF', exercicio: 'Exercício' };

export const PRATICA: Record<TipoPratica, { titulo: string; rota: string }> = {
  oracao_manha: { titulo: 'Oração da manhã', rota: '/app/espiritualidade/oracao/manha' },
  oracao_noite: { titulo: 'Oração da noite', rota: '/app/espiritualidade/oracao/noite' },
  exame_consciencia: { titulo: 'Exame de consciência', rota: '/app/espiritualidade/exame' },
};

/** Palavras de cada tipo de coleção: aula na Escola, etapa nas jornadas (sem jargão de plataforma de ensino). */
export const VOCABULARIO: Record<TipoJornada, { tipo: string; etapa: string; etapas: string; comecar: string; continuar: string; concluir: string; concluida: string }> = {
  serie: { tipo: 'Série', etapa: 'aula', etapas: 'aulas', comecar: 'Começar', continuar: 'Continuar de onde parei', concluir: 'Marcar aula como concluída', concluida: 'Aula concluída' },
  curso: { tipo: 'Curso', etapa: 'aula', etapas: 'aulas', comecar: 'Começar', continuar: 'Continuar de onde parei', concluir: 'Marcar aula como concluída', concluida: 'Aula concluída' },
  treinamento: { tipo: 'Treinamento', etapa: 'aula', etapas: 'aulas', comecar: 'Começar', continuar: 'Continuar de onde parei', concluir: 'Marcar aula como concluída', concluida: 'Aula concluída' },
  travessia: { tipo: 'Travessia', etapa: 'etapa', etapas: 'etapas', comecar: 'Começar minha travessia', continuar: 'Continuar minha travessia', concluir: 'Concluir etapa', concluida: 'Etapa concluída' },
  retiro: { tipo: 'Retiro digital', etapa: 'etapa', etapas: 'etapas', comecar: 'Começar o retiro', continuar: 'Continuar o retiro', concluir: 'Concluir etapa', concluida: 'Etapa concluída' },
};

/** Bibliotecas do Explorar (A56): título, descrição e o que fazer com cada item. */
export const BIBLIOTECAS: Record<Biblioteca, { titulo: string; descricao: string; vazio: string }> = {
  audios: { titulo: 'Biblioteca de Áudios', descricao: 'Reflexões e meditações para ouvir.', vazio: 'Nenhum áudio encontrado com estes filtros.' },
  videos: { titulo: 'Biblioteca de Vídeos', descricao: 'Aulas e mensagens gravadas.', vazio: 'Nenhum vídeo encontrado com estes filtros.' },
  leituras: { titulo: 'Leituras e Reflexões', descricao: 'Textos para ler com calma.', vazio: 'Nenhuma leitura encontrada com estes filtros.' },
  ebooks: { titulo: 'E-books', descricao: 'Livros e materiais para ler e baixar.', vazio: 'Nenhum e-book encontrado com estes filtros.' },
  ferramentas: { titulo: 'Ferramentas Práticas', descricao: 'Exercícios, checklists e guias para o dia a dia.', vazio: 'Nenhuma ferramenta encontrada com estes filtros.' },
};

export const TIPO_RESULTADO: Record<TipoResultadoBusca, { singular: string; plural: string }> = {
  audio: { singular: 'Áudio', plural: 'Áudios' },
  video: { singular: 'Vídeo', plural: 'Vídeos' },
  texto: { singular: 'Texto', plural: 'Textos' },
  ebook: { singular: 'E-book', plural: 'E-books' },
  ferramenta: { singular: 'Ferramenta prática', plural: 'Ferramentas práticas' },
  serie: { singular: 'Série', plural: 'Séries' },
  aula: { singular: 'Aula', plural: 'Aulas' },
  jornada: { singular: 'Jornada', plural: 'Jornadas' },
  retiro: { singular: 'Retiro', plural: 'Retiros' },
};
