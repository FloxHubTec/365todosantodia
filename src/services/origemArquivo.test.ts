import { describe, expect, it, vi } from 'vitest';
import { repositorios } from '@/adapters';
import { enderecoDireto, origemDoArquivo } from './conteudos';

describe('endereço do arquivo de um conteúdo', () => {
  it('reconhece endereços que já abrem sem link temporário', () => {
    expect(enderecoDireto('https://exemplo.invalid/a.mp3')).toBe(true);
    expect(enderecoDireto('/midias-demo/a.webm')).toBe(true);
    expect(enderecoDireto('blob:abc')).toBe(true);
    expect(enderecoDireto('0d1c/1/JD-01.mp3')).toBe(false);
  });

  it('usa o endereço cadastrado quando ele já abre', async () => {
    const espiao = vi.spyOn(repositorios.conteudos, 'urlDoArquivo');
    expect(await origemDoArquivo('c1', '/midias-demo/a.webm')).toBe('/midias-demo/a.webm');
    expect(await origemDoArquivo('c1', null)).toBeNull();
    expect(espiao).not.toHaveBeenCalled();
    espiao.mockRestore();
  });

  it('pede o link temporário para arquivo da pasta protegida e reaproveita até vencer', async () => {
    const espiao = vi.spyOn(repositorios.conteudos, 'urlDoArquivo').mockResolvedValue({ url: 'https://armazenamento.invalid/assinado', expiraEmSegundos: 300 });
    expect(await origemDoArquivo('c-protegido', 'abc/1/BV-01.mp3')).toBe('https://armazenamento.invalid/assinado');
    expect(await origemDoArquivo('c-protegido', 'abc/1/BV-01.mp3')).toBe('https://armazenamento.invalid/assinado');
    expect(espiao).toHaveBeenCalledTimes(1);
    expect(espiao).toHaveBeenCalledWith('c-protegido');
    espiao.mockRestore();
  });
});
