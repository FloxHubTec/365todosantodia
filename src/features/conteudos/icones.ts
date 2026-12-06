/**
 * Ícones escolhidos pela administração por chave (Categoria.icone). Uma chave desconhecida
 * cai no ícone do módulo, para nunca quebrar a tela. Só ícones sóbrios e humanos: nada que
 * lembre inteligência artificial, tecnologia ou efeitos de brilho (DESIGN_SYSTEM 12.1).
 */
import {
  Bed,
  BookHeart,
  BookOpen,
  BookText,
  CalendarDays,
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
  Shield,
  Sunrise,
  User,
  UserRound,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type { ModuloConteudo } from '@/types';

const ICONES: Record<string, LucideIcon> = {
  bed: Bed,
  'book-heart': BookHeart,
  'book-text': BookText,
  'clipboard-check': ClipboardCheck,
  church: Church,
  cloud: Cloud,
  compass: Compass,
  feather: Feather,
  'hand-heart': HandHeart,
  heart: Heart,
  'heart-handshake': HeartHandshake,
  shield: Shield,
  sunrise: Sunrise,
  user: User,
  'user-round': UserRound,
  wind: Wind,
};

export const ICONE_MODULO: Record<ModuloConteudo, LucideIcon> = {
  espiritualidade: Sunrise,
  mente: Flower2,
  pausa: Headphones,
  escola: GraduationCap,
  explorar: Compass,
};

export const ICONE_DIARIO = BookOpen;
export const ICONE_PLANNER = CalendarDays;

export const iconeDe = (chave: string | null, modulo: ModuloConteudo): LucideIcon => (chave ? ICONES[chave] : undefined) ?? ICONE_MODULO[modulo];
