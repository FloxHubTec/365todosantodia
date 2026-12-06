import type { Humor } from '@/types';

/** Opções do registro emocional. Emojis são permitidos aqui, sempre com texto (CLAUDE.md). */
export const OPCOES_HUMOR: Array<{ valor: Humor; texto: string; emoji: string }> = [
  { valor: 'muito_triste', texto: 'Muito triste', emoji: '😞' },
  { valor: 'triste', texto: 'Triste', emoji: '🙁' },
  { valor: 'regular', texto: 'Regular', emoji: '😐' },
  { valor: 'bem', texto: 'Bem', emoji: '🙂' },
  { valor: 'muito_bem', texto: 'Muito bem', emoji: '😊' },
];
