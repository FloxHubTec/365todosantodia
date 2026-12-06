import { GraduationCap, Heart, MessageCircleQuestion, NotebookPen, Route, type LucideIcon } from 'lucide-react';
import type { TipoRegistroDiario } from '@/types';

/** Nome e ícone de cada tipo de registro do diário (PROMPT 07, seção 9). */
export const TIPO_REGISTRO: Record<TipoRegistroDiario, { texto: string; icone: LucideIcon }> = {
  pergunta: { texto: 'Resposta à pergunta do dia', icone: MessageCircleQuestion },
  livre: { texto: 'Escrita livre', icone: NotebookPen },
  jornada: { texto: 'Reflexão de jornada', icone: Route },
  aula: { texto: 'Anotação de aula', icone: GraduationCap },
  gratidao: { texto: 'Gratidão', icone: Heart },
};

export const OPCOES_TIPO_REGISTRO = (Object.keys(TIPO_REGISTRO) as TipoRegistroDiario[]).map((valor) => ({ valor, texto: TIPO_REGISTRO[valor].texto }));
