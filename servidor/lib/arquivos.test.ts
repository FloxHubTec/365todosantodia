import { describe, expect, it } from 'vitest';
import { TAMANHO_MAXIMO_BYTES, validarArquivo } from './arquivos';

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const mp3 = new Uint8Array([0x49, 0x44, 0x33, 0x04]);

const arquivo = (dados: Partial<{ nome: string; tipo: string; tamanho: number; inicio: Uint8Array }> = {}) => ({
  nome: 'material.pdf',
  tipo: 'application/pdf',
  tamanho: 1024,
  inicio: pdf,
  ...dados,
});

describe('validação de arquivos', () => {
  it('aceita PDF com assinatura correta', () => {
    expect(() => validarArquivo(arquivo())).not.toThrow();
  });

  it('aceita PNG e MP3 com as assinaturas corretas', () => {
    expect(() => validarArquivo(arquivo({ nome: 'imagem.png', tipo: 'image/png', inicio: png }))).not.toThrow();
    expect(() => validarArquivo(arquivo({ nome: 'audio.mp3', tipo: 'audio/mpeg', inicio: mp3 }))).not.toThrow();
  });

  it('recusa tipo não permitido', () => {
    expect(() => validarArquivo(arquivo({ tipo: 'application/x-msdownload' }))).toThrow(/não é aceito/);
  });

  it('recusa conteúdo que não corresponde ao tipo', () => {
    expect(() => validarArquivo(arquivo({ tipo: 'image/png', inicio: pdf }))).toThrow(/não corresponde/);
  });

  it('recusa arquivo vazio ou acima do limite', () => {
    expect(() => validarArquivo(arquivo({ tamanho: 0 }))).toThrow(/vazio/);
    expect(() => validarArquivo(arquivo({ tamanho: TAMANHO_MAXIMO_BYTES + 1 }))).toThrow(/50 MB/);
  });

  it('recusa arquivo sem nome', () => {
    expect(() => validarArquivo(arquivo({ nome: '  ' }))).toThrow(/nome/);
  });
});
