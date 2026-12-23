import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { capaDaArea, capaDaJornada, capaDoConteudo, nomeNaCapa } from './capas';

const base = { id: 'c1', capaUrl: null, pratica: null };

describe('capas padrão', () => {
  it('a capa escolhida na administração vence', () => {
    expect(capaDoConteudo({ ...base, capaUrl: '/propria.jpg', pratica: 'oracao_manha' }, 'oracoes', 'grande')).toBe('/propria.jpg');
    expect(capaDaJornada({ capaUrl: '/propria.jpg', modulo: 'mente' })).toBe('/propria.jpg');
  });
  it('manhã com amanhecer, noite com entardecer e tema pela categoria', () => {
    expect(capaDoConteudo({ ...base, pratica: 'oracao_manha' }, 'oracoes', 'grande')).toBe('/capas/amanhecer.webp');
    expect(capaDoConteudo({ ...base, pratica: 'oracao_noite' }, 'oracoes', 'pequena')).toBe('/capas/entardecer-p.webp');
    expect(capaDoConteudo(base, 'autoestima', 'grande')).toBe('/capas/autoestima.webp');
  });
  it('área desconhecida fica com o ícone', () => expect(capaDaArea({ destino: '/app/outra' })).toBeNull());
  it('e-book leva só o tema na capa', () => {
    expect(nomeNaCapa({ tipoMidia: 'pdf', titulo: 'E-book: Autoestima' })).toBe('Autoestima');
    expect(nomeNaCapa({ tipoMidia: 'audio', titulo: 'Oração da manhã' })).toBeUndefined();
  });
  it('toda fotografia citada existe nos dois tamanhos', () => {
    const codigo = readFileSync('src/features/conteudos/capas.ts', 'utf8');
    const nomes = readdirSync('public/capas').filter((n) => !n.endsWith('-p.webp')).map((n) => n.replace('.webp', ''));
    for (const n of nomes) {
      expect(codigo, n).toContain(`'${n}'`);
      expect(existsSync(`public/capas/${n}-p.webp`), n).toBe(true);
    }
    for (const [, n] of codigo.matchAll(/: '([a-z-]+)',?$/gm)) expect(nomes, n).toContain(n);
  });
});
