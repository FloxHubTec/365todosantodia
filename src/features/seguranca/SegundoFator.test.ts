import { describe, expect, it } from 'vitest';
import { urlDoQrCode } from './SegundoFator';

describe('QR code do segundo fator', () => {
  it('usa a data URL devolvida pelo SDK sem codificar de novo', () => {
    const dataUrl = 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg"></svg>';
    expect(urlDoQrCode(dataUrl)).toBe(dataUrl);
  });

  it('codifica SVG puro quando o valor ainda não é data URL', () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
    expect(urlDoQrCode(svg)).toBe(`data:image/svg+xml;utf-8,${encodeURIComponent(svg)}`);
  });
});
