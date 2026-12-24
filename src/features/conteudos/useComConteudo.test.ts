import { describe, expect, it } from 'vitest';
import type { Conteudo, Jornada } from '@/types';
import { categoriaTemConteudo, destinoTemConteudo } from './useComConteudo';

const audio = { categoriaId: 'cat-1', categoriasSecundarias: ['cat-2'], bibliotecas: ['audios'], pratica: null } as unknown as Conteudo;
const travessia = { tipo: 'travessia', categoriaId: 'cat-3' } as unknown as Jornada;

describe('menu só com áreas que têm conteúdo', () => {
  it('esconde o que está vazio e mantém o que tem conteúdo', () => {
    const tem = (d: string) => destinoTemConteudo(d, [audio], [travessia]);
    expect(tem('/app/explorar/biblioteca/audios')).toBe(true);
    expect(tem('/app/travessias')).toBe(true);
    for (const vazio of ['/app/explorar/biblioteca/videos', '/app/explorar/biblioteca/ferramentas', '/app/escola', '/app/espiritualidade/retiros', '/app/espiritualidade/exame']) expect(tem(vazio)).toBe(false);
  });

  it('volta a mostrar quando a equipe publica', () => {
    expect(destinoTemConteudo('/app/escola', [], [{ tipo: 'curso' } as Jornada])).toBe(true);
    expect(destinoTemConteudo('/app/espiritualidade/exame', [{ ...audio, pratica: 'exame_consciencia' } as Conteudo], [])).toBe(true);
  });

  it('nunca esconde diário, planner e orações', () => {
    for (const fixo of ['/app/diario', '/app/planner', '/app/espiritualidade/oracao/manha']) expect(destinoTemConteudo(fixo, [], [])).toBe(true);
  });

  it('considera categoria principal, secundária e de jornada', () => {
    expect(['cat-1', 'cat-2', 'cat-3', 'cat-4'].map((id) => categoriaTemConteudo(id, [audio], [travessia]))).toEqual([true, true, true, false]);
  });
});
