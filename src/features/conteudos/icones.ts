/**
 * Ícones escolhidos pela administração por chave (Categoria.icone). Uma chave desconhecida
 * cai no ícone do módulo, para nunca quebrar a tela. Só ícones sóbrios e humanos: nada que
 * lembre inteligência artificial, tecnologia ou efeitos de brilho (DESIGN_SYSTEM 12.1).
 */
import {
  AudioLines,
  Bed,
  BookHeart,
  BookOpen,
  BookText,
  CalendarCheck,
  CalendarDays,
  Clapperboard,
  ClipboardCheck,
  Church,
  Cloud,
  Compass,
  Feather,
  Flower2,
  GraduationCap,
  HandHeart,
  Headphones,
  Heart,
  HeartHandshake,
  Layers,
  Library,
  Route,
  Shield,
  Sunrise,
  User,
  UserRound,
  Wind,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { Biblioteca, ModuloConteudo, TipoJornada, TipoMidia } from '@/types';

const ICONES: Record<string, LucideIcon> = {
  'audio-lines': AudioLines,
  bed: Bed,
  'book-heart': BookHeart,
  'book-text': BookText,
  'calendar-check': CalendarCheck,
  clapperboard: Clapperboard,
  'clipboard-check': ClipboardCheck,
  church: Church,
  cloud: Cloud,
  compass: Compass,
  feather: Feather,
  'hand-heart': HandHeart,
  heart: Heart,
  'heart-handshake': HeartHandshake,
  layers: Layers,
  library: Library,
  route: Route,
  shield: Shield,
  sunrise: Sunrise,
  user: User,
  'user-round': UserRound,
  wind: Wind,
  wrench: Wrench,
};

/** Ícones funcionais aprovados que a equipe pode escolher, com nome em português (PROMPT 10, seção 9). */
const NOMES_ICONES: Record<string, string> = {
  'audio-lines': 'Ondas de som',
  bed: 'Cama',
  'book-heart': 'Livro com coração',
  'book-text': 'Livro',
  'calendar-check': 'Calendário',
  clapperboard: 'Claquete',
  'clipboard-check': 'Prancheta',
  church: 'Igreja',
  cloud: 'Nuvem',
  compass: 'Bússola',
  feather: 'Pena',
  'hand-heart': 'Mão com coração',
  heart: 'Coração',
  'heart-handshake': 'Aperto de mãos',
  layers: 'Camadas',
  library: 'Biblioteca',
  route: 'Caminho',
  shield: 'Escudo',
  sunrise: 'Nascer do sol',
  user: 'Pessoa',
  'user-round': 'Pessoa, contorno',
  wind: 'Vento',
  wrench: 'Ferramenta',
};
export const ICONES_APROVADOS = Object.keys(ICONES).map((chave) => ({ chave, nome: NOMES_ICONES[chave] ?? chave, icone: ICONES[chave] as LucideIcon }));

export const ICONE_MODULO: Record<ModuloConteudo, LucideIcon> = {
  espiritualidade: Sunrise,
  mente: Flower2,
  pausa: Headphones,
  escola: GraduationCap,
  explorar: Compass,
};

export const ICONE_DIARIO = BookOpen;
export const ICONE_PLANNER = CalendarDays;

/** Ícone de cada tipo de coleção (DESIGN_SYSTEM 12). */
export const ICONE_JORNADA: Record<TipoJornada, LucideIcon> = { serie: Layers, curso: GraduationCap, treinamento: Flower2, travessia: Route, retiro: Feather };

/** Ícone de cada biblioteca, os mesmos das áreas do Explorar. */
export const ICONE_BIBLIOTECA: Record<Biblioteca, LucideIcon> = { audios: AudioLines, videos: Clapperboard, leituras: BookText, ebooks: Library, ferramentas: Wrench };

export const iconeDe = (chave: string | null, modulo: ModuloConteudo): LucideIcon => (chave ? ICONES[chave] : undefined) ?? ICONE_MODULO[modulo];

/** Ícone de um conteúdo pelo formato: vídeo, PDF e exercício têm ícone próprio; o resto usa o do módulo. */
export const iconeDoConteudo = (tipo: TipoMidia, modulo: ModuloConteudo): LucideIcon => (tipo === 'video' ? Clapperboard : tipo === 'pdf' ? Library : tipo === 'exercicio' ? Wrench : ICONE_MODULO[modulo]);
