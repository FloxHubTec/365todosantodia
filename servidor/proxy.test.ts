import { describe, expect, it } from 'vitest';
import { proxy } from './proxy';
import { NextRequest } from 'next/server';

const requisicao = () => new NextRequest('http://localhost:3000/api/saude');

describe('cabeçalhos de segurança', () => {
  it('aplica CSP rigoroso, nosniff e proibição de quadro', () => {
    const resposta = proxy(requisicao());
    const csp = resposta.headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe-eval');
    expect(resposta.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(resposta.headers.get('X-Frame-Options')).toBe('DENY');
    expect(resposta.headers.get('Referrer-Policy')).toBe('no-referrer');
  });

  it('nunca expõe segredos nos cabeçalhos', () => {
    const resposta = proxy(requisicao());
    for (const valor of resposta.headers.values()) {
      expect(valor).not.toMatch(/Bearer |access_token|ASAAS|SUPABASE|CRON_SECRET/);
    }
  });
});
